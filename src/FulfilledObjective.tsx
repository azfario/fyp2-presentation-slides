import gsap from 'gsap'
import { objectives } from './ResearchOverlay'

export function FulfilledObjective({number=1,outgoing=false}:{number?:1|2|3;outgoing?:boolean}) {
  const emphasis = number===2 ? 'segmentation performance' : 'computational efficiency'
  const [before,after] = objectives[number-1].text.split(emphasis)
  return <div className="model-objective" data-objective={number} aria-hidden={outgoing}>
    <div className="objective-status">
      <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" aria-hidden="true">
        <circle cx="24" cy="24" r="21.5" strokeWidth="2"/>
        <path d="M13 24l7.5 7.5L35 16" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" pathLength="1"/>
      </svg>
      Objective 0{number} fulfilled
    </div>
    <h1>{number===1 ? <>
      <span>To develop and improve</span>{' '}
      <strong>lightweight deep neural network models</strong>{' '}
      <span>for flood segmentation using satellite imagery.</span>
    </> : <>
      <span>{before.trim()}</span>{' '}
      <strong>{emphasis}</strong>{' '}
      <span>{after.trim().replaceAll('-', '\u2011')}</span>
    </>}</h1>
  </div>
}

export function animateObjective(tl:gsap.core.Timeline,root:HTMLElement,start=0) {
  const find=gsap.utils.selector(root)
  const previous=find('.objective-previous')
  if (previous.length) {
    tl.to(previous,{autoAlpha:0,scale:1.06,duration:.55,ease:'power2.inOut'},0)
      .set(previous,{display:'none'},.55)
    start=.34
  }
  tl.fromTo(find('.model-objective .objective-status'),{autoAlpha:0,y:12},{autoAlpha:1,y:0,duration:.45},start)
    .fromTo(find('.model-objective .objective-status path'),{strokeDasharray:1,strokeDashoffset:1},
      {strokeDashoffset:0,duration:.38,ease:'power2.out'},start+.17)
    .fromTo(find('.model-objective h1 > *'),{autoAlpha:0,y:22},{autoAlpha:1,y:0,
      duration:.66,stagger:.12,ease:'power3.out'},start+.25)
}
