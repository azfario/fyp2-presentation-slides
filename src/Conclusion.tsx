import gsap from 'gsap'
import type { CSSProperties, RefObject } from 'react'
import { asset } from './Globe'
import type { Frame } from './World'
import { closeModel, models } from './ModelOverlay'
import { rows } from './Performance'
import { results } from './Efficiency'
import { parameterIncrease } from './Contribution'
import { Qualitative, animateQualitative, qualitativeStops } from './Qualitative'
import './conclusion.css'

const improved = 3
const model = models[improved]
const scores = rows[improved].scores
const benchmark = results[improved]
const lastComparison = qualitativeStops.length - 1

export const conclusionStops = [
  {phase:'improved-architecture', title:'Improved Fast-SCNN',
    note:'The shoreline example shows why fine detail matters. Our main contribution is the highlighted branch. It takes features at a quarter of the original image resolution and adds a correction to the original prediction before the model decides which pixels are water.'},
  {phase:'conclusion', title:'Conclusion',
    note:'Improved Fast-SCNN reached 80.79% validation IoU and 77.29% Hand Test IoU, the highest means among the four models on those splits. The decoder added 16,817 parameters, a 1.21% increase over Original Fast-SCNN. On the RTX 3060, peak GPU tensor memory was 17.79 MB and throughput was 94.17 frames per second. This measures inference on that GPU.'},
  {phase:'future-work', title:'Future Work',
    note:'First, tune settings such as the learning rate and loss weights. Second, vary optical colours and radar noise during training and test whether performance improves across regions. Third, evaluate the model with operational satellite data on devices with limited memory and processing power. Measure the complete workflow as well as model inference.'},
]

type Metric = {value:number; precision:number; unit:string; label:string}
type Card = {title:string; tone:string; metrics:Metric[]; future:string; detail:string}
const cards: Card[] = [
  {title:'Segmentation Performance',tone:'#5af2e6',
    metrics:[
      {value:scores[0]/100,precision:2,unit:'%',label:'Validation IoU'},
      {value:scores[1]/100,precision:2,unit:'%',label:'Hand Test IoU'},
    ],
    future:'Hyperparameter Tuning',
    detail:'Tune the learning rate and loss weights to improve water segmentation.'},
  {title:'Lightweight Architecture',tone:model.color,
    metrics:[
      {value:benchmark[0],precision:3,unit:'M',label:'Parameters'},
      {value:Number(parameterIncrease),precision:2,unit:'%',label:'More parameters than Original Fast-SCNN'},
    ],
    future:'Advanced Data Augmentation',
    detail:'Vary optical colours and radar noise during training to improve performance across regions and conditions.'},
  {title:'Computational Efficiency',tone:'#7cc6ff',
    metrics:[
      {value:benchmark[5],precision:2,unit:' MB',label:'Peak GPU memory'},
      {value:benchmark[4],precision:2,unit:' FPS',label:'Throughput'},
    ],
    future:'Real-World Deployment Evaluation',
    detail:'Test the model on devices with limited computing power using operational satellite data.'},
]

function TopicIcon({index}:{index:number}){
  return <svg viewBox="0 0 96 80" className="topic-icon" stroke="currentColor" fill="none" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {index===0 && [35,62,43].map((x,i)=><g key={x} transform={'translate(0 '+(18+22*i)+')'}>
      <path d="M14 0H82" opacity=".62"/>
      <circle cx={x} r="7" fill="#0e3447"/>
      <circle cx={x} r="2" fill="currentColor" stroke="none"/>
    </g>)}
    {index===1 && <>
      <path d="M12 52L48 71L84 52M12 40L48 59L84 40" opacity=".72"/>
      <path d="M12 28L48 9L84 28L48 47Z" fill="currentColor" fillOpacity=".11"/>
      <path d="M35 16C31 32 69 18 56 30S41 34 48 46"/>
      <path d="M43 25L63 17" opacity=".7"/>
    </>}
    {index===2 && <>
      <rect x="25" y="17" width="46" height="46" rx="6" fill="currentColor" fillOpacity=".08"/>
      <rect x="35" y="27" width="26" height="26" rx="3"/>
      {[0,90,180,270].map(a=><path key={a} transform={'rotate('+a+' 48 40)'} d="M33 9V17M43 9V17M53 9V17M63 9V17" opacity=".82"/>)}
      <path d="M42 40L46 44L55 35"/>
    </>}
  </svg>
}

function SummaryCard({index,future}:{index:number;future:boolean}){
  const card=cards[index]
  return <article className={'conclusion-card card-'+index} style={{'--tone':card.tone} as CSSProperties}>
    <div className="metric-face" aria-hidden={future}>
      <h3>{card.title}</h3>
      <div className="metric-pair">
        {card.metrics.map(metric=><div key={metric.label} className="conclusion-metric">
          <strong><span data-counter>{metric.value.toFixed(metric.precision)}</span><small>{metric.unit}</small></strong>
          <span>{metric.label}</span>
        </div>)}
      </div>
      {index===0 && <p className="metric-context">Mean of three training runs</p>}
      {index===2 && <p className="metric-context">NVIDIA GeForce RTX 3060</p>}
    </div>
    {future && <div className="future-face">
      <TopicIcon index={index}/>
      <h3>{card.future}</h3>
      <p>{card.detail}</p>
    </div>}
  </article>
}

export function Conclusion({step,overlayRef,fromShoreline,staticMode}:{
  step:number;overlayRef:RefObject<HTMLElement|null>;fromShoreline?:boolean;staticMode:boolean
}){
  return <section ref={overlayRef} className="conclusion-scene" aria-label="Conclusion and Future Work">
    <div className="conclusion-projection">
      {staticMode && <div className="conclusion-still" style={{backgroundImage:'url('+asset('improved-model.png')+')'}}/>}
      <div className="decoder-glow" aria-hidden="true"/>
      <div className="network-labels">
        {model.labels.map(([x,y,label])=><span key={label} className={label==='Detail decoder'?'decoder-name':''}
          style={{left:(50+6.25*x)+'%',top:(50+(.12-y)*100/9)+'%'}}>{label}</span>)}
      </div>
    </div>
    <header className="conclusion-heading">
      <h1 aria-hidden={step===2}>Conclusion and Future Work</h1>
      {step===2 && <h1 className="next-heading">Future Work</h1>}
      <h2>{model.name}</h2>
    </header>
    {step<2 && <p className="decoder-takeaway">The decoder uses <b>quarter-resolution features</b> to refine the water mask.</p>}
    {step>0 && cards.map((card,index)=><SummaryCard key={card.title} index={index} future={step===2}/>)}
    {step>0 && <p className="conclusion-source">FYP2 report, Tables 4.1, 4.4 and 4.5</p>}
    {fromShoreline && <div className="shoreline-origin" aria-hidden="true"><Qualitative step={lastComparison}/></div>}
  </section>
}

// Keep the labels and the glow aligned with the Three.js projection as the
// camera moves back. The static fallback uses the same model framing.
const views = [{scale:1,lift:0},{scale:.555,lift:.081},{scale:.34,lift:.235}]
export function animateConclusion(tl:gsap.core.Timeline,root:HTMLElement,step:number,pose:Frame,wide:Frame){
  const find=gsap.utils.selector(root)
  const origin=root.querySelector<HTMLElement>('.shoreline-origin')
  if(origin){
    const still=gsap.timeline({paused:true})
    animateQualitative(still,origin,lastComparison)
    still.totalProgress(1,false).kill()
    tl.to(origin,{autoAlpha:0,scale:1.045,duration:.78,ease:'sine.inOut'},.08)
      .set(origin,{display:'none'},.87)
  }
  const projection=root.querySelector<HTMLElement>('.conclusion-projection')!
  const close=closeModel(improved,wide.z)
  Object.assign(pose,wide,close)
  const camera=step===0 ? {scale:.64,lift:0} : {...views[step-1]}
  const project=()=>{
    pose.z=close.z/camera.scale
    pose.lift=camera.lift
    projection.style.transform='translateY('+(-100*camera.lift)+'%) scale('+camera.scale+')'
  }
  project()
  const start=origin ? .34 : 0
  tl.to(camera,{...views[step],duration:step===0?1.54:1.08,ease:'power2.inOut',onUpdate:project},start)
  const glow=find('.decoder-glow')
  const labels=find('.network-labels')
  if(step===0){
    tl.fromTo(find('.conclusion-heading'),{autoAlpha:0,yPercent:-12},{autoAlpha:1,yPercent:0,duration:.62},start+.19)
      .fromTo(labels,{autoAlpha:0},{autoAlpha:1,duration:.44},start+1.25)
      .fromTo(glow,{autoAlpha:0,scale:.68},{autoAlpha:1,scale:1,duration:.64,ease:'power2.out'},start+1.35)
      .fromTo(find('.decoder-takeaway'),{autoAlpha:0,yPercent:25},{autoAlpha:1,yPercent:0,duration:.48},start+1.71)
    return
  }

  const panels=[...root.querySelectorAll<HTMLElement>('.conclusion-card')]
  if(step===1){
    tl.to([...labels,...find('.decoder-takeaway')],{autoAlpha:0,duration:.34},0)
      .fromTo(find('.conclusion-source'),{autoAlpha:0},{autoAlpha:1,duration:.47},1.5)
    panels.forEach((panel,i)=>{
      const at=.64+i*1.24
      tl.fromTo(panel,{autoAlpha:0,xPercent:[20,0,-20][i],yPercent:i===1?-18:0,scale:.86},
        {autoAlpha:1,xPercent:0,yPercent:0,scale:1,duration:.63,ease:'power2.out'},at)
      panel.querySelectorAll<HTMLElement>('[data-counter]').forEach((node,j)=>{
        const {value,precision}=cards[i].metrics[j]
        const number={current:0}
        const render=()=>{node.textContent=number.current.toFixed(precision)}
        render()
        tl.to(number,{current:value,duration:.62,ease:'sine.inOut',onUpdate:render},at+.16+j*.62)
      })
    })
    return
  }

  gsap.set(labels,{autoAlpha:0})
  tl.to(find('.conclusion-heading h1:first-child,.conclusion-heading h2,.conclusion-source'),{autoAlpha:0,duration:.32},0)
    .fromTo(find('.next-heading'),{autoAlpha:0,yPercent:-14},{autoAlpha:1,yPercent:0,duration:.52},.39)
    .to(glow,{autoAlpha:.4,duration:.6},0)
  panels.forEach((panel,i)=>{
    const at=.08+i*.11
    const icon=panel.querySelector('.topic-icon')!
    tl.to(panel.querySelector('.metric-face'),{autoAlpha:0,yPercent:-7,duration:.3},at)
      .to(panel,{left:(5.1+30.45*i)+'%',width:'28.9%',top:'40%',height:'43.5%',duration:1.1,ease:'power2.inOut'},at+.16)
      .fromTo(panel.querySelector('.future-face'),{autoAlpha:0,yPercent:9},{autoAlpha:1,yPercent:0,duration:.6},at+1.03)
      .fromTo(icon,{scale:.64},{scale:1,ease:'back.out(1.6)',duration:.72},at+1.08)
  })
}
