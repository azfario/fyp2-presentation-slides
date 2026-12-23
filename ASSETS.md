# Presentation assets

| File | Purpose | Source and status |
| --- | --- | --- |
| `public/assets/earth-blue-marble.webp`, `public/assets/southeast-asia.webp` | Globe and Malaysia zoom imagery | Derived from the same 21,600 × 10,800 July 2004 composite. The regional crop spans 76°–144° E and 22° S–34° N at source resolution. [NASA Earth Observatory, Blue Marble Next Generation with Topography and Bathymetry](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography-bathymetry/). |
| `public/assets/malaysia.json`, `public/assets/states.json` | National and state boundaries | [geoBoundaries gbOpen, MYS ADM0 and ADM1](https://github.com/wmgeolab/geoBoundaries/tree/main/releaseData/gbOpen/MYS). Simplified official administrative boundary representations under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The code maps the coordinate rings to the globe texture. |
| `public/assets/still-*.webp` | Accessible static fallback | Rendered locally from the same scenes. |
| `@fontsource-variable/inter` | Locally packaged display and interface text | [Inter by Rasmus Andersson](https://github.com/rsms/inter), SIL Open Font License 1.1. |
| `src/Town.ts`, `src/CloudPass.tsx`, `src/Neighbourhood.tsx`, `src/Rescue.tsx`, `src/Monitoring.tsx`, `src/Office.tsx` | Town, flood, residents, satellite and monitoring office | Original procedural geometry, locally generated canopy and cloud textures, Three.js Reflector water and a satellite sweep over the existing NASA textures. The town is illustrative. |

Slide 2 uses eight locally modelled, articulated residents. They walk along the roads on both banks, then approach the raised bridge when the storm begins. Their clothes, gestures and paths are illustrative. The fallback images `still-4.webp`, `still-5.webp` and `still-6.webp` are captures of the same town, flooded bridge and close-up. The close-up includes the speech bubble. The presenter captions remain live text.

The monitoring screens use `town-reference.webp` and `town-inundated.webp`, local overhead renders of the dry and flooded scenes. Regenerate them with `node review/render-overhead.mjs` from the project folder. The satellite sweep illustrates a search area. It is not a measurement or a model prediction.

Build 4 uses the same Sarawak boundary and NASA regional texture as Slide 1. After the scan, a vertical camera shows the same 3D bridge district with surrounding hillside streets. The camera stops above the city. On Next, it approaches the bridge and matches the 36° camera used for the 2560 × 1440 office image and water mask. The browser fallback uses `city-overhead.webp` captured at the first stop.

## Slide 3

- The methodology overview uses the supplied five-column reference. The globe uses the dataset scene. The stacked tiles and water mask use the local India_900498 sample. The histogram and architecture sketches illustrate the stages. The comparison chart uses the validation means from Table 4.1, shared with Slide 4 in `src/scores.ts`.
- The five dataset figures and eleven event countries follow [Bonafilia et al. (2020), abstract and Table 1](https://openaccess.thecvf.com/content_CVPRW_2020/papers/w11/Bonafilia_Sen1Floods11_A_Georeferenced_Dataset_to_Train_and_Test_Deep_Learning_CVPRW_2020_paper.pdf). Markers use approximate footprint centres from the local Sen1Floods11 v1.1 metadata, with the India marker anchored to the displayed tile.
- The source is [Sen1Floods11](https://github.com/cloudtostreet/Sen1Floods11) from the workspace. All displayed imagery and channel textures in `public/assets/sen1` come from India_900498. The two Sentinel-1 and 13 Sentinel-2 channels are stretched independently between their first and 99th percentiles for display. The mask uses the original hand labels. The scan is schematic.
- The assets are bundled for offline playback. To regenerate them from the original workspace run `python review/prepare-fusion.py` with rasterio and numpy, followed by `node review/render-fusion.mjs`.

### Build 4 · Preprocessing and training

Run `python review/training-data.py` from the project folder with NumPy, Pillow and Rasterio to recreate `public/assets/training/` and `src/training.json`. The offline presentation needs only the exports. Source files stay in the local Sen1Floods11 v1.1 data directory under `../New Baseline Code after Review` and the experiment repository `../lightweight-deep-networks-flood-segmentation-FYP`.

- The fusion tile India_900498 belongs to Hand Test. The new demonstration uses India_285297 from the hand-labelled training list. The radar preview shows VV and the optical preview uses B04, B03 and B02. The display contrast stretch affects only the previews. Grey mask pixels have no label.
- B08 uses 245,042 labelled pixels from the training chip. The chart shows the same 80 bins on the raw and z-score axes. The mean and standard deviation in `shared/statistics/s2_normalization_stats.json` come from training data. A single chip can have a different mean. The 13 thumbnails show the individual optical bands.
- The training demonstration uses a fixed top-right crop for reproducibility. In the experiment the crop, flips and quarter turns are random. The split stacks show three representative optical tiles per split, selected by row in `shared/splits`. The counters report full sample counts.
- The chart uses all 30 validation IoUs from `P2/results/runs/fastscnn/seed_42/finetune_history.csv`. The best epoch is 26, with 81.1101% before rounding. This is one example of checkpoint selection.

### Build 5 · Model architectures

The four diagrams follow the experimental model definitions in the P1 and P2 seed 42 notebooks. The Fast-SCNN skip connection carries one-eighth-resolution features into fusion. The P2 decoder takes quarter-resolution features and fused context, then adds its resized correction to the resized classifier scores. BiSeNetV2 combines the detail and semantic branches through bilateral guided aggregation. DeepLabV3+ uses five ASPP paths (pointwise, dilation rates 6, 12 and 18, and image pooling) and a low-level feature connection to its decoder.

The first column of Figure 4.4 supplies the Bolivia 1 Sentinel-2 RGB preview and four corresponding seed 42 predictions. The RGB face represents the fused input. The model colours tint the saved masks for display. The internal stacks are schematic.

To refresh the offline views, run `npm run build`, serve the build at `http://127.0.0.1:4386` or set `PREVIEW_URL`, then run `node review/render-architectures.mjs --export` with Chrome and FFmpeg installed. Rebuild to include the updated stills and the transparent Slide 5 render. Run `node review/render-architectures.mjs --static` to check them with WebGL disabled.

## Slide 4

Build 3 displays `public/assets/india-900498-demo.png`, an unchanged local copy of the supplied `demo-70ce4c179e3c (1).png`. The app screenshot and its measurements cover one 512 × 512 tile. No live inference is required. The Figure 4.4 image remains available for the Slide 3 architecture diagrams.

## Slide 5

The conclusion reuses the Slide 3 Improved Fast-SCNN diagram and laboratory background. The local file `public/assets/improved-model.png` is a transparent render of that diagram for browsers without WebGL. It illustrates the architecture. The results come from the same data as the preceding parameter, segmentation and efficiency comparisons (FYP2 report, Tables 4.1, 4.4 and 4.5). The three future-work icons are inline vector drawings.
