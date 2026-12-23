import gsap from 'gsap'
import { AnalysisOverlay, animateAnalysis } from './AnalysisOverlay'

// FYP2 report §1.3, p. 15. Keep the original wording for presenter notes.
export const objectives = [
  { verb: 'Develop', text: 'To develop lightweight deep neural network models for flood segmentation from satellite images.' },
  { verb: 'Evaluate', text: 'To evaluate the segmentation performance of the proposed lightweight models using accuracy-based metrics such as pixel accuracy, precision, recall, F1-score, Intersection over Union, and Dice coefficient.' },
  { verb: 'Analyse', text: 'To analyse the computational efficiency of the proposed models in terms of inference time, frame per second (FPS), and memory consumption.' },
]
export const objectiveNotes = objectives.map(({text},i) => (i+1)+'. '+text).join('\n\n')

export function ResearchOverlay({overlayRef}:{overlayRef:React.RefObject<HTMLElement|null>}){
  return <section className="research-copy" ref={overlayRef}>
    <div className="previous-view" aria-hidden="true"><AnalysisOverlay/></div>
    <div className="lab-fade"/>
    <div className="objective-shade"/>
    <header className="research-title-block">
      <div className="research-id">Final Year Project 2 <span>17003R</span></div>
      <h1 className="research-heading"><span><em>Lightweight</em> Deep Networks</span>{' '}
        <span>for Flood Segmentation Using Satellite Images</span></h1>
    </header>
    <section className="objectives" aria-labelledby="objectives-heading">
      <h2 id="objectives-heading">Research Objectives</h2>
      <ol>
        {objectives.map(({verb,text},i)=><li key={verb}>
          <span className="objective-no" aria-hidden="true">0{i+1}</span>
          <strong>{verb}</strong>
          <p>{text.replace('frame per second','frames per second')}</p>
        </li>)}
      </ol>
    </section>
  </section>
}

export const researchEnd = 3.85
const titlePose = {yPercent:96, scale:1}
const headerPose = {yPercent:0, scale:.69}

export function animateResearch(tl:gsap.core.Timeline,root:HTMLElement,instant:boolean,fromAnalysis=false){
  const find=gsap.utils.selector(root)
  const title=find('.research-title-block')
  const lines=find('.research-heading span')
  const id=find('.research-id')
  const previous=find('.previous-view')
  const veil=find('.lab-fade')
  gsap.set([...lines,...id],{clearProps:'transform,opacity,visibility,filter'})
  gsap.set(find('.objectives'),{display:'none'})
  gsap.set(find('.objective-shade'),{autoAlpha:0})
  gsap.set(title,titlePose)
  gsap.set([...previous,...veil],{autoAlpha:0})
  if(instant)return
  if(fromAnalysis){
    gsap.set(previous,{autoAlpha:1})
    animateAnalysis(tl,previous[0],true)
    tl.to(veil,{autoAlpha:1,duration:.72,ease:'sine.inOut'},0)
      .set(previous,{autoAlpha:0},.73)
  }else gsap.set(veil,{autoAlpha:1})
  tl.to(veil,{autoAlpha:0,duration:1.04,ease:'sine.inOut'},.76)
    .fromTo(title,{scale:.86},{scale:1,duration:2.6,ease:'power2.out'},1.1)
    .fromTo(id,{autoAlpha:0,y:10},{autoAlpha:1,y:0,duration:.65},1.12)
    .fromTo(lines,{autoAlpha:0,yPercent:18,filter:'blur(10px)'},{
      autoAlpha:1,yPercent:0,filter:'blur(0px)',duration:1.05,stagger:.26,ease:'power2.out'
    },1.34)
}

// A single advance moves the same title and reveals all three rows.
export function revealObjectives(tl:gsap.core.Timeline,root:HTMLElement,instant:boolean){
  const find=gsap.utils.selector(root)
  const title=find('.research-title-block')
  const shade=find('.objective-shade')
  const list=find('.objectives')
  const heading=find('.objectives h2')
  const rows=find('.objectives li')
  if(instant){
    gsap.set(title,headerPose)
    gsap.set(shade,{autoAlpha:1})
    gsap.set(list,{display:'flex'})
    gsap.set([...heading,...rows],{autoAlpha:1,yPercent:0})
    tl.to({},{duration:.1})
    return
  }
  gsap.set(list,{display:'none'})
  tl.fromTo(title,titlePose,{...headerPose,duration:1.19,ease:'power2.inOut'},0)
    .fromTo(shade,{autoAlpha:0},{autoAlpha:1,duration:.93,ease:'sine.inOut'},.13)
    .set(list,{display:'flex'},.9)
    .fromTo(heading,{autoAlpha:0,yPercent:24},{autoAlpha:1,yPercent:0,duration:.55},.91)
    .fromTo(rows,{autoAlpha:0,yPercent:22},{
      autoAlpha:1,yPercent:0,duration:.72,stagger:.56,ease:'power2.out'
    },1.23)
}
