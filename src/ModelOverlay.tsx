import gsap from 'gsap'
import type { CSSProperties, RefObject } from 'react'
import type { RescueMotion } from './Rescue'
import { TrainingView } from './Training'
import type { Frame } from './World'
import { FulfilledObjective, animateObjective } from './FulfilledObjective'
import './models.css'

// Positions are in the same 16 × 9 projection as the feature maps in ModelLab.
type Model = {
  name: string
  highlight: string
  note: string
  color: string
  labels: [number, number, string][]
}
export const tileX=6
export const downsampleX=-3.6
const inputLabel = 'Fused satellite\ninput'
const outputLabel = 'Flood mask'
export const models: Model[] = [
  {
    name: 'Original Fast-SCNN', color: '#44ceff',
    highlight: 'Efficient downsampling and feature fusion',
    note: 'Learning to downsample reduces each dimension to one eighth. The upper skip connection carries that feature map directly to fusion, where it meets context from the global feature extractor. The classifier produces scores that are resized to the input resolution.',
    labels: [[downsampleX,-1.02,'Learning to\ndownsample'],[-tileX,-1.02,inputLabel],[-1.2,-1.02,'Global feature\nextractor'],
      [-1.2,1.49,'Skip connection'],[1.2,-1.02,'Feature fusion\nmodule'],[3.6,-1.02,'Classifier'],[tileX,-1.02,outputLabel]],
  },
  {
    name: 'BiSeNetV2', color: '#46efbd',
    highlight: 'Separate detail and semantic branches',
    note: 'One branch preserves edges and fine detail. The semantic branch looks at the wider scene to understand what each region represents. Bilateral guided aggregation lets the branches guide each other before prediction.',
    labels: [[-tileX,-1.02,inputLabel],[-2.35,1.54,'Detail branch'],[-2.35,-1.4,'Semantic branch'],
      [1.05,-1.02,'BGA layer'],[3.53,-1.02,'Classifier'],[tileX,-1.02,outputLabel]],
  },
  {
    name: 'DeepLabV3+ (MobileNetV2)', color: '#b8a0ff',
    highlight: 'Multi-scale contextual feature extraction',
    note: 'MobileNetV2 extracts features. Five parallel paths examine different amounts of the scene using a pointwise convolution, three dilated convolutions and image pooling. The projection combines all five paths. The decoder upsamples the result and fuses it with early spatial detail.',
    labels: [[-tileX,-1.14,inputLabel],[-3.53,-1.14,'MobileNetV2\nbackbone'],[0,1.79,'Low-level features'],
      [-.74,-1.46,'ASPP'],[1.38,-1.14,'Projection'],[3.52,-1.14,'Decoder'],[tileX,-1.14,outputLabel]],
  },
  {
    name: 'Improved Fast-SCNN', color: '#ffc36e',
    highlight: 'Quarter-resolution residual detail decoder',
    note: 'We keep the original prediction path. The extra decoder combines detail at one quarter of the input width and height with fused context. It produces a correction that we resize and add to the original scores before deciding which pixels are water.',
    labels: [[-tileX,-.77,inputLabel],[-4.06,1.20,'Learning to\ndownsample'],[-1.76,-.51,'Global feature\nextractor'],
      [.09,-.51,'Feature fusion\nmodule'],[2.4,1.08,'Classifier'],[4.04,.98,'Add scores'],[tileX,-.77,outputLabel],
      [-1.62,1.82,'Skip connection'],[-1.65,-1.33,'Quarter-resolution detail'],[2.4,-1.60,'Residual detail decoder']],
  },
]

const accent = (color: string) => ({'--accent': color} as CSSProperties)
export function ModelCloseup({step,title}:{step:number;title:string}){
  const model=models[step]
  return <div key={step} className="model-solo" style={accent(model.color)}>
      <p className="models-heading"><b>0{step+1} / 04</b>{title}</p>
      <h1>{model.name}</h1>
      <div className="network-labels">
        {model.labels.map(([x,y,text])=><span key={text} style={{left:(50+x*6.25)+'%',top:(50+(.12-y)*100/9)+'%'}}>{text}</span>)}
      </div>
      <p className="model-highlight">{step===1?'Bilateral guided aggregation (BGA) combines detail and context':step===2?'Atrous spatial pyramid pooling (ASPP) captures multiple scales':model.highlight}</p>
    </div>
}

// Steps 0–3 select the model, models.length is the four-platform view.
export const objectiveStep = -1
export const modelObjective = {
  title: 'Objective 01 fulfilled',
  note: 'We developed four lightweight models for mapping floods from satellite images. We improved Fast-SCNN with a decoder that recovers fine detail. Press Next to show all four models.',
}

export function ModelOverlay({ overlayRef, step, title }: {
  overlayRef: RefObject<HTMLElement | null>; step: number; title: string
}) {
  if (step === objectiveStep) return <section ref={overlayRef} aria-live="polite">
    <FulfilledObjective/>
    <div className="model-entry" aria-hidden="true"><TrainingView step={3}/><div className="lens"/></div>
  </section>
  const model = models[step]
  return <section ref={overlayRef}>
    <section className="models-copy" aria-live="polite">
    {model ? <ModelCloseup key={step} step={step} title={title}/> : <>
      <h1 className="comparison-heading">{title}</h1>
      <div className="model-row">{models.map((item,i)=>
        <article key={item.name} style={accent(item.color)}>
          <b>0{i+1}</b>
          <h2>{item.name}</h2>
          <p>{item.highlight}</p>
        </article>)}</div>
    </>}
    </section>
    {!model && <FulfilledObjective outgoing/>}
  </section>
}

export const platformX = (i:number) => (i - (models.length-1)/2) * 3.92

// At this distance the selected diagram fills the same projection as its labels.
export const closeModel = (i:number,distance:number) => ({x:platformX(i),targetX:platformX(i),
  y:.62+.12*.316,targetY:.62+.12*.316,z:distance*.316})

// Match the input and output centres of the expanded network to Build 6.
const detailScale = tileX / 6.06
const detailFrameScale = .316 * detailScale
const detailOrigin:[number,number,number] = [platformX(0),.62-.66*detailFrameScale,0]

// Keep the contribution diagram centred on the final close-up camera.
const stackX=detailOrigin[0] + downsampleX*.316
export const downsamplingView={x:stackX+.024,y:.600,z:.805}

export function returnToOriginal(tl:gsap.core.Timeline,root:HTMLElement,motion:RescueMotion,
  pose:Frame,wide:Frame,setPhase:(phase:string)=>void) {
  const find=gsap.utils.selector(root)
  const [x,y]=detailOrigin
  const z=wide.z*detailFrameScale
  const {x:focusX,y:focusY,z:focusZ}=downsamplingView
  // A linear camera path projects nonlinearly. Apply the same projected
  // progress to the label so it stays below the blue stack throughout.
  const travel = (t:number) => (1-Math.cos(Math.PI*t))/2
  const projected = (t:number) => {
    const u=travel(t)
    return u*focusZ / (z+(focusZ-z)*u)
  }
  const focusLabel=find('.stage-focus span')
  const push=3.55
  const dissolve=push+1.35+.2
  const explain=dissolve+.32
  // Run the wide-to-solo layout in reverse so both middle models reappear.
  Object.assign(motion,{modelFrom:models.length, modelStep:models.length-1, modelMix:1, modelFade:0})
  tl.to(pose,{...wide,duration:1.2,ease:'sine.inOut'},0)
    .to(motion,{modelMix:0,duration:1.2,ease:'sine.inOut'},0)
    .fromTo(find('.outgoing-model'),{autoAlpha:1},{autoAlpha:0,duration:.24},0)
    .fromTo(find('.return-lineup'),{autoAlpha:0,y:8},{autoAlpha:1,y:0,duration:.34},.88)
    .call(setPhase,['model-lineup'],1.2)
    .set(motion,{modelStep:0},1.2)
    .to(find('.return-lineup'),{autoAlpha:0,duration:.26},1.56)
    .call(setPhase,['original-zoom'],1.6)
    .to(pose,{x,targetX:x,duration:1.31,ease:'sine.inOut'},1.6)
    .to(pose,{y,targetY:y,z,duration:1.4,ease:'sine.inOut'},1.6)
    .to(motion,{modelMix:1,duration:1.28,ease:'sine.inOut'},1.6)
    .fromTo(find('.contribution-heading h1'),{autoAlpha:0,y:12},{autoAlpha:1,y:0,duration:.48},2.42)
    .call(setPhase,['original-architecture'],3)
    .fromTo(focusLabel,{autoAlpha:0},{autoAlpha:1,duration:.32},2.96)
    .call(setPhase,['downsampling-focus'],push)
    .to(find('.contribution-heading h1'),{autoAlpha:0,duration:.46},push)
    .to(pose,{x:focusX,targetX:focusX,y:focusY,targetY:focusY,z:focusZ,duration:1.35,ease:travel},push)
    .fromTo(focusLabel,{left:(50+(stackX-x)*6.25/detailFrameScale)+'%',top:'57%',scale:1},
      {left:'50%',top:'84%',scale:1.54,duration:1.35,ease:projected},push)
    // Hold the camera here. Crossfade directly into the layer diagram.
    .call(setPhase,['contribution-fade'],dissolve)
    .to(focusLabel,{autoAlpha:0,duration:.22},dissolve)
    .to(motion,{modelFade:1,duration:.4,ease:'sine.inOut'},dissolve)
    .to(motion,{contribution:0,duration:.32,ease:'sine.inOut'},dissolve)
    .to(find('.contribution-heading h1'),{autoAlpha:1,duration:.38},dissolve)
    .fromTo(find('.contribution-heading p'),{autoAlpha:0,y:8},{autoAlpha:1,y:0,duration:.4},dissolve)
    .addLabel('explanation',explain)
    .call(setPhase,['downsampling'],'explanation')
    .set(find('.return-copy'),{display:'none'},dissolve+.4)
}

export function enterModelObjective(tl:gsap.core.Timeline, root:HTMLElement, zoom:boolean, reveal:()=>void) {
  const find=gsap.utils.selector(root)
  const start=zoom ? 1.45 : 0
  animateObjective(tl,root,start)
  if (!zoom) return
  gsap.set(find('.model-entry'),{display:'block'})
  // Centre Model Development before revealing Objective 01.
  tl.to(find('.train-path li:not(:last-child),.train-info,.training-view h1,.training-view h2'),
      {autoAlpha:0,duration:.48,ease:'sine.inOut'},.04)
    .fromTo(find('.training-view'),{scale:1,transformOrigin:'27.25% 83.58%',xPercent:0,yPercent:0},
      {xPercent:22.75,yPercent:-33.58,duration:.93,ease:'power2.inOut'},0)
    .to(find('.training-view'),{scale:3.6,duration:1.35,ease:'power2.in'},0)
    .fromTo(find('.lens'),{autoAlpha:0},{autoAlpha:1,duration:.49,ease:'power2.in'},.86)
    .call(reveal,[],1.36)
    .set(find('.training-view'),{display:'none'},1.36)
    .to(find('.lens'),{autoAlpha:0,duration:.58,ease:'sine.inOut'},1.4)
    .set(find('.model-entry'),{display:'none'},2)
}

export function animateModels(tl: gsap.core.Timeline, root: HTMLElement, motion: RescueMotion,
  pose:Frame, distance:number, previous: number, step: number, instant: boolean) {
  const overview=step===models.length
  const start=overview ? .9 : 0
  const select = gsap.utils.selector(root)
  const headings = select('.models-heading, .models-copy h1')
  const descriptions = select('.network-labels, .model-highlight, article')
  Object.assign(motion, {modelFrom: previous, modelStep: step, modelMix: instant ? 1 : 0, reduced: instant})
  const close = (i:number) => closeModel(i,distance)
  if (instant) {
    if(overview) gsap.set(select('.model-objective'),{display:'none'})
    else Object.assign(pose,close(step))
    gsap.set([...headings,...descriptions],{clearProps:'opacity,visibility,transform'})
    tl.to({},{duration:.1})
    return
  }
  const pan = previous >= 0 && previous < models.length
  const duration=overview ? 1.1 : pan ? 1.85 : 1.6
  if (overview) {
    // The highlighted line is centred on the camera axis. Let the text
    // fill the frame, then keep moving forward into the four platforms.
    tl.to(select('.objective-status, .model-objective span'),{autoAlpha:0,duration:.36},0)
      .to(select('.model-objective strong'),{scale:9,duration:1.26,ease:'power3.in'},0)
      .to(select('.model-objective'),{autoAlpha:0,duration:.60,ease:'sine.inOut'},.76)
      .set(select('.model-objective'),{display:'none'},1.36)
    tl.fromTo(pose,{z:distance*1.28},{z:distance,duration,ease:'power2.out',immediateRender:false},start)
  } else {
    const end=close(step)
    if(pan){
      Object.assign(pose,close(previous))
      // Pull back to see both neighbours before approaching the new model.
      tl.to(pose,{z:distance*.62,duration:duration/2,ease:'sine.inOut'},0)
        .to(pose,{z:end.z,duration:duration/2,ease:'sine.inOut'},duration/2)
        .to(pose,{x:end.x,targetX:end.targetX,duration:duration*.76,ease:'sine.inOut'},duration*.12)
    } else tl.to(pose,{...end,duration,ease:'sine.inOut'},0)
  }
  tl.to(motion,{modelMix:1,duration,ease:'sine.inOut'},start)
    .fromTo(headings,{autoAlpha:0,y:12},{autoAlpha:1,y:0,duration:.52,stagger:.07},start+(overview ? .31:duration*.58))
    .fromTo(descriptions,{autoAlpha:0,y:10},{autoAlpha:1,y:0,duration:.4,stagger:.07},start+(overview ? .78:duration-.1))
}
