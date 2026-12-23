import gsap from 'gsap'
import { asset } from './Globe'
import type { RescueMotion } from './Rescue'
import { rows } from './scores'
import './methodology.css'

const stages = ['Data Preparation','Data Preprocessing','Model Development','Model Evaluation','Comparative Analysis']

export function StageLabel({number}:{number:number}){
  const combined=number===4
  return <div key={number} className="stage-label">
    <b>{combined?'04–05':'0'+number}</b>{combined?'Model Evaluation and Comparative Analysis':stages[number-1]}
  </div>
}

const tile=(name:string)=>asset('sen1/'+name+'.webp')
function Preparation(){
  return <>
    <section className="method-source">
      <div className="method-orbit" aria-hidden="true"><i/></div>
      <h3>Sen1Floods11 dataset</h3>
    </section>
    <section className="method-sensors">
      {['radar','optical'].map((key,i)=><figure key={key}>
        <img src={tile(key)} alt={i?'Optical imagery':'Radar imagery'}/>
        <figcaption>Sentinel-{i+1}<small>{i?13:2} bands</small></figcaption>
      </figure>)}
    </section>
    <section>
      <h3>Fused input</h3>
      <div className="method-stack" aria-hidden="true">
        {['radar','band-1','band-13','band-8','band-4','band-6','optical'].map(name=>
          <img key={name} src={tile(name)} alt=""/>)}
      </div>
      <p>2 + 13 = <b>15 channels</b></p>
    </section>
  </>
}

function Preprocessing(){
  return <>
    <section>
      <h3>Sentinel-2<br/>standardisation</h3>
      <svg className="method-histogram" viewBox="0 0 200 66" aria-hidden="true">
        <path d="M4 61H196M100 4V61" stroke="currentColor" opacity=".4" strokeDasharray="4 3"/>
        {Array.from({length:19},(_,i)=>{
          const h=4+44*Math.exp(-((i-9)**2)/20)
          return <rect key={i} x={6+i*10} y={60-h} height={h} width="8" rx="1.5" fill="currentColor" opacity={.9-Math.abs(i-9)*.06}/>
        })}
        <path d="M4 53C53 53 62 5 100 5S147 53 196 53" fill="none" stroke="#eafff4" strokeWidth="2.5"/>
      </svg>
      <p>Per-band z-scores</p>
    </section>
    <section>
      <h3>Data augmentation</h3>
      <div className="method-transforms">
        {['Random crop','Flip','Rotate'].map((label,i)=><figure key={label}>
          <svg viewBox="0 0 44 44" fill="none" stroke="currentColor" strokeWidth="3.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={['M5 15V5H15M29 5H39V15M39 29V39H29M15 39H5V29M14 14H30V30H14Z','M4 22H40M12 14L4 22L12 30M32 14L40 22L32 30','M37 19A15 15 0 1 0 36 29M37 8V19H26'][i]}/>
          </svg>
          <figcaption>{label}</figcaption>
        </figure>)}
      </div>
    </section>
    <section><h3>Data splitting</h3>
      <div className="method-splits">
        <svg viewBox="0 0 68 130" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M34 65H46M46 16V114M46 16H67M46 49H67M46 81H67M46 114H67"/>
          {[77,65,53].map(y=><g key={y}>
            <path d={'M2 '+y+'v10a16 5 0 0 0 32 0v-10'} fill="#154738"/>
            <ellipse cx="18" cy={y} rx="16" ry="5" fill="#298765"/>
          </g>)}
        </svg>
        <div>{['Training','Validation','Hand Test','Bolivia Test'].map(label=><span key={label}>{label}</span>)}</div>
      </div>
    </section>
  </>
}

// Simplified feature paths. The lower Fast-SCNN correction joins the classifier scores.
function MiniModel({index}:{index:number}){
  const skip='M47 36Q48 8 62 8H116Q128 8 129 36'
  const paths=[
    'M9 40H213'+skip,
    'M9 40H21Q30 40 33 22H105Q118 22 128 40H213M21 40Q30 40 33 58H105Q118 58 128 40',
    'M9 43H213M55 43Q60 3 89 3H149Q162 3 169 43'+
      [15,29,57,71].map(y=>'M55 43C70 43 64 '+y+' 88 '+y+'H106Q118 '+y+' 132 43').join(''),
    'M9 36H213'+skip+'M36 36Q36 66 56 66H178Q194 66 194 36M129 36Q129 66 148 66'
  ]
  const stacks=[
    [[42,40,29],[85,40,16],[129,40,25],[171,40,20]],
    [[45,22,22],[87,22,22],[45,58,20],[87,58,14],[129,40,26],[171,40,20]],
    [[43,43,27],...[15,29,43,57,71].map(y=>[92,y,9]),[132,43,18],[169,43,27]],
    [[42,36,26],[85,36,16],[129,36,24],[165,36,17],[151,66,14]]
  ]
  return <svg viewBox="0 0 224 80" className="method-net" aria-hidden="true">
    <path d={paths[index]} stroke="currentColor" fill="none" strokeWidth="1.9"/>
    <path className="method-signal" d={paths[index]} stroke="#fff" fill="none" strokeWidth="2.5" strokeDasharray="7 96"/>
    {stacks[index].map(([x,y,h],i)=><g key={i} transform={'translate('+x+' '+y+') skewY(-18)'}>
      {[-10,-3,4].map((off,j)=><rect key={off} x={off} y={-h/2} width="13" height={h} rx="1.3"
        fill="currentColor" style={{filter:'brightness('+(0.5+j*.31)+')'}} stroke="#c6f6ff" strokeWidth=".9"/>)}
    </g>)}
    {index===3&&<g><circle cx="194" cy="36" r="8" stroke="currentColor" fill="#18283c" strokeWidth="2"/><path d="M189 36H199M194 31V41" stroke="white" strokeWidth="2"/></g>}
    <path d={'M211 '+(index===3?30:index===2?37:34)+'l11 6-11 6Z'} fill="currentColor"/>
  </svg>
}
const modelColors=['#4dceff','#4fefba','#c1a1ff','#ffbe69']
function Development(){
  return <section><h3>Four model configurations</h3>
    {rows.map(({name},i)=><figure className="method-model" key={name} style={{color:modelColors[i]}}>
      <MiniModel index={i}/>
      <figcaption>{name}{i===2?<small>MobileNetV2</small>:i===3?<small>Residual detail decoder</small>:null}</figcaption>
    </figure>)}
  </section>
}

const metrics=[
  ['Parameters','M4 5H28M4 16H28M4 27H28M10 2V8M21 13V19M13 24V30'],
  ['Operations (FLOPs)','M16 2L30 10L16 18L2 10ZM2 16L16 24L30 16M2 22L16 30L30 22'],
  ['Weight size','M3 9L16 2L29 9V23L16 30L3 23ZM3 9L16 16L29 9M16 16V30'],
  ['Peak GPU memory','M6 6H26V26H6ZM11 11H21V21H11ZM11 2V6M21 2V6M11 26V30M21 26V30M2 11H6M2 21H6M26 11H30M26 21H30'],
  ['Inference time','M16 7A11.5 11.5 0 1 0 16.01 7M16 7V2M12 2H20M16 18L21 13M25 10L28 7']
]
function Evaluation(){
  return <>
    <section><h3>Segmentation<br/>performance</h3>
      <div className="method-mask">
        <img src={tile('optical')} alt="Satellite tile"/><img src={asset('sen1/mask.png')} alt="Water mask"/>
      </div>
      <p>Mean Intersection<br/>over Union (mIoU)</p>
    </section>
    <section><h3>Computational<br/>efficiency</h3>
      {metrics.map(([name,d])=><div className="method-metric" key={name}>
        <svg aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d={d}/></svg>
        {name}
      </div>)}
    </section>
  </>
}

function Comparison(){
  return <>
    <section><h3>Performance<br/>comparison</h3>
      <svg viewBox="0 0 190 114" className="method-bars" aria-hidden="true">
        {[25,50,75,100].map(y=><path key={y} d={'M4 '+y+'H186'} stroke="#97ccf13d"/>)}
        {rows.map(({scores},i)=>{
          const h=scores[0]/100
          return <g key={i}><rect x={13+43*i} y={100-h} width="33" height={h} rx="2" fill={modelColors[i]}/>
            <text x={29.5+43*i} y={93-h} textAnchor="middle" fill="#f3faff" fontSize="12.5">{h.toFixed(2)}</text></g>
        })}
      </svg>
      <p>Validation IoU (%)<br/>across four models</p>
    </section>
    <section><h3>Overall assessment</h3>
      <svg className="method-scale" viewBox="0 0 180 130" aria-hidden="true" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <path d="M90 13V114M65 116H115M55 122H125" strokeWidth="5"/>
        <g className="method-beam">
          <path d="M30 36L90 22L150 36" strokeWidth="5"/>
          {[30,150].map((x,i)=><g key={x} transform={'translate('+x+' 36)'}>
            <path d="M-25 49L0 0L25 49" strokeWidth="2"/>
            <path d="M-26 49H26A27 17 0 0 1-26 49" fill={i?'#ffbc64':'#49d7ff'} stroke="none"/>
          </g>)}
        </g>
        <circle cx="90" cy="22" r="7" fill="#041320" strokeWidth="3"/>
      </svg>
      <p>Balance segmentation<br/>accuracy and<br/>computational efficiency</p>
    </section>
  </>
}

const diagrams=[Preparation,Preprocessing,Development,Evaluation,Comparison]
export function Methodology({hidden=false}:{hidden?:boolean}){
  return <div className="method-map" aria-hidden={hidden}>
    <h1>Research Methodology</h1>
    <ol>{diagrams.map((Diagram,i)=><li key={stages[i]}>
      <h2><span>0{i+1}</span>{stages[i]}</h2>
      <div className="method-content"><Diagram/></div>
      {i<4 && <svg className="method-arrow" viewBox="0 0 30 30" aria-hidden="true"><path d="M1 15H27M17 5L27 15L17 25"/></svg>}
    </li>)}</ol>
  </div>
}

export function animateMethodology(tl:gsap.core.Timeline,root:HTMLElement,instant:boolean){
  const find=gsap.utils.selector(root)
  gsap.set(find('.method-map'),{display:'block',scale:1,autoAlpha:1})
  gsap.set(find('.method-map li, .method-map h1, .method-arrow'),{clearProps:'transform,opacity,visibility'})
  const bars=find('.method-histogram rect, .method-bars rect')
  gsap.set(bars,{scaleY:1,transformOrigin:'50% 100%'})
  if(instant){tl.to({},{duration:.1});return}
  tl.fromTo(find('.method-map h1'),{autoAlpha:0,y:16},{autoAlpha:1,y:0,duration:.56},0)
    .fromTo(find('.method-map li'),{autoAlpha:0,yPercent:5},{autoAlpha:1,yPercent:0,duration:.62,stagger:.21,ease:'power2.out'},.12)
    .from(find('.method-histogram rect'),{scaleY:0,duration:.53,stagger:.014},.54)
    .from(find('.method-bars rect'),{scaleY:0,duration:.49,stagger:.05},1.0)
    .fromTo(find('.method-arrow'),{scaleX:0},{scaleX:1,duration:.4,stagger:.21,transformOrigin:'left'},.43)
}

export function zoomToDataset(tl:gsap.core.Timeline,root:HTMLElement,motion:RescueMotion,setPhase:(p:string)=>void){
  const find=gsap.utils.selector(root)
  const map=find('.method-map')
  setPhase('dataset-zoom')
  gsap.set(map,{display:'block',autoAlpha:1,scale:1,transformOrigin:'11.25% 31.45%'})
  gsap.set(find('.fusion-view'),{display:'none'})
  tl.to(map,{autoAlpha:0,scale:1.42,duration:.63,ease:'power1.inOut'},0)
    .set(map,{display:'none'},.64)
    .to(motion,{datasetZoom:1,duration:1.88,ease:'power2.inOut'},.1)
    .fromTo(find('.dataset-overview, .event-key'),{autoAlpha:0,y:18},{autoAlpha:1,y:0,duration:.72,ease:'power2.out'},1.38)
    .call(setPhase,['dataset'])
}
