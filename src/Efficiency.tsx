import { FulfilledObjective, animateObjective } from './FulfilledObjective'
import type { CSSProperties, RefObject } from 'react'
import type gsap from 'gsap'
import { models } from './ModelOverlay'
import { Performance, performanceStops } from './Performance'
import './efficiency.css'

// FYP2 Tables 4.4 and 4.5. Latency and throughput are independently averaged.
export const results = [
  [1.384, 0.528,  5.716,  9.559, 104.647, 13.806],
  [3.341, 6.350, 13.519, 10.449,  95.715, 35.804],
  [4.390, 3.598, 17.872,  9.236, 108.277, 53.887],
  [1.401, 0.623,  5.797, 10.621,  94.170, 17.790],
]
const labels = ['Parameters (M)', 'GFLOPs', 'Weights (MB)', 'Latency (ms/image)', 'Throughput (FPS)', 'Peak GPU memory (MB)']
const names = models.map(model => model.name.split(' (')[0])
const best = labels.map((_, i) => (i === 4 ? Math.max : Math.min)(...results.map(row => row[i])))
const maxParams = Math.max(...results.map(row => row[0]))
const memoryScale = 60
const timerScale = 12
const savings = [
  { label: 'Fewer parameters', column: 0, compared: 2 },
  { label: 'Lower peak GPU memory', column: 5, compared: 2 },
  { label: 'Fewer floating-point operations', column: 1, compared: 1 },
]

export const efficiencyStops = [
  { phase:'structure', title:'Model size and computation',
    note:'We tested each model separately on the same RTX 3060 using one 15-channel image at a time. The block heights show parameter counts. Original Fast-SCNN has the fewest parameters, needs the fewest operations and has the smallest weights file. The improved version ranks second on all three measures.' },
  { phase:'runtime', title:'Speed and peak GPU memory',
    note:'The timers show how long each model takes per image. DeepLabV3+ with MobileNetV2 is fastest at 9.236 milliseconds per image and 108.277 frames per second. It also uses the most GPU memory. Original Fast-SCNN uses the least at 13.806 MB. Improved Fast-SCNN has the longest latency at 10.621 milliseconds.' },
  { phase:'savings', title:'Improved Fast-SCNN',
    note:'Compared with DeepLabV3+, Improved Fast-SCNN uses 68.1% fewer parameters and 67.0% less peak GPU memory. Compared with BiSeNetV2 it needs 90.2% fewer floating-point operations. The savings come with a speed trade-off. Improved Fast-SCNN has the lowest throughput of these four models.' },
  { phase:'efficiency-objective', title:'Objective 03 fulfilled',
    note:'We compared latency, throughput and peak GPU memory on the same hardware. Press Next to see the Improved Fast-SCNN demonstration on India_900498.' },
]

function Reading({value}: {value:number}) {
  return <span data-measure={value}>{value.toFixed(3)}</span>
}

// Equal footprints make the height and volume proportional to parameter count.
function ModelBlock({index}: {index:number}) {
  const h = 80 * results[index][0] / maxParams
  const id = 'stack-'+index
  return <svg className="parameter-block" viewBox="0 0 240 158" fill="none" stroke="currentColor" strokeLinejoin="round">
    <defs>
      <clipPath id={id+'-base'}><path d="M60 0H180V116L120 139L60 116Z"/></clipPath>
      <linearGradient id={id} x2="0" y2="1">
        <stop stopColor="currentColor" stopOpacity=".8"/>
        <stop offset="1" stopColor="currentColor" stopOpacity=".13"/>
      </linearGradient>
    </defs>
    <path d="M32 118L120 82L208 118V125L120 157L32 125Z" fill="#061425" strokeOpacity=".46"/>
    <path d="M32 118L120 82L208 118L120 151Z" fill="currentColor" fillOpacity=".12" strokeOpacity=".6"/>
    <path d="M41 118L120 88L199 118L120 147Z" strokeWidth="1.6"/>
    <g clipPath={'url(#'+id+'-base)'}>
      <g className="block-sides" data-height={h}>
        <path d={`M60 116V${116-h}L120 ${139-h}L180 ${116-h}V116L120 139Z`} fill={'url(#'+id+')'}/>
        <path d={`M120 139V${139-h}L180 ${116-h}V116Z`} fill="#051324" fillOpacity=".45"/>
        {Array.from({length:Math.floor(h/8)},(_,i)=>
          <path key={i} d="M60 116L120 139L180 116" transform={'translate(0 -'+(i*8)+')'} strokeOpacity=".83"/>)}
        {[1,2,3,4,5].map(i=><path key={i} d={`M${60+i*10} ${116+i*23/6}v-${h}M${180-i*10} ${116+i*23/6}v-${h}`} strokeOpacity=".4"/>)}
      </g>
    </g>
    <g className="block-top" data-height={h} transform={'translate(0 -'+h+')'}>
      <path d="M60 116L120 93L180 116L120 139Z" fill="#05182b"/>
      <path d="M60 116L120 93L180 116L120 139Z" fill="currentColor" fillOpacity=".65" stroke="#e6fbff"/>
      {[1,2,3,4,5].map(i=><path key={i} d={`M${60+i*10} ${116-i*23/6}l60 23M${180-i*10} ${116-i*23/6}l-60 23`} stroke="#07182c" strokeOpacity=".6"/>)}
    </g>
  </svg>
}

function Runtime({row}: {row:number[]}) {
  return <div className="runtime-plot">
    <div className="timer-face">
      <svg viewBox="0 0 110 110" fill="none" stroke="currentColor">
        <circle cx="55" cy="55" r="51" strokeWidth="5" opacity=".15"/>
        <circle cx="55" cy="55" r="44" pathLength="120" strokeDasharray=".45 1.55" strokeWidth="3" opacity=".65"/>
        <circle className="timer-arc" cx="55" cy="55" r="51" pathLength="1" strokeWidth="5"
          strokeLinecap="round" transform="rotate(-90 55 55)" strokeDasharray="1" strokeDashoffset={1-row[3]/timerScale}/>
      </svg>
      <div><Reading value={row[3]}/><small>ms</small></div>
    </div>
    <div className="memory-track">
      <div className="memory-fill" style={{height:100*row[5]/memoryScale+'%'}}/>
      {[0,20,40,60].map(tick=><span key={tick} style={{bottom:100*tick/memoryScale+'%'}}>{tick}{tick===60?' MB':''}</span>)}
    </div>
  </div>
}

function Savings() {
  return <div className="saving-cards">
    {savings.map(({label,column,compared})=><article key={column}>
      <strong>{((1-results[3][column]/results[compared][column])*100).toFixed(1)}%</strong>
      <h3>{label}</h3>
      <p>vs {names[compared]}</p>
    </article>)}
  </div>
}

function Metrics({runtime}: {runtime:boolean}) {
  const columns = runtime ? [3,4,5] : [0,1,2]
  return <table aria-label={runtime?'Speed and peak GPU memory':'Model size and computation'}>
    <thead><tr><th scope="col">Model</th>
      {columns.map(i=><th key={i} scope="col">{labels[i]} <span>{i===4?'↑':'↓'}</span></th>)}
    </tr></thead>
    <tbody>{results.map((row,r)=><tr key={r}>
      <th scope="row"><i style={{background:models[r].color}}/>{names[r]}</th>
      {columns.map(i=><td key={i}><span className={row[i]===best[i]?'leader':''}>
        <Reading value={row[i]}/>
      </span></td>)}
    </tr>)}</tbody>
  </table>
}

export function Efficiency({step,overlayRef,rotate}: {
  step:number; overlayRef?:RefObject<HTMLElement|null>; rotate?:boolean
}) {
  if(step===efficiencyStops.length-1) return <section ref={overlayRef} aria-live="polite">
    <FulfilledObjective number={3}/>
    {overlayRef && <div className="objective-previous" aria-hidden="true"><Efficiency step={step-1}/></div>}
  </section>
  return <section ref={overlayRef} className="efficiency" aria-label="Computational Efficiency Results">
    <div className="turn-stage">
      {rotate && <div className="turn-face outgoing" aria-hidden="true">
        <Performance step={performanceStops.length-1}/>
      </div>}
      <div className="turn-face benchmark">
        <div className="score-board">
          <h1>Computational Efficiency Results</h1>
          <p className="test-setup">Each model tested separately on the same <b>NVIDIA GeForce RTX 3060</b> · FP32 · Batch size 1 · 15 × 256 × 256 input</p>
          {step===2 ? <>
            <h2 className="savings-title">Improved Fast-SCNN</h2>
            <Savings/>
          </> : <div className="bench-plots" aria-hidden="true">
            {results.map((row,r)=><figure key={r} style={{'--model':models[r].color} as CSSProperties}>
              {step===0 ? <ModelBlock index={r}/> : <Runtime row={row}/>}
              <figcaption>{names[r]}</figcaption>
            </figure>)}
          </div>}
          <header>
            <h2>{step===0?'Model size and computation':'Speed and peak GPU memory'}</h2>
            {step===0 && <span className="block-key">Block height shows parameter count</span>}
            <span className="score-key">Best in column</span>
          </header>
          <Metrics runtime={step!==0}/>
          <p className="result-source">FYP2 report, section 3.5.3 and {step===2?'Tables 4.4–4.5':step===0?'Table 4.4':'Table 4.5'} · DeepLabV3+ uses MobileNetV2</p>
        </div>
      </div>
    </div>
  </section>
}

export function animateEfficiency(tl:gsap.core.Timeline, root:HTMLElement, step:number) {
  if(step===efficiencyStops.length-1) return animateObjective(tl,root)
  const select = (selector:string) => root.querySelectorAll<HTMLElement>(selector)
  const outgoing = root.querySelector('.outgoing')
  if (outgoing) {
    // Two adjacent faces share a vertical edge. Pull back through the turn so
    // the nearer edge stays behind the fixed footer, even after a resize.
    const stage = root.querySelector<HTMLElement>('.turn-stage')!
    const incoming = root.querySelector<HTMLElement>('.benchmark')!
    const turn = {angle:0}
    const draw = () => {
      const a = turn.angle*Math.PI/180
      const depth = 50*(Math.cos(a)+Math.sin(a))
      stage.style.transform = 'translateZ(-'+depth+'cqw) rotateY('+turn.angle+'deg)'
    }
    incoming.style.transform = 'rotateY(-90deg) translateZ(50cqw)'
    draw()
    tl.to(turn,{angle:90,duration:1.35,ease:'power2.inOut',onUpdate:draw},0)
      .set(outgoing,{display:'none'},1.35)
      .call(()=>{stage.style.transform='none'; incoming.style.transform='none'},[],1.35)
  }
  if (step===2) {
    tl.fromTo(select('.savings-title'),{autoAlpha:0},{autoAlpha:1,duration:.34},0)
      .fromTo(select('.saving-cards article'),{autoAlpha:0,yPercent:16},
        {autoAlpha:1,yPercent:0,duration:.6,stagger:.43,ease:'power2.out'},.16)
    return
  }

  const start = outgoing ? 1.25 : .12
  const timing = {duration:1.32,ease:'sine.inOut'}
  const measures = [...select('[data-measure]')].map(el=>({el,value:Number(el.dataset.measure)}))
  const counter = {progress:0}
  const draw = () => {
    for (const {el,value} of measures) el.textContent=(value*counter.progress).toFixed(3)
  }
  draw()
  tl.to(counter,{progress:1,...timing,onUpdate:draw},start)
    .fromTo(select('.benchmark .leader'),{color:'#eff8ff',backgroundColor:'transparent'},
      {color:'#67f5ec',backgroundColor:'rgba(35,228,209,.14)',duration:.32},start+timing.duration)
  if (step===0) {
    // Slide each stack up through the platform without flattening its grid.
    select('.block-sides').forEach(sides=>{
      tl.fromTo(sides,{y:Number(sides.dataset.height)},{y:0,...timing},start)
    })
    select('.block-top').forEach(top=>{
      tl.fromTo(top,{y:0},{y:-Number(top.dataset.height),...timing},start)
    })
  } else {
    tl.fromTo(select('.memory-fill'),{scaleY:0},{scaleY:1,...timing},start)
    select('.timer-arc').forEach((arc,i)=>{
      tl.fromTo(arc,{attr:{'stroke-dashoffset':1}},
        {attr:{'stroke-dashoffset':1-results[i][3]/timerScale},...timing},start)
    })
  }
}
