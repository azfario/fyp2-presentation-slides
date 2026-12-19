import { Methodology } from './Methodology'
import gsap from 'gsap'
import { asset } from './Globe'
import { events } from './events'
import type { RescueMotion } from './Rescue'

const data=[
  ['Flood events','11'],['Geographical coverage','120,406 km²'],['Continents','6'],
  ['Biomes','14'],['Ecoregions','357']
]
const sensors=[
  ['Sentinel-1','Synthetic Aperture Radar','2 channels','VV and VH polarisation','Day and night observation','Can penetrate clouds'],
  ['Sentinel-2','Multispectral optical imagery','13 channels','Spectral information','Land and water characteristics','Complementary spectral information']
]

export function FusionOverlay({overlayRef,overview=false}:{overview?:boolean;overlayRef?:React.RefObject<HTMLElement|null>}){
  return <section className="fusion-copy" ref={overlayRef}>
    {overlayRef && <Methodology hidden={!overview}/>}
    {!overview && <>
    <div className="dataset-overview">
      <h1>Sen1Floods11 <em>Dataset</em></h1>
      <dl>{data.map(([key,value])=><div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>
      <p>Bonafilia et al. (2020)</p>
    </div>
    <div className="event-key"><i/>Flood event locations
      <span className="sr-only">{' '+events.map(([name])=>name==='USA'?'United States':name.replace('-',' ')).join(', ')}</span>
    </div>
    <div className="fusion-view">
      <h1>Multimodal Satellite Data Fusion</h1>
      {sensors.map(([name,description,channels,...specs],i)=>
        <section key={name} className={'sensor sensor-'+i}>
          <h2>{name}</h2>
          <div className="sensor-data">
            <img src={asset('sen1/'+(i?'optical':'radar')+'.webp')} alt={description}/>
            <h3>{description}</h3>
            <strong>{channels}</strong>
            <ul>{specs.map(spec=><li key={spec}>{spec}</li>)}</ul>
          </div>
        </section>)}
      <div className="tile-id">India · Sen1Floods11 · 900498</div>
      <div className="fusion-total"><strong>2</strong> + <strong>13</strong> = 15 Input Channels</div>
      <figure className="truth-mask">
        <img src={asset('sen1/mask.png')} alt="Hand-labelled water in cyan"/>
        <figcaption>Ground truth water mask</figcaption>
      </figure>
    </div>
    </>}
  </section>
}

export function animateDataset(tl:gsap.core.Timeline,root:HTMLElement,motion:RescueMotion,
  fusion:boolean,instant:boolean,setPhase:(phase:string)=>void){
  const find=gsap.utils.selector(root)
  gsap.set(find('.method-map'),{display:'none'})
  const overview=find('.dataset-overview, .event-key')
  const view=find('.fusion-view')
  const parts=find('.fusion-view h1, .sensor h2, .sensor-data, .tile-id, .fusion-total, .truth-mask')
  gsap.set([...overview,...parts],{clearProps:'opacity,visibility,transform'})
  if(!fusion){
    motion.fusion=-1
    setPhase('dataset')
    gsap.set(view,{display:'none'})
    gsap.set(overview,{display:'block'})
    if(!instant)tl.fromTo(overview,{autoAlpha:0,y:16},{autoAlpha:1,y:0,duration:.76},0)
    else tl.to({},{duration:.1})
    return
  }
  motion.fusion=instant?10:0
  gsap.set(view,{display:'block'})
  if(instant){
    gsap.set(overview,{display:'none'})
    setPhase('fused')
    tl.to({},{duration:.1})
    return
  }
  setPhase('satellites')
  const reveal=(selector:string,at:number)=>tl.fromTo(find(selector),{autoAlpha:0,y:14},{autoAlpha:1,y:0,duration:.55,ease:'power2.out'},at)
  tl.to(motion,{fusion:10,duration:10,ease:'none'},0)
    .to(overview,{autoAlpha:0,duration:.42},0)
    .set(overview,{display:'none'},.43)
  reveal('.fusion-view h1',.6)
  reveal('.sensor h2',1.43)
  tl.call(setPhase,['paired-scan'],2.4)
  reveal('.tile-id',2.66)
  tl.call(setPhase,['imagery-pair'],4.55)
  reveal('.sensor-data',4.65)
  tl.call(setPhase,['stacking'],5.5)
  reveal('.fusion-total',7.93)
  reveal('.truth-mask',8.78)
  tl.call(setPhase,['fused'],10)
}

