"""Export a display-only copy of the aligned Sen1Floods11 data, with its original label values."""
from pathlib import Path
import json
import numpy as np
import rasterio

root = Path(__file__).resolve().parents[1]
meta = root.parent / 'New Baseline Code after Review/sen1floods11/v1.1/Sen1Floods11_Metadata.geojson'
folder = root.parent / 'FYP-demo-app/hand test/hand test 1'
tile = 'India_900498'
fields = []
for kind, count in [('S1Hand',2),('S2Hand',13),('LabelHand',1)]:
    with rasterio.open(folder / f'{tile}_{kind}.tif') as src:
        assert src.count == count and src.shape == (512,512) and src.crs.to_epsg()==4326
        if fields:
            assert np.allclose(bounds, src.bounds, atol=1e-9, rtol=0)
        bounds = src.bounds
        fields.append(src.read())
assert set(np.unique(fields[2])) <= {-1,0,1}
# The 2020 paper's Table 1 lists these 11 events. Use the local metadata footprints.
features = json.loads(meta.read_text())['features']
events = []
for code in 'BOL GHA IND KHM NGA PAK PRY SOM ESP LKA USA'.split():
    f = next(f for f in features if f['properties']['ISO_CC']==code)
    points = np.array(f['geometry']['coordinates'][0])
    lon,lat = (points.min(axis=0)+points.max(axis=0))/2
    if code=='IND':
        lon,lat=(bounds.left+bounds.right)/2,(bounds.top+bounds.bottom)/2
    events.append([f['properties']['location'],round(float(lon),5),round(float(lat),5)])
(root/'src/events.ts').write_text('// Derived from Sen1Floods11 v1.1, restricted to the published events.\nexport const events = '+json.dumps(events,indent=2)+' as const\n')
x=np.concatenate(fields[:2],axis=0).astype('float32')
lo,hi=np.percentile(x,[1,99],axis=(1,2),keepdims=True)
normalized=np.clip((x-lo)/np.maximum(hi-lo,1),0,1)
# Raw raster values for the review renderer. All bands remain in file order.
with (root/'review/captures/sen1-planes.bin').open('wb') as out:
    np.rint(normalized*255).astype('uint8').tofile(out)
    fields[2].astype('int8').tofile(out)
print(tile,events,np.unique(fields[2],return_counts=True))

