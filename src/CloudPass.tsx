import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as T from 'three'
import type { RescueMotion } from './Rescue'

// Periodic multi-scale density. Store the sun-facing gradient with the density.
function cloudField() {
  const n = 512
  const field = new Float32Array(n*n)
  const pixels = new Uint8Array(n*n*4)
  let seed = 146
  const smooth = (v: number) => v*v*(3-2*v)
  for (let f=4; f<=256; f*=2) {
    const cells = Float32Array.from({length:f*f}, () => ((seed = seed*16807 % 2147483647) / 2147483647 - 0.5))
    const weight = Math.pow(4/f, 0.67)
    for (let y=0; y<n; y++) {
      const b = y*f/n, row = Math.floor(b), t = smooth(b-row)
      const lo = row*f, hi = ((row+1)%f)*f
      for (let x=0; x<n; x++) {
        const a=x*f/n, i=Math.floor(a), j=(i+1)%f, h=smooth(a-i)
        field[y*n+x] += weight*((1-t)*((1-h)*cells[lo+i]+h*cells[lo+j])+t*((1-h)*cells[hi+i]+h*cells[hi+j]))
      }
    }
  }
  const byte = (v: number) => Math.max(0,Math.min(255,Math.round(128+v*154)))
  for(let i=0; i<field.length; i++) {
    const lit = field[((Math.floor(i/n)+8)%n)*n + ((i+n-11)%n)]
    pixels.set([byte(field[i]),byte((field[i]-lit)*1.8),0,255],i*4)
  }
  const tex = new T.DataTexture(pixels,n,n)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.magFilter=T.LinearFilter
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.generateMipmaps=true
  tex.needsUpdate=true
  return tex
}

export function CloudPass({motion}: {motion: RescueMotion}) {
  const quad = useRef<T.Mesh<T.PlaneGeometry,T.ShaderMaterial>>(null!)
  const uniforms = useMemo(()=>({field:{value:cloudField()},travel:{value:0},rising:{value:false},storm:{value:0}}),[])
  useFrame(()=>{
    const t=motion.flythrough
    quad.current.visible = t>0 && t<1 || motion.overcast>0 && motion.overcast<1
    quad.current.material.uniforms.storm.value=motion.overcast
    quad.current.material.uniforms.travel.value=t
    quad.current.material.uniforms.rising.value=motion.climb>0
  })
  return <mesh ref={quad} frustumCulled={false} renderOrder={999}>
    <planeGeometry args={[2,2]} />
    <shaderMaterial uniforms={uniforms} depthTest={false} depthWrite={false} transparent
      vertexShader={`
        varying vec2 screen;
        void main(){screen=position.xy*vec2(1.778,1.); gl_Position=vec4(position.xy,0.,1.);}
      `}
      fragmentShader={`
        varying vec2 screen;
        uniform sampler2D field;
        uniform float travel,storm;
        uniform bool rising;
        void main(){
          // Sample depth slices along diverging view rays. Nearer wisps sweep past faster.
          if(storm>0. && travel<=0.){
            vec2 uv=screen*vec2(.19,.32)+vec2(.17, .32*storm);
            float noise=texture2D(field,uv).r+.28*texture2D(field,uv*3.).r;
            float cloud=smoothstep(.5,1.52,screen.y+.88*noise+storm*.64);
            gl_FragColor=vec4(vec3(.18,.25,.34)+.15*noise,cloud*sin(storm*3.14159)*.74);
            return;
          }
          vec3 ray=vec3(screen*.36,1.);
          float t=travel;
          if(rising){
            // Viewed from above, the SAME cloud features contract toward the terrain.
            // Vary the sampling footprint, never the noise phase or camera direction.
            vec2 anchor=vec2(-.14,-.05);
            vec2 uv=screen-anchor;
            float footprint=.13*exp2(4.4*t);
            vec2 low=texture2D(field,vec2(.24,.66)+uv*footprint).rg;
            vec2 high=texture2D(field,vec2(.67,.31)+uv*footprint*(.6+.26*t)).rg;
            float cover=smoothstep(.08,.475,t)*(1.-smoothstep(.525,.94,t));
            float haze=smoothstep(.01,.32,t)*(1.-smoothstep(.61,1.,t));
            float density=smoothstep(.34,.8,low.x*.55+high.x*.45);
            float alpha=mix(density*haze,1.,cover);
            float light=clamp(low.x*.33+high.x*.38+low.y*.14+high.y*.15,0.,1.);
            vec3 sky=mix(vec3(.16,.27,.39),vec3(.98,.995,1.),light);
            gl_FragColor=vec4(sky,alpha);
            return;
          }
          float veil=smoothstep(.07,.45,t)*(1.-smoothstep(.56,.93,t));
          float sun=exp(-length(screen+vec2(.98,-.77))*.87);
          vec3 fog=mix(vec3(.67,.77,.85),vec3(1.,.983,.93),sun);
          vec3 col=vec3(0.);
          float trans=1.;
          for(int i=0;i<9;i++){
            float slice=float(i);
            float z=.45+slice*.097-t;
            float strength=smoothstep(.0,.17,z)*(1.-smoothstep(.56,.87,z));
            vec2 p=ray.xy*z*1.92+vec2(.54*slice-.16*t,.73*slice+.165*t);
            vec2 q=texture2D(field,p).rg;
            float den=smoothstep(.48,.88,q.x+veil*.32)*strength;
            float lum=clamp(.34+.67*(q.y-.5)+.39*sun+.28*q.x,0.,1.);
            vec3 light=mix(vec3(.42,.54,.67),vec3(1.,.993,.96),lum);
            col+=trans*light*den;
            trans*=1.-den;
          }
          col+=trans*fog*veil;
          float alpha=1.-trans*(1.-veil);
          float edge=smoothstep(0.,.27,t)*(1.-smoothstep(.73,1.,t));
          gl_FragColor=vec4(mix(col/max(.0001,alpha),fog,veil*.43),edge*alpha);
        }
      `}/>
  </mesh>
}
