import type { CSSProperties, RefObject } from 'react'
import type gsap from 'gsap'
import { models } from './ModelOverlay'
import { rows, ticks as iouTicks } from './Performance'
import { Efficiency, efficiencyStops, results } from './Efficiency'
import { parameterIncrease } from './Contribution'
import './tradeoff.css'

// Match the model order and precision of Tables 4.1, 4.4 and 4.5.
const iou = (row:number, split=1) => (rows[row].scores[split]/100).toFixed(2)
const gain = ((rows[3].scores[1]-rows[0].scores[1])/100).toFixed(2)
const gap = ((rows[2].scores[2]-rows[3].scores[2])/100).toFixed(2)
const saving = (col:number, baseline:number) => ((1-results[3][col]/results[baseline][col])*100).toFixed(1)

export const tradeoffStops = [
  {phase:'iou-parameters', title:'Model parameters (millions)', unit:'M', column:0, ticks:[0,1,2,3,4,5],
    direction:'Fewer parameters',
    finding:<>Improved Fast-SCNN gains <b>{gain} percentage points</b> over Original Fast-SCNN with <b>{parameterIncrease}% more parameters</b>.</>,
    note:'Each point represents one model. Higher means better overlap with the labelled water. The two Fast-SCNN models are almost vertically aligned. Our decoder adds 16,817 parameters, a 1.21% increase, and raises Hand Test IoU from 72.63% to 77.29%.'},
  {phase:'iou-operations', title:'Computation (GFLOPs)', unit:' GFLOPs', column:1, ticks:[0,1,2,3,4,5,6,7],
    direction:'Fewer operations',
    finding:<>Improved Fast-SCNN uses <b>{saving(1,1)}% fewer floating-point operations</b> than BiSeNetV2.</>,
    note:'The vertical positions stay fixed. We now compare the number of floating-point operations per image. Improved Fast-SCNN needs 0.623 GFLOPs against 6.350 for BiSeNetV2. It also has the higher Hand Test IoU. Original Fast-SCNN still needs the fewest operations.'},
  {phase:'iou-memory', title:'Peak GPU memory (MB)', unit:' MB', column:5, ticks:[0,10,20,30,40,50,60],
    direction:'Less memory',
    finding:<>Improved Fast-SCNN uses <b>{saving(5,2)}% less peak GPU memory</b> than DeepLabV3+.</>,
    note:'Improved Fast-SCNN uses 17.790 MB of peak GPU memory, compared with 53.887 MB for DeepLabV3+. Only Original Fast-SCNN uses less memory. The gain of 4.66 percentage points over the original costs an extra 3.984 MB.'},
  {phase:'iou-latency', title:'Inference latency (ms per image)', unit:' ms', column:3, ticks:[9,9.5,10,10.5,11],
    direction:'Faster inference',
    finding:<>Improved Fast-SCNN has the <b>highest Hand Test IoU</b> and the <b>longest latency</b>. DeepLabV3+ is fastest.</>,
    note:'On the RTX 3060, DeepLabV3+ is fastest at 9.236 milliseconds per image. Improved Fast-SCNN takes 10.621 milliseconds, the longest of the four. It leads on the Hand Test and validation. On the Bolivia Test it trails DeepLabV3+ by 0.23 percentage points. The choice depends on whether overlap, memory or speed matters most.'},
]

const percent = (value:number, ticks:number[]) =>
  100*(value-ticks[0])/(ticks[ticks.length-1]-ticks[0])+'%'
const x = (step:number, index:number) => {
  const axis = tradeoffStops[step]
  return percent(results[index][axis.column],axis.ticks)
}
const y = (index:number) => percent(rows[index].scores[1]/100,iouTicks)
const accent = (index:number) => ({'--point':models[index].color} as CSSProperties)

function Highlights(){
  return <aside className="trade-highlight" style={accent(3)}>
    <h2>{rows[3].name}</h2>
    <p className="trade-hero">{iou(3)}%</p>
    <p>Highest Hand Test IoU</p>
    <div><h3>Validation <strong>{iou(3,0)}%</strong></h3><p>Highest among all four models</p></div>
    <div><h3>Bolivia Test <strong>{iou(3,2)}%</strong></h3><p>{gap} percentage points behind DeepLabV3+</p></div>
  </aside>
}

// Previous tick labels and units fade away before the dots move. No intermediate
// screen position is presented as a measurement on either horizontal scale.
function Axis({step,previous=false}:{step:number;previous?:boolean}) {
  const axis = tradeoffStops[step]
  return <div className={previous?'metric-axis previous-axis':'metric-axis current-axis'} aria-hidden={previous}>
    <span className="trade-guide">← {axis.direction}</span>
    {axis.ticks.map(tick=><div key={tick} className="trade-tick" style={{left:percent(tick,axis.ticks)}}><span>{tick}</span></div>)}
    <h2>{axis.title}</h2>
    {rows.map(({name},i)=>{
      const placement = i===2 ? 'above' : ((i===1 && step===1) || (i===3 && step===3)) ? 'left' : 'right'
      return <div key={i} className={'trade-label '+placement} style={{...accent(i),left:x(step,i),bottom:y(i)}}>
        <strong>{name}</strong>
        <span>{iou(i)}% · {results[i][axis.column].toFixed(3)}{axis.unit}</span>
      </div>
    })}
    <p className="trade-finding">{axis.finding}</p>
  </div>
}

export function Tradeoff({step,overlayRef,fromSavings}:{
  step:number;overlayRef?:RefObject<HTMLElement|null>;fromSavings?:boolean
}){
  return <section ref={overlayRef} className="tradeoff" aria-label="Segmentation performance and computational efficiency">
    <div className="score-board trade-board">
      <h1>Segmentation Performance vs Computational Efficiency</h1>
      <div className="trade-plot" role="group" aria-label={'Hand Test IoU versus '+tradeoffStops[step].title}>
        <h2 className="trade-y">Hand Test IoU <span>↑</span></h2>
        {iouTicks.map(tick=><div className="iou-tick" key={tick} style={{bottom:percent(tick,iouTicks)}}><span>{tick}%</span></div>)}
        {step>0 && <Axis step={step-1} previous/>}
        <Axis step={step}/>
        {rows.map((row,i)=><div key={row.name} aria-hidden="true" className={'trade-point'+(i===3?' selected':'')}
          style={{...accent(i),left:x(step,i),bottom:y(i)}}>
          <i/>{i===3 && <span/>}
        </div>)}
      </div>
      <Highlights/>
      <p className="result-source">FYP2 report, Tables 4.1, 4.4 and 4.5 · NVIDIA GeForce RTX 3060 · Batch size 1</p>
    </div>
    {fromSavings && <div className="savings-origin" aria-hidden="true"><Efficiency step={efficiencyStops.length-1}/></div>}
  </section>
}

export function animateTradeoff(tl:gsap.core.Timeline, root:HTMLElement, step:number){
  const select = (selector:string) => root.querySelectorAll<HTMLElement>(selector)
  const dots = select('.trade-point')
  const origin = root.querySelector('.savings-origin')
  if(step===0){
    if(origin)tl.to(origin,{autoAlpha:0,duration:.62,ease:'sine.inOut'},0).set(origin,{display:'none'},.64)
    tl.fromTo(select('.trade-board'),{autoAlpha:0,scale:.965},{autoAlpha:1,scale:1,duration:.73,ease:'power2.out'},origin ? .24 : 0)
      .fromTo(dots,{scale:0},{scale:1,duration:.44,stagger:.13,ease:'back.out(1.6)'},.53)
      .fromTo(select('.current-axis .trade-label'),{autoAlpha:0},{autoAlpha:1,duration:.34,stagger:.13},.66)
      .fromTo(select('.trade-highlight'),{autoAlpha:0,xPercent:6},{autoAlpha:1,xPercent:0,duration:.54},.95)
  } else {
    tl.to(select('.previous-axis'),{autoAlpha:0,duration:.25},0)
      .set(select('.previous-axis'),{display:'none'},.26)
      .fromTo(select('.current-axis'),{autoAlpha:0},{autoAlpha:1,duration:.36},.33)
      .fromTo(select('.current-axis .trade-label'),{autoAlpha:0},{autoAlpha:1,duration:.32},1.24)
    dots.forEach((dot,i)=>tl.fromTo(dot,{left:x(step-1,i)},
      {left:x(step,i),duration:1.06,ease:'power2.inOut'},.24))
  }
  tl.fromTo(select('.trade-point.selected span'),{scale:.9,opacity:.22},{scale:1.52,opacity:1,duration:.38,ease:'sine.out'},1.19)
    .to(select('.trade-point.selected span'),{scale:1,opacity:1,duration:.46,ease:'sine.inOut'},1.57)
    .fromTo(select('.current-axis .trade-finding'),{autoAlpha:0,yPercent:18},{autoAlpha:1,yPercent:0,duration:.42},1.42)
}
