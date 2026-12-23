import type { RefObject } from 'react'
import gsap from 'gsap'
import { asset } from './Globe'
import { FusionOverlay } from './FusionOverlay'
import type { RescueMotion } from './Rescue'
import type { Frame } from './World'
import data from './training.json'
import './training.css'

const {bands,histogram,mean,sd,counts,curve}=data
const file=(name:string)=>asset('training/'+name)
const fmt=(n:number)=>n.toLocaleString('en-US')
const peak=Math.max(...curve)
const best=curve.indexOf(peak)
const stages=['Sentinel-1 + Sentinel-2','Data preprocessing','Data augmentation','Weakly labelled pretraining','Hand-labelled fine-tuning','Model Development']
const splits=['Weakly labelled training','Hand-labelled training','Validation','Hand Test']
const transforms=['256 × 256 crop','Horizontal flip','Vertical flip','90° rotation']
export const trainingStops=[
  {phase:'standardisation',title:'Per-band standardisation',note:'Let’s look inside the fused input. We switch from the test example to a training tile. The report describes standardising each optical band using its own training mean and standard deviation. The near-infrared histogram keeps its shape as the scale changes.'},
  {phase:'augmentation',title:'Data augmentation',note:'During training, we crop a 256 by 256 patch and apply random flips and quarter turns. The same operation moves every image channel and the ground truth mask together. Cyan marks water. Grey marks pixels excluded from scoring.'},
  {phase:'splits',title:'Dataset splits',note:'The sets are fixed before training. We use 4,160 weakly labelled samples for pretraining and 252 hand-labelled samples for fine-tuning. The 89 validation samples guide checkpoint selection. The 90 Hand Test samples remain separate.'},
  {phase:'training',title:'Two-stage training and evaluation',note:'We train for 20 epochs with weak labels, then fine-tune for 30 with hand labels. We repeat this with seeds 42, 123 and 2026. In the illustrated Improved Fast-SCNN run, seed 42 achieved its highest validation IoU at epoch 26. We keep that checkpoint and finish all 30 epochs. The independent Bolivia Test uses 15 additional samples.'},
]

const maxBin=Math.max(...histogram)
const zX=(v:number)=>60+((v-mean)/sd+3)*720/7
function Histogram(){
  return <div className="band-chart">
    <h3>Band 08 <span>Near infrared</span></h3>
    <svg viewBox="0 0 830 296" role="img" aria-label="Distribution of valid near-infrared pixel values before and after standardisation">
      <defs><linearGradient id="prep-hist" x2="0" y2="1"><stop stopColor="#75fff0"/><stop offset="1" stopColor="#139fc6"/></linearGradient></defs>
      {[0,1,2,3].map(i=><path key={i} d={'M60 '+(220-i*55)+'h720'} stroke="#40627b" opacity=".55"/>)}
      <text x="60" y="32">Pixel count</text>
      <g className="hist-bars" fill="url(#prep-hist)">
        {histogram.map((n,i)=>{
          const h=n*158/maxBin
          return <rect key={i} x={zX(i*75)} width="6.85" height={h} y={220-h}/>
        })}
      </g>
      <g className="hist-raw" visibility="hidden">
        {[0,1,2,3,4,5,6].map(i=><text key={i} textAnchor="middle" x={60+120*i} y="248">{fmt(i*1000)}</text>)}
        <text x="420" y="287" textAnchor="middle">Raw pixel value</text>
      </g>
      <g className="hist-score">
        <path d={'M'+zX(mean)+' 44V220'} stroke="#ffce80" strokeDasharray="6 5" strokeWidth="2.5"/>
        <text x={zX(mean)} y="32" textAnchor="middle" style={{fill:'#ffce80'}}>Training mean</text>
        {[-3,-2,-1,0,1,2,3,4].map(i=><text key={i} textAnchor="middle" x={60+(i+3)*720/7} y="248">{i}</text>)}
        <text x="420" y="287" textAnchor="middle">Standardised pixel value (z-score)</text>
      </g>
    </svg>
  </div>
}

function Standardisation(){
  return <>
    <div className="raw-pair">
      {['Sentinel-1','Sentinel-2'].map((name,i)=><figure key={name}>
        <figcaption>{name}</figcaption>
        <img src={file(i?'optical.webp':'radar.webp')} alt={name+' training tile'}/>
        <span>{i?'Optical · RGB':'Radar · VV'}</span>
      </figure>)}
      <p>India · Training tile 285297</p>
    </div>
    <div className="optical-bands">
      <h3>13 Sentinel-2 bands</h3>
      <div className="band-list">
        {bands.map(b=><div key={b} className={b==='08'?'chosen-band':''}>
          <img src={file('b'+b+'.webp')} alt=""/><span>{b}</span><i/>
        </div>)}
      </div>
      <Histogram/>
    </div>
    <p className="prep-equation"><b>z</b> = (pixel value − training mean) ÷ training standard deviation</p>
  </>
}

function Augmentation(){
  return <>
    <div className="aug-row">
      <figure className="source-tile"><figcaption>Training tile</figcaption>
        <div><img src={file('optical.webp')} alt="Full 512 by 512 training tile"/><i/></div>
      </figure>
      <svg viewBox="0 0 100 52" aria-hidden="true"><path d="M4 26H92 M70 6L92 26L70 46" stroke="currentColor" fill="none" strokeWidth="3"/></svg>
      {['Sentinel-2','Ground truth'].map((title,i)=><figure key={title} className="aug-target">
        <figcaption>{title}</figcaption>
        <div><div className="paired-patch"><img src={file(i?'truth.png':'optical.webp')} alt={title+' crop'}/></div></div>
      </figure>)}
    </div>
    <div className="aug-key"><i/>Water<i/>Unlabelled</div>
    <ol className="aug-ops">{transforms.map(label=><li key={label}>{label}</li>)}</ol>
  </>
}

function SplitView(){
  return <div className="split-view">
    <div className="split-groups"><span>Training</span><span>Validation and testing</span></div>
    <div className="split-stacks">
      {splits.map((label,i)=><figure key={label}>
        <div>{[2,1,0].map(j=><img key={j} src={file('split'+i+'-'+j+'.webp')} alt=""/>)}</div>
        <figcaption>{label}</figcaption>
        <strong>{fmt(counts[i])}</strong>
      </figure>)}
    </div>
    <p>Sen1Floods11 · Samples per split</p>
  </div>
}

const px=(i:number)=>62+i*694/29
const py=(v:number)=>218-(v-60)*7.25
function Pipeline(){
  return <>
    <ol className="train-path">
      {stages.map((stage,i)=><li key={stage}>
        {i===3||i===4?<b>Stage {i-2}</b>:null}
        {stage}
        {i===3||i===4?<strong><span>{i===3?20:30}</span> epochs</strong>:null}
      </li>)}
    </ol>
    <div className="train-info">
      <p className="seed-line">Three independent seeds <b>42</b><b>123</b><b>2026</b></p>
      <div className="training-curve">
        <h3>Validation IoU <span>Improved Fast-SCNN · Seed 42</span></h3>
        <svg viewBox="0 0 790 286" aria-label="Validation water IoU during 30 epochs of fine-tuning" role="img">
          {[60,70,80].map(v=><g key={v}><path d={'M62 '+py(v)+'H756'} stroke="#395c74" strokeDasharray="5 6"/><text x="0" y={py(v)+7}>{v}%</text></g>)}
          <defs><clipPath id="epoch-range"><rect className="epoch-window" x="60" y="0" width="700" height="225"/></clipPath></defs>
          <polyline clipPath="url(#epoch-range)" className="iou-line" points={curve.map((v,i)=>px(i)+','+py(v)).join(' ')} fill="none" stroke="#56f3e6" strokeWidth="4" strokeLinejoin="round"/>
          {[1,5,10,15,20,25,30].map(i=><text key={i} textAnchor="middle" x={px(i-1)} y="246">{i}</text>)}
          <text textAnchor="middle" x="410" y="281">Fine-tuning epoch</text>
          <g className="train-best">
            <path d={'M'+px(best)+' '+py(peak)+'V218'} stroke="#ffc679" strokeWidth="2" strokeDasharray="5 4"/>
            <circle cx={px(best)} cy={py(peak)} r="8" fill="#ffcb7b"/>
            <text textAnchor="end" x={px(best)+12} y="37" style={{fill:'#ffcd82',fontSize:26,fontWeight:600}}>Best at epoch {best+1} · {peak.toFixed(2)}%</text>
          </g>
        </svg>
        <p className="best-note">Keep the checkpoint with the highest validation IoU.</p>
      </div>
      <div className="test-line"><span>Hand Test <b>{counts[3]}</b></span><span>Independent Bolivia Test <b>{counts[4]}</b></span></div>
    </div>
  </>
}

const views=[Standardisation,Augmentation,SplitView,Pipeline]
export function TrainingView({step}:{step:number}){
  const View=views[step]
  return <div className={'training-view prep-'+step}>
    <h1>Data Preprocessing and Training Strategy</h1>
    <h2>{trainingStops[step].title}</h2>
    <View/>
  </div>
}

export function Training({step,overlayRef}:{step:number;overlayRef:RefObject<HTMLElement|null>}){
  return <section ref={overlayRef} className="training-scene">
    <TrainingView step={step}/>
    {step===0?<div className="model-entry" aria-hidden="true"><FusionOverlay/><div className="lens"/></div>
      :<div className="prep-previous" aria-hidden="true"><TrainingView step={step-1}/></div>}
  </section>
}

export function animateTraining(tl:gsap.core.Timeline,root:HTMLElement,step:number,zoom:boolean,
  motion:RescueMotion,pose:Frame,show:()=>void){
  const view=root.querySelector<HTMLElement>('.training-view')!
  const q=gsap.utils.selector(view)
  let start=0
  if(zoom){
    const origin=root.querySelector<HTMLElement>('.model-entry')!
    motion.fusion=10
    gsap.set(origin,{display:'block'})
    tl.fromTo(origin.querySelector('.fusion-copy'),{autoAlpha:1,scale:1},{autoAlpha:0,scale:1.09,duration:.57},0)
      .to(pose,{y:1.16,targetY:1.16,duration:1.12,ease:'sine.inOut'},0)
      .to(pose,{z:.32,duration:1.62,ease:'power1.in'},0)
      .to(motion,{fusion:11,duration:1.62,ease:'none'},0)
      .fromTo(origin.querySelector('.lens'),{autoAlpha:0},{autoAlpha:1,duration:.42,ease:'power2.in'},1.2)
      .call(show,[],1.62)
      .set(view,{visibility:'visible'},1.62)
      .to(origin,{autoAlpha:0,duration:.58},1.65)
      .set(origin,{display:'none'},2.24)
    gsap.set(view,{visibility:'hidden'})
    start=1.86
  } else if(step>0){
    const previous=root.querySelector('.prep-previous')!
    tl.to(previous,{autoAlpha:0,duration:.54,ease:'sine.inOut'},0)
      .set(previous,{display:'none'},.56)
    start=.32
  }
  function reveal(selector:string,at:number,stagger=0){
    tl.fromTo(q(selector),{autoAlpha:0,y:16},{autoAlpha:1,y:0,duration:.48,stagger,ease:'power2.out'},start+at)
  }
  function count(node:HTMLElement,value:number,at:number,duration:number){
    const n={v:0}
    node.textContent='0'
    tl.to(n,{v:value,duration,ease:'none',onUpdate:()=>{node.textContent=fmt(Math.round(n.v))}},start+at)
  }
  reveal('h2',0)
  if(step===0){
    reveal('h1',0)
    reveal('.raw-pair figure',.26,.24)
    reveal('.raw-pair p',.76)
    reveal('.optical-bands > h3',1)
    tl.fromTo(q('.band-list div'),{autoAlpha:0,xPercent:-120,rotationY:70},{autoAlpha:1,xPercent:0,rotationY:0,stagger:.062,duration:.44},start+1.1)
    reveal('.band-chart',2)
    reveal('.prep-equation',2.4)
    tl.fromTo(q('.band-list i'),{scaleY:0},{scaleY:1,stagger:.108,duration:.65,ease:'sine.inOut'},start+2.95)
      .fromTo(q('.hist-raw'),{autoAlpha:1},{autoAlpha:0,duration:.34},start+3.25)
      .fromTo(q('.hist-score'),{autoAlpha:0},{autoAlpha:1,duration:.6},start+4.18)
    // Same 80 bins and counts. Only the horizontal coordinates change.
    tl.fromTo(q('.hist-bars rect'),{attr:{x:(i:number)=>60+i*9,width:8.35}},
      {attr:{x:(i:number)=>zX(i*75),width:6.85},duration:1.28,ease:'sine.inOut'},start+3.36)
  }else if(step===1){
    reveal('.source-tile',.05)
    reveal('.aug-row svg,.aug-target,.aug-key',.42,.1)
    const patch=q('.paired-patch img')
    const operations=q('.aug-ops li')
    const actions=[{scale:2,xPercent:-50,yPercent:50},{rotationY:180},{rotationX:180},{rotation:90}]
    actions.forEach((act,i)=>{
      const at=start+1.06+i*1.05
      tl.fromTo(operations[i],{autoAlpha:0,y:10},{autoAlpha:1,y:0,duration:.36},at)
        .to(i===0?patch:q('.paired-patch'),{...act,ease:'power2.inOut',duration:.84},at)
    })
    tl.fromTo(q('.source-tile i'),{opacity:0,scale:2},{opacity:1,scale:1,duration:.74},start+1.06)
  }else if(step===2){
    reveal('.split-groups,.split-view p',.08)
    q('.split-stacks figure').forEach((figure:HTMLElement,i:number)=>{
      const at=.28+i*.64
      tl.fromTo(figure.querySelectorAll('img'),{autoAlpha:0,xPercent:((1.5-i)*96),yPercent:-14,scale:.68},
        {autoAlpha:1,xPercent:0,yPercent:0,scale:1,stagger:.095,duration:.6,ease:'power2.out'},start+at)
      tl.fromTo(figure.querySelectorAll('figcaption,strong'),{autoAlpha:0},{autoAlpha:1,duration:.4},start+at+.29)
      count(figure.querySelector('strong')!,counts[i],at+.36,1.02)
    })
  }else{
    const steps=q('.train-path li')
    steps.forEach((node:HTMLElement,i:number)=>{
      const t=[.02,.36,.70,1.16,2.62,5.65][i]
      tl.fromTo(node,{autoAlpha:0,y:-12},{autoAlpha:1,y:0,duration:.43},start+t)
      if(i===3||i===4)count(node.querySelector('span')!,i===3?20:30,t+.22,i===3?1.14:2.64)
    })
    reveal('.seed-line',1.32)
    reveal('.training-curve',2.5)
    tl.fromTo(q('.epoch-window'),{attr:{width:0}},{attr:{width:700},duration:2.56,ease:'none'},start+2.92)
    tl.fromTo(q('.train-best'),{autoAlpha:0},{autoAlpha:1,duration:.26},start+5.15)
    reveal('.best-note',5.3)
    reveal('.test-line',5.84)
  }
}
