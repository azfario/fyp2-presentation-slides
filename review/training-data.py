"""Export the scientific data behind Slide 3 Build 3. Run from the deck root."""
from pathlib import Path
import json, csv
import numpy as np
import rasterio
from PIL import Image

project = Path('../lightweight-deep-networks-flood-segmentation-FYP')
shared = project / 'shared'
tiles = Path('../New Baseline Code after Review/sen1floods11/v1.1/data/flood_events/HandLabeled')
out = Path('public/assets/training')
out.mkdir(exist_ok=True)
sample = 'India_285297'
split = shared/'splits'
counts = [len((split/f'flood_{k}_data.csv').read_text().splitlines()) for k in ['train','valid','test','bolivia']]
counts.insert(0,len((split/'weak_training_manifest.csv').read_text().splitlines())-1)
assert counts == [4160,252,89,90,15]
assert sample in (split/'flood_train_data.csv').read_text()
assert 'India_900498' in (split/'flood_test_data.csv').read_text()

def raster(kind):
    with rasterio.open(tiles/kind/f'{sample}_{kind}.tif') as ds:
        return ds.read().squeeze()

s1,s2,mask = map(raster, ['S1Hand','S2Hand','LabelHand'])
assert s1.shape == (2,512,512) and s2.shape == (13,512,512) and mask.shape == (512,512)
valid = mask >= 0
# Contrast stretches are for display only. Statistics below use raw optical data.
def display(x):
    lo,hi = np.percentile(x[valid], [1,99])
    return np.uint8(np.clip((x-lo)/(hi-lo),0,1)**.82*255)

def write(name, array):
    Image.fromarray(array).save(out/(name+'.webp'),quality=94)

write('radar', display(s1[0]))
write('optical',np.stack([display(x) for x in s2[[3,2,1]]],-1))
labels = np.array([[6,23,39],[61,229,244],[83,101,117]],np.uint8)[mask]
Image.fromarray(labels).save(out/'truth.png')
bands = ['01','02','03','04','05','06','07','08','8A','09','10','11','12']
for band,x in zip(bands,s2):
    Image.fromarray(display(x)).resize((100,100),Image.Resampling.LANCZOS).save(out/f'b{band}.webp',quality=90)
stats=json.loads((shared/'statistics/s2_normalization_stats.json').read_text())
# B08 near-infrared channel. Compare identical bin counts in two coordinate systems.
mean,sd = stats['mean'][7],stats['std'][7]
vals=s2[7][valid]
hist,edges=np.histogram(vals,bins=80,range=(0,6000))
assert sum(hist)==len(vals)
log=project/'P2/results/runs/fastscnn/seed_42/finetune_history.csv'
curve=[round(float(row['val_iou'])*100,4) for row in csv.DictReader(log.open())]
assert len(curve)==30 and np.argmax(curve)==25
data=dict(sample=sample,counts=counts,bands=bands,mean=mean,sd=sd,histogram=hist.tolist(),curve=curve)
Path('src/training.json').write_text(json.dumps(data,indent=2)+'\n')
print(mean,sd,np.percentile(vals,[0,5,95,100]),max(curve),min(curve),sum(hist))

# Extract three examples from each split for the four representative stacks.
for i,part in enumerate(['weak_training_manifest','flood_train_data','flood_valid_data','flood_test_data']):
    entries = list(csv.reader((split/(part+'.csv')).open()))
    if i==0: entries=entries[1:]
    kind = 'S2Hand' if i else 'S2Weak'
    folder = tiles if i else tiles.parent/'WeaklyLabeled'
    # Sample rows with visible terrain, avoiding mostly cloud or missing data.
    picks = [[3199,1599,639],[251,57,115],[27,81,47],[20,89,54]]
    for j,row in enumerate(picks[i]):
        name = entries[row][0].replace('S1', 'S2')
        with rasterio.open(folder/kind/name) as ds:
            rgb = ds.read([4,3,2])
        valid = np.isfinite(rgb).all(axis=0)
        arr = np.stack([display(x) for x in rgb],-1)
        Image.fromarray(arr).resize((368,368),Image.Resampling.LANCZOS).save(out/f'split{i}-{j}.webp',quality=91)
