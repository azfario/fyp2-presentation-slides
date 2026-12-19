import { Stars, useTexture } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as T from 'three'
import { asset, useSarawakTexture } from './Globe'
import { Box } from './Neighbourhood'
import type { RescueMotion } from './Rescue'
import { Office } from './Office'

export function SolarWing({side}:{side:number}){
  return <group scale-x={side}>
    <Box at={[1,0,0]} size={[1.1,.115,.12]} color="#8796a1"/>
    {[0,1,2].map(i=><group key={i} position={[1.69+i*.99,0,0]}>
      <Box at={[0,0,0]} size={[.968,1.36,.07]} color="#c2c6be"/>
      <mesh position={[0,0,.042]}>
        <planeGeometry args={[.92,1.31]}/>
        <shaderMaterial vertexShader={`
          varying vec2 p;
          void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
        `} fragmentShader={`
          varying vec2 p;
          void main(){
            vec2 q=p*vec2(5.,8.);
            vec2 seam=min(fract(q),1.-fract(q));
            float grid=1.-smoothstep(.009,.032,min(seam.x,seam.y));
            float l=.52+.48*sin(p.x*2.-p.y*1.6);
            vec3 cell=mix(vec3(.024,.066,.21),vec3(.10,.39,.77),l);
            cell+=.09*step(.85,fract(q.y*4.));
            gl_FragColor=vec4(mix(cell,vec3(.55,.76,.88),grid*.75),1.);
          }
        `}/>
      </mesh>
    </group>)}
  </group>
}

function Satellite(){
  return <group rotation={[.14,-.27,-.14]}>
    <SolarWing side={1}/><SolarWing side={-1}/>
    <Box at={[0,0,0]} size={[1.51,1.19,1.12]} color="#cad4db"/>
    <Box at={[0,0,.59]} size={[1.16,.94,.09]} color="#b37e30"/>
    {[-1,1].map(s=><group key={s}>
      <Box at={[.71*s,0,.56]} size={[.08,1.21,.1]} color="#617589"/>
      <Box at={[0,s*.535,.587]} size={[1.49,.065,.09]} color="#e7eced"/>
      <Box at={[.76*s,0,.29]} size={[.035,.94,.3]} color="#d4a548"/>
      <mesh position={[s*.53,.69,0]}><cylinderGeometry args={[.125,.125,.2,18]}/><meshStandardMaterial color="#adb9c3"/></mesh>
    </group>)}
    <group position={[-.22,.72,0]} rotation={[.64,0,.48]}>
      <mesh><cylinderGeometry args={[.44,.12,.27,36]}/><meshStandardMaterial color="#faf8ed"/></mesh>
      <mesh position={[0,.27,0]}><cylinderGeometry args={[.025,.05,.32,12]}/><meshStandardMaterial color="#696d71"/></mesh>
      <mesh position={[0,.45,0]}><sphereGeometry args={[.072,12,10]}/><meshStandardMaterial color="#d19d4b"/></mesh>
    </group>
    {Array.from({length:7},(_,i)=><Box key={i} at={[.41,.34-.11*i,.644]} size={[.19,.044,.024]} color="#536270"/>)}
    <mesh position={[-.15,0,.72]} rotation-x={Math.PI/2}><cylinderGeometry args={[.39,.4,.33,32]}/><meshStandardMaterial color="#364450"/></mesh>
    <mesh position={[-.15,0,.91]} rotation-x={Math.PI/2}><cylinderGeometry args={[.29,.29,.1,32]}/><meshStandardMaterial color="#18212e"/></mesh>
    <mesh position={[-.15,0,.967]}><circleGeometry args={[.216,32]}/><meshBasicMaterial color="#205376"/></mesh>
    <mesh position={[0,-.74,0]}><cylinderGeometry args={[.44,.28,.35,24]}/><meshStandardMaterial color="#2d4051"/></mesh>
    <mesh position={[0,-.918,0]}><cylinderGeometry args={[.29,.29,.085,28]}/><meshBasicMaterial color="#89faff"/></mesh>
  </group>
}

// Inverse of the geographic projection used by the orbital surface shader.
function orbitPoint(lon:number,lat:number){
  const lambda=T.MathUtils.degToRad(lon-112.9)
  const phi=T.MathUtils.degToRad(18.73-lat)
  return new T.Vector3(Math.sin(lambda)*Math.cos(phi),Math.cos(lambda)*Math.cos(phi),Math.sin(phi))
    .multiplyScalar(18).add(new T.Vector3(0,-19.6,-5))
}

const west=orbitPoint(109.86,1.72)
const east=orbitPoint(115.4,4.39)
function Orbit({motion}:{motion:RescueMotion}){
  const [earth,region]=useTexture([asset('earth-blue-marble.webp'),asset('southeast-asia.webp')])
  const sarawak=useSarawakTexture()
  const sat=useRef<T.Group>(null!)
  const beam=useRef<T.Mesh<T.BufferGeometry,T.ShaderMaterial>>(null!)
  const sphere=useRef<T.Mesh<T.SphereGeometry,T.ShaderMaterial>>(null!)
  // Divide the trapezoid into narrow strips so the travelling ray stays
  // straight from the sensor to the ground despite the change in width.
  const beamGeo=useMemo(()=>{
    const geometry=new T.PlaneGeometry(1,1,64,1)
    const {position,uv}=geometry.attributes
    for(let i=0;i<position.count;i++){
      const u=uv.getX(i)
      if(uv.getY(i)>0)position.setXYZ(i,-.27+.325*u,-.89,-.13)
      else {
        const point=west.clone().lerp(east,u)
        position.setXYZ(i,point.x,point.y+.048,point.z)
      }
    }
    return geometry
  },[])
  const uniforms=useMemo(()=>({
    earth:{value:earth},region:{value:region},state:{value:sarawak},
    sweep:{value:0},intensity:{value:0},
  }),[earth,region,sarawak])
  useFrame(()=>{
    const {focus,sweep}=motion
    const sx=-.935+1.88*sweep, sy=2.16+.12*Math.sin(sweep*Math.PI)
    sat.current.position.set(sx,sy,0)
    // The bright stripe on the beam and the illuminated ground share one sweep.
    const intensity=focus
    beam.current.material.uniforms.sensor.value.set(sx,sy,0)
    beam.current.material.uniforms.intensityFactor.value=intensity
    beam.current.material.uniforms.sweep.value=sweep
    sphere.current.material.uniforms.sweep.value=sweep
    sphere.current.material.uniforms.intensity.value=intensity
  })
  return <>
    <color attach="background" args={['#020915']}/>
    <Stars radius={77} depth={18} count={4400} factor={3} saturation={.15} speed={0}/>
    <ambientLight intensity={1.12} color="#c4e0ff"/>
    <directionalLight position={[5,8,4]} intensity={3.25} color="#fff2d9"/>
    <directionalLight position={[-4,-1,3]} intensity={1.5} color="#78c8ff"/>
    <group ref={sat}><Satellite/></group>
    <mesh ref={sphere} position={[0,-19.6,-5]}>
      <sphereGeometry args={[18,192,128]}/>
      <shaderMaterial uniforms={uniforms} vertexShader={`
        varying vec3 point;
        void main(){point=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);}
      `} fragmentShader={`
        varying vec3 point;
        uniform sampler2D earth,region,state;
        uniform float sweep,intensity;
        void main(){
          vec3 n=normalize(point-vec3(0.,-19.6,-5.));
          vec2 coord=vec2(112.9+degrees(atan(n.x,n.y)),2.6+16.13-degrees(asin(n.z)));
          vec2 local=(coord-vec2(76.,-22.))/vec2(68.,56.);
          float border=min(min(local.x,local.y),min(1.-local.x,1.-local.y));
          vec3 base=mix(texture2D(earth,(coord+vec2(180.,90.))/vec2(360.,180.)).rgb,
                        texture2D(region,local).rgb,smoothstep(.0,.09,border));
          float limb=pow(1.-max(dot(n,normalize(cameraPosition-point)),0.),3.);
          vec3 col=base*vec3(.84,1.04,1.18)+limb*vec3(.36,.75,1.)+vec3(.01,.05,.08);
          vec2 st=(coord-vec2(98.,0.))/vec2(23.,8.);
          float mask=texture2D(state,st).a;
          float inside=smoothstep(.08,.48,mask);
          float dx=coord.x-mix(109.86,115.4,sweep);
          float covered=1.-smoothstep(-.07,.07,dx);
          float stripe=exp(-abs(dx)*3.8);
          vec3 scan=mix(vec3(.09,.54,.62),vec3(.08,.89,.88),covered);
          col=mix(col,scan,inside*intensity*(.24+.32*covered));
          col+=vec3(.55,1.,1.)*stripe*inside*intensity;
          gl_FragColor=vec4(col,1.);
        }
      `}/>
    </mesh>
    <mesh ref={beam} geometry={beamGeo} frustumCulled={false}>
      <shaderMaterial transparent side={T.DoubleSide} depthWrite={false} blending={T.AdditiveBlending} uniforms={{sensor:{value:new T.Vector3()},intensityFactor:{value:0},sweep:{value:0}}}
        vertexShader={`varying vec2 p;uniform vec3 sensor;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position+sensor*uv.y,1.);}`}
        fragmentShader={`varying vec2 p;uniform float intensityFactor,sweep;void main(){
          float edge=1.-smoothstep(.0,.04,min(p.x,1.-p.x));
          float pulse=exp(-abs(p.x-sweep)*21.);
          gl_FragColor=vec4(.14,.91,1.,intensityFactor*(.105+.38*edge+.14*pow(p.y,4.)+.76*pulse));
        }`}/>
    </mesh>
  </>
}

export const monitorImages=['town-reference.webp','town-inundated.webp'].map(asset)
export function Monitoring({scene,motion}:{scene:'office'|'orbit';motion:RescueMotion}){
  const [dry,wet]=useTexture(monitorImages)
  for(const picture of [dry,wet]) if(picture.colorSpace!==T.SRGBColorSpace){
    picture.colorSpace=T.SRGBColorSpace
    picture.needsUpdate=true
  }
  return scene==='orbit'?<Orbit motion={motion}/>:<Office dry={dry} wet={wet} motion={motion}/>
}
