import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as T from 'three'
import { Box } from './Neighbourhood'
import type { RescueMotion } from './Rescue'

type Point=[number,number,number]

function LightBar({at,size,color='#a5eafb'}:{at:Point;size:Point;color?:string}){
  return <mesh position={at}>
    <boxGeometry args={size}/><meshBasicMaterial color={color}/>
  </mesh>
}

function Display({at,width,map,label}:{at:Point;width:number;map:T.Texture;label:string}){
  const height=width*9/16
  const caption=useMemo(()=>{
    const canvas=document.createElement('canvas')
    canvas.width=1024
    canvas.height=64
    const ctx=canvas.getContext('2d')!
    ctx.fillStyle='#0b2030'
    ctx.fillRect(0,0,1024,64)
    ctx.fillStyle='#71ead6'
    ctx.fillRect(16,20,24,24)
    ctx.fillStyle='#ddf5ff'
    ctx.font='600 31px Arial'
    ctx.fillText(label,62,43)
    for(let i=0;i<4;i++)ctx.fillRect(975+i*9,40-5*i,5,5+i*5)
    const texture=new T.CanvasTexture(canvas)
    texture.colorSpace=T.SRGBColorSpace
    return texture
  },[label])
  useEffect(()=>()=>caption.dispose(),[caption])
  return <group position={at}>
    <Box at={[0,width*.032,-.068]} size={[width*1.022,height+width*.087,.13]} color="#07121d"/>
    <mesh position={[0,height/2+width*.03125,0]}>
      <planeGeometry args={[width,width/16]}/><meshBasicMaterial map={caption}/>
    </mesh>
    <mesh><planeGeometry args={[width,height]}/><meshBasicMaterial map={map} toneMapped={false}/></mesh>
  </group>
}

function Shape({at,scale,color}:{at:Point;scale:Point;color:string}){
  return <mesh position={at} scale={scale}><sphereGeometry args={[1,28,20]}/><meshStandardMaterial color={color} roughness={.76}/></mesh>
}

function Analyst({x,turn,shirt,hair,motion}:{x:number;turn:number;shirt:string;hair:boolean;motion:RescueMotion}){
  const head=useRef<T.Group>(null!)
  const hand=useRef<T.Group>(null!)
  useFrame(()=>{
    const t=motion.reduced?0:motion.seconds
    head.current.rotation.y=turn+.23*Math.sin(t*1.15+x)
    head.current.rotation.x=.12+.13*Math.cos(t*1.15+x)
    hand.current.position.x=.044*Math.sin(t*2.2+x)
  })
  return <group position={[x,0,4.23]} rotation-y={turn}>
    <Box at={[0,.42,0]} size={[.12,.83,.12]} color="#19252f"/>
    <Box at={[0,.75,0]} size={[.92,.14,.79]} color="#131f28"/>
    <Shape at={[0,1.204,-.06]} scale={[.42,.59,.255]} color={shirt}/>
    <Shape at={[0,1.49,-.075]} scale={[.486,.226,.246]} color={shirt}/>
    <Shape at={[0,1.675,-.077]} scale={[.131,.172,.141]} color="#ad6b4c"/>
    <group ref={head} position={[0,1.958,-.117]}>
      <Shape at={[0,0,0]} scale={[.245,.323,.254]} color="#af7452"/>
      <Shape at={[0,.099,.035]} scale={[.264,.272,.283]} color="#201b21"/>
      <Shape at={[0,-.029,.121]} scale={[.234,.249,.176]} color="#211e22"/>
      {hair && <Shape at={[.04,-.094,.289]} scale={[.157,.145,.144]} color="#261f21"/>}
      <mesh position={[0,.101,0]}><torusGeometry args={[.295,.03,12,32,Math.PI]}/><meshStandardMaterial color="#1d2b34"/></mesh>
      {[-1,1].map(s=><group key={s}>
        <Shape at={[s*.258,.018,.016]} scale={[.068,.126,.097]} color="#17222c"/>
        <Shape at={[s*.319,.018,.016]} scale={[.012,.067,.056]} color="#448391"/>
      </group>)}
    </group>
    {[-1,1].map(s=><group key={s}>
      <group position={[.432*s,1.317,-.118]} rotation-x={.39}>
        <Shape at={[0,0,0]} scale={[.124,.292,.126]} color={shirt}/>
      </group>
      <Shape at={[s*.433,1.135,-.456]} scale={[.108,.089,.314]} color={shirt}/>
      <group ref={s===1?hand:undefined}>
        <Shape at={[s*.437,1.115,-.816]} scale={[.086,.049,.153]} color="#be7f59"/>
      </group>
    </group>)}
    <group rotation-x={.09} position={[0,1.15,.242]}>
      <Shape at={[0,0,0]} scale={[.486,.486,.128]} color="#0b151f"/>
      <Shape at={[0,.03,.056]} scale={[.421,.42,.088]} color="#263c4a"/>
      <Box at={[0,-.23,.16]} size={[.117,.69,.095]} color="#111f2c"/>
      <Box at={[0,-.05,.162]} size={[.64,.061,.058]} color="#111f2c"/>
    </group>
  </group>
}

function Desk({x,dry,wet}:{x:number;dry:T.Texture;wet:T.Texture}){
  return <group position={[x,0,3]}>
    <Box at={[0,.99,0]} size={[3.46,.11,1.37]} color="#485863"/>
    <Box at={[0,.86,.57]} size={[3.43,.2,.09]} color="#182c3d"/>
    <LightBar at={[0,.934,.676]} size={[3.37,.013,.018]} color="#39889e"/>
    {[-1,1].map(side=><group key={side}>
      <Box at={[side*1.546,.45,0]} size={[.105,.9,1.12]} color="#203347"/>
      <group position={[side*.745,0,-.22]} rotation-y={-side*.17}>
        <Box at={[0,1.076,0]} size={[.5,.038,.31]} color="#18242c"/>
        <Box at={[0,1.254,0]} size={[.075,.41,.067]} color="#172025"/>
        <Display at={[0,1.655,0]} width={1.414} map={side===1?wet:dry} label={side===1?'Current image':'Reference image'}/>
      </group>
    </group>)}
    <Box at={[-.075,1.069,.356]} size={[.823,.035,.28]} color="#0b141a"/>
    {Array.from({length:5},(_,i)=><Box key={i} at={[-.075,1.09,.254+.05*i]} size={[.771,.015,.038]} color="#425463"/>)}
    <Shape at={[.46,1.085,.35]} scale={[.08,.046,.12]} color="#141d23"/>
    <pointLight position={[0,2.06,.24]} color="#81dfff" intensity={1.65} distance={3.75}/>
  </group>
}

export function Office({dry,wet,motion}:{dry:T.Texture;wet:T.Texture;motion:RescueMotion}){
  const pointer=useRef<T.Group>(null!)
  useFrame(()=>{
    const t=motion.reduced?0:motion.seconds
    pointer.current.scale.setScalar(motion.cursor*(1-T.MathUtils.smoothstep(motion.analysis,.4,1.55)))
    pointer.current.position.set(.79*Math.sin(t*.74),3.22+.47*Math.cos(t*.87),.018)
  })
  return <>
    <color attach="background" args={['#061427']}/>
    <hemisphereLight args={['#d7eeff','#54718a',1.09]}/>
    <directionalLight position={[-4,6,3]} intensity={1.3} color="#c4e1ff"/>
    <pointLight position={[.46,3.9,1.8]} intensity={15} distance={9} color="#91e5ff"/>
    <pointLight position={[4.5,3,4]} intensity={8} distance={7} color="#ffd393"/>
    <Box at={[0,2.8,-.41]} size={[21,7,.42]} color="#14283c"/>
    <Box at={[0,-.072,4]} size={[21,.14,14]} color="#162838"/>
    <Box at={[0,5.973,4]} size={[21,.16,14]} color="#1b2c3b"/>
    <LightBar at={[0,5.763,-.104]} size={[18,.041,.046]}/>
    <LightBar at={[0,.407,-.106]} size={[18,.02,.046]} color="#35677f"/>
    <Display at={[0,3.4,0]} width={6.4} map={wet} label="Sarawak   /   Simulated flood image"/>
    <group ref={pointer}>
      {[-1,1].map(s=><group key={s}>
        <LightBar at={[s*.215,0,0]} size={[.014,.26,.008]} color="#70fff2"/>
        <LightBar at={[0,s*.13,0]} size={[.43,.014,.008]} color="#70fff2"/>
      </group>)}
    </group>
    {[-1,1].map(s=><group key={s}>
      <LightBar at={[s*3.535,3.23,-.088]} size={[.022,4.573,.02]} color="#49adca"/>
      <Display at={[s*5.448,4.237,-.027]} width={3.16} map={dry} label="Reference image"/>
      <Display at={[s*5.448,2.024,-.027]} width={3.16} map={wet} label="Current image"/>
      <Desk x={s*1.77} dry={dry} wet={wet}/>
      <Desk x={s*5.35} dry={dry} wet={wet}/>
      <Analyst x={s*1.77} turn={s*.136} shirt={s===1?'#34586d':'#34465c'} hair={s===1} motion={motion}/>
      <Analyst x={s*5.35} turn={s*.104} shirt="#455a68" hair={s===-1} motion={motion}/>
    </group>)}
  </>
}
