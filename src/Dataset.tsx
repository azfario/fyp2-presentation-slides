import { Html, Stars, useTexture } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { createRef, useMemo, useRef } from 'react'
import * as T from 'three'
import { asset, globePoint } from './Globe'
import { events } from './events'
import { SolarWing } from './Monitoring'
import { Box } from './Neighbourhood'
import type { RescueMotion } from './Rescue'

export const channelFiles=Array.from({length:15},(_,i)=>asset('sen1/band-'+i+'.webp'))
const smooth=T.MathUtils.smootherstep
const mix=T.MathUtils.lerp
const rad=T.MathUtils.degToRad
const [,indiaLon,indiaLat]=events.find(([name])=>name==='India')!
const radius=2.5

type EventName = typeof events[number][0]
// Offsets and text widths use the same 1600 × 900 coordinates as the SVG.
// Neighbouring sites point in different directions even near the horizon.
const callouts: Record<EventName, [number,number,number]>={
  Bolivia:[-66,-27,90], Paraguay:[45,43,115],
  Ghana:[-66,-38,90], Nigeria:[-33,56,94], Somalia:[-24,56,105],
  Spain:[-30,-42,80], USA:[0,-48,169],
  Pakistan:[-51,-59,112], India:[50,-35,75], Cambodia:[81,-10,126], 'Sri-Lanka':[38,59,114],
}

function EventMarker({name,lon,lat,label,motion}:{
  name:EventName;lon:number;lat:number;label:React.RefObject<SVGGElement|null>;motion:RescueMotion
}){
  const selected=name==='India'
  const [dx,dy,width]=callouts[name]
  const point=useMemo(()=>globePoint(lon,lat,radius+.02),[lon,lat])
  const marker=useRef<T.Group>(null!)
  const wave=useRef<T.Mesh<T.RingGeometry,T.MeshBasicMaterial>>(null!)
  const view=useMemo(()=>new T.Vector3(),[])
  useFrame(({camera})=>{
    const t=motion.fusion
    const pulse=motion.reduced?.25:(motion.seconds*.65+(lon+180)*.012)%1
    const parent=marker.current.parent!
    parent.worldToLocal(view.copy(camera.position))
    const horizon=smooth(view.dot(point)/point.lengthSq(),1.01,1.34)
    const limit=smooth(motion.datasetZoom,.65,.95)*horizon*(selected?1:1-smooth(t,.2,1.32))
    const node=label.current
    if(node){
      const opacity=smooth(motion.datasetZoom,.78,1)*horizon*(1-smooth(t,0,.28))
      node.style.opacity=String(opacity)
      node.style.visibility=opacity>0?'visible':'hidden'
      if(opacity>0){
        parent.localToWorld(view.copy(point)).project(camera)
        const x=(view.x+1)*800, y=(1-view.y)*450
        const shift=Math.min(dx,1582-width/2-x)
        const gap=12/Math.hypot(shift,dy)
        node.setAttribute('transform',`translate(${x} ${y})`)
        node.children[0].setAttribute('d',`M${shift*gap} ${dy*gap} L${shift} ${dy}`)
        node.children[1].setAttribute('transform',`translate(${shift} ${dy})`)
      }
    }
    marker.current.visible=limit>0
    marker.current.scale.setScalar(limit*(1+(selected?smooth(t,1.2,2.35)*.72:0)))
    parent.getWorldQuaternion(marker.current.quaternion).invert().multiply(camera.quaternion)
    wave.current.scale.setScalar(1+pulse*1.2)
    wave.current.material.opacity=.88*(1-pulse)
  })
  return <group ref={marker} position={point}>
    <mesh renderOrder={12}><circleGeometry args={[.047,24]}/><meshBasicMaterial transparent depthTest={false} color="#fff5b7"/></mesh>
    <mesh renderOrder={11}><ringGeometry args={[.072,.086,36]}/><meshBasicMaterial transparent depthTest={false} color="#ffb259"/></mesh>
    <mesh ref={wave} renderOrder={10}><ringGeometry args={[.09,.099,36]}/><meshBasicMaterial transparent depthWrite={false} depthTest={false} color="#ffd582"/></mesh>
  </group>
}

function Orbiter({side,motion}:{side:number;motion:RescueMotion}){
  const satellite=useRef<T.Group>(null!)
  const beam=useRef<T.Mesh<T.ConeGeometry,T.MeshBasicMaterial>>(null!)
  const target=useMemo(()=>new T.Vector3(),[])
  const axis=useMemo(()=>new T.Vector3(0,1,0),[])
  const vector=useMemo(()=>new T.Vector3(),[])
  const radar=side<0
  useFrame(()=>{
    const t=motion.fusion
    const theta=2.62-1.54*smooth(t,.42,2.99)-.27*smooth(t,2.72,5.36)
    const craft=satellite.current
    craft.position.set(side*4.6*Math.sin(theta),.55+.43*Math.sin(theta*2.4+side),5.3*Math.cos(theta))
    craft.rotation.set(.19,side*(-.32+.6*Math.cos(theta)),side*(.15+.2*Math.cos(theta)))
    craft.scale.setScalar(.418*smooth(t,.5,1.56)*(1-smooth(t,4.35,5.54)))
    const light=beam.current
    light.visible=t>2.25 && t<5.14
    if(light.visible){
      target.set(.14*Math.sin((t-2.25)*4.3),.09*Math.cos((t-2.25)*4.3),2.48)
      vector.copy(craft.position).sub(target)
      light.position.copy(target).lerp(craft.position,.5)
      light.scale.set(.27,vector.length(),.27)
      light.quaternion.setFromUnitVectors(axis,vector.normalize())
      light.material.opacity=smooth(t,2.25,2.9)*(1-smooth(t,4.24,5.14))*(.32+.075*Math.sin(9*t))
    }
  })
  return <>
    <group ref={satellite}>
      <SolarWing side={-1}/><SolarWing side={1}/>
      <Box at={[0,0,0]} size={[1.6,1.28,1.12]} color="#e7eaf2"/>
      <Box at={[0,0,.59]} size={[1.42,1.12,.12]} color="#dca24a"/>
      <Box at={[0,.71,-.12]} size={[1.04,.22,.85]} color="#b99143"/>
      {radar?<group rotation-x={-.28} position={[0,-.59,.99]}>
        <Box at={[0,0,0]} size={[4.82,.68,.12]} color="#c5d4cf"/>
        {Array.from({length:12},(_,i)=><Box key={i} at={[(i-5.5)*.395,0,.075]} size={[.36,.6,.025]} color="#9c773b"/>)}
        <Box at={[0,0,.1]} size={[4.7,.032,.015]} color="#fff3d0"/>
      </group>:<group position={[0,0,.79]} rotation-x={Math.PI/2}>
        <mesh><cylinderGeometry args={[.55,.49,.52,36]}/><meshStandardMaterial color="#26354b"/></mesh>
        <mesh position={[0,.27,0]}><cylinderGeometry args={[.43,.43,.05,36]}/><meshStandardMaterial color="#386ea6"/></mesh>
        <mesh position={[0,.31,0]}><cylinderGeometry args={[.31,.31,.05,36]}/><meshStandardMaterial color="#072035"/></mesh>
      </group>}
    </group>
    <mesh ref={beam}>
      <coneGeometry args={[1,1,36,1,true]}/>
      <meshBasicMaterial color={radar?'#64adff':'#5cffe2'} transparent side={T.DoubleSide} depthWrite={false} blending={T.AdditiveBlending}/>
    </mesh>
  </>
}

function BandStack({motion}:{motion:RescueMotion}){
  const bands=useTexture(channelFiles)
  const layers=useRef<T.Group[]>([])
  useFrame(()=>{
    const t=motion.fusion
    layers.current.forEach((layer,i)=>{
      const radar=i<2
      const u=smooth(t,5.46+(radar?i*.23:.36+(14-i)*.153),6.54+(radar?i*.23:.36+(14-i)*.153))
      layer.visible=u>0
      if(!layer.visible)return
      const k=(i-7)/7
      layer.position.set(mix(radar?-5.04:5.04,k*1.62,u),mix(.91,1.16-.21*k,u)+.47*Math.sin(u*Math.PI),-.11*k)
      // Open a path between the centre bands as the camera passes through.
      const pass=smooth(t,10.3,11)
      layer.position.x+=((i<7?-1:1)*.38+k*.5)*pass
      layer.rotation.set(-.09*u,-1.02*u-.49*pass,.025*u)
      layer.scale.setScalar(mix(2.45,1.68,u))
    })
  })
  return <group>{bands.map((map,i)=><group key={i} ref={node=>{if(node)layers.current[i]=node}}>
    <mesh>
      <planeGeometry/>
      <meshBasicMaterial map={map} color={i<2?'#4a9dff':'#37e6b9'} toneMapped={false} side={T.DoubleSide}/>
    </mesh>
    <lineSegments>
      <edgesGeometry args={[unitPlane]}/>
      <lineBasicMaterial color={i<2?'#acd9ff':'#84ffdc'}/>
    </lineSegments>
  </group>)}</group>
}
const unitPlane=new T.PlaneGeometry()

export function Dataset({motion,paused}:{motion:RescueMotion;paused:boolean}){
  const [earth]=useTexture([asset('earth-blue-marble.webp')])
  const labels=useMemo(()=>events.map(()=>createRef<SVGGElement>()),[])
  const globe=useRef<T.Group>(null!)
  const orbit=useRef<T.Group>(null!)
  const uniforms=useMemo(()=>({photo:{value:earth}}),[earth])
  useFrame((_,delta)=>{
    const t=motion.fusion
    if(!paused && t<0 && !motion.reduced)motion.longitude+=Math.min(.06,delta)*12
    const turn=smooth(t,0,2.35)
    const lon=motion.longitude
    const angle=rad(indiaLon-lon)
    const yaw=-Math.PI/2-rad(lon)-Math.atan2(Math.sin(angle),Math.cos(angle))*turn
    globe.current.rotation.set(rad(mix(13,indiaLat,turn)),yaw,0,'XYZ')
    const out=smooth(t,4.25,5.62)
    // The 16 × 9 world plane matches the panel centres in Methodology.
    const z=motion.datasetZoom
    globe.current.scale.setScalar(mix(.169,mix(1.185,1,turn),z)*(1-.999*out))
    globe.current.position.set(mix(-6.20,mix(3.44,0,turn),z),mix(1.67,.14*(1-turn),z)+.48*Math.sin(z*Math.PI),0)
    orbit.current.visible=t<5.62
  },-.5)
  return <>
    <Stars radius={68} depth={20} count={1800} factor={2.72} saturation={.1} speed={0}/>
    <ambientLight intensity={1.75}/>
    <directionalLight position={[4,6,6]} intensity={2.55}/>
    <Html fullscreen zIndexRange={[2,1]} style={{pointerEvents:'none'}}>
      <svg className="country-map" viewBox="0 0 1600 900">
        {events.map(([name],i)=>{
          const width=callouts[name][2]
          return <g key={name} ref={labels[i]} className="country-callout" visibility="hidden">
            <path stroke="#ffda8b" strokeWidth={1.7}/>
            <g>
              <rect x={-width/2} y={-17} width={width} height={34} rx={7}/>
              <text y={7} textAnchor="middle">{name==='USA'?'United States':name.replace('-',' ')}</text>
            </g>
          </g>
        })}
      </svg>
    </Html>
    <group ref={orbit}>
      <group ref={globe}>
        <mesh>
          <sphereGeometry args={[radius,144,96]}/>
          <shaderMaterial uniforms={uniforms}
            vertexShader={`varying vec2 p;varying vec3 n,eye;
              void main(){
                p=uv;n=normalMatrix*normal;
                vec4 pos=modelViewMatrix*vec4(position,1.);
                eye=-pos.xyz;gl_Position=projectionMatrix*pos;
              }`}
            fragmentShader={`varying vec2 p;varying vec3 n,eye;uniform sampler2D photo;
              void main(){
                float rim=pow(1.-abs(dot(normalize(n),normalize(eye))),3.);
                float sun=clamp(.77+.48*dot(n,normalize(vec3(-.65,.46,.55))),.24,1.22);
                vec3 color=texture2D(photo,p).rgb*sun+vec3(.01,.03,.05);
                gl_FragColor=vec4(color+vec3(.33,.66,1.)*rim,1.);
              }`}/>
        </mesh>
        {events.map(([name,lon,lat],i)=><EventMarker key={name} name={name} lon={lon} lat={lat} label={labels[i]} motion={motion}/>)}
      </group>
      <Orbiter side={-1} motion={motion}/>
      <Orbiter side={1} motion={motion}/>
    </group>
    <BandStack motion={motion}/>
  </>
}

