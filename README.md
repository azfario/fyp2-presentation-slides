# Lightweight Deep Networks for Flood Segmentation Using Satellite Images

Interactive Final Year Project 2 presentation, project code 17003R. Built with React, TypeScript, Vite, Three.js and GSAP. Presentation assets are stored in `public/assets` so the deck runs offline after setup.

## Run the presentation

Install Node.js, then run these commands in the repository directory.

```powershell
npm ci
npm run build
npm run preview -- --port 4386
```

Open [http://127.0.0.1:4386/](http://127.0.0.1:4386/). On Windows, `Open Phase 1.cmd` starts the built presentation. A desktop browser with WebGL gives the full 3D experience. Static renderings are available when WebGL is unavailable.

## Presenter controls

| Control | Action |
| --- | --- |
| Next or Right Arrow | Finish a running animation at its planned stop, then advance on the next press |
| Back or Left Arrow | Return to the previous build |
| Space | Pause or resume |
| R | Replay the current build |
| F | Toggle fullscreen |
| Home and End | Jump to the first or last build |
| Restart | Return to the opening globe |
| Notes | Open the cue for the current build |

The presentation contains five slides, from Malaysian flood incidents through the dataset, model design, experimental results and conclusion. See [speaker notes](SPEAKER_NOTES.md) for the narration, source details and calculation notes. [Asset information](ASSETS.md) documents the locally stored imagery.

The `review` folder contains verification and media generation scripts. Generated screenshots and videos are excluded from Git because they are large and can be recreated from the deck.

