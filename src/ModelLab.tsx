import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as T from 'three'
import { models, platformX } from './ModelOverlay'
import type { RescueMotion } from './Rescue'

// Each stack represents a stage, not a literal channel count. Edge times let
// the signal meet at fusion nodes even when parallel paths have different lengths.
type Stage = [x:number, y:number, height:number, layers:number, time:number]
type Link = [from:number, to:number, viaY?:number]
type Network = { stages: Stage[], links: Link[] }
const networks: Network[] = [
  { // Downsampling, global extractor and the short path into feature fusion
    stages:[[-4.57,0,1.24,3,0],[-2.25,0,.97,4,.24],[.25,.83,.68,5,.5],[2.64,0,.97,4,.76],[4.57,0,1.18,1,1]],
    links:[[0,1],[1,2],[2,3],[1,3,-.74],[3,4]],
  },
  { // BiSeNetV2 detail and semantic branches
    stages:[[-4.57,0,1.24,3,0],[-2.28,.73,.91,2,.23],[-.64,.73,.84,3,.4],[.96,.73,.8,3,.56],
      [-2.28,-.69,.75,3,.23],[-.64,-.69,.58,4,.4],[.96,-.69,.46,5,.56],[2.58,0,.94,3,.77],[4.57,0,1.18,1,1]],
    links:[[0,1],[1,2],[2,3],[3,7],[0,4],[4,5],[5,6],[6,7],[7,8]],
  },
  { // MobileNetV2, five ASPP paths, decoder and low-level skip
    stages:[[-4.57,-.15,1.24,3,0],[-2.56,-.15,.98,4,.24],
      ...[.83,.38,-.07,-.52,-.97].map((y,i):Stage=>[0,y,.35,2+i,.5]),
      [2.65,-.15,.96,4,.76],[4.57,-.15,1.18,1,1]],
    links:[[0,1],[1,7,1.18],...[2,3,4,5,6].flatMap((id):Link[]=>[[1,id],[id,7]]),[7,8]],
  },
  { // A5 retains the baseline and adds the resized correction to its scores
    stages:[[-4.57,0,1.24,3,0],[-2.83,.73,.86,3,.19],[-1.44,-.71,.76,4,.4],
      [1.22,.73,.86,4,.65],[1.15,-.71,.76,2,.65],[3.16,0,.56,0,.84],[4.57,0,1.18,1,1]],
    links:[[0,1],[1,2],[1,3],[2,3],[2,4],[3,5],[4,5],[5,6]],
  },
]

function texture(size:number, draw:(c:CanvasRenderingContext2D)=>void){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=size
  draw(canvas.getContext('2d')!)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return map
}

// Stylised river tiles are schematic, never a measured prediction.
function tile(color:string, kind:'input'|'feature'|'water'){
  return texture(256,c=>{
    c.fillStyle='#061829'
    c.fillRect(0,0,256,256)
    const n = kind==='feature'?16:64
    const d = 256/n
    for(let x=0;x<n;x++) for(let y=0;y<n;y++){
      const u=x/n,v=y/n
      const channel=Math.abs(u-.47-.18*Math.sin(7*v)-.08*Math.cos(13*v))
      const water=channel<.072 || Math.abs(u-.45+v*.82+.05*Math.sin(19*v))<.028 && v<.5
      const noise=(Math.sin(x*135.88+y*58.4)*8173.79)%1
      c.fillStyle=kind==='input' ? water?'#72ebff':u+v*.5+noise*.07>.69?'#79b794':'#abc2b3' : color
      c.globalAlpha=kind==='feature'?.3+.13*noise+.48*Math.exp(-channel*7) : water?1:kind==='water'?.055:.62+.24*noise
      c.fillRect(d*x,d*y,d-.65,d-.65)
    }
    c.globalAlpha=1
    c.strokeStyle=color
    c.lineWidth=9
    c.strokeRect(0,0,256,256)
    c.strokeStyle='#eaffff'
    c.lineWidth=2
    c.strokeRect(3,3,250,250)
  })
}

function createMaps(color:string){
  const glow=texture(128,c=>{
    const gradient=c.createRadialGradient(64,64,0,64,64,64)
    gradient.addColorStop(0,'#ffffff')
    gradient.addColorStop(.24,'#ffffff75')
    gradient.addColorStop(1,'#ffffff00')
    c.fillStyle=gradient
    c.fillRect(0,0,128,128)
  })
  const dial=texture(1024,c=>{
    c.translate(512,512)
    for(const r of [165,172,307,364,398,457,496]){
      c.beginPath()
      c.arc(0,0,r,0,2*Math.PI)
      c.strokeStyle=color
      c.lineWidth=r===457?4:1.8
      c.stroke()
    }
    for(let i=0;i<180;i++){
      c.rotate(Math.PI/90)
      c.fillStyle=i%5?'#9acdff':color
      c.fillRect(-1.25,413,i%5?1.8:4,i%5?10:26)
      if(i%15<10)c.fillRect(-4,475,9,8)
      if(i%30===0){
        c.beginPath()
        c.arc(0,0,353,0,.53)
        c.strokeStyle=color
        c.lineWidth=7
        c.stroke()
      }
    }
  })
  return {glow,dial,feature:tile(color,'feature'),input:tile(color,'input'),water:tile(color,'water')}
}
type Maps=ReturnType<typeof createMaps>

function Glow({map,color,w,h,opacity}:{map:T.Texture;color:string;w:number;h:number;opacity:number}){
  return <mesh scale={[w,h,1]}>
    <planeGeometry/>
    <meshBasicMaterial map={map} color={color} transparent opacity={opacity} depthWrite={false} blending={T.AdditiveBlending}/>
  </mesh>
}

function Stack({stage,map,color,motion}:{stage:Stage;map:T.Texture;color:string;motion:RescueMotion}){
  const face=useRef<T.MeshBasicMaterial>(null!)
  useFrame(()=>{
    if(!face.current)return
    const phase=(signalTime(motion)-stage[4]) * 4 * Math.PI
    const light=1+.85*Math.pow(.5+.5*Math.cos(phase),8)
    face.current.color.setScalar(light)
  })
  const [x,y,h,count]=stage
  if(!count) return <group position={[x,y,.12]}>
    <mesh><circleGeometry args={[.283,48]}/><meshBasicMaterial color="#172135"/></mesh>
    <mesh><ringGeometry args={[.263,.29,48]}/><meshBasicMaterial color={color}/></mesh>
    {[0,Math.PI/2].map(angle=><mesh key={angle} position-z={.02} rotation-z={angle}>
      <planeGeometry args={[.31,.05]}/><meshBasicMaterial color="#fff8dd"/>
    </mesh>)}
  </group>
  return <group position={[x,y,.09]}>
    {Array.from({length:count},(_,i)=>{
      const offset=i-(count-1)/2
      return <mesh key={i} position={[offset*.154,-offset*.015,offset*.046]} rotation={[-.18,-.83,0]}>
        <boxGeometry args={[h*.93,h,.036]}/>
        <meshBasicMaterial ref={i===count-1?face:undefined} map={map} color={i===count-1?'#ffffff':'#bad7ed'}/>
      </mesh>
    })}
  </group>
}

const signalTime=(motion:RescueMotion)=>motion.seconds*.29+1.14

function Signal({edge,stages,motion,color,map}:{edge:Link;stages:Stage[];motion:RescueMotion;color:string;map:T.Texture}){
  const bead=useRef<T.Group>(null!)
  const [from,to,via]=edge
  const [x,y,,,start]=stages[from], [tx,ty,,,end]=stages[to]
  const path=useMemo(()=>{
    const p=(a:number,b:number)=>new T.Vector3(a,b,0)
    const dx=(tx-x)*.42
    if(via!==undefined){
      const curve=new T.CurvePath<T.Vector3>()
      curve.add(new T.CubicBezierCurve3(p(x,y),p(x+.46,y),p(x+.29,via),p(x+.88,via)))
      curve.add(new T.LineCurve3(p(x+.88,via),p(tx-.88,via)))
      curve.add(new T.CubicBezierCurve3(p(tx-.88,via),p(tx-.29,via),p(tx-.46,ty),p(tx,ty)))
      return curve
    }
    return new T.CubicBezierCurve3(p(x,y),p(x+dx,y),p(tx-dx,ty),p(tx,ty))
  },[x,y,tx,ty,via])
  useFrame(()=>{
    const t=(signalTime(motion)-start) % .5
    bead.current.visible=t<=end-start
    if(bead.current.visible)path.getPointAt(t/(end-start),bead.current.position)
  })
  return <>
    <mesh><tubeGeometry args={[path,38,.016,6,false]}/><meshBasicMaterial color={color}/></mesh>
    <mesh><tubeGeometry args={[path,38,.05,6,false]}/><meshBasicMaterial transparent opacity={.12} color={color} depthWrite={false}/></mesh>
    <group ref={bead}>
      <mesh><sphereGeometry args={[.063,10,8]}/><meshBasicMaterial color="#ffffff"/></mesh>
      <Glow map={map} color={color} w={.53} h={.53} opacity={1}/>
    </group>
  </>
}

function Pedestal({maps,color,motion}:{maps:Maps;color:string;motion:RescueMotion}){
  const dial=useRef<T.Mesh>(null!)
  useFrame(()=>{dial.current.rotation.z=motion.seconds*.094})
  return <group position-y={-2.04} rotation-x={.085}>
    <group scale-z={.335}>
      {([[4.75,-.21,.086,'#121f32'],[4.9,-.15,.053,color],[5.34,-.06,.15,'#20354c'],[5.39,.021,.034,color],[5.35,.055,.05,'#13253b']] as const)
        .map(([r,y,h,tint])=><mesh key={y} position-y={y}>
          <cylinderGeometry args={[r,r-.04,h,128]}/>
          {color===tint?<meshBasicMaterial color={color}/>:<meshStandardMaterial color={tint} roughness={.42} metalness={.38}/>}
        </mesh>)}
      <mesh ref={dial} rotation-x={-Math.PI/2} position-y={.088}>
        <planeGeometry args={[10.7,10.7]}/>
        <meshBasicMaterial map={maps.dial} transparent opacity={.83} depthWrite={false}/>
      </mesh>
    </group>
    <group position={[0,.13,1.8]}><Glow map={maps.glow} color={color} w={9.6} h={.8} opacity={.65}/></group>
    <group position={[0,-.42,.3]}><Glow map={maps.glow} color={color} w={10} h={1.35} opacity={.35}/></group>
  </group>
}

function Platform({index,motion}:{index:number;motion:RescueMotion}){
  const root=useRef<T.Group>(null!)
  const circuit=useRef<T.Group>(null!)
  const fadeMaterials=useRef<{material:T.Material;opacity:number;transparent:boolean}[]>([])
  const beam=useMemo(()=>({tint:{value:new T.Color(models[index].color)},alpha:{value:1}}),[index])
  const {color}=models[index]
  const {stages,links}=networks[index]
  const maps=useMemo(()=>createMaps(color),[color])
  useEffect(()=>()=>Object.values(maps).forEach(map=>map.dispose()),[maps])
  useFrame(()=>{
    const {modelMix:t,modelStep:to,modelFrom:from,seconds}=motion
    const all=models.length
    const wide=to===all
    const pan=from>=0 && from<all
    const focus=wide ? 0 : pan ? Math.abs(2*t-1) : t
    const active=pan && t<.5 ? from : to
    const row=1-focus
    const amount=wide ? .7+.3*t : index===active ? 1 : 1-T.MathUtils.smoothstep(focus,.4,1)
    const g=root.current
    g.visible=motion.modelFade<1 && amount>.001 && (!pan || index===from || index===to)
    if(!g.visible)return
    if(index===0 && (motion.modelFade>0 || fadeMaterials.current.length)){
      if(!fadeMaterials.current.length)g.traverse(child=>{
        if(child instanceof T.Mesh){
          const material=child.material as T.Material
          fadeMaterials.current.push({material,opacity:material.opacity,transparent:material.transparent})
          if(!material.transparent){
            material.transparent=true
            material.needsUpdate=true
          }
        }
      })
      beam.alpha.value=1-motion.modelFade
      for(const {material,opacity,transparent} of fadeMaterials.current){
        material.opacity=opacity*beam.alpha.value
        if(!motion.modelFade && !transparent){
          material.transparent=false
          material.needsUpdate=true
        }
      }
      if(!motion.modelFade)fadeMaterials.current=[]
    }
    g.position.set(platformX(index),.62-(1-amount)*1.3,0)
    g.scale.set(.316*amount,(.316+.234*row)*amount,(.316+.064*row)*amount)
    g.updateMatrix()
    const eyeDistance=4.5/Math.tan(T.MathUtils.degToRad(19.5))
    g.matrix.elements[8]-=g.position.x*g.scale.z*row/eyeDistance
    circuit.current.position.y=.032*Math.sin(seconds*1.38+index)
  })
  return <group ref={root} matrixAutoUpdate={false}>
    <Pedestal maps={maps} color={color} motion={motion}/>
    <group position={[0,-.62,-.68]}><Glow map={maps.glow} color={color} w={14} h={6.3} opacity={.16}/></group>
    <mesh position={[0,-.55,-.58]}>
      <planeGeometry args={[10.6,3.17]}/>
      <shaderMaterial transparent depthWrite={false} blending={T.AdditiveBlending} uniforms={beam}
        vertexShader={`varying vec2 st;
          void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
        fragmentShader={`varying vec2 st; uniform vec3 tint; uniform float alpha;
          void main(){
            float x=(st.x-.5)*(1.+.24*st.y);
            float beam=pow(abs(cos(x*28.)),22.)*.26+pow(abs(cos(x*72.)),50.)*.09;
            float shaft=(.11+beam)*(1.-smoothstep(.22,.5,abs(x)))*pow(1.-st.y,2.);
            gl_FragColor=vec4(tint,shaft*alpha);
          }`}/>
    </mesh>
    <group ref={circuit}>
      {links.map((edge,i)=><Signal key={i} edge={edge} stages={stages} motion={motion} color={color} map={maps.glow}/>)}
      {stages.map((stage,i)=><Stack key={i} stage={stage} motion={motion} map={i===0?maps.input:i===stages.length-1?maps.water:maps.feature} color={color}/>)}
    </group>
  </group>
}

export function ModelLab({motion}:{motion:RescueMotion}){
  return <>
    <ambientLight intensity={1.1}/>
    <directionalLight position={[0,6,4]} intensity={2.5} color="#c0e3ff"/>
    {models.map((model,index)=><Platform key={model.name} index={index} motion={motion}/>)}
  </>
}
