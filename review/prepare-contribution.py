"""Reproduce the matched P1/P2 comparison. Only the exported assets are needed at presentation time."""
import json, os, sys
from pathlib import Path

os.environ['NO_ALBUMENTATIONS_UPDATE']='1'
import numpy as np
import torch, pandas as pd, rasterio
from PIL import Image

project=Path(__file__).resolve().parents[1]
workspace=project.parent
repo=workspace/'lightweight-deep-networks-flood-segmentation-FYP'
sys.path.insert(0,str(repo))
from shared.runtime import load_model, strict, sha

tile='India_900498'
folder=workspace/'FYP-demo-app/hand test/hand test 1'
out=project/'public/assets/contribution'
out.mkdir(exist_ok=True)
hashes=json.loads((workspace/'output/flood_512/sources.json').read_text())['tiles'][tile]
files=[folder/f'{tile}_{s}.tif' for s in ('S1Hand','S2Hand','LabelHand')]
for path in files:
    assert sha(path)==hashes[path.name]
with rasterio.open(files[2]) as f:
    truth=f.read(1)
valid=np.isin(truth,[0,1])
water=truth==1
record=dict(sample=tile,inputs={p.name:sha(p) for p in files},seed=42,threshold='sigmoid > 0.50',
            protocol='Full hand test tile, four non-overlapping 256 x 256 patches, CPU float32. Ignore unlabelled pixels. Qualitative example only.')
strict()

def mask(name, prediction):
    data=np.full((512,512,3),[7,24,41],dtype=np.uint8)
    data[prediction]=[66,229,248]
    data[~valid]=[82,97,113]
    Image.fromarray(data).save(out/(name+'.png'))

mask('reference',water)
# Schematic only. Pool the annotation to demonstrate pixel size, never the prediction.
region=torch.from_numpy(water[48:176,40:168].copy()).float()[None,None]
for name,scale in [('fine',1),('coarse',8)]:
    pooled=torch.nn.functional.avg_pool2d(region,scale)[0,0].numpy()
    Image.fromarray(np.uint8(pooled*255)).save(out/(name+'.png'))
for phase in ['P1','P2']:
    model,ns,rec=load_model(phase,'fastscnn',42)
    assert any(e['sample_id']==tile for e in json.loads((repo/rec['dataset_manifest']).read_text())['datasets']['hand_test'])
    frame=pd.DataFrame([[files[0].name, files[2].name]])
    ds=ns['Sen1FloodsFusionDataset'](frame,folder,folder,folder,transform=None,is_hand=True)
    x,y,v=ds[0]
    assert x.shape==(15,512,512) and torch.isfinite(x).all()
    assert np.array_equal(y[0].numpy(),water) and np.array_equal(v[0].numpy(),valid)
    if phase=='P1':
        original=x.clone()
    else:
        assert torch.equal(x,original)
    prediction=np.zeros_like(valid)
    features={}
    def capture(name):
        def hook(mod,inputs,output):
            features[name]=output.detach().clone()
        return hook
    layers=model.learning_to_downsample
    for name,layer in [('half',layers.conv),('quarter',layers.dsconv1),('eighth',layers.dsconv2)]:
        layer.register_forward_hook(capture(name))
    model.feature_fusion.register_forward_hook(capture('fusion'))
    if phase=='P2':
        model.classifier.register_forward_hook(capture('scores'))
        model.correction.register_forward_hook(capture('correction'))
    with torch.inference_mode():
        for row in [0,256]:
            for col in [0,256]:
                patch=x[None,:,row:row+256,col:col+256].contiguous()
                logits=model(patch)
                assert logits.shape==(1,1,256,256) and torch.isfinite(logits).all()
                prediction[row:row+256,col:col+256]=(logits.sigmoid()>.5).numpy()[0,0]
                if phase=='P2':
                    def resize(t):
                        return torch.nn.functional.interpolate(t,size=(256,256),mode='bilinear',align_corners=False)
                    base=resize(features['scores'])
                    torch.testing.assert_close(base+resize(features['correction']),logits)
                if row==0 and col==0:
                    for name,feat in features.items():
                        if name=='scores': continue
                        # Single-channel data textures for the schematic. The masks below use raw predictions.
                        a=feat[0].float().mean(dim=0).numpy()
                        print(name,feat.shape,flush=True)
                        lo,hi=np.percentile(a,[1,99])
                        Image.fromarray(np.uint8(255*np.clip((a-lo)/(hi-lo),0,1))).save(out/(phase+'-'+name+'.png'))
    count=sum(p.numel() for p in model.parameters())
    intersection=int((prediction&water&valid).sum())
    union=int(((prediction|water)&valid).sum())
    record[phase]=dict(parameters=count,checkpoint=rec['checkpoint'],sha256=rec['checkpoint_sha256'],
                       intersection=intersection,union=union,water_iou=intersection/union)
    print(phase,count,intersection/union,flush=True)
    mask(phase,prediction)
    if phase=='P1':
        pred1=prediction
        ref=np.asarray(Image.open(workspace/'output/flood_512'/tile/'Original_Fast_SCNN.png').convert('L'))>127
        assert np.array_equal(pred1,ref)
assert [record[p]['parameters'] for p in ('P1','P2')]==[1384433,1401250]
for left,top,size in [(40,52,128),(0,0,256)]:
    region=np.s_[top:top+size,left:left+size]
    for a in (pred1,prediction):
        print('region',left,top,size,'missed',int((~a&water&valid)[region].sum()),'extra',int((a&~water&valid)[region].sum()))
(out/'provenance.json').write_text(json.dumps(record,indent=2)+'\n')
