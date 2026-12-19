import gsap from 'gsap'
import { asset } from './Globe'
import type { RescueMotion } from './Rescue'
import './methodology.css'

const stages = [
  ['Data Preparation','Sen1Floods11','Satellite fusion'],
  ['Data Preprocessing','Standardisation','Augmentation and splits'],
  ['Model Development','Four architectures','Two training stages'],
  ['Model Evaluation','Segmentation IoU','Computational cost'],
  ['Comparative Analysis','Prediction quality','Accuracy and efficiency']
]

export function StageLabel({number}:{number:number}){
  return <div key={number} className="stage-label"><b>0{number}</b>{stages[number-1][0]}</div>
}

function Network(){
  const layers=[[34,60,86],[15,45,75,105],[15,45,75,105],[34,60,86]]
  return <svg viewBox="0 0 150 120" className="method-net">
    {layers.slice(1).map((layer,i)=><g key={i}>
      {layers[i].flatMap(y=>layer.map(v=><line key={y+'-'+v} x1={12+42*i} x2={54+42*i} y1={y} y2={v}/>))}
    </g>)}
    {layers.map((layer,i)=><g key={i}>{layer.map(y=><circle key={y} cx={12+42*i} cy={y} r="5.5" style={{animationDelay:(i*.38)+'s'}}/>)}</g>)}
  </svg>
}

function Illustration({index}:{index:number}){
  if(index===0)return <div className="method-orbit"><i/></div>
  if(index===1)return <div className="method-stack">
    {['band-3','radar','optical'].map(file=><img key={file} src={asset('sen1/'+file+'.webp')} alt=""/>)}
  </div>
  if(index===2)return <Network/>
  if(index===3)return <div className="method-mask">
    <img src={asset('sen1/optical.webp')} alt=""/><img src={asset('sen1/mask.png')} alt=""/>
  </div>
  return <svg className="method-bars" viewBox="0 0 150 120">
    {[25,50,75,100].map(y=><path key={y} d={'M9 '+y+'H141'} stroke="#97ccf13d"/>)}
    {[60,42,70,88].map((v,i)=><rect key={i} x={17+31*i} y={100-v} width={19} height={v} rx={2}
      fill={['#49c5fa','#5ae6c9','#ae9dff','#ffbf71'][i]} style={{animationDelay:(.73+.09*i)+'s'}}/>)}
  </svg>
}

export function Methodology({hidden=false}:{hidden?:boolean}){
  return <div className="method-map" aria-hidden={hidden}>
    <h1>Research Methodology</h1>
    <ol>{stages.map(([name,first,second],i)=><li key={name}>
      <span className="method-number">0{i+1}</span>
      <div className="method-art" aria-hidden="true"><Illustration index={i}/></div>
      <h2>{name.split(' ')[0]}<br/>{name.split(' ')[1]}</h2>
      <p>{first}<br/>{second}</p>
      {i<4 && <svg className="method-arrow" viewBox="0 0 40 20" aria-hidden="true"><path d="M0 10H36M28 2L36 10L28 18"/></svg>}
    </li>)}</ol>
  </div>
}

export function animateMethodology(tl:gsap.core.Timeline,root:HTMLElement,instant:boolean){
  const find=gsap.utils.selector(root)
  gsap.set(find('.method-map'),{display:'block',scale:1,autoAlpha:1})
  gsap.set(find('.method-map li, .method-map h1, .method-arrow'),{clearProps:'transform,opacity,visibility'})
  if(instant){tl.to({},{duration:.1});return}
  tl.fromTo(find('.method-map h1'),{autoAlpha:0,y:16},{autoAlpha:1,y:0,duration:.56},0)
    .fromTo(find('.method-map li'),{autoAlpha:0,yPercent:5},{autoAlpha:1,yPercent:0,duration:.62,stagger:.21,ease:'power2.out'},.12)
    .fromTo(find('.method-arrow'),{scaleX:0},{scaleX:1,duration:.4,stagger:.21,transformOrigin:'left'},.43)
}

export function zoomToDataset(tl:gsap.core.Timeline,root:HTMLElement,motion:RescueMotion,setPhase:(p:string)=>void){
  const find=gsap.utils.selector(root)
  const map=find('.method-map')
  setPhase('dataset-zoom')
  gsap.set(map,{display:'block',autoAlpha:1,scale:1,transformOrigin:'13% 44%'})
  gsap.set(find('.fusion-view'),{display:'none'})
  tl.to(map,{autoAlpha:0,scale:1.18,duration:.63,ease:'power1.inOut'},0)
    .set(map,{display:'none'},.64)
    .to(motion,{datasetZoom:1,duration:1.88,ease:'power2.inOut'},.1)
    .fromTo(find('.dataset-overview, .event-key'),{autoAlpha:0,y:18},{autoAlpha:1,y:0,duration:.72,ease:'power2.out'},1.38)
    .call(setPhase,['dataset'])
}
