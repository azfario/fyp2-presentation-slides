import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as T from 'three'
import { elevation } from './Town'
import type { SceneMotion } from './Neighbourhood'
import { residentPath } from './BridgePaths'

export interface RescueMotion extends SceneMotion {
  walkStart: number
  stormTime: number
  help: number
  climb: number
  focus: number
  sweep: number
  cursor: number
  analysis: number
  research: number
  datasetZoom: number
  longitude: number
  fusion: number
  modelFrom: number
  modelStep: number
  contribution: number
  modelMix: number
  modelFade: number
}

export const dryRescue: RescueMotion = {
  seconds: 0, flythrough: 0, overcast: 0, flood: 0, rain: 0, reduced: false, walkStart: 0, stormTime: -1, help: 0, climb: 0, focus: 0, sweep: 0, cursor: 1, analysis: 0, research: 0, datasetZoom: 1, longitude: 23, fusion: -1, modelFrom: -1, modelStep: 0, modelMix: 1, modelFade: 0, contribution: 0,
}
export const floodDuration=8.4
export const atBridge: RescueMotion = { ...dryRescue, overcast:1, flood:1, rain:1, stormTime:floodDuration }
export const callingForHelp: RescueMotion = { ...atBridge, help:1 }

const {sin,cos,PI}=Math
const {smoothstep}=T.MathUtils
// Two neighbours take each approach. Outer lanes turn from the avenues,
// inner lanes follow the cross street. Each lane ends at its own place.
const residents=[
  {shirt:'#ffad32',legs:'#203953',skin:'#b97049',hair:'cap',size:.67},
  {shirt:'#34d1bf',legs:'#213551',skin:'#e8a77e',hair:'scarf',size:.62},
  {shirt:'#f36554',legs:'#323b53',skin:'#cc8158',hair:'short',size:.69},
  {shirt:'#79beff',legs:'#27375c',skin:'#945735',hair:'bun',size:.6},
  {shirt:'#fe7655',legs:'#313858',skin:'#d28f60',hair:'bun',size:.63},
  {shirt:'#42abff',legs:'#213245',skin:'#905335',hair:'short',size:.68},
  {shirt:'#efd4ff',legs:'#3a3056',skin:'#d28f69',hair:'scarf',size:.64},
  {shirt:'#ffc85b',legs:'#344459',skin:'#bb7956',hair:'short',size:.58},
]
const lead=0
// Articulated skeletons share one instanced surface for skin, clothing and shoes.
function crowdRig(){
  const pieces:T.Object3D[]=[], colors:T.Color[]=[]
  function joint(parent:T.Object3D,x:number,y:number,z:number){
    const j=new T.Object3D()
    j.position.set(x,y,z)
    parent.add(j)
    return j
  }
  function part(parent:T.Object3D,x:number,y:number,z:number,w:number,h:number,d:number,color:string){
    const node=joint(parent,x,y,z)
    node.scale.set(w,h,d)
    pieces.push(node)
    colors.push(new T.Color(color))
    return node
  }
  const rigs=residents.map(({shirt,skin,hair,legs,size},i)=>{
    const root=new T.Object3D()
    root.scale.setScalar(size)
    const hips=joint(root,0,.47,0)
    const torso=joint(hips,0,0,0)
    const dark='#221e26', scarf=hair==='scarf'
    const scarfColor=i===1?'#0f6676':'#814876'
    part(hips,0,0,0,.117,.078,.086,legs)
    part(torso,0,.147,0,.143,.193,.094,shirt)
    part(torso,0,.257,0,.161,.081,.091,shirt)
    part(torso,0,.044,0,.126,.097,.09,shirt)
    part(torso,0,.315,0,.067,.085,.062,skin)
    // Jacket seams, cuffs and jersey stripes help track individuals in rain.
    if(i===0||i===5){
      part(torso,0,.17,.088,.005,.155,.008,'#263342')
      part(torso,0,.268,.091,.01,.022,.012,'#fbefcf')
      for(const side of [-1,1])part(torso,.073*side,.077,.073,.005,.041,.007,'#384454').rotation.z=-side*.48
    }else if(i===2||i===7){
      for(const y of [.182,.221])part(torso,0,y,.032,.143,.013,.067,'#ffe7bb')
    }
    if(scarf)part(torso,0,.024,0,.153,.149,.109,shirt)
    const head=joint(torso,0,.41,.012)
    part(head,0,0,0,.095,.119,.098,skin)
    if(scarf){
      part(head,0,.003,-.028,.114,.143,.112,scarfColor)
      part(head,0,-.116,-.028,.141,.084,.097,scarfColor)
      part(head,0,-.087,.045,.091,.057,.037,scarfColor)
    }else{
      part(head,0,.03,-.042,.103,.097,.078,dark)
      part(head,0,.083,-.008,.103,.055,.105,dark)
      if(hair==='bun')part(head,0,.094,-.101,.061,.061,.061,dark)
      if(hair==='cap'){
        part(head,0,.087,-.002,.111,.065,.115,'#f58c2c')
        part(head,0,.066,.105,.1,.012,.076,'#ec8022')
      }else part(head,-.043,.069,.056,.069,.041,.045,dark).rotation.z=.31
    }
    for(const side of [-1,1]){
      if(!scarf)part(head,side*.094,-.008,.001,.015,.026,.016,skin)
      part(head,side*.04,.008,.089,.008,.012,.006,dark)
      part(head,side*.04,.032,.085,.021,.005,.005,dark).rotation.z=-side*.28
    }
    part(head,0,-.015,.094,.011,.014,.014,skin)
    const mouth=part(head,0,-.053,.087,.018,.005,.007,'#552734')
    const limbs=[-1,1].map(side=>{
      const thigh=joint(hips,.062*side,0,0)
      part(thigh,0,-.1,0,.06,.146,.066,legs)
      const knee=joint(thigh,0,-.218,0)
      part(knee,0,-.099,0,.049,.138,.052,legs)
      const foot=joint(knee,0,-.204,0)
      part(foot,0,-.013,.033,.05,.033,.095,'#1a202c')
      part(foot,0,-.033,.038,.051,.013,.096,'#deebe9')
      const shoulder=joint(torso,side*.145,.256,0)
      const elbow=joint(shoulder,0,-.165,0)
      part(shoulder,0,-.075,0,.047,.12,.051,shirt)
      part(elbow,0,-.081,0,.036,.11,.038,(scarf||i===0||i===5)?shirt:skin)
      if(i===5||i===0)part(elbow,0,-.152,0,.033,.019,.035,'#32435b')
      part(elbow,0,-.201,0,.034,.057,.027,skin)
      part(elbow,-side*.026,-.187,.012,.013,.028,.016,skin)
      return {side,thigh,knee,foot,shoulder,elbow}
    })
    return {root,hips,torso,head,mouth,limbs}
  })
  const surface=new T.InstancedMesh(new T.SphereGeometry(1,16,12),new T.MeshStandardMaterial({roughness:.82}),pieces.length)
  surface.instanceMatrix.setUsage(T.DynamicDrawUsage)
  surface.frustumCulled=false
  colors.forEach((color,i)=>surface.setColorAt(i,color))
  const shadows=new T.InstancedMesh(new T.CircleGeometry(1,20),new T.MeshBasicMaterial({color:'#071021',transparent:true,opacity:.34,depthWrite:false}),residents.length)
  shadows.frustumCulled=false
  const shadow=new T.Object3D()
  function update(m:RescueMotion,anchor:T.Group){
    rigs.forEach(({root,hips,torso,head,mouth,limbs},i)=>{
      const {x,z,y,yaw,arrived,running,walkingSpeed,cycle}=residentPath(i,m,elevation)
      const tick=m.seconds+i*1.9
      const wave=arrived*(.94+.06*sin(tick*2))*(i===lead?1:.42+.58*smoothstep(sin(tick*1.49),-.97,-.3))
      const stride=.41*walkingSpeed+.88*running
      root.position.set(x,y,z)
      root.rotation.y=yaw
      hips.position.y=.469+stride*(.014-.031*cos(2*cycle))
      torso.rotation.z=arrived*(sin(tick*2.45)*.044+.036*cos(i*2))
      torso.rotation.x=running*.24-arrived*.08
      torso.rotation.y=sin(cycle)*stride*.15
      head.rotation.x=-.13*running-.21*arrived+.04*sin(tick*3.3)
      head.rotation.y=.14*sin(tick*1.9)+.07*sin(tick*4.2)
      mouth.scale.y=.005+arrived*(.011+.006*cos(tick*4))
      for(const {side,thigh,knee,foot,shoulder,elbow} of limbs){
        const swing=side*sin(cycle)*stride
        const lift=Math.max(0,side*cos(cycle))
        thigh.rotation.x=-swing-.15*stride
        knee.rotation.x=(.16+lift*(.57+running*.84))*stride
        foot.rotation.x=-(thigh.rotation.x+knee.rotation.x)*.82
        const raised=(side===[-1,-1,-1,1,1,1,1,-1][i]||i===6)?wave:0
        shoulder.rotation.set(swing*.85*(1-arrived)-.14*arrived,0,side*(.13+raised*(2.42+.33*sin(tick*5.6))),'ZXY')
        elbow.rotation.x=-.12-.9*running-.35*arrived
        elbow.rotation.z=side*raised*(.49+.32*cos(tick*6.1))
      }
      root.updateMatrixWorld(true)
      shadow.position.set(x,y+.006,z)
      shadow.scale.set(.123,.087,1)
      shadow.rotation.set(-PI/2,0,x< -3.52&&x>-5.06?.362:x>.54&&x<3.51?-.2:0,'ZXY')
      shadow.updateMatrix()
      shadows.setMatrixAt(i,shadow.matrix)
      if(i===lead)anchor.position.set(x,y+residents[i].size*1.28,z)
    })
    pieces.forEach((piece,i)=>surface.setMatrixAt(i,piece.matrixWorld))
    surface.instanceMatrix.needsUpdate=true
    shadows.instanceMatrix.needsUpdate=true
  }
  return {surface,shadows,update}
}

export function Residents({motion}:{motion:RescueMotion}){
  const rig=useMemo(crowdRig,[])
  const anchor=useRef<T.Group>(null!)
  const bubble=useRef<HTMLSpanElement>(null)
  useEffect(()=>()=>{for(const mesh of [rig.surface,rig.shadows]){
    mesh.dispose()
    mesh.geometry.dispose()
    mesh.material.dispose()
  }},[rig])
  useFrame(()=>{
    rig.update(motion,anchor.current)
    if(bubble.current){
      bubble.current.style.opacity=String(motion.help)
      bubble.current.style.visibility=motion.help>.01?'visible':'hidden'
    }
  },-.5)
  return <group position={[0,0,100]}>
    <primitive object={rig.shadows}/>
    <primitive object={rig.surface}/>
    <pointLight position={[-1.3,3.3,3.5]} intensity={6.8} distance={5.4} color="#fff3df"/>
    <group ref={anchor}>
      <Html style={{pointerEvents:'none'}} zIndexRange={[3,1]}>
        <span ref={bubble} className="help-bubble" style={{visibility:'hidden',opacity:0}}>Help!</span>
      </Html>
    </group>
  </group>
}
