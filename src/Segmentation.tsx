import { useFrame } from '@react-three/fiber'
import { useTexture, RoundedBox } from '@react-three/drei'
import { useEffect, useMemo, useRef } from 'react'
import * as T from 'three'
import type { RescueMotion } from './Rescue'
import { monitorImages } from './Monitoring'
import { asset } from './Globe'

export const maskFile = asset('town-mask.png')
const smooth = T.MathUtils.smootherstep
const mix = T.MathUtils.lerp
const vertex = `
  varying vec2 p;
  void main(){
    p=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`
const film = `
  varying vec2 p;
  uniform float time;
  uniform sampler2D photo,water;
  float ease(float a,float b){return smoothstep(a,b,time);}
  float border(vec2 v){vec2 d=min(v,1.-v);return 1.-smoothstep(.003,.008,min(d.x,d.y));}
  vec3 mark(vec2 v){
    vec3 image=texture2D(photo,v).rgb;
    float m=smoothstep(.23,.66,texture2D(water,v).r);
    return mix(image,vec3(.005,.83,1.),.78*m);
  }`

// The demonstration uses the visible water surface from the town renderer.
// It does not run inference or report benchmark measurements.
const tile = film + `
  uniform float outputTile;
  void main(){
    float expand=ease(13.6,15.5);
    float progress=ease(7.1,8.55);
    float front=(outputTile>.5?progress:ease(3.8,5.75))*1.12-.06;
    vec3 image=texture2D(photo,p).rgb;
    vec3 col=image;
    if(outputTile>.5){
      float m=smoothstep(.23,.66,texture2D(water,p).r);
      col=mix(vec3(.002,.009,.019),vec3(.002,.81,1.),m);
      col=mix(col,mark(p),ease(9.85,10.95));
      col=mix(vec3(.006,.021,.037),col,1.-smoothstep(front-.01,front+.01,p.x));
    }
    col+=vec3(.05,.68,.81)*exp(-abs(front-p.x)*95.);
    col+=border(p)*vec3(.18,.53,.67)*ease(2.3,3.65);
    gl_FragColor=vec4(col,(1.-expand)*(outputTile>.5?ease(6.65,7.3):1.));
    #include <colorspace_fragment>
  }`

const features = film + `
  uniform float depth,extra;
  float luma(vec2 v){return dot(texture2D(photo,v).rgb,vec3(.299,.587,.114));}
  void main(){
    float grow=ease(13.6,16.7);
    float arrival=ease(4.15+2.85*depth,4.65+2.85*depth);
    float n=mix(66.,14.,smoothstep(0.,.72,depth));
    vec2 cells=vec2(n,n*.86);
    vec2 v=(floor(p*cells)+.5)/cells;
    vec2 d=vec2(.008,0.);
    vec2 grad=vec2(luma(v+d)-luma(v-d),luma(v+d.yx)-luma(v-d.yx));
    float edge=clamp(length(grad)*4.,0.,1.);
    float area=texture2D(water,v).r;
    float signal=mix(edge,area,smoothstep(.19,.86,depth));
    float grid=step(.11,fract(p.x*cells.x))*step(.11,fract(p.y*cells.y));
    float pulse=exp(-abs(depth-fract((time-4.2)*mix(.305,.185,grow)))*14.);
    vec3 tone=mix(vec3(.03,.59,.98),vec3(.045,1.,.76),depth);
    tone=mix(tone,vec3(1.,.34,.075),grow*smoothstep(.3,1.,depth));
    vec3 col=vec3(.008,.034,.071)+tone*(.065+grid*(signal*.63+.08))*(.64+pulse);
    float rim=border(p);
    col+=tone*rim*.9;
    gl_FragColor=vec4(col,(.64+rim*.34+.13*pulse)*arrival*mix(1.,grow,extra));
    #include <colorspace_fragment>
  }`

type Props = {motion:RescueMotion; photo:T.Texture; water:T.Texture}
function useFilm({photo,water}:Props){
  return useMemo(()=>({time:{value:0},photo:{value:photo},water:{value:water}}),[photo,water])
}

function ImageTile({output=false,...props}:Props & {output?:boolean}){
  const ref=useRef<T.Mesh<T.PlaneGeometry,T.ShaderMaterial>>(null!)
  const uniforms=useFilm(props)
  useFrame(()=>{
    const t=props.motion.analysis
    ref.current.material.uniforms.time.value=t
    const place=output?1:smooth(t,2.1,3.95)
    const leave=smooth(t,13.6,15.5)
    const width=mix(16.18,4.04,place)*(1-.74*leave)
    ref.current.visible=leave<1 && (!output || t>6.65)
    ref.current.scale.set(width,width*9/16,1)
    ref.current.position.set((output?1:-1)*place*5.08*(1-leave),place*.22,0)
    if(output && t<8.55){
      const u=smooth(t,6.75,8.55)
      ref.current.position.x=mix(2.14,5.08,u)
      ref.current.rotation.set(.07*(1-u),-1.05*(1-u),.025*(1-u))
      ref.current.scale.set(mix(1.65,4.04,u),mix(2.55,2.2725,u),1)
    } else ref.current.rotation.set(0,0,0)
  })
  return <mesh ref={ref} renderOrder={30}>
    <planeGeometry/>
    <shaderMaterial vertexShader={vertex} fragmentShader={tile} transparent depthWrite={false}
      uniforms={{...uniforms,outputTile:{value:output?1:0}}}/>
  </mesh>
}

// Carry a copy of the monitor image onto the first feature plane.
function InputTransfer({motion,photo}:Props){
  const ref=useRef<T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>>(null!)
  useFrame(()=>{
    const t=motion.analysis
    const u=smooth(t,3.6,4.92)
    const mesh=ref.current
    mesh.visible=t>3.6 && t<5.24
    mesh.position.set(mix(-5.08,-2.14,u),.22,.22*Math.sin(Math.PI*u))
    mesh.rotation.set(.07*u,-1.05*u,.025*u)
    mesh.scale.set(mix(4.04,1.65,u),mix(2.2725,2.55,u),1)
    mesh.material.opacity=(1-smooth(t,4.15,5.24))*.91
  })
  return <mesh ref={ref} renderOrder={29}>
    <planeGeometry/>
    <meshBasicMaterial transparent depthWrite={false} map={photo} toneMapped={false}/>
  </mesh>
}

function Network(props:Props){
  const layers=useRef<T.Mesh[]>([])
  const layerMaterials=useRef<T.ShaderMaterial[]>([])
  const lines=useRef<T.ShaderMaterial>(null!)
  const group=useRef<T.Group>(null!)
  const filmTime=useFilm(props)
  // Share one clock across the feature planes and travelling connections.
  const wires=useMemo(()=>{
    const points:number[]=[]
    for(let i=0;i<39;i++){
      const y=Math.sin(i*17.37)*.83, z=Math.sin(i*5.71)*.51
      points.push(-3.35,y,z,-1.83,y*.68,z*.64, -1.83,y*.68,z*.64,1.83,y*.68,z*.64, 1.83,y*.68,z*.64,3.35,y,z)
    }
    return new Float32Array(points)
  },[])
  useFrame(()=>{
    const t=props.motion.analysis
    lines.current.uniforms.time.value=t
    const grow=smooth(t,13.55,16.65)
    group.current.visible=t>3.7
    group.current.position.set(3.4*grow,.22+1.64*grow,0)
    group.current.scale.set(1+grow*.17,1-.12*grow,1)
    layers.current.forEach((mesh,i)=>{
      layerMaterials.current[i].uniforms.time.value=t
      const u=i/24
      mesh.visible=t>4.1+u*2.85 && (i%4===0 || grow>0)
      mesh.position.set((u-.5)*(4.28+grow*1.04),0,0)
      const height=2.55-(1-grow)*.93*Math.sin(u*Math.PI)
      mesh.scale.set(1.65-.65*grow,height,1)
      mesh.rotation.set(.07,-1.05+.17*grow,.025)
    })
  })
  return <group ref={group}>
    <lineSegments renderOrder={1}>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[wires,3]}/></bufferGeometry>
      <shaderMaterial ref={lines} transparent depthWrite={false} blending={T.AdditiveBlending} uniforms={filmTime}
        vertexShader={`varying float x;void main(){x=position.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
        fragmentShader={`varying float x;uniform float time;
          void main(){
            float u=x/6.7+.5;
            float head=(time-3.8)/3.8;
            float pulse=exp(-abs(u-fract(head))*27.);
            float alpha=smoothstep(u-.04,u+.04,head)*(.14+.75*pulse);
            gl_FragColor=vec4(.29,.87,1.,alpha);
          }`}/>
    </lineSegments>
    {Array.from({length:25},(_,i)=><mesh key={i} ref={node=>{if(node)layers.current[i]=node}} renderOrder={2+i}>
      <planeGeometry/>
      <shaderMaterial ref={node=>{if(node)layerMaterials.current[i]=node}} uniforms={{...filmTime, depth:{value:i/24},extra:{value:i%4===0?0:1}}}
        vertexShader={vertex} fragmentShader={features} side={T.DoubleSide} transparent depthWrite={false}/>
    </mesh>)}
  </group>
}

function Laptop(props:Props){
  const group=useRef<T.Group>(null!)
  const uniforms=useFilm(props)
  const display=useRef<T.ShaderMaterial>(null!)
  const keys=useMemo(()=>{
    const geom=new T.BoxGeometry(.197,.021,.126)
    const mesh=new T.InstancedMesh(geom,new T.MeshStandardMaterial({color:'#122134'}),70)
    for(let i=0;i<70;i++)mesh.setMatrixAt(i,new T.Matrix4().makeTranslation((i%14-6.5)*.221,.09,.23+Math.floor(i/14)*.161))
    return mesh
  },[])
  useEffect(()=>()=>{keys.geometry.dispose();keys.material.dispose();keys.dispose()},[keys])
  useFrame(()=>{
    const t=props.motion.analysis
    display.current.uniforms.time.value=t
    const a=smooth(t,15.25,17.12)
    group.current.visible=a>0
    group.current.position.set(1.54,-1.93-3.1*(1-a),0)
    group.current.rotation.set(.19,-.23-.36*(1-a),0)
    group.current.scale.setScalar(.95*a)
  })
  return <group ref={group}>
    <RoundedBox args={[3.61,.118,2.08]} radius={.05} position={[0,0,1]}>
      <meshStandardMaterial color="#849ab2" metalness={.47} roughness={.34}/>
    </RoundedBox>
    <primitive object={keys}/>
    <mesh position={[0,.073,1.013]}><boxGeometry args={[1.15,.02,.129]}/><meshStandardMaterial color="#122134"/></mesh>
    <mesh position={[0,.063,1.55]}><boxGeometry args={[1.13,.012,.66]}/><meshStandardMaterial color="#516477"/></mesh>
    <mesh position={[1.52,0,2.044]}><boxGeometry args={[.14,.03,.02]}/><meshBasicMaterial color="#ffa64c"/></mesh>
    <group position={[0,1.13,-.08]} rotation-x={-.13}>
      <RoundedBox args={[3.57,2.17,.13]} radius={.06}><meshStandardMaterial color="#53647b"/></RoundedBox>
      <RoundedBox args={[3.52,2.12,.03]} radius={.014} position={[0,0,.07]}><meshBasicMaterial color="#06101c"/></RoundedBox>
      <mesh position={[0,.02,.092]}>
        <planeGeometry args={[3.32,1.8675]}/>
        <shaderMaterial ref={display} uniforms={uniforms} vertexShader={vertex} fragmentShader={film+`
          void main(){
            float f=.35*ease(16.6,17.7)+.15*ease(18.2,19.15)+.06*ease(20.,21.05);
            vec3 col=mix(texture2D(photo,p).rgb*.52,mark(p),step(p.x,f));
            col+=vec3(1.,.52,.08)*exp(-240.*abs(f-p.x));
            if(p.y<.18)col*=.05;
            if(p.y>.071 && p.y<.101 && abs(p.x-.5)<.445)
              col=p.x<.055+.89*f?vec3(1.,.46,.08):vec3(.043,.078,.12);
            gl_FragColor=vec4(col,1.);
            #include <colorspace_fragment>
          }`}/>
      </mesh>
    </group>
  </group>
}

export function Segmentation({motion}:{motion:RescueMotion}){
  const [,photo]=useTexture(monitorImages)
  const water=useTexture(maskFile)
  const props={photo,water,motion}
  // Match the wall monitor at the end of the camera push, then work in 16 × 9 units.
  return <>
    <ambientLight intensity={1.76}/>
    <directionalLight position={[2,9,4]} intensity={2.35}/>
    <group position={[0,3.4,0]} scale={5.02*Math.tan(39*Math.PI/360)/4.5}>
      <ImageTile {...props}/>
      <ImageTile {...props} output/>
      <InputTransfer {...props}/>
      <Network {...props}/>
      <Laptop {...props}/>
    </group>
  </>
}

