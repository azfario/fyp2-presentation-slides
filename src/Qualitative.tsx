import { useLayoutEffect, useRef, type RefObject } from 'react'
import type gsap from 'gsap'
import { asset } from './Globe'
import { models } from './ModelOverlay'
import { Tradeoff, tradeoffStops } from './Tradeoff'
import comparison from './bolivia.json'
import './qualitative.css'

const {scenes,zooms} = comparison
const columns = ['Sentinel-2', 'Ground Truth', ...models.map(m=>m.name.split(' (')[0])]
const keys = ['Correctly detected water','Missed water','Incorrectly predicted water']
const colours = ['#28e88a','#ff3659','#ff9b19']
const source = new Image()
source.src = asset('bolivia/figure-4-4.png')

export const qualitativeStops = [
  {phase:'bolivia-rgb',title:'Sentinel-2 images',
    note:'These are two Bolivia Test scenes from Figure 4.4. Follow the narrow winding river in Bolivia 11. Bolivia 1 is much darker, so the display brightens its RGB image to help us see the shoreline. The models used all 15 channels.'},
  {phase:'bolivia-truth',title:'Ground truth water masks',
    note:'Compare each Sentinel-2 scene with its reference mask. White marks labelled water, black marks land and grey marks areas without a valid label. Both close-ups have complete ground truth.'},
  {phase:'bolivia-models',title:'Four model predictions',
    note:'Read each row from left to right. Original Fast-SCNN, BiSeNetV2, DeepLabV3+ with MobileNetV2 and Improved Fast-SCNN are the saved seed 42 predictions from Figure 4.4. These two examples illustrate particular errors. The test scores cover the full split.'},
  {phase:'narrow-channel',title:'Narrow river channel',
    finding:'Improved Fast-SCNN follows more of the channel than Original Fast-SCNN, but gaps remain.',
    note:'Green outlines mark overlap, red shows missed water and orange shows water predicted on land. In this crop, Improved Fast-SCNN detects 552 of the 800 labelled water pixels, compared with 142 for the original. It also extends beyond the river in places.'},
  {phase:'shoreline',title:'Irregular shoreline',
    finding:'BiSeNetV2 extends beyond the shoreline. Original Fast-SCNN misses part of the water.',
    note:'Focus on the irregular edge. In this crop BiSeNetV2 predicts water on 436 land pixels. Original Fast-SCNN misses 904 labelled water pixels, compared with 478 for Improved Fast-SCNN. These counts refer to the crop alone.'},
]

const colour = (col:number) => models[col-2]?.color ?? '#eff9ff'
const cqw = (v:number) => v+'cqw'
const coords = (left:number, top:number, width:number) => ({left:cqw(left),top:cqw(top),width:cqw(width)})
// Units are percentages of the slide width, including the vertical offsets.
// Move the same panels between layouts so every crop follows the same path.
function frame(step:number, scene:number, col:number) {
  if(step===0) return coords(16.5+scene*35,12.4,32)
  if(step===1) return coords(4.6+scene*46.7+col*22.35,16.9,21.75)
  if(step===2) return coords(10.4+col*14.45,13.95+scene*14.77,13.65)
  return coords(4.1+col*15.45,18.05,14.55)
}
function visible(step:number,s:number,c:number) {
  if(step<0)return false
  if(step<2)return c<=step
  return step===2 || zooms[step-3].scene===s
}

function Panel({scene,col}:{scene:number;col:number}){
  const ref = useRef<HTMLCanvasElement>(null)
  const sample=scenes[scene]
  useLayoutEffect(()=>{
    const draw=()=>{
      // Each original panel is a 2x nearest-neighbour copy of 256 x 256 pixels.
      ref.current?.getContext('2d')?.drawImage(source,sample.sourceX,128+524*col,512,512,0,0,512,512)
    }
    if(source.naturalWidth)draw()
    else source.addEventListener('load',draw)
    return ()=>source.removeEventListener('load',draw)
  },[sample,col])
  return <div className="q-image">
    <canvas width="512" height="512" ref={ref} className={col?'binary':scene===1?'brightened':''}
      role="img" aria-label={'Bolivia '+sample.number+' · '+columns[col]}/>
    {col===1 && sample.ignored && <svg viewBox="0 0 256 256" aria-hidden="true">
      <path d={sample.ignored} fill="#818a98"/>
    </svg>}
  </div>
}

function Outlines({index,col,old}:{index:number;col:number;old:boolean}){
  const zoom=zooms[index]
  return <svg className={old?'q-lines old-lines':'q-lines new-lines'} viewBox={'0 0 '+zoom.side+' '+zoom.side} aria-hidden="true">
    {zoom.comparisons[col-2].map(({path,count},i)=>{
      if(!count)return null
      const id='outline-'+index+'-'+col+'-'+i
      // Clip each stroke to its own pixels so adjacent categories stay distinct.
      return <g key={id} data-category={i} data-pixels={count}>
        <defs><clipPath id={id}><path d={path}/></clipPath></defs>
        <path className="q-trace" clipPath={'url(#'+id+')'} d={path} fill="none" stroke={colours[i]}
          strokeWidth={zoom.side*.012} strokeLinejoin="round" pathLength="1" strokeDasharray="1 1"/>
      </g>
    })}
  </svg>
}

function Caption({step,old=false}:{step:number;old?:boolean}){
  const zoom=zooms[step-3]
  const sample=zoom && scenes[zoom.scene]
  return <div className={old?'q-caption old-caption':'q-caption current-caption'} aria-hidden={old}>
    {step<2 ? scenes.map(({number,tile},i)=>
      <h2 key={i} style={{...frame(step,i,0),top:step===0?'9.28cqw':'10.25cqw',width:step===0?'32cqw':'44.1cqw'}}>
        Bolivia {number} <span>· {tile}</span>
      </h2>) : null}
    {step===0 && <p className="q-subline">Sentinel-2 imagery from the Bolivia Test set</p>}
    {step===1 && <div className="q-key"><span>Water</span><span>Land</span><span>Unlabelled</span></div>}
    {step===2 && <>
      {scenes.map(({number,tile},i)=><div key={i} className="row-title" style={{top:cqw(20.76+i*14.77)}}>
        Bolivia {number}<span>{tile}</span>
      </div>)}
      <div className="q-key"><span>Water</span><span>Land</span><span>Unlabelled</span></div>
    </>}
    {step>0 && [0,1].map(s=>columns.map((name,c)=>{
      if(step===1 ? c>1 : s>0)return null
      return <div key={s+'-'+c} className="q-label" data-column={c} style={{...frame(step,s,c),
        top:cqw(step===1?14.1:step===2?11.32:15.24),color:colour(c)}}>{name}</div>
    }))}
    {zoom && <>
      <h2 className="q-feature">{qualitativeStops[step].title} <span>· Bolivia {sample.number} · {sample.tile}</span></h2>
      <div className="q-legend">{keys.map((label,i)=><span key={label}><i style={{borderColor:colours[i]}}/>{label}</span>)}</div>
      <p className="q-observation">{qualitativeStops[step].finding}</p>
    </>}
  </div>
}

export function Qualitative({step,overlayRef,fromLatency}:{
  step:number;overlayRef?:RefObject<HTMLElement|null>;fromLatency?:boolean
}){
  const current=zooms[step-3], previous=zooms[step-4]
  return <section className="qualitative" ref={overlayRef} aria-label="Qualitative Comparison of Predictions">
    <svg className="q-filter" aria-hidden="true"><defs><filter id="bolivia-dark-rgb" colorInterpolationFilters="sRGB">
      <feComponentTransfer>
        <feFuncR type="gamma" amplitude="1.12" exponent=".5"/>
        <feFuncG type="gamma" amplitude="1.12" exponent=".5"/>
        <feFuncB type="gamma" amplitude="1.12" exponent=".5"/>
      </feComponentTransfer>
    </filter></defs></svg>
    <div className="score-board q-board">
      <h1>Qualitative Comparison of Predictions</h1>
      {step>0 && <Caption step={step-1} old/>}
      <Caption step={step}/>
      {scenes.map((_,s)=>columns.map((name,c)=>{
        if(!visible(step,s,c) && !visible(step-1,s,c))return null
        return <div key={s+name} className="q-frame" data-scene={s} data-column={c}
          style={frame(step,s,c)} aria-hidden={!visible(step,s,c)}>
          <Panel scene={s} col={c}/>
          {previous?.scene===s && c>=2 && <Outlines index={step-4} col={c} old/>}
          {current?.scene===s && c>=2 && <Outlines index={step-3} col={c} old={false}/>}
          {current?.scene===s && <div className="q-region" style={{left:100*current.x/256+'%',top:100*current.y/256+'%',width:100*current.side/256+'%'}}/>}
        </div>
      }))}
      <p className="result-source">FYP2 report, Figure 4.4 · Bolivia Test · Seed 42{(!current || current.scene===1) && ' · Bolivia 1 RGB brightened for display'}</p>
    </div>
    {fromLatency && <div className="latency-origin" aria-hidden="true"><Tradeoff step={tradeoffStops.length-1}/></div>}
  </section>
}

function crop(zoom:typeof zooms[number]){
  return {scale:256/zoom.side,xPercent:-100*zoom.x/zoom.side,yPercent:-100*zoom.y/zoom.side}
}

export function animateQualitative(tl:gsap.core.Timeline, root:HTMLElement, step:number){
  const select=(selector:string)=>root.querySelectorAll<HTMLElement>(selector)
  const origin=root.querySelector('.latency-origin')
  if(origin)tl.to(origin,{autoAlpha:0,duration:.58},0).set(origin,{display:'none'},.58)
  if(!step)tl.fromTo(select('.q-board'),{autoAlpha:0},{autoAlpha:1,duration:.53},origin ? .23 : 0)
  else tl.to(select('.old-caption'),{autoAlpha:0,duration:.24},0)
  const afterSwitch=step>3 ? .7 : 0
  tl.fromTo(select('.current-caption'),{autoAlpha:0},{autoAlpha:1,duration:.43},afterSwitch+.38)
  const showModels=step===2
  select('.q-frame').forEach(el=>{
    const s=Number(el.dataset.scene), c=Number(el.dataset.column)
    const image=el.querySelector('.q-image')!
    if(!visible(step,s,c)){
      if(step>3){
        tl.fromTo(image,crop(zooms[step-4]),{scale:1,xPercent:0,yPercent:0,duration:.74,ease:'sine.inOut'},.14)
      }
      tl.set(el,frame(step-1,s,c),0)
        .to(el,{autoAlpha:0,duration:.36},step>3 ? .54 : 0)
        .set(el,{display:'none'},step>3 ? .91 : .37)
      return
    }
    if(visible(step-1,s,c)){
      tl.fromTo(el,frame(step-1,s,c),{...frame(step,s,c),duration:.75,ease:'power2.inOut'},.04)
    }else{
      const start=showModels ? .76+(c-2)*.48 : step===1 ? .63 : step===0 ? .4+s*.18 : .73
      tl.fromTo(el,{autoAlpha:0,yPercent:step>3?0:5},{autoAlpha:1,yPercent:0,duration:.48,ease:'power2.out'},start)
      if(showModels && !s)tl.fromTo(select('.current-caption [data-column="'+c+'"]'),{autoAlpha:0},{autoAlpha:1,duration:.38},start)
    }
  })
  if(step<3)return
  if(step>3)tl.to(select('.old-lines'),{autoAlpha:0,duration:.14},0)
  const zoom=zooms[step-3]
  const start=afterSwitch+.73
  tl.fromTo(select('.q-region'),{autoAlpha:0},{autoAlpha:1,duration:.23},start)
    .to(select('.q-region'),{autoAlpha:0,duration:.2},start+.44)
    .fromTo(select('.q-frame[data-scene="'+zoom.scene+'"] .q-image'),
      {scale:1,xPercent:0,yPercent:0},{...crop(zoom),duration:1.07,ease:'power2.inOut'},start+.48)
    .fromTo(select('.new-lines .q-trace'),{attr:{'stroke-dashoffset':1}},
      {attr:{'stroke-dashoffset':0},duration:1.28,ease:'sine.inOut'},start+1.65)
    .fromTo(select('.current-caption .q-legend'),{autoAlpha:0},{autoAlpha:1,duration:.4},start+1.53)
    .fromTo(select('.current-caption .q-observation'),{autoAlpha:0,yPercent:20},
      {autoAlpha:1,yPercent:0,duration:.46},start+2.57)
}
