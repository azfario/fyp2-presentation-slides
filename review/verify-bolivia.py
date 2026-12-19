"""Read-only audit of FYP2 Figure 4.4. Export pixel boundary coordinates, never inferred masks."""
from pathlib import Path
import hashlib
import json
import sys

import numpy as np
from PIL import Image

project = Path(__file__).resolve().parents[1]
docs = project.parent / 'documentation_work'
figure = project / 'public/assets/bolivia/figure-4-4.png'
assert hashlib.sha256(figure.read_bytes()).hexdigest() == 'b35f41e7c040211cd4e293afde96410bec482ec91b7e7811d5b129aad678e7f1'
assert figure.read_bytes() == (docs/'final_flow/Figure_4_4_Bolivia_four_models_seed42.png').read_bytes()
source = np.asarray(Image.open(figure))
evidence = np.load(docs/'qualitative_prediction_comparison/prediction_evidence_final_seed42.npz')


def boundary(mask):
    """Chain clockwise cell sides, cancelling internal edges. Holes wind in reverse."""
    edges = {}
    for y, x in zip(*np.where(mask)):
        y, x = int(y), int(x)
        corners = [(x,y), (x+1,y), (x+1,y+1), (x,y+1), (x,y)]
        for a,b in zip(corners,corners[1:]):
            if a in edges.get(b, []):
                edges[b].remove(a)
                if not edges[b]:
                    del edges[b]
            else:
                edges.setdefault(a, []).append(b)
    paths = []
    area2 = 0
    while edges:
        start = a = next(iter(edges))
        points = [a]
        while True:
            b = edges[a].pop()
            if not edges[a]:
                del edges[a]
            area2 += a[0]*b[1]-b[0]*a[1]
            if len(points)>1 and (points[-2][0]==a[0]==b[0] or points[-2][1]==a[1]==b[1]):
                points.pop()
            points.append(b)
            if b == start:
                break
            a = b
        paths.append('M'+' '.join(f'{x},{y}' for x,y in points[:-1])+'Z')
    assert area2 == 2 * mask.sum()
    return ''.join(paths)


scenes = []
for index, col, tile in [(11,2,379434),(1,0,129334)]:
    x = 324 + col * 524
    panels = []
    for row in range(6):
        y = 128 + row * 524
        panel = source[y:y+512,x:x+512,:3]
        native = panel[::2,::2]
        assert np.array_equal(panel, native.repeat(2,0).repeat(2,1))
        if row:
            assert np.isin(native,[0,255]).all() and (native == native[:,:,:1]).all()
            panels.append(native[:,:,0] == 255)
    valid = evidence['valid'][index,0].astype(bool)
    assert np.array_equal(panels[0], (evidence['labels'][index,0]==1) & valid)
    scenes.append(dict(number=index, tile=tile, sourceX=x, ignored=boundary(~valid)))

zooms = []
for scene,x,y,side in [(0,156,130,96),(1,50,100,64)]:
    record = scenes[scene]
    assert evidence['valid'][record['number'],0,y:y+side,x:x+side].all()
    def pixels(row):
        left, top = record['sourceX'] + 2*x, 128 + 524*row + 2*y
        return source[top:top+2*side:2,left:left+2*side:2,0] == 255
    truth = pixels(1)
    comparisons = []
    for row in range(2,6):
        predicted = pixels(row)
        groups = [truth & predicted, truth & ~predicted, ~truth & predicted]
        assert np.array_equal(sum(m.astype(int) for m in groups),truth | predicted)
        comparisons.append([dict(count=int(m.sum()),path=boundary(m)) for m in groups])
    print(record['tile'], (x,y,side), [[g['count'] for g in groups] for groups in comparisons])
    zooms.append(dict(scene=scene,x=x,y=y,side=side,comparisons=comparisons))

target = project/'src/bolivia.json'
data = dict(scenes=scenes,zooms=zooms)
if '--export' in sys.argv:
    target.write_text(json.dumps(data,separators=(',',':'))+'\n',encoding='utf-8')
assert data == json.loads(target.read_text(encoding='utf-8'))
print('Verified 12 panels, 2 fully labelled crops and 24 contour areas.')
