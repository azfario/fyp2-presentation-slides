import { useFrame } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import { useEffect, useMemo, useRef } from 'react'
import * as T from 'three'
import { asset } from './Globe'
import type { RescueMotion } from './Rescue'

const maps = ['half','quarter','eighth','fusion']
export const detailFiles = [asset('sen1/optical.webp'),
  ...['P1','P2'].flatMap(id=>[...maps.map(name=>asset('contribution/'+id+'-'+name+'.png')),asset('contribution/'+id+'.png')]),
  asset('contribution/P2-correction.png')]
export const columns = [194,460,693,900,1100,1410]
const start = [.12,.94,1.72,2.48,3.21,4.08]
const sizes = [196,157,126,98,121,191]
const cyan='#53ffec', blue='#63cfff'
const smooth=T.MathUtils.smoothstep
const point=(x:number,y:number)=>new T.Vector3((x-800)/100,(450-y)/100,0)

// Use the same upper-left 256 px patch that produced the feature tensors.
function PlaneStack({x,y,size,map,layers,tint,at,motion}:{
  x:number;y:number;size:number;map:T.Texture;layers:number;tint:string;at:number;motion:RescueMotion
}){
  const group=useRef<T.Group>(null!)
  const edge=useMemo(()=>new T.EdgesGeometry(new T.PlaneGeometry()),[])
  const plates=useRef<T.MeshBasicMaterial[]>([])
  const outlines=useRef<T.LineBasicMaterial[]>([])
  useEffect(()=>()=>edge.dispose(),[edge])
  useFrame(()=>{
    const u=smooth(motion.contribution,at,at+.55)
    const pending=at>9
    const guide=smooth(motion.contribution,-.22,.12)
    const outline=at<5 || pending ? guide*(.34+.34*(1-smooth(motion.contribution,.25,1.1))) : 0
    group.current.scale.setScalar(size/100*(.89+.11*u+.08*Math.sin(u*Math.PI)))
    group.current.rotation.y=(layers===1?0:-.82)-.22*(1-u)
    for(const m of plates.current) m.opacity=u
    for(const m of outlines.current) m.opacity=outline+u*(1-outline)
  })
  return <group ref={group} position={point(x,y)}>
    {Array.from({length:layers},(_,i)=>{
      const k=i-(layers-1)/2
      return <group key={i} position={[0,0,-k*.18]}>
        <mesh>
          <planeGeometry/>
          <meshBasicMaterial ref={m=>{if(m)plates.current[i]=m}} transparent map={map} color={layers===1?'white':tint} side={T.DoubleSide} toneMapped={false}/>
        </mesh>
        <lineSegments geometry={edge} position-z={.002}>
          <lineBasicMaterial ref={m=>{if(m)outlines.current[i]=m}} transparent color={tint} toneMapped={false}/>
        </lineSegments>
      </group>
    })}
  </group>
}

type Path = [number,number,number,number,number,number,boolean?]
const routes:Path[] = [
  [194,384,460,384,.53,1.1],[460,384,693,384,1.31,1.91],
  [693,384,900,384,2.12,2.7],[900,384,1100,384,2.86,3.45],
  [1100,384,1319,384,3.59,4.27],
  [693,384,898,631,5.72,7.02,true],[1100,384,898,631,6.04,7.02,true],
  [898,631,1270,384,7.72,9.1,true],[1270,384,1319,384,9.26,9.89,true],
]
function Trace({route,motion}:{route:Path;motion:RescueMotion}){
  const [x,y,tx,ty,begin,end,branch]=route
  const color=branch?cyan:blue
  const bead=useRef<T.Group>(null!)
  const guide=useRef<T.MeshBasicMaterial>(null!)
  const path=useMemo(()=>new T.CubicBezierCurve3(
    point(x,y),point(y>ty?tx:x,y),point(y<ty?x:tx,ty),point(tx,ty)
  ),[x,y,tx,ty])
  const thin=useMemo(()=>new T.TubeGeometry(path,80,.015,6,false),[path])
  const aura=useMemo(()=>new T.TubeGeometry(path,80,.053,6,false),[path])
  useEffect(()=>()=>{thin.dispose();aura.dispose()},[thin,aura])
  useFrame(()=>{
    const t=motion.contribution
    const u=smooth(t,begin,end)
    if(guide.current) guide.current.opacity=smooth(t,-.22,.19)
    const count=Math.round(80*u)*36
    thin.setDrawRange(0,count)
    aura.setDrawRange(0,count)
    const loop=t>=10.35 && branch && !motion.reduced
    const p=loop?((motion.seconds*.37+1-(begin-5.72)/4.17)%1)*4.17/(end-begin):u
    bead.current.visible=p>0 && p<1
    if(bead.current.visible) {
      path.getPointAt(p,bead.current.position)
      bead.current.position.z=.04
    }
  })
  return <>
    {!branch && <mesh position-z={-.14}>
      <tubeGeometry args={[path,40,.01,5,false]}/>
      <meshBasicMaterial ref={guide} transparent color="#255777"/>
    </mesh>}
    <mesh geometry={thin} position-z={-.1}><meshBasicMaterial color={color} toneMapped={false}/></mesh>
    <mesh geometry={aura} position-z={-.1}><meshBasicMaterial transparent opacity={branch ? .53 : .11} color={color} blending={T.AdditiveBlending} depthWrite={false}/></mesh>
    <group ref={bead}>
      <mesh><sphereGeometry args={[.057,16,12]}/><meshBasicMaterial color="white"/></mesh>
      {[.1,.16,.24].map(r=><mesh key={r}><sphereGeometry args={[r,16,12]}/><meshBasicMaterial transparent opacity={.025/r} depthWrite={false} color={color} blending={T.AdditiveBlending}/></mesh>)}
    </group>
  </>
}

export function ContributionLab({motion,improved}:{motion:RescueMotion;improved:boolean}){
  const textures=useTexture(detailFiles)
  const add=useRef<T.Group>(null!)
  const images=useMemo(()=>textures.map((texture,i)=>{
    const map=texture.clone()
    if(i===0||i===5||i===10){
      map.repeat.set(.5,.5)
      map.offset.set(0,.5)
    }
    if(i!==0) map.magFilter=T.NearestFilter
    map.colorSpace=T.SRGBColorSpace
    map.needsUpdate=true
    return map
  }),[textures])
  useEffect(()=>()=>images.forEach(m=>m.dispose()),[images])
  useFrame(()=>{
    if(add.current) add.current.scale.setScalar(smooth(motion.contribution,8.6,9.12))
  })
  return <>
    {routes.map((r,i)=><Trace key={i} route={r} motion={motion}/>)}
    {columns.map((x,i)=><PlaneStack key={i} x={x} y={384} layers={[1,3,4,5,4,1][i]}
      map={images[i+(improved && i>0?5:0)]} size={sizes[i]} tint={i===5&&improved?cyan:blue}
      at={i===5&&improved?9.62:start[i]} motion={motion}/>)}
    {improved && <>
      <PlaneStack x={898} y={631} size={132} layers={4} map={images[11]} tint={cyan} at={6.9} motion={motion}/>
      <group ref={add} position={point(1270,384)}>
        <mesh><circleGeometry args={[.26,48]}/><meshBasicMaterial color="#06394b"/></mesh>
        <mesh><ringGeometry args={[.25,.275,48]}/><meshBasicMaterial color={cyan}/></mesh>
        {[0,Math.PI/2].map(z=><mesh key={z} rotation-z={z} position-z={.01}>
          <planeGeometry args={[.29,.045]}/><meshBasicMaterial color="white"/>
        </mesh>)}
      </group>
    </>}
  </>
}
