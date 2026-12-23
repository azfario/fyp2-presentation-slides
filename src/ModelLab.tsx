import { useTexture } from '@react-three/drei'
import { asset } from './Globe'
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as T from 'three'
import { models, platformX, downsampleX, tileX } from './ModelOverlay'
import type { RescueMotion } from './Rescue'

// Each stack represents a stage, not a literal channel count. Edge times let
// the signal meet at fusion nodes even when parallel paths have different lengths.
type Stage = [x:number, y:number, height:number, layers:number, time:number]
type Link = [from:number, to:number, viaY?:number]
type Network = { stages: Stage[], links: Link[] }
const input=(y=0):Stage=>[-tileX,y,1.28,3,0]
const output=(y=0):Stage=>[tileX,y,1.25,1,1]
const networks: Network[] = [
  { // The 1/8 feature map goes to both the global extractor and fusion.
    stages:[input(),[downsampleX,0,1.06,4,.19],[-1.2,0,.76,4,.39],
      [1.2,0,1.06,4,.60],[3.6,0,.92,2,.81],output()],
    links:[[0,1],[1,2],[2,3],[1,3,1.13],[3,4],[4,5]],
  },
  { // Two branches feed bilateral guided aggregation, then the segmentation head.
    stages:[input(),[-3.37,.72,1,3,.19],[-1.34,.72,.88,3,.36],
      [-3.37,-.70,.83,3,.19],[-1.34,-.70,.63,4,.36],
      [1.05,0,1.04,3,.59],[3.53,0,.92,2,.79],output()],
    links:[[0,1],[0,3],[1,2],[3,4],[2,5],[4,5],[5,6],[6,7]],
  },
  { // Five ASPP branches concatenate into the projection. The decoder also
    // receives low-level features directly from MobileNetV2.
    stages:[input(-.1),[-3.53,-.1,1.04,4,.17],
      ...[.78,.34,-.10,-.54,-.98].map((y):Stage=>[-.74,y,.33,2,.39]),
      [1.38,-.1,.72,3,.60],[3.52,-.1,1.02,4,.79],output(-.1)],
    links:[[0,1],[1,8,1.42],...[2,3,4,5,6].flatMap((id):Link[]=>[[1,id],[id,7]]),[7,8],[8,9]],
  },
  { // P2: two taps from learning-to-downsample. The early tap and fused
    // context feed the decoder. The two full-size score maps are added.
    stages:[input(.28),[-4.1,.28,.94,2,.12],[-3.36,.28,.73,1,.19],
      [-1.6,.28,.7,3,.34],[.42,.28,.92,3,.49],[2.40,.28,.79,2,.7],
      [2.4,-.99,.74,3,.70],[4.04,.28,.56,0,.86],output(.28)],
    links:[[0,1],[1,2],[2,3],[3,4],[2,4,1.48],[4,5],[5,7],
      [1,6,-.99],[4,6],[6,7],[7,8]],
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

// Figure 4.4, first column (Bolivia 1). The RGB face represents the
// fused input. Each mask comes from the corresponding seed 42 prediction.
export const modelFigure=asset('bolivia/figure-4-4.png')
function tile(color:string,figure:HTMLImageElement,row:number){
  return texture(512,c=>{
    c.drawImage(figure,324,128+524*row,512,512,0,0,512,512)
    if(!row){
      // Display-only gamma adjustment for the Bolivia 1 RGB panel.
      const rgb=c.getImageData(0,0,512,512)
      for(let i=0;i<rgb.data.length;i+=4)for(let j=i;j<i+3;j++)
        rgb.data[j]=255*1.12*Math.sqrt(rgb.data[j]/255)
      c.putImageData(rgb,0,0)
    }else{
      c.globalCompositeOperation='multiply'
      c.fillStyle=color
      c.fillRect(0,0,512,512)
      c.globalCompositeOperation='screen'
      c.fillStyle='#041421'
      c.fillRect(0,0,512,512)
      c.globalCompositeOperation='source-over'
    }
    c.strokeStyle='#d4f5ff'
    c.lineWidth=10
    c.strokeRect(0,0,512,512)
  })
}

function createMaps(color:string,figure:HTMLImageElement,index:number){
  const feature=texture(256,c=>{
    c.fillStyle='#061829'
    c.fillRect(0,0,256,256)
    c.fillStyle=color
    for(let x=0;x<16;x++)for(let y=0;y<16;y++){
      const channel=Math.abs(x/16-.47-.18*Math.sin(7*y/16)-.08*Math.cos(13*y/16))
      c.globalAlpha=.3+.13*((Math.sin(x*135.88+y*58.4)*8173.79)%1)+.48*Math.exp(-channel*7)
      c.fillRect(16*x,16*y,15.35,15.35)
    }
    c.globalAlpha=1
    c.strokeStyle='#c3efff'
    c.lineWidth=6
    c.strokeRect(0,0,256,256)
  })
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
  return {glow,dial,feature,input:tile(color,figure,0),water:tile(color,figure,index+2)}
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
    const phase=(signalTime(motion)-stage[4]) * 2 * Math.PI
    const light=image?1:1+.85*Math.pow(.5+.5*Math.cos(phase),8)
    face.current.color.setScalar(light)
  })
  const [x,y,h,count]=stage
  const image=Math.abs(x)===tileX
  if(!count) return <group position={[x,y,.12]}>
    <mesh><circleGeometry args={[.283,48]}/><meshBasicMaterial color="#172135"/></mesh>
    <mesh><ringGeometry args={[.263,.29,48]}/><meshBasicMaterial color={color}/></mesh>
    {[0,Math.PI/2].map(angle=><mesh key={angle} position-z={.02} rotation-z={angle}>
      <planeGeometry args={[.31,.05]}/><meshBasicMaterial color="#fff8dd"/>
    </mesh>)}
  </group>
  return <group position={[x,y,image?.01:.10]}>
    {Array.from({length:count},(_,i)=>{
      const offset=i-(count-1)/2
      return <mesh key={i} position={[offset*(image?.202:.154),-offset*.015,offset*(image?.115:.046)]} rotation={image?[-.08,-.44*Math.sign(x),0]:[-.18,-.83,0]}>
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
  const [sx,y,,,start]=stages[from], [ex,ty,,,end]=stages[to]
  const x=from===0?sx+.64:sx
  const tx=to===stages.length-1?ex-.59:ex
  const path=useMemo(()=>{
    const p=(a:number,b:number)=>new T.Vector3(a,b,-.20)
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
  const arrow=useMemo(()=>{
    const fraction=from===0?.36:to===stages.length-1?.68:.5
    return {position:path.getPointAt(fraction),rotation:new T.Quaternion().setFromUnitVectors(
      new T.Vector3(0,1,0),path.getTangentAt(fraction))}
  },[path,from,to,stages])
  useFrame(()=>{
    const t=(signalTime(motion)-start) % 1
    bead.current.visible=t<=end-start
    if(bead.current.visible)path.getPointAt(t/(end-start),bead.current.position)
  })
  return <>
    <mesh><tubeGeometry args={[path,38,.016,6,false]}/><meshBasicMaterial color={color}/></mesh>
    <mesh><tubeGeometry args={[path,38,.05,6,false]}/><meshBasicMaterial transparent opacity={.12} color={color} depthWrite={false}/></mesh>
    {tx-x>1 && <mesh position={arrow.position} quaternion={arrow.rotation}>
      <coneGeometry args={[.068,.165,12]}/><meshBasicMaterial color={color}/>
    </mesh>}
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
  const figure=useTexture(modelFigure)
  const maps=useMemo(()=>createMaps(color,figure.image as HTMLImageElement,index),[color,figure,index])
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
    g.scale.set((.316-.052*row)*amount,(.316+.234*row)*amount,(.316+.064*row)*amount)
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
