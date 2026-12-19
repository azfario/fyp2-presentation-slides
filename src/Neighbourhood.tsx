import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as T from 'three'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'
import { elevation, makeTown, rand, riverX, channel } from './Town'

export interface SceneMotion {
  seconds: number
  flood: number
  rain: number
  overcast: number
  flythrough: number
  reduced: boolean
}

export function Box({ at, size, color }: { at: T.Vector3Tuple; size: T.Vector3Tuple; color: string }) {
  return <mesh position={at}>
    <boxGeometry args={size} />
    <meshStandardMaterial color={color} roughness={0.85} />
  </mesh>
}

function terrain() {
  const g = new T.PlaneGeometry(2,2,252,242)
  g.rotateX(-Math.PI/2)
  const pos=g.attributes.position
  const colors:number[]=[]
  // Fine sampling at the floodplain, with coarser hills beyond it.
  const spread=(v:number)=>v*34+Math.pow(v,7)*147
  for(let i=0;i<pos.count;i++){
    const x=spread(pos.getX(i)), z=spread(pos.getZ(i))
    const h=elevation(x,z)
    pos.setXYZ(i,x,h,z)
    const edge=Math.abs(x-riverX(z))-channel(z)
    const c=new T.Color(edge<.78?'#856f49':Math.abs(z)<11 && Math.abs(x)<16?'#80944f':'#456838')
    c.multiplyScalar(.86+.19*Math.sin(x*2+z)*Math.sin(z*1.3)+.35*rand(i))
    colors.push(c.r,c.g,c.b)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.computeVertexNormals()
  return g
}

function River({motion,overhead}:{motion:SceneMotion;overhead:boolean}){
  const water=useMemo(()=>{
    const surface=new Reflector(new T.PlaneGeometry(245,245),{
      textureWidth:640,textureHeight:360,multisample:0,clipBias:.002,
      shader:{
        name:'River surface',
        uniforms:{tDiffuse:{value:null},textureMatrix:{value:null},color:{value:null},time:{value:0},altitude:{value:0},overhead:{value:overhead},flood:{value:0},storm:{value:0}},
        vertexShader:`
          varying vec4 mirror;
          varying vec3 world;
          uniform mat4 textureMatrix;
          void main(){
            mirror=textureMatrix*vec4(position,1.);
            world=(modelMatrix*vec4(position,1.)).xyz;
            gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
          }`,
        fragmentShader:`
          uniform sampler2D tDiffuse;
          uniform float time, flood, storm, altitude;
          uniform bool overhead;
          varying vec4 mirror;
          varying vec3 world;
          void main(){
            vec2 p=world.xz;
            p+=vec2(.14*sin(p.y*1.76+p.x*.7+time*.42),.084*sin(p.x*2.67+p.y*.7)+.035*cos(p.x*7.-p.y*2.));
            float warp=sin(p.x*1.7+p.y*.83)+.47*sin(p.y*3.2-time*1.3)+.21*sin(dot(p,vec2(8.2,11.4))+time);
            float w=sin(dot(p,vec2(6.,22.))-time*3.3+warp*4.)+sin(dot(p,vec2(13.,-33.))+time*2.1+warp*2.);
            float r=sin(dot(p,vec2(12.,49.))-time*3.+warp*6.)*sin(p.y*31.+p.x*17.+time*2.);
            float dist=length(world-cameraPosition);
            float ripple=(.45*w+.48*r)*(1.+storm*.42);
            vec2 uv=mirror.xy/mirror.w+vec2(r,.5*ripple)*.009;
            vec4 reflected=texture2D(tDiffuse,uv);
            vec3 sky=mix(vec3(.54,.76,.88),vec3(.28,.38,.43),storm);
            vec3 bank=mix(sky,reflected.rgb,reflected.a);
            float fresnel=pow(1.-abs(normalize(world-cameraPosition).y),2.);
            vec3 water=mix(vec3(.052,.207,.187),vec3(.115,.104,.076),flood);
            vec3 col=mix(water,bank,.17+.41*fresnel+.055*ripple);
            col+=.011*ripple+pow(clamp(.51*ripple,0.,1.),8.)*.18;
            if(overhead){
              float sediment=.5+.24*sin(p.x*.77+p.y*.21+.55*warp)+.18*cos(1.8*p.x-.32*p.y);
              vec3 flow=mix(vec3(.085,.129,.115),vec3(.25,.171,.078),flood*sediment);
              col=mix(col,flow,.61)+ripple*.01;
            }
            col=mix(col,sky,smoothstep(49.,118.,dist-altitude));
            gl_FragColor=vec4(col,1.);
            #include <colorspace_fragment>
          }`,
      },
    })
    surface.rotation.x=-Math.PI/2
    const reflect=surface.onBeforeRender
    let last=-1
    surface.onBeforeRender=function(...args){
      // Reuse a reflection between samples while the surface ripples every frame.
      if(last>=0 && motion.seconds>=last && motion.seconds-last<.09 && !motion.reduced)return
      last=motion.seconds
      reflect.apply(surface,args)
    }
    return surface
  },[motion,overhead])
  useEffect(()=>()=>{water.geometry.dispose();water.dispose()},[water])
  useFrame(({camera})=>{
    water.position.y=-.395+motion.flood*.92
    const u=(water.material as T.ShaderMaterial).uniforms
    u.altitude.value=overhead?Math.max(0,camera.position.y-36):0
    u.time.value=motion.seconds
    u.flood.value=motion.flood
    u.storm.value=motion.overcast
  })
  return <primitive object={water} />
}

function Rain({motion}:{motion:SceneMotion}){
  const rain=useRef<T.LineSegments<T.BufferGeometry,T.LineBasicMaterial>>(null!)
  const particles=useMemo(()=>new Float32Array(3500*6),[])
  useFrame(()=>{
    rain.current.visible=motion.rain>.005 && !motion.reduced
    if(!rain.current.visible)return
    rain.current.material.opacity=motion.rain*.39
    for(let i=0;i<particles.length;i+=6){
      const y=(rand(i+2)*16-motion.seconds*(9+rand(i)*6)%16+16)%16
      const near=i>=2200*6
      const x=(near?-6+rand(i+3)*8:-25+rand(i+3)*48)+y*.22
      const z=near?-1+rand(i+6)*6:-17+rand(i+6)*36
      const l=near?.05+rand(i+19)*.09:.26+rand(i+19)*.42
      particles.set([x,y,z,x-.22*l,y-l,z+.07*l],i)
    }
    rain.current.geometry.attributes.position.needsUpdate=true
  })
  return <lineSegments ref={rain} frustumCulled={false}>
    <bufferGeometry><bufferAttribute attach="attributes-position" args={[particles,3]}/></bufferGeometry>
    <lineBasicMaterial color="#d0ebf8" transparent depthWrite={false}/>
  </lineSegments>
}

export function Neighbourhood({motion,overhead=false}:{motion:SceneMotion;overhead?:boolean}){
  const land=useMemo(terrain,[])
  const town=useMemo(()=>makeTown(overhead),[overhead])
  const mist=useRef<T.FogExp2>(null!)
  const daylight=useRef<T.DirectionalLight>(null!)
  const sky=useRef<T.HemisphereLight>(null!)
  const target=useMemo(()=>new T.Object3D(),[])
  const blue=useMemo(()=>new T.Color('#c1dbe6'),[])
  const grey=useMemo(()=>new T.Color('#788e9f'),[])
  useEffect(()=>()=>{
    town.children.forEach(obj=>{
      const mesh=obj as T.InstancedMesh<T.BufferGeometry,T.MeshStandardMaterial>
      mesh.geometry.dispose()
      mesh.material.map?.dispose()
      mesh.material.dispose()
      mesh.dispose()
    })
  },[town])
  useFrame(({camera})=>{
    const storm=motion.overcast
    daylight.current.intensity=3.18-storm*2.67
    sky.current.intensity=1.6-storm*.46
    mist.current.color.copy(blue).lerp(grey,storm)
    mist.current.density=overhead ? .009*36/camera.position.y : .009+storm*.0076
  })
  return <>
    <fogExp2 ref={mist} attach="fog" args={['#c1dbe6',.0076]}/>
    <group position={[0,0,100]}>
      <primitive object={target}/>
      <directionalLight ref={daylight} position={[-19,24,9]} target={target} color="#fff0d2"
        castShadow shadow-mapSize={[1536,1536]} shadow-bias={-.00028} shadow-normalBias={.018}
        shadow-camera-left={-24} shadow-camera-right={24} shadow-camera-top={24} shadow-camera-bottom={-24}
        shadow-camera-far={78} shadow-autoUpdate={false} shadow-needsUpdate={true}/>
      <hemisphereLight ref={sky} args={['#d9eeff','#9d8c76',1.6]}/>
      <mesh geometry={land} receiveShadow><meshStandardMaterial vertexColors roughness={.94}/></mesh>
      <primitive object={town}/>
      <River motion={motion} overhead={overhead}/>
      <Rain motion={motion}/>
    </group>
  </>
}
