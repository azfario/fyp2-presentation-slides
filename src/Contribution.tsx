import gsap from 'gsap'
import type { RefObject } from 'react'
import { asset } from './Globe'
import { ModelCloseup, models, returnToOriginal } from './ModelOverlay'
import { columns } from './ContributionLab'
import type { RescueMotion } from './Rescue'
import type { Frame } from './World'
import './contribution.css'

export const contributionStops=[
  {phase:'downsampling',title:'Original Fast-SCNN',note:'Follow the same 256 × 256 patch as the model reduces its width and height. Each step makes processing cheaper, but a narrow water channel can become hard to distinguish. The two insets illustrate resolution loss using the hand label.'},
  {phase:'decoder',title:'Proposed Improvement',note:'Our decoder combines early 64 × 64 detail with wider context from feature fusion. It learns a correction, resizes it and adds it to the original scores before classifying water. The existing prediction path stays in place.'},
  {phase:'predictions',title:'Water segmentation',note:'This is India_900498, a single held-out scene. Follow the channel in the ground truth on the left. Original Fast-SCNN in the middle leaves gaps. Improved Fast-SCNN on the right traces more of it but predicts a wider channel in places. Water IoU across the full tile was 86.20% and 90.84% respectively. These are example scores, not averages for the test set.'},
  {phase:'parameters',title:'Architectural cost',note:'The decoder adds 16,817 parameters, a 1.21% increase over Original Fast-SCNN. This percentage measures parameter count only. Computation, inference time and peak memory have their own measurements.'},
]
const original=1384433, improved=1401250, extra=improved-original
export const parameterIncrease=(100*extra/original).toFixed(2)
const format=new Intl.NumberFormat('en-US')
const file=(name:string)=>asset('contribution/'+name+'.png')
const sizes=['256 × 256','128 × 128','64 × 64','32 × 32','32 × 32','256 × 256']
const layers=['Input patch','Half scale','Quarter scale','Eighth scale','Feature fusion','Prediction']

function Architecture({decoder}:{decoder:boolean}){
  return <>
    <div className="layer-names">
      {columns.map((x,i)=><div key={i} style={{left:x/16+'%'}}>
        {layers[i]}<span>{sizes[i]}</span>
      </div>)}
    </div>
    {decoder ? <div className="decoder-diagram">
      <p className="detail-note"><b>Quarter-resolution<br/>residual detail decoder</b>
        Early detail and wider context help recover fine water boundaries.</p>
      <span className="detail-signal">Early detail</span>
      <span className="context-signal">Context</span>
      <span className="decoder-node">Detail decoder</span>
      <span className="add-note">Add correction</span>
    </div> : <div className="loss-example">
      <div><b>Downsampling</b>
        <p>Smaller feature maps reduce computation but can obscure narrow channels and irregular water boundaries.</p>
      </div>
      <figure><img src={file('fine')} alt="Hand-labelled narrow water channel"/><figcaption>Full detail</figcaption></figure>
      <span aria-hidden="true">→</span>
      <figure><img src={file('coarse')} alt="Same label averaged over 8 by 8 blocks"/><figcaption>⅛ scale</figcaption></figure>
      <small>Illustration using the hand label</small>
    </div>}
  </>
}

const comparisonMasks = [
  {source:'reference', label:'Ground Truth', alt:'Reference water boundary'},
  {source:'P1', label:'Original Fast-SCNN', alt:'Gaps in the predicted channel'},
  {source:'P2', label:'Improved Fast-SCNN', alt:'A more continuous predicted channel'},
]

function Predictions(){
  return <div className="prediction-plate">
    <div className="mask-row">
      {comparisonMasks.map(({source,label,alt})=><figure key={source} data-source={source}>
        <figcaption>{label}</figcaption>
        <div className="mask-window">
          <img className="mask-image" src={file(source)} alt={alt}/>
          <div className="crop-marker"/>
        </div>
      </figure>)}
    </div>
    <p className="example-result">Improved Fast-SCNN traces more of the narrow channel in this image.</p>
    <p className="example-source">Sen1Floods11 &nbsp;·&nbsp; India_900498 &nbsp;·&nbsp; Hand test &nbsp;·&nbsp; Seed 42</p>
  </div>
}

function ParameterCount(){
  return <div className="parameter-layout">
    <p className="cost-intro">The decoder adds one branch to the original network.</p>
    <dl>
      <div><dt>Original parameters</dt><dd>{format.format(original)}</dd></div>
      <div><dt>Improved parameters</dt><dd className="total">{format.format(improved)}</dd></div>
      <div><dt>Additional parameters</dt><dd className="delta">+{format.format(extra)}</dd></div>
    </dl>
    <div className="cost-gauge">
      <svg viewBox="0 0 500 500" aria-hidden="true">
        <circle cx="250" cy="250" r="224" stroke="#5496b9" strokeWidth="12" strokeDasharray="1.6 7.197"/>
        <circle cx="250" cy="250" r="209" stroke="#285269" strokeWidth="2"/>
        <circle className="orbit-stroke" cx="250" cy="250" r="209" pathLength="100" stroke="#63eaff" strokeWidth="3" strokeDasharray="18 32" />
        <circle cx="250" cy="250" r="195" stroke="#458baa" strokeWidth="1" opacity=".48"/>
      </svg>
      <div><strong>{parameterIncrease}%</strong><span>Parameter increase</span></div>
    </div>
  </div>
}

export function Contribution({overlayRef,step,rewind}:{overlayRef?:RefObject<HTMLElement|null>;step:number;rewind?:boolean}){
  return <section ref={overlayRef} className="contribution" aria-live="polite">
    {rewind && <div className="return-copy" aria-hidden="true">
      <div className="outgoing-model models-copy">
        <ModelCloseup step={models.length-1} title="The Four Lightweight Deep Learning Models"/>
      </div>
      <div className="return-lineup">
        {models.map(model=><span key={model.name} style={{color:model.color}}>{model.name}</span>)}
      </div>
      <div className="stage-focus">
        <span>{models[0].labels[0][2]}</span>
      </div>
    </div>}
    <div className="contribution-heading">
      <p>Research contribution <i/> Improved Fast-SCNN</p>
      <h1>{contributionStops[step].title}</h1>
    </div>
    {step<2?<Architecture decoder={step===1}/>:step===2?<Predictions/>:<ParameterCount/>}
  </section>
}

export function animateContribution(tl:gsap.core.Timeline,root:HTMLElement,motion:RescueMotion,pose:Frame,step:number,
  rewind?:{wide:Frame;setPhase:(phase:string)=>void}){
  if(rewind){
    returnToOriginal(tl,root,motion,pose,rewind.wide,rewind.setPhase)
    const explanation=gsap.timeline()
    describeContribution(explanation,root,motion,pose,step,true)
    tl.add(explanation,'explanation')
  }else describeContribution(tl,root,motion,pose,step,false)
}

function describeContribution(tl:gsap.core.Timeline,root:HTMLElement,motion:RescueMotion,pose:Frame,step:number,arriving:boolean){
  const select=gsap.utils.selector(root)
  function reveal(selector:string,time:number,stagger=0){
    tl.fromTo(select(selector),{autoAlpha:0,y:12},{autoAlpha:1,y:0,duration:.5,stagger,ease:'power2.out'},time)
  }
  if(!arriving)reveal('.contribution-heading',0)
  motion.contribution=arriving ? -.22 : step===0?0:5.4
  if(step===0){
    if(!arriving)tl.fromTo(pose,{z:pose.z*1.44},{z:pose.z,duration:1.14,ease:'power2.out'},0)
    tl.to(motion,{contribution:5.4,duration:5.4,ease:'none'},0)
    reveal('.layer-names > div',.6,.69)
    reveal('.loss-example > div',3.3)
    reveal('.loss-example figure, .loss-example > span',3.75,.43)
    reveal('.loss-example small',4.9)
  }else if(step===1){
    tl.to(motion,{contribution:10.4,duration:5,ease:'none'},0)
    reveal('.detail-note',.28)
    reveal('.detail-signal',.77)
    reveal('.context-signal',1.11)
    reveal('.decoder-node',1.72)
    reveal('.add-note',3.23)
    tl.fromTo(select('.layer-names > div:last-child'),{opacity:.65},{opacity:1,duration:.4},4.32)
  }else if(step===2){
    reveal('.mask-row figure',.25,.16)
    tl.fromTo(select('.crop-marker'),{autoAlpha:0},{autoAlpha:1,duration:.34},1.45)
      .to(select('.crop-marker'),{autoAlpha:0,duration:.3},2.43)
      // Place the same 128 px window (40,48) from every 512 px image in view.
      .fromTo(select('.mask-image'),{scale:1,xPercent:0,yPercent:0},{
        scale:4,xPercent:-31.25,yPercent:-37.5,transformOrigin:'0% 0%',duration:2.22,ease:'power2.inOut'
      },2.55)
    reveal('.example-source',.6)
    reveal('.example-result',4.52)
  }else{
    const value={delta:0}
    const [total,delta,percent]=['.total','.delta','.cost-gauge strong'].map(s=>root.querySelector(s)!)
    const render=()=>{
      total.textContent=format.format(original+Math.round(value.delta))
      delta.textContent='+'+format.format(Math.round(value.delta))
      percent.textContent=(100*value.delta/original).toFixed(2)+'%'
    }
    render()
    reveal('.cost-intro',.22)
    reveal('.parameter-layout dl > div',.36,.22)
    tl.fromTo(select('.cost-gauge'),{autoAlpha:0,scale:.78},{autoAlpha:1,scale:1,duration:.85,ease:'power2.out'},.3)
      .fromTo(select('.orbit-stroke'),{rotation:-150,transformOrigin:'50% 50%',smoothOrigin:false},{rotation:-32,duration:2.85,ease:'sine.inOut'},.27)
      .to(value,{delta:extra,duration:2.35,ease:'power2.inOut',onUpdate:render},.82)
  }
}
