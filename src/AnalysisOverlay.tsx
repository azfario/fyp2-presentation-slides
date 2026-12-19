import gsap from 'gsap'

export const analysisEnd = 22.6
const challenges = [
  'High computational complexity',
  'Large memory requirements',
  'Potentially slow inference',
  'Limited deployment on resource-constrained devices',
]
const resources = ['GPU utilisation', 'Memory usage', 'Processing time']

export function AnalysisOverlay({overlayRef}:{overlayRef?:React.RefObject<HTMLElement|null>}){
  return <section ref={overlayRef} className="analysis-copy">
    <div className="mapping">
      <h1>Automated Flood <em>Segmentation</em></h1>
      <div className="stages">
        <span>Satellite Imagery</span><b>→</b>
        <span>Deep Neural Network</span><b>→</b>
        <span>Water Segmentation Mask</span>
      </div>
      <p className="local-features">Early layers detect edges and textures.</p>
      <p className="context-features">Deeper layers use the surrounding area to distinguish water from land.</p>
      <p className="benefits">Teams can map large areas faster and apply the same criteria to every image.</p>
      <small>Illustrative satellite image and prediction</small>
    </div>
    <div className="limits">
      <div className="limit-copy">
        <h1>Challenges of<br/><em>Computationally<br/>Intensive Models</em></h1>
        <ul>{challenges.map(text=><li key={text}>{text}</li>)}</ul>
      </div>
      <div className="gauges">
        {resources.map(name=><div key={name} className="gauge">
          <div>{name}<strong/></div><i><b/></i>
        </div>)}
        <small>Illustrative values</small>
      </div>
      <div className="device-caption">Processing… <strong>56%</strong></div>
    </div>
  </section>
}

export function animateAnalysis(tl:gsap.core.Timeline, root:HTMLElement, instant:boolean){
  const find=gsap.utils.selector(root)
  const appear=(selector:string,at:number,stagger=0)=>
    tl.fromTo(find(selector),{autoAlpha:0,y:12},{autoAlpha:1,y:0,duration:.55,stagger,ease:'power1.out'},at)
  const hide=(selector:string,at:number)=>tl.to(find(selector),{autoAlpha:0,duration:.42},at)
  // Reset the parent groups on replay, including after a reduced-motion view.
  gsap.set(find('.mapping'),{autoAlpha:instant?0:1})
  gsap.set(find('.limits'),{autoAlpha:1})
  if(!instant){
    appear('.mapping h1, .mapping small',3.1)
    appear('.stages > *',3.55,.69)
    appear('.local-features',4.14)
    hide('.local-features',6.52)
    appear('.context-features',6.99)
    hide('.context-features',9.38)
    appear('.benefits',9.9)
    hide('.mapping',13.65)
    appear('.limit-copy h1',15.18)
    appear('.limit-copy li',16.38,.98)
    appear('.gauges',16.8)
    appear('.device-caption',17.4)
  } else {
    gsap.set(find('.limits *'),{autoAlpha:1,y:0})
  }
  const gaugeValues=find('.gauge strong')
  const bars=find('.gauge b')
  const progress=find('.device-caption strong')[0]
  const state={gpu:12,ram:1.2,seconds:0,percent:0}
  const update=()=>{
    gaugeValues[0].textContent=Math.round(state.gpu)+'%'
    gaugeValues[1].textContent=state.ram.toFixed(1)+' / 4 GB'
    gaugeValues[2].textContent=state.seconds.toFixed(1)+' s'
    ;[state.gpu/100,state.ram/4,state.seconds/6].forEach((n,i)=>{
      bars[i].style.transform='scaleX('+n+')'
    })
    progress.textContent=Math.round(state.percent)+'%'
  }
  const target={gpu:98,ram:3.9,seconds:6,percent:56}
  if(instant)Object.assign(state,target)
  update()
  if(!instant){
    tl.to(state,{gpu:target.gpu,ram:target.ram,duration:4.8,ease:'power1.out',onUpdate:update},16.6)
    tl.to(state,{seconds:6,duration:6,ease:'none',onUpdate:update},16.6)
    tl.to(state,{percent:35,duration:1.1,ease:'sine.inOut'},16.6)
    tl.to(state,{percent:50,duration:.95,ease:'sine.inOut'},18.2)
    tl.to(state,{percent:56,duration:1.05,ease:'sine.inOut'},20)
  }
}

