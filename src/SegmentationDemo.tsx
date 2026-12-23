import type { RefObject } from 'react'
import gsap from 'gsap'
import { asset } from './Globe'
import { FulfilledObjective } from './FulfilledObjective'
import './segmentation-demo.css'

export const demo = {
  title: 'Improved Fast-SCNN Segmentation Demonstration',
  phase: 'segmentation-demo',
  note: 'The left mask is the ground truth for India_900498. The right mask is the model prediction. White marks water. Trace the narrow branches as well as the main river. The 91.54% water IoU and runtime measurements apply to this single demonstration.'
}

export function SegmentationDemo({overlayRef,fromObjective}:{
  overlayRef?: RefObject<HTMLElement|null>; fromObjective?: boolean
}){
  return <section className="seg-demo" ref={overlayRef} aria-label={demo.title}>
    <h1>{demo.title}</h1>
    <div className="demo-body">
      <img className="demo-screen" src={asset('india-900498-demo.png')} width="1280" height="1055"
        alt="Flood Segmentation app showing ground truth on the left and the Fast-SCNN prediction on the right for India_900498. White pixels show water."/>
      <div className="demo-summary">
        <p className="demo-sample">India_900498 <span>512 × 512 pixels</span></p>
        <div className="demo-score"><strong>91.54%</strong> Water IoU</div>
        <p className="demo-copy">Compare the ground truth on the left with the prediction on the right. White marks water.</p>
        <dl>
          <div><dt>Inference time</dt><dd>55.4 <span>ms</span></dd></div>
          <div><dt>Memory used</dt><dd>18.05 <span>MB</span></dd></div>
        </dl>
        <p className="demo-context">Single image · CUDA</p>
      </div>
    </div>
    {fromObjective && <div className="objective-origin" aria-hidden="true"><FulfilledObjective number={3} outgoing/></div>}
  </section>
}

export function animateDemo(tl:gsap.core.Timeline,root:HTMLElement){
  const select=gsap.utils.selector(root)
  const origin=root.querySelector('.objective-origin')
  if(origin)tl.to(origin,{autoAlpha:0,duration:.5},0).set(origin,{display:'none'},.51)
  const start=origin ? .24 : 0
  tl.fromTo(select(':scope > h1'),{autoAlpha:0,y:12},{autoAlpha:1,y:0,duration:.48},start)
    .fromTo(select('.demo-screen'),{autoAlpha:0,scale:.955},{autoAlpha:1,scale:1,duration:.72,ease:'power2.out'},start+.1)
    .fromTo(select('.demo-summary > *'),{autoAlpha:0,y:16},{autoAlpha:1,y:0,duration:.48,stagger:.12,ease:'power2.out'},start+.38)
}
