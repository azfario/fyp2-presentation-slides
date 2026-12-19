import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as T from 'three'
import type { RescueMotion } from './Rescue'

// A topographic light table. The ribbon follows the same channel as the terrain shader.
const surface = `
  float channel(float z){return 1.1*sin(z*.96)+.55*cos(z*1.43)-.26;}
  float shore(vec2 xz){
    return abs(xz.x-channel(xz.y))-.41-.12*sin(xz.y*2.87+xz.x);
  }
  float land(vec2 p){
    float side=smoothstep(0.,4.9,shore(p));
    float hills=.52+.23*sin(p.x*1.9+p.y)*cos(p.y*1.26)+.18*sin(p.x*.83-p.y*1.3);
    hills+=.07*sin(p.x*4.+p.y*3.)+.035*cos(p.x*7.-p.y*4.);
    return smoothstep(.01,.36,shore(p))*(.065+side*hills*2.36);
  }`

function LightTable({motion}:{motion:RescueMotion}){
  const shader=useRef<T.ShaderMaterial>(null!)
  const uniforms=useMemo(()=>({time:{value:0}}),[])
  useFrame(()=>{shader.current.uniforms.time.value=motion.research})
  return <mesh frustumCulled={false}>
    <planeGeometry args={[32,25,320,250]}/>
    <shaderMaterial ref={shader} uniforms={uniforms} side={T.DoubleSide}
      vertexShader={surface+`
        varying vec3 world;
        void main(){
          vec2 p=position.xy-vec2(0.,6.5);
          world=vec3(p.x,land(p),p.y);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(world,1.);
        }`}
      fragmentShader={surface+`
        varying vec3 world;
        uniform float time;
        float line(float s){
          return 1.-smoothstep(.0,1.15,abs(fract(s+.5)-.5)/max(fwidth(s),.0001));
        }
        void main(){
          vec2 p=world.xz;
          float edge=shore(p);
          float water=1.-smoothstep(-.016,.012,edge);
          vec2 grid=p*6.;
          float x=line(grid.x),z=line(grid.y);
          float lattice=(x+z)*.085+x*z*.63;
          float contours=line(world.y*9.)*.37*smoothstep(.1,.75,world.y);
          float coast=exp(-abs(edge)*10.);
          vec3 blue=mix(vec3(.04,.63,.81),vec3(.19,.46,1.),smoothstep(-5.,5.,p.x));
          vec3 col=vec3(.012,.042,.081)+blue*(lattice+contours)*(.46+world.y*.27);
          float ripple=sin(p.y*15.+edge*4.-time*1.1)*.032;
          col+=vec3(.09,.85,1.)*(.41*coast+water*(.24+ripple+.18*lattice));
          float sweep=exp(-abs(p.y+18.-time*5.)*1.55);
          col+=blue*sweep*(.23+lattice);
          col=mix(vec3(.016,.053,.10),col,smoothstep(-17.,1.,p.y));
          gl_FragColor=vec4(col,1.);
        }`}/>
  </mesh>
}

function SurveyLights({motion}:{motion:RescueMotion}){
  const field=useRef<T.Points>(null!)
  const dots=useMemo(()=>{
    const values=[]
    const fract=(n:number)=>n-Math.floor(n)
    for(let i=1;i<1400;i++){
      const x=fract(Math.sin(i*1.34)*4313.78)
      const y=fract(Math.sin(i*5.87)*681.27)
      const z=fract(Math.sin(i*7.99)*723.6)
      values.push((x-.5)*30,y*8,-z*15)
    }
    return new Float32Array(values)
  },[])
  useFrame(()=>{field.current.rotation.y=.018*motion.research})
  return <points ref={field}>
    <bufferGeometry><bufferAttribute attach="attributes-position" args={[dots,3]}/></bufferGeometry>
    <pointsMaterial color="#69cfff" size={.023} transparent opacity={.54} depthWrite={false} />
  </points>
}

export function ResearchLab({motion}:{motion:RescueMotion}){
  return <>
    <mesh position={[0,0,-21]}>
      <planeGeometry args={[72,40]}/>
      <shaderMaterial vertexShader={`
        varying vec2 v;
        void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
      `} fragmentShader={`
        varying vec2 v;
        void main(){
          float haze=exp(-abs(v.y)*.34);
          vec3 col=vec3(.008,.027,.063)+vec3(.011,.086,.16)*haze;
          float halo=length((v-vec2(0.,-1.))*vec2(.6,1.));
          col+=vec3(.036,.084,.15)*exp(-.32*abs(halo-10.));
          col+=vec3(.08,.19,.27)*exp(-6.*abs(halo-10.));
          col+=vec3(.04,.11,.18)*exp(-4.*abs(halo-10.35));
          gl_FragColor=vec4(col,1.);
        }`}/>
    </mesh>
    <SurveyLights motion={motion}/>
    <LightTable motion={motion}/>
  </>
}

