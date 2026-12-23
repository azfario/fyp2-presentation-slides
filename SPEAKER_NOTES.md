**Presenter controls** — Press Next or → during an animation to finish at the next planned stop. Press again to continue. Back or ← returns to the end of the preceding numbered build, even during a transition.

# Slide 1 · The reality of flooding in Malaysia

| Build | Presenter cue |
| --- | --- |
| 1 · Project title | “We’re Ahmad Azfar bin Mohd Nizam and Muhammad Nazhim bin Ahmad. Under the supervision of Prof. Dr. Amelia Ritahani Bt. Ismail, we’re studying how lightweight deep networks can identify flooded areas in satellite images.” Click Next or press Right Arrow to zoom into Malaysia. |
| 2 · Malaysia total | “Malaysia recorded 8,197 reported flood incidents between 2016 and 2025.” The count covers both Peninsular Malaysia and East Malaysia. |
| 3 · Sarawak in 2025 | “In 2025 alone, Malaysia recorded 1,639 flood incidents. Of those, 558 were in Sarawak, the highest count of any state.” Point to Sarawak and advance to the riverside town. |

## Incident figures

The review follows the published JPS and DOSM state-table series. Sum consecutive, nonoverlapping year columns from these sources.

| State-table measure | 2016–2019 | 2020–2024 | 2025 | 2016–2025 |
| --- | ---: | ---: | ---: | ---: |
| Malaysia | 1,495 | 5,063 | 1,639 | 8,197 |
| Sarawak | 308 | 1,357 | 558 | 2,223 |
| Selangor | 307 | 509 | 119 | 935 |
| Terengganu | 53 | 499 | 114 | 666 |

- 2016–2019 columns from [Department of Irrigation and Drainage Malaysia, Kompendium JPS 2021, p. 60](https://www.water.gov.my/jps/modules_resources/bookshelf/Kompendium_JPS_20211/Kompendium_JPS_20211.pdf#page=60). The same early state-table values appear in the [Kompendium JPS 2022 mirror, printed p. 18](https://www.slideshare.net/slideshow/230103-kompendium_jps_2022_-draff-update_13-01_-2023_-1-pdf/282973641).
- 2020–2024 columns from [Department of Statistics Malaysia, Compendium of Environment Statistics 2025, table 4.4](https://www.dosm.gov.my/uploads/release-content/file_20260330124122.pdf#page=322).
- 2025 column from [Department of Statistics Malaysia, Compendium of Environment Statistics 2026, exhibit 4.1](https://www.dosm.gov.my/uploads/release-content/file_20261126094044.pdf#page=83).
- The Malaysian Typhoon Committee member report lists different national totals for 2016, 2018 and 2019. Substituting its early figures would yield 8,467. Cite the JPS/DOSM state-table series when presenting 8,197. [Malaysian member report, figure 10](https://www.typhooncommittee.org/18IWS/docs/Members%20REport/Malaysia/18th_IWS%20MEMBERS%20REPORT%202023%20%28Malaysia%29-FINAL24112023.pdf#page=11).

## Northeast Monsoon displacements

The brief’s 1,111,882 remains provisional. The intended coverage is nine Northeast Monsoon seasons from 2016/17 through 2024/25. Checking the reports exposed a series mismatch. For example, NADMA’s 2023 annual report quotes 92,534 people accommodated at relief centres in 2023/24, while the comparable discussion in its 2024 annual report quotes 94,426. A reconciled nine-season table with a consistent measure is needed before using the aggregate in the final presentation. [NADMA 2023 annual report](https://www.nadma.gov.my/images/2024/RujukanDalaman/LAPORAN_TAHUNAN_NADMA_2023.pdf#page=31) · [NADMA 2024 annual report](https://www.nadma.gov.my/images/2025/TerbitanDalaman/FULL_BUKU_LAPORAN_TAHUNAN_NADMA_2024.pdf#page=27) · [NADMA 2018 annual report](https://www.nadma.gov.my/images/nadma/documents/laporan/Annual_Report_NADMA_18.pdf#page=24).

## Slide 2 · Every second matters

| Build | Presenter cue |
| --- | --- |
| 1 · Journey into Sarawak | “Let’s take a closer look at Sarawak. In this illustration, a bridge connects the two sides of town. Watch the people walking along the streets on either side.” Hold here so the audience can pick out the bridge and the roads. Press Next to start the storm. |
| 2 · When a flood hits… | As the rain starts, say “When a flood hits…” Pause and follow the residents as they run towards the bridge. “Look at the roads they just used. The water has cut them off.” Hold the wide shot until you press Next. |
| 3 · Every second matters. | Let the camera move in. Say “Every second matters.” Pause on the waving residents and the “Help!” bubble. “We can see these eight people. How many other communities are cut off?” Press Next to pull back. |
| 4 · Satellite view | “To understand the flood, we need a wider view.” Follow the camera from the bridge into orbit. Let the satellite scan Sarawak. Hold above the flooded town and point to the river and the submerged roads. An early Next finishes the move to the overhead view. Press Next again to move into the monitoring centre. |
| 4 · Manual flood monitoring | As the monitor frame appears, say “The analysts see the same bridge. They compare this image with an earlier one to find where water has spread. Checking each street and neighbourhood takes time.” Press Next to show how the network processes the image. |
| 5 · Automated Flood Segmentation | “What if we could mark water automatically? The network first picks up details such as edges and textures. Deeper layers use the surrounding area to tell water from land.” Wait for the cyan mask to settle over the image. “That can help teams cover large areas faster and apply the same criteria across images.” As the network grows, say “A larger model can require more computation and memory. On a small computer, producing a prediction can take longer. That can limit where we can deploy it.” Press Next to introduce the research question. |

The town, residents, satellite sweep and monitoring team illustrate the scenario. Both images on the office screens are overhead renders of the same 3D town. The scan beam and coloured area are visual aids. No actual satellite acquisition or measured flood extent is shown.


Build 5 uses the same simulated overhead view as the office display. The cyan mask comes from a separate rendering of the visible water surface. It includes river water as well as water on land. Determining which areas are newly flooded would require a reference for normal water extent. The feature layers illustrate processing stages. The gauge readings and stalled progress are illustrative, and should be kept separate from any experimental results.

## Slide 3 · Research, dataset and models

| Build | Presenter cue |
| --- | --- |
| 1 · Project title | Hold on Final Year Project 2 · 17003R. “Can a lightweight network map flooded areas accurately while keeping processing time and memory use low?” Press Next once to move the title up and reveal all three objectives. |
| 1 · Research objectives | “First, we develop lightweight models that mark flooded areas in satellite images. Second, we compare their predictions with labelled water masks to measure accuracy. Third, we measure how long each image takes to process, how many images the model can process per second and how much memory it uses.” Press Next for the methodology overview. |
| 2 · Research Methodology | “We start by combining two satellite views of the same area. We prepare those images for training, develop four models and measure how accurately and efficiently they map water. Finally, we compare the results to see what each model gains or gives up.” Pause on all five stages. Press Next to zoom into the globe under Data Preparation. |
| 3 · Sen1Floods11 Dataset | “Sen1Floods11 covers 120,406 square kilometres. Each marker names the country where a flood event was recorded in the original study.” Let the globe turn so the audience can see all eleven countries. The figures remain on screen until you press Next. |
| 3 · Multimodal Satellite Data Fusion | “These satellites observe the same area in India. Radar works day and night and can penetrate clouds. Optical bands add spectral information that helps distinguish water from land. Combining the two radar channels with thirteen optical bands gives fifteen input channels.” Point to the mask. “The cyan pixels show water in the hand-labelled reference map. We use that map to evaluate the model.” |

### Build 1 · Research objectives from the FYP2 report

Section 1.3, page 15, gives the following objectives.

1. To develop lightweight deep neural network models for flood segmentation from satellite images.
2. To evaluate the segmentation performance of the proposed lightweight models using accuracy-based metrics such as pixel accuracy, precision, recall, F1-score, Intersection over Union, and Dice coefficient.
3. To analyse the computational efficiency of the proposed models in terms of inference time, frame per second (FPS), and memory consumption.

The slide uses “frames per second” for FPS. The wording above follows the report.

### Build 2 · Research Methodology

[Open the diagram](http://127.0.0.1:4386/?slide=3&build=2). The five stages follow Figure 3.1 in the FYP2 report. The five columns cover the 15-channel input, preprocessing and splits, four model architectures, evaluation metrics and comparative analysis. The upper-left label stays on Data Preparation through Build 4. Model Development starts with Objective 01. Slide 4 combines Model Evaluation and Comparative Analysis for both results dashboards, then shows the segmentation demonstration.

### Build 3 · Dataset and satellite imagery

The original [Sen1Floods11 paper](https://openaccess.thecvf.com/content_CVPRW_2020/papers/w11/Bonafilia_Sen1Floods11_A_Georeferenced_Dataset_to_Train_and_Test_Deep_Learning_CVPRW_2020_paper.pdf#page=4) lists 11 flood events. The figures for continents, biomes and ecoregions describe the dataset as a whole. The v1.1 metadata also includes Colombia, which is outside the paper’s 11-event list.

The illustrated satellite paths show co-located observations. They do not reconstruct actual orbits. Sen1Floods11 chip India_900498 contains the two radar channels, 13 optical bands and a separate hand label. The mask is never part of the input. The radar preview combines VV and VH, and the optical preview uses bands 4, 3 and 2. In the mask, cyan marks water, dark blue marks land and grey indicates unlabelled pixels.

### Build 4 · Data Preprocessing and Training Strategy

[Start on the fused input](http://127.0.0.1:4386/?slide=3&build=3&view=fused). Allow each of the four animations to finish before advancing. Back returns to fusion.

1. **Standardisation.** “We’ve seen the 15 channels together. Let’s look at how we prepare them. We’re switching to a training image from India. Each Sentinel-2 band has its own range of values. For each band, we subtract its training mean and divide by its training standard deviation. Watch the near-infrared histogram. The scale changes and the shape stays the same.”
2. **Data augmentation.** “The gold square marks a 256 by 256 crop. Watch the water in the image and the cyan area in the mask. They move together as we flip and rotate the crop. In training, we choose transformations at random and apply the same ones to all 15 channels and the label.”
3. **Dataset splits.** “We set the groups aside before training. The model learns from 4,160 weakly labelled samples first. We then refine it on 252 hand-labelled samples. We use 89 validation samples to select the best checkpoint and keep 90 Hand Test samples for evaluation.”
4. **Two-stage training and evaluation.** “We run 20 epochs of pretraining and 30 of fine-tuning. Each epoch is one pass through that stage’s training set. We repeat the training with three random seeds. Here, Improved Fast-SCNN with seed 42 reached its highest validation IoU at epoch 26. Training continued through epoch 30. We use the saved model from epoch 26 for this run. We also evaluate on 15 separate images from Bolivia to see how well the model works in a different region.”

**If asked about the results.** The 81.11% peak is one run. Slide 4 reports 80.79% validation IoU averaged across three runs. Neither the Hand Test nor the Bolivia Test determines the checkpoint. The 13-band example illustrates the method in FYP2 §§3.2.4–3.2.5. Archived BiSeNetV2 and DeepLabV3+ baseline notebooks used min–max scaling, so avoid claiming that every historical run used this exact preprocessing. See §3.3 for augmentation and §3.4.4 and Table 3.6 for the training schedule.

### Build 5 · The Four Lightweight Deep Learning Models

From the training pipeline, press Next to zoom into Model Development. The screen holds on **Objective 01 fulfilled** until you advance.

> To develop and improve lightweight deep neural network models for flood segmentation using satellite imagery.

| Stop | Presenter cue |
| --- | --- |
| 1 · Objective 01 fulfilled | “We developed four lightweight models for flood mapping and improved Fast-SCNN with a decoder that recovers fine detail.” Press Next to zoom through the highlighted words and reveal the four models. |
| 2 · All four models | “All four models receive the same fifteen channels. How well does each one map water, and what does it cost to run?” Press Next for the first model. |
| 3 · Original Fast-SCNN | “The first stage reduces the width and height to one eighth. Follow the upper arrow. It carries local detail past the global feature extractor to the fusion module. The classifier uses both detail and context to predict water.” |
| 4 · BiSeNetV2 | “The top branch follows edges such as riverbanks. The bottom branch looks at the wider scene. The BGA layer lets each branch guide the other before the classifier predicts water.” |
| 5 · DeepLabV3+ (MobileNetV2) | “MobileNetV2 extracts features. The five parallel paths examine the scene at different scales. The projection combines them. The decoder also receives early detail along the upper path to help locate water boundaries.” |
| 6 · Improved Fast-SCNN | “Follow the lower arrow from the first stage. Our decoder takes features at one quarter of the input width and height and combines them with the fused features. It learns a correction. At the plus sign, we add that correction to the classifier’s scores before deciding which pixels are water.” |

Hold on Improved Fast-SCNN. Press Next once. As all four models come into view, say “Let’s go back to the original Fast-SCNN and see where it can lose detail.” The camera moves to the blue model on the left and then zooms in on Downsampling. As the stack fills the screen, say “This is where the network reduces the size of the image.” The close-up fades directly into the detailed layers. Back from any model returns to the completed training pipeline.

The input tile shows a Sentinel-2 colour view of Bolivia 1 to represent the 15-channel input. Each flood mask shows that model’s prediction from FYP2 Figure 4.4, seed 42. The colours identify models. The stacks and pulses illustrate the processing stages and data flow. They do not measure channel counts or inference speed.

### Build 6 · Research contribution — Improved Fast-SCNN

The camera move and the downsampling explanation share the first stop. Pressing Next during either part takes you to the completed downsampling view. Press Next again to introduce the decoder. Back returns to the completed Improved Fast-SCNN view in Build 5. R replays the current explanation. To repeat the camera move, press Back and then Next.

| Stop | Presenter cue |
| --- | --- |
| 1 · Original Fast-SCNN | “Look at the narrow water channel on this island. Fast-SCNN reduces a 256 by 256 patch to a 32 by 32 feature map. This makes processing efficient, but a thin channel can become hard to distinguish.” Point to the lower insets. “We reduced the same hand label to illustrate what a coarser grid can hide.” |
| 2 · Proposed Improvement | “We keep the original prediction path and add one branch. It takes early detail from the 64 by 64 layer and combines it with the wider context from feature fusion. The decoder learns a correction. We resize it and add it to the original scores before deciding which pixels are water.” Follow the cyan path to the plus sign. |
| 3 · Experimental comparison | “Start with the ground truth on the left. Cyan marks water. Follow the upper of the two narrow channels. Original Fast-SCNN in the middle leaves gaps. Improved Fast-SCNN on the right follows more of the channel, although it still maps some stretches wider than the ground truth.” This is a selected example. Use the reported test averages for conclusions about overall performance. |
| 4 · Architectural cost | “The original network has 1,384,433 parameters. The improved network has 1,401,250. The decoder adds 16,817 parameters, an increase of 1.21%.” This percentage measures parameter count only. Inference time, computation and memory are separate measurements. Ask “What did we gain from those extra parameters?” Press Next to zoom into the results. |

#### Evidence for the comparison

- The saved **P1 and P2** models use seed 42 and the same training settings. P2 adds the detail decoder. Both models ran in evaluation mode on the same 15-channel Sen1Floods11 hand test tile, India_900498. No retraining or P3 predictions were used.
- The upper row of the architecture views follows the upper-left 256 × 256 patch. The feature textures show channel means scaled for visibility. Stacked planes and light pulses illustrate data flow. The introductory detail insets use the hand label and an 8 × 8 average of that label.
- The full 512 × 512 image uses four non-overlapping 256 × 256 predictions, with water probability above 0.50. Unlabelled pixels are grey and excluded from scoring. The three panels magnify the same 128 × 128 region starting at column 40 and row 48, counted from zero.
- Water IoU on this full tile was **86.20% for P1** (116,280 / 134,903) and **90.84% for P2** (117,729 / 129,601). These figures describe this tile alone. They are separate from the multi-seed, centre-crop test results in the report. The masks show surface water, including permanent water.
- Parameter increase = 16,817 ÷ 1,384,433 × 100 = 1.21472%, rounded to 1.21%. [Model and sample records](public/assets/contribution/provenance.json) · [Reproduction script](review/prepare-contribution.py).

# Slide 4 · Segmentation Performance Results

## Build 1 · Mean IoU across three evaluation splits

[Start at the 1.21% gauge](http://127.0.0.1:4386/?slide=3&build=6&view=parameters). Allow each animation to finish before advancing. The row colours match the bars, and a cyan diamond marks each highest mean. As in Figure 4.1, the chart runs from 70% to 85% in steps of 5 percentage points. Use the table to compare exact scores. Bar lengths show the amount above 70%.

| Next | Presenter cue |
| --- | --- |
| 1 · Validation | “We measured how closely each predicted water mask matches the ground truth. Intersection over Union, or IoU, divides the area both masks mark as water by the area either one marks as water. Higher scores mean closer agreement. Across three runs, Improved Fast-SCNN achieved the highest validation mean at 80.79%.” |
| 2 · Hand Test | “On the hand-labelled test set, Improved Fast-SCNN also led with 77.29%. The original model scored 72.63%. This is where the extra decoder made the largest difference.” |
| 3 · Bolivia Test | “The ranking changes in Bolivia. DeepLabV3+ scored 77.08%, followed by Improved Fast-SCNN at 76.85%. The gap was just 0.23 percentage points.” |
| 4 · Improvements | Point to the last and first rows. “Compared with Original Fast-SCNN, the improved version gained 3.96 percentage points on validation, 4.66 on the Hand Test and 3.84 on the Bolivia Test. It beat the original on all three splits and had the highest mean on two.” |
| 5 · Objective 02 fulfilled | “We evaluated segmentation performance across all three splits. The largest gain was 4.66 percentage points on the Hand Test.” Pause here. Press Next for the hardware benchmarks. |

### Reference for questions

FYP2 report, Table 4.1. Each entry gives mean IoU (%) ± sample standard deviation across training seeds 42, 123 and 2026. The highlighted scores show the highest observed means. The rankings alone do not establish statistical significance.

| Model | Validation | Hand Test | Bolivia Test |
| --- | ---: | ---: | ---: |
| Original Fast-SCNN | 76.83 ± 3.29 | 72.63 ± 2.64 | 73.01 ± 2.22 |
| BiSeNetV2 | 75.61 ± 0.82 | 71.23 ± 0.60 | 76.66 ± 1.15 |
| DeepLabV3+ (MobileNetV2) | 76.32 ± 0.80 | 73.21 ± 0.18 | 77.08 ± 0.75 |
| Improved Fast-SCNN | 80.79 ± 0.70 | 77.29 ± 0.33 | 76.85 ± 1.59 |

For each card, subtract the original model’s score from the improved model’s score on that split. For example, 76.85% − 73.01% gives a gain of 3.84 percentage points in Bolivia.

## Build 2 · Computational Efficiency Results

[From the IoU improvements, press Next for Objective 02](http://127.0.0.1:4386/?slide=4&build=1&view=improvements). “We improved the overlap between the predicted and labelled water. What did that cost in computing resources?”

| Click | Speaker cue |
| --- | --- |
| 1 · Model size and computation | “We tested each model separately on the same RTX 3060. The taller the block, the more parameters the model has. Original Fast-SCNN has the fewest parameters, requires the fewest operations and has the smallest weights file. Improved Fast-SCNN comes second on all three.” |
| 2 · Speed and memory | “DeepLabV3+ processes an image in 9.236 milliseconds on average and reaches 108.277 frames per second. It also uses the most GPU memory. The two Fast-SCNN models use the least memory. Our improved version takes the longest per image at 10.621 milliseconds.” |
| 3 · Improved Fast-SCNN | “Compared with DeepLabV3+, our model uses 68.1% fewer parameters and 67.0% less peak GPU memory. For operations, we compare against BiSeNetV2. Our model needs 90.2% fewer floating-point operations. These savings matter when memory is limited, although they didn’t make our model faster on this GPU.” |
| 4 · Objective 03 fulfilled | “We measured how quickly each model runs and how much GPU memory it needs. The improved model saves memory but runs more slowly.” Pause here. Press Next for the segmentation demonstration. |

Back restores Objective 02. An early Next finishes just the active reveal.

### Benchmark reference

FYP2 report, section 3.5.3 and Tables 4.4–4.5. The tests used an NVIDIA GeForce RTX 3060, 32-bit floating-point precision and a batch of one 15-channel image measuring 256 × 256 pixels. DeepLabV3+ used a MobileNetV2 backbone. The timers show the reported average time per image. Throughput is the separately reported mean in frames per second. The graphics replay recorded measurements.

| Model | Parameters (M) | GFLOPs | Weights (MB) | Latency (ms/image) | Throughput (FPS) | Peak GPU memory (MB) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Original Fast-SCNN | **1.384** | **0.528** | **5.716** | 9.559 | 104.647 | **13.806** |
| BiSeNetV2 | 3.341 | 6.350 | 13.519 | 10.449 | 95.715 | 35.804 |
| DeepLabV3+ | 4.390 | 3.598 | 17.872 | **9.236** | **108.277** | 53.887 |
| Improved Fast-SCNN | 1.401 | 0.623 | 5.797 | 10.621 | 94.170 | 17.790 |

For each saving, divide the difference by the comparison model’s value and round the percentage to one decimal place.

- Parameters compared with DeepLabV3+ are (4.390 − 1.401) ÷ 4.390 × 100 = **68.1% fewer**.
- Peak GPU memory compared with DeepLabV3+ is (53.887 − 17.790) ÷ 53.887 × 100 = **67.0% lower**.
- Floating-point operations compared with BiSeNetV2 are (6.350 − 0.623) ÷ 6.350 × 100 = **90.2% fewer**.

## Build 3 · Improved Fast-SCNN Segmentation Demonstration

[Open the demonstration](http://127.0.0.1:4386/?slide=4&build=3). This is a captured result for India_900498. Press Next once from Objective 03 to reveal it.

“On the left is the hand-labelled water mask. On the right is the prediction. White marks water, black marks background and grey marks excluded pixels. Follow the main river, then compare its narrower branches. On this tile, the water IoU was 91.54%.”

The screenshot reports 55.4 ms for inference, 259.5 ms for processing and 18.05 MB of memory used. These values describe one app run. Use Builds 1 and 2 for the experimental averages and hardware comparisons.

The image stays on screen until Next. Back returns to Objective 03.

# Slide 5 · Conclusion and Future Work

## Build 1 · Improved Fast-SCNN

[Start from the segmentation demonstration](http://127.0.0.1:4386/?slide=4&build=3). Let each animation settle before advancing.

1. **Point to the amber decoder.** “We added a branch to Fast-SCNN that uses features at one quarter of the image width and height. It corrects the original scores before the model decides which pixels are water.”
2. **Follow the three cards.** “Improved Fast-SCNN achieved the highest mean IoU among the four models on validation and Hand Test, at 80.79% and 77.29%. The decoder increased the parameter count by just 1.21%, bringing the total to 1.401 million. On our RTX 3060, the model used 17.79 MB of peak GPU tensor memory and processed 94.17 images per second.”
3. **Pause on future work.** “We want to test different learning rates and loss weights. We also want to vary optical colours and radar noise during training to see whether the model generalises better across regions. Finally, we need to evaluate the full workflow on devices with limited computing power using operational satellite data.”

### Evidence for questions

- FYP2 report, section 3.5.3 and Tables 4.1, 4.4 and 4.5. IoU measures the overlap between predicted and labelled water divided by the area covered by either. The displayed IoUs are means over three training runs. The gains over Original Fast-SCNN are 3.96 and 4.66 percentage points, respectively. DeepLabV3+ led the Bolivia Test and recorded the highest throughput.
- The decoder added 16,817 parameters, from 1,384,433 to 1,401,250. The 1.21% increase uses the original count as the denominator.
- The benchmark measured a single forward pass at a time on an NVIDIA GeForce RTX 3060 with 32-bit floating point values and one 15-channel, 256 × 256 input per batch. Peak GPU memory refers to tensor allocation. Operational processing also requires data transfer and preparation. Performance on constrained devices remains an open question.

The final view holds. An early Next completes the current reveal. Back returns to the segmentation demonstration. Space pauses or resumes, R replays the current reveal, and F toggles fullscreen.
