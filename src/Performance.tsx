import { FulfilledObjective, animateObjective } from './FulfilledObjective'
import type { RefObject } from 'react'
import type gsap from 'gsap'
import { Contribution, contributionStops } from './Contribution'
import { models } from './ModelOverlay'
import './performance.css'

import { rows } from './scores'
const splits = ['Validation', 'Hand Test', 'Bolivia Test'].map((name, i) => ({
  name, best: Math.max(...rows.map(row => row.scores[i])),
  gain: rows[3].scores[i] - rows[0].scores[i],
}))
// Figure 4.1 uses 0.70–0.85 IoU. Express that range as percentages like the table.
export const ticks = [70, 75, 80, 85]
const baseline = ticks[0] * 100
const range = ticks[ticks.length - 1] * 100 - baseline
const axisPosition = (value: number) => (value - baseline) / range * 100 + '%'
const format = (n: number) => (n / 100).toFixed(2)

export const performanceStops = [
  { phase: 'validation', title: 'Validation',
    note: 'How much does the extra 1.21% in parameters help? Intersection over Union measures the overlap between predicted and labelled water. Each score averages three runs. The bars start at 70%, as in Figure 4.1. Compare the scores in percentage points. Improved Fast-SCNN has the highest validation mean at 80.79%, compared with 76.83% for Original Fast-SCNN.' },
  { phase: 'hand-test', title: 'Hand Test',
    note: 'On the hand-labelled test set, Improved Fast-SCNN again has the highest mean at 77.29%. Original Fast-SCNN scores 72.63%. This is the largest of the three gains.' },
  { phase: 'bolivia-test', title: 'Bolivia Test',
    note: 'DeepLabV3+ with MobileNetV2 has the highest mean in Bolivia at 77.08%. Improved Fast-SCNN follows at 76.85%. The 0.23 percentage point gap is small relative to the variation across runs. We make no claim of statistical significance.' },
  { phase: 'improvements', title: 'IoU improvements',
    note: 'Compare the last row with the first. Improved Fast-SCNN gains 3.96 percentage points on validation, 4.66 on the Hand Test and 3.84 on the Bolivia Test. It improves on the original across all three splits and ranks first on two.' },
  { phase:'performance-objective', title:'Objective 02 fulfilled',
    note:'We evaluated segmentation performance across three splits. The improved model gained 4.66 percentage points on the Hand Test. Press Next for the hardware benchmarks.' },
]

function Comparison({step}: {step: number}) {
  return <div className="score-comparison">
    <table aria-label="Segmentation Performance Comparison (Mean IoU %)">
      <thead><tr><th scope="col">Model</th>
        {splits.map(({name}, i) => <th scope="col" key={name} data-split={i} className={i > step ? 'pending' : ''}>{name}</th>)}
      </tr></thead>
      <tbody>{rows.map(({name, scores}, r) => <tr key={name}>
        <th scope="row"><i style={{background: models[r].color}}/>{name}</th>
        {scores.map((score, i) => <td key={i} data-split={i}>
          {i <= step ? <span className={score === splits[i].best ? 'leader' : ''}>
            <span className="score" data-value={score}>{format(score)}</span>
          </span> : <span className="pending">—</span>}
        </td>)}
      </tr>)}</tbody>
    </table>
    <div className="score-chart" aria-hidden="true">
      {ticks.map(tick => <div className="score-tick" key={tick} style={{bottom:axisPosition(tick*100)}}><span>{tick}%</span></div>)}
      {splits.map(({name,best}, i) => <div key={name} className="score-group" data-split={i}>
        {i <= step && rows.map(({name: model, scores}, r) =>
          <div key={model} className="score-bar" style={{height:axisPosition(scores[i]),color:models[r].color}}>
            {scores[i] === best && <strong className="best-bar">{format(best)}</strong>}
          </div>)}
        <span className={i > step ? 'pending' : ''}>{name}</span>
      </div>)}
    </div>
  </div>
}

function Findings({step}: {step: number}) {
  if (step < splits.length) return <div className="split-finding">
    {step === 0 && <>Improved Fast-SCNN leads on validation with a mean IoU of <b>{format(splits[0].best)}%</b>.</>}
    {step === 1 && <>Improved Fast-SCNN also leads on the Hand Test with <b>{format(splits[1].best)}%</b> mean IoU.</>}
    {step === 2 && <>DeepLabV3+ leads Improved Fast-SCNN by <b>{format(splits[2].best - rows[3].scores[2])} percentage points</b> on the Bolivia Test.</>}
  </div>
  return <div className="gain-summary">
    <h2>Improved Fast-SCNN compared with Original Fast-SCNN</h2>
    <div>{splits.map(({name,gain}) => <article key={name}>
      <h3>{name} IoU improvement</h3>
      <p><strong>+{format(gain)}</strong> percentage points</p>
    </article>)}</div>
  </div>
}

export function Performance({step, overlayRef, gaugeZoom}: {
  step: number; overlayRef?: RefObject<HTMLElement|null>; gaugeZoom?: boolean
}) {
  if(step===performanceStops.length-1) return <section ref={overlayRef} aria-live="polite">
    <FulfilledObjective number={2}/>
    {overlayRef && <div className="objective-previous" aria-hidden="true"><Performance step={step-1}/></div>}
  </section>
  return <section ref={overlayRef} className="performance" aria-label="Segmentation Performance Results">
    {gaugeZoom && <div className="gauge-origin" aria-hidden="true">
      <Contribution step={contributionStops.length-1}/>
    </div>}
    <div className="score-board">
      <h1>Segmentation Performance Results</h1>
      <header>
        <h2>Segmentation Performance Comparison <span>(Mean IoU %)</span></h2>
        <div className="score-guide"><span>Bars start at {ticks[0]}%</span><span className="score-key">Highest mean</span></div>
      </header>
      <Comparison step={step}/>
      <Findings step={step}/>
      <p className="result-source">FYP2 report, Table 4.1 and Figure 4.1 · Mean of three training runs</p>
    </div>
  </section>
}

export function animatePerformance(tl: gsap.core.Timeline, root: HTMLElement, step: number) {
  if(step===performanceStops.length-1) return animateObjective(tl,root)
  const select = (selector: string) => root.querySelectorAll<HTMLElement>(selector)
  const gauge = root.querySelector<HTMLElement>('.cost-gauge')
  if (gauge) {
    // Centre the outgoing ring before it fills the screen. All offsets are
    // relative to the gauge, so resizing in fullscreen preserves the path.
    const box = gauge.getBoundingClientRect()
    const frame = root.getBoundingClientRect()
    const xPercent = 100 * ((frame.left + frame.width/2 - box.left) / box.width - .5)
    const yPercent = 100 * ((frame.top + frame.height/2 - box.top) / box.height - .5)
    tl.to(select('.contribution-heading,.cost-intro,.parameter-layout dl'), {opacity:0, xPercent:-8, duration:.52}, 0)
      .to(gauge, {xPercent, yPercent, duration:1.04, ease:'sine.inOut'}, 0)
      .to(gauge, {scale:4.3, duration:1.62, ease:'power2.inOut'}, .12)
      .to(select('.cost-gauge > div'), {opacity:0, duration:.41}, .46)
      .to(gauge, {autoAlpha:0, duration:.54}, 1.04)
      .set(select('.gauge-origin'), {display:'none'}, 1.74)
  }
  if (step === 0) {
    tl.fromTo(select('.score-board'), {autoAlpha:0, scale:gauge ? .64 : .97},
      {autoAlpha:1, scale:1, duration:gauge ? .96 : .4, ease:'power2.out'}, gauge ? .76 : 0)
  }
  if (step === splits.length) {
    tl.fromTo(select('.gain-summary h2'), {autoAlpha:0}, {autoAlpha:1, duration:.32}, 0)
      .fromTo(select('.gain-summary article'), {autoAlpha:0, yPercent:22},
        {autoAlpha:1, yPercent:0, duration:.6, stagger:.36, ease:'power2.out'}, .18)
    return
  }
  const column = '[data-split="'+step+'"]'
  const start = gauge ? 1.5 : step === 0 ? .32 : 0
  const scores = [...select(column+' .score')].map(el => ({el, value:Number(el.dataset.value)}))
  const progress = {base:0, fraction:0}
  const render = () => {
    for (const {el,value} of scores) el.textContent = format(Math.round(progress.base + (value - baseline)*progress.fraction))
  }
  render()
  // Count to the visible baseline first, then grow the bars in sync with the scores.
  const rise = start + .42
  const timing = {duration:.96, ease:'sine.inOut'}
  tl.to(progress, {base:baseline, duration:.42, ease:'power2.out', onUpdate:render}, start)
    .fromTo(select(column+' .score-bar'), {scaleY:0}, {scaleY:1, ...timing}, rise)
    .to(progress, {fraction:1, onUpdate:render, ...timing}, rise)
    .fromTo(select(column+' .best-bar'),
      {autoAlpha:0}, {autoAlpha:1,duration:.28}, start+1.38)
    .fromTo(select(column+' .leader'), {color:'#eff8ff', backgroundColor:'transparent'},
      {color:'#67f5ec',backgroundColor:'rgba(35,228,209,.14)',duration:.3}, start+1.38)
    .fromTo(select('.split-finding'), {autoAlpha:0,yPercent:15},
      {autoAlpha:1,yPercent:0,duration:.4}, start+1.46)
}
