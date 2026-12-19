import * as T from 'three'

const { sin, cos, abs, max, PI } = Math
const smooth = T.MathUtils.smoothstep
export function rand(i: number) {
  const v = sin(i * 127.1 + 13.7) * 43758.5453
  return v - Math.floor(v)
}
export const riverX = (z: number) => -1.7 + sin(z*.24)*.82 + smooth(abs(z),13,34)*(7*sin(z*.121)+5*sin(z*.18))
export const channel = (z:number) => 1.15 + smooth(abs(z),4,24)*(.9+.45*sin(z*.5))
export function elevation(x:number,z:number) {
  const d=abs(x-riverX(z))-channel(z)
  const bank=smooth(d,0,.86)
  const outer=max(abs(x)*.77,abs(z))
  const hill=smooth(outer,10.5,42)*(1.6+1.1*sin(x*.3+z*.2)+1.1*cos(z*.23)+.22*sin(x*1.4))
  const ridge=smooth(outer,33,88)*(12+5*sin(x*.14+z*.11)+4*sin(z*.17)+2*cos(x*.38-z*.141)+sin(x*1.1+z))
  const rise=(.8*smooth(abs(x),6.7,17)+.48*smooth(abs(z),5,12)+hill+ridge)*smooth(d,.2,5)
  return -.86*(1-bank)+bank*(rise+.025*sin(z*1.4)*sin(x*.9))
}
export const sideStreets=[-6.1,7.6]
export const avenues=[-10.7,-5.02,3.5,10.7]
export const houses = [-14.5,-12.25,-9.1,-7.03,1.27,5.58,7.68,9.1,12.4,14.55].flatMap((x,row) =>
  [-9.5,-7.66,-4.5,-2.65,-.78,2.94,4.7,6.24,9.1].flatMap((z,k)=>{
    if ((x===1.27 && (k===5 || k===8)) || x===7.68 || (k===8 && row%3===0)) return []
    const index=row*16+k
    const jitter=(rand(index)-.5)*.16
    return [{x:x+jitter,z:z+jitter,side:[0,1,3,4,7].includes(row)?1:-1,index}]
  })
)
type Part = 'box'|'roof'|'leaf'|'palm'|'pole'
type Instance = {matrix:T.Matrix4; color:T.Color}

function pitchedRoof() {
  const g=new T.BufferGeometry()
  const a=[-.5,0,-.5], b=[.5,0,-.5], c=[.5,0,.5], d=[-.5,0,.5], l=[-.26,1,0], r=[.26,1,0]
  g.setAttribute('position',new T.Float32BufferAttribute([a,l,r,a,r,b,b,r,c,c,r,l,c,l,d,d,l,a,a,b,c,c,d,a].flat(),3))
  g.computeVertexNormals()
  return g
}
function canopyTexture(){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=256
  const ctx=canvas.getContext('2d')!
  const groups=Array.from({length:126},(_,i)=>{
    const r=rand(493+i)**.5, a=i*2.399
    return {x:128+r*104*cos(a),y:128+r*101*sin(a),light:.58-.28*r+.4*rand(i+50)-.25*r*sin(a),r}
  }).sort((a,b)=>b.r-a.r)
  for(const [i,c] of groups.entries()){
    const radius=12+rand(i+682)*13
    const gray=(value:number)=>'hsl(0 0% '+Math.max(9,Math.min(100,value*100))+'%)'
    ctx.fillStyle=gray(c.light*.39)
    ctx.beginPath()
    ctx.arc(c.x,c.y+4,radius*.67,0,2*PI)
    ctx.fill()
    for(let j=0;j<150;j++){
      const n=i*151+j
      const a=rand(n+157)*2*PI, r=rand(n+43)**.5
      const x=r*cos(a),y=r*sin(a)
      ctx.fillStyle=gray(c.light*(.47+rand(n)*.76-y*.37-r*.18))
      ctx.beginPath()
      ctx.ellipse(c.x+x*radius,c.y+y*radius,1+rand(n+56)*2.2,1.1,3*rand(n+23),0,PI*2)
      ctx.fill()
    }
  }
  const texture=new T.CanvasTexture(canvas)
  texture.anisotropy=4
  return texture
}
function frond() {
  const g=new T.BufferGeometry(), pts:number[]=[]
  for(let i=0;i<10;i++){
    const t=i/10
    const y=(v:number)=>v*(1.08-1.45*v)
    for(const s of [-1,1]){
      const w=s*(.045+.112*sin(t*PI))
      pts.push(t,y(t),0,t+.1,y(t+.1),0,t+.19,y(t)-.15,w,
        t,y(t),0,t+.19,y(t)-.15,w,t+.11,y(t)-.13,w*.95)
    }
  }
  g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
  g.computeVertexNormals()
  return g
}

// Repeated meshes are batched by geometry, including glazing, railings and street furniture.
export function makeTown(overhead=false){
  const lists: Record<Part,Instance[]>={box:[],roof:[],leaf:[],palm:[],pole:[]}
  const transform=new T.Object3D()
  const add=(kind:Part,x:number,y:number,z:number,w:number,h:number,d:number,color:string|T.Color,ry=0,rx=0,rz=0)=>{
    transform.position.set(x,y,z)
    transform.scale.set(w,h,d)
    transform.rotation.set(rx,ry,rz,'YXZ')
    transform.updateMatrix()
    lists[kind].push({matrix:transform.matrix.clone(),color:new T.Color(color)})
  }
  const box=(x:number,y:number,z:number,w:number,h:number,d:number,color:string,ry=0,rx=0,rz=0)=>add('box',x,y,z,w,h,d,color,ry,rx,rz)
  const tree=(x:number,z:number,h:number,id:number,palm=false)=>{
    const y=elevation(x,z)
    add('pole',x,y+h*.38,z,h*.039,h*.8,h*.039,palm?'#8a7860':'#534b35')
    if(palm){
      for(let j=0;j<11;j++)add('palm',x,y+h*.77,z,h*.46,h*.48,h*.38,j%2?'#527137':'#779141',j*2.4+id,0,.32*sin(j*7))
    }else{
      const color=new T.Color().setHSL(.222+.083*rand(id+104),.3+.24*rand(id+65),.235+.153*rand(id+12))
      const far=max(abs(x),abs(z))>24
      for(let j=0;j<(far?1:3);j++){
        const a=id+j*2.09, size=h*(j===0?(far?.65:.55):.38)
        add('leaf',x+(j?.31*h*cos(a):0),y+h*(j?.65:.82),z+(j?.31*h*sin(a):0),
          size,size*(.98+.36*rand(id+j)),size,color,.41+.32*sin(a),(overhead?-1.31:-.71)+.2*cos(a),.48*sin(a*3.2))
      }
    }
  }
  // The vertical satellite view reaches beyond the rescue camera's streets.
  // Extend them along the hills, leaving the original bridge district intact.
  // Reserve building plots and road corridors before placing the forest.
  const plots=new Set<number>()
  const keyAt=(x:number,z:number)=>Math.round(x*2)*1024+Math.round(z*2)
  function clearPlot(x:number,z:number,r:number){
    for(let i=-r;i<=r;i+=.4)for(let j=-r;j<=r;j+=.4)plots.add(keyAt(x+i,z+j))
  }
  if(overhead){
    for(const s of [-1,1]){
      let seed= s>0 ? 12617:57013
      const random=()=>rand(seed++)
      const hillside=(u:number,v:number)=>{
        const rise=smooth(u,16,33)
        const north=smooth(-v,11,27)
        const x=s*u+rise*(1.32*sin(.21*v+s)+.16*v)+north*(s*2.8+1.35*sin(v*.22))+smooth(u,23,46)*1.76*sin(v*.29+s)
        const z=v+rise*(s*2.4+1.32*sin(u*.34+v*.18))+north*(1.82*cos(u*.23+s))+smooth(u,30,52)*3.1*sin(u*.31+s)
        return {x,z}
      }
      const streetLine=(u:number,v:number,du:number,dv:number,width:number)=>{
        const n=Math.ceil(Math.hypot(du,dv)/.34)
        for(let i=0;i<n;i++){
          const a=hillside(u+du*i/n,v+dv*i/n)
          const b=hillside(u+du*(i+1)/n,v+dv*(i+1)/n)
          const x=(a.x+b.x)/2,z=(a.z+b.z)/2
          if(abs(x-riverX(z))<channel(z)+.85)continue
          const ya=elevation(a.x,a.z),yb=elevation(b.x,b.z)
          const y=(ya+yb)*.5+.095
          const angle=-Math.atan2(b.z-a.z,b.x-a.x)
          const d=Math.hypot(b.x-a.x,b.z-a.z)
          const tilt=Math.atan2(yb-ya,d),length=Math.hypot(d,yb-ya)
          box(x,y-.109,z,length+.066,.22,width+.14,'#96998d',angle,0,tilt)
          box(x,y-.048,z,length+.07,.14,width,'#535856',angle,0,tilt)
          if(i%3===1 && width>1)box(x,y+.03,z,length*.77,.018,.036,'#e8e2cc',angle,0,tilt)
          clearPlot(x,z,width*.5+.54)
          if(i%12===5 && random()<.69){
            const cx=x+.265*sin(angle),cz=z+.265*cos(angle)
            const paint=['#e1e4de','#8a3626','#3f5861','#dae3e3','#37434a'][Math.floor(random()*5)]
            box(cx,y+.157,cz,.61,.23,.28,paint,angle,0,tilt)
            box(cx,y+.263,cz,.34,.05,.25,'#293f4c',angle,0,tilt)
          }
        }
      }
      function lot(u:number,v:number,corner=false){
        const {x,z}=hillside(u,v)
        if(abs(x-riverX(z))<channel(z)+2 || (abs(x)<16.1 && abs(z)<11.55))return
        if(random()<(corner ? .15 : .085))return
        const y=elevation(x,z)
        const next=hillside(u+.15,v)
        const angle=-Math.atan2(next.z-z,next.x-x)
        const scale=.76+random()*.21
        const w=1.52*scale,d=(1.68+.34*random())*scale
        const h=corner?1.5+random()*1.8:.61+random()*.52
        const c=['#a6543b','#93412e','#bb643f','#817a6c','#495662','#c78757','#b0593c','#854132'][Math.floor(random()*8)]
        clearPlot(x,z,1.16)
        box(x,y-.08,z,w+.44,.37,d+.42,'#978e78',angle)
        box(x,y+h*.5,z,w,h,d,'#ded2b9',angle)
        if(corner){
          box(x,y+h,z,w+.07,.095,d+.07,'#acb1ac',angle)
          box(x+.13,y+h+.12,z-.18,w*.42,.2,d*.42,'#737e80',angle)
          box(x-.23,y+h+.12,z+.37,.32,.2,.38,'#e2dfd2',angle)
        } else {
          add('roof',x,y+h,z,w+.17,.37,d+.14,c,angle)
          box(x,y+h+.36,z,w*.51,.032,.047,'#e1b794',angle)
        }
      }
      for(const v of [-13.6,-6.1,1.14,7.6]){
        const start=v===-13.6?5.2:16
        const end=v===-6.1?37.6:v===1.14?33.2:28.1
        streetLine(start,v,end-start,0,v===1.14?1.38:1.03)
        for(let i=0;i<Math.floor((end-start)/2.12);i++){
          const u=start+1.18+i*2.12
          if([18.8,28.1,33.2].some(j=>abs(j-u)<1.26))continue
          for(const sign of [-1,1])lot(u,v+sign*1.99,i%5===2&&sign===s)
        }
      }
      for(const u of [18.8,28.1])streetLine(u,-13.6,0,21.2,1.12)
      streetLine(33.2,-6.1,0,7.24,.98)
      streetLine(37.6,-6.1,20,0,.91)
      streetLine(28.1,7.6,0,18,.97)
      streetLine(s<0?18.8:10.7,-21,0,-18,.94)
      streetLine(10.7,-21,0,7.4,1.02)
      streetLine(18.8,-21,0,7.4,1.03)
      streetLine(6,-21,s<0?19:15,0,1.06)
      for(let i=0;i<8;i++){
        const u=6.4+i*2.12
        if(abs(u-10.7)<1.2 || abs(u-18.8)<1.23)continue
        lot(u,-19.08)
        lot(u,-22.9,i===2)
      }
    }
  }
  if(overhead){
    // Patch the gaps between the main canopy crowns on the outer slopes.
    for(let i=0;i<5800;i++){
      const x=rand(i+19319)*112-56,z=rand(i+28721)*82-49
      if(abs(x-riverX(z))<channel(z)+.72 || (abs(x)<16.1 && abs(z)<11.3) || plots.has(keyAt(x,z)))continue
      tree(x,z,.88+rand(i+31312)*1.18,i+33001)
    }
  }
  for(let i=0;i<6200;i++){
    const x=rand(i+502)*112-56,z=rand(i+5012)*73-54
    if(abs(x-riverX(z))<channel(z)+.85 || (abs(x)<16.1 && abs(z)<10.9))continue
    if(overhead && plots.has(keyAt(x,z)))continue
    const height=(.9+rand(i+241)*1.32)*(z < -19?1.28:z>10?.83:1)
    tree(x,z,height,i)
  }
  const street='#50585a', kerb='#a6a498', stripe='#e7dfbb'
  for(const x of avenues){
    const width=x===3.5?2.12:1.63
    for(let i=-22;i<22;i++){
      const z=i*.5+.25, y=elevation(x,z)+.047
      const tilt=-Math.atan((elevation(x,z+.25)-elevation(x,z-.25))*2)
      box(x,y-.076,z,width,.152,.515,street,0,tilt)
      if([1.14,...sideStreets].some(c=>abs(z-c)<.91))continue
      if(i%2===0)box(x,y+.008,z,.032,.012,.42,stripe,0,tilt)
      for(const s of [-1,1]){
        box(x+s*(width/2-.04),y+.011,z,.037,.015,.51,'#d6d3bc',0,tilt)
        box(x+s*(width/2+.065),y-.013,z,.16,.1,.52,kerb,0,tilt)
      }
    }
  }
  for(const z of [1.14,...sideStreets]){
    for(let i=-31;i<31;i++){
      const x=i*.5+.25
      if(x>-5 && x<3.5)continue
      const y=elevation(x,z)+.128, angle=Math.atan((elevation(x+.25,z)-elevation(x-.25,z))*2)
      box(x,y-.113,z,.52,.226,1.4,street,0,0,angle)
      if(i%2===0 && avenues.every(a=>abs(x-a)>1))box(x,y+.008,z,.41,.014,.028,stripe,0,0,angle)
    }
  }
  // Continue roads into the tree line rather than terminating in open ground.
  for(const x of avenues)for(const sign of [-1,1]){
    for(let j=0;j<29;j++){
      const z=sign*(11+j*.4), y=elevation(x,z)
      if(abs(x-riverX(z))<channel(z)+1.67)break
      const slope=-Math.atan((elevation(x,z+.2)-elevation(x,z-.2))/.4)
      box(x,y-.055,z,x===3.5?2.12:1.63,.21,.46,street,0,slope)
    }
  }
  for(const z of [1.14, ...sideStreets])for(const s of [-1,1]){
    for(let j=0;j<16;j++){
      const x=s*(15.75+j*.5)
      box(x,elevation(x,z)-.026,z,.52,.236,1.4,street,0,0,Math.atan((elevation(x+.25,z)-elevation(x-.25,z))*2))
    }
  }
  for(let i=0;i<78;i++){
    const x=rand(i+812)*38-19, z=11.7+rand(i+804)*5
    if(Math.abs(x-riverX(z))>channel(z)+.92) tree(x,z,1.35+rand(i+639)*.55,i+652)
  }
  for(let i=0;i<18;i++){
    const z=-9.5+i*1.06
    if(abs(z-1.14)>.96 && abs(z+6.1)>1 && abs(z-7.6)>1)tree(7.32,z,1.1+rand(i)*.7,i+249,true)
  }
  // Raised central span, abutments, ramps and railings.
  box(-1.46,.54,1.14,4.14,.19,1.66,'#99968b')
  box(-1.46,.639,1.14,4.14,.019,1.53,street)
  for(const x of [-3.31,-2.19,-.75,.4]) box(x,-.22,1.14,.21,1.44,1.56,'#888779')
  for(const [x,w,ang] of [[-4.29,1.65,.362],[2.02,3.03,-.2]]){
    box(x,.25,1.14,w,.185,1.61,street,0,0,ang)
    for(const s of [-1,1])box(x,.35,1.14+s*.744,w,.09,.09,kerb,0,0,ang)
  }
  for(const z of [.34,1.94]){
    box(-1.46,.86,z,4.13,.047,.06,'#f9d283')
    box(-1.46,.736,z,4.13,.032,.047,'#dfb66b')
    for(let i=0;i<15;i++)box(-3.5+i*.292,.74,z,.045,.32,.051,'#e4dabf')
  }
  for(let i=0;i<6;i++)box(-3.2+i*.65,.654,1.14,.34,.008,.03,'#efda92')
  for(const {x,z,side,index:i} of houses){
    const y=elevation(x,z), h=.87+.23*rand(i), high=abs(x)>8 && z<-.9 && i%4!==2
    const levels=high?2+Math.floor(rand(i+113)*4):1
    const w=1.17+.16*rand(i+8), d=1.13+.15*rand(i+43)
    const wall=['#e5d8be','#cdb995','#d2dcca','#e3e4db','#e9c09c','#98afb3'][Math.floor(rand(i+24)*6)]
    const tile=['#ac4a32','#8c4934','#6c777e','#c07548','#883326','#435f6f'][Math.floor(rand(i+100)*6)]
    box(x,y-.12,z,w+.21,.45,d+.23,'#878475')
    box(x,y+.08+h*levels/2,z,w,h*levels,d,wall)
    const top=y+.08+h*levels
    if(high){
      box(x+.18,top+.1,z-.16,.32,.13,.52,'#ddd5c5')
      for(const edge of [-1,1])box(x+edge*w/2,top+.075,z,.06,.18,d,'#e4decc')
      box(x,top,z,w+.1,.1,d+.1,'#afb1a5')
      box(x-.19,top+.13,z+.16,.43,.21,.45,'#879194')
    }else{
      add('roof',x,top+.02,z,w+.21,.42,d+.2,tile,PI/2)
      box(x,top+.432,z,.045,.044,(w+.21)*.55,tile)
      box(x,top-.018,z,d+.22,.075,w+.22,'#e3d5bc')
      box(x+side*(w/2+.15),top-.23,z,.39,.037,.83,tile,0,0,-side*.24)
      for(const t of [-1,1])box(x+side*(w/2+.245),y+.32,z+t*.36,.028,.67,.032,'#ddd5bd')
      if(i%3===0)add('roof',x+side*.5,top-.16,z,.78,.26,.76,tile,PI/2)
    }
    for(let j=0;j<levels;j++){
      const floor=y+.08+j*h
      for(const dir of [1,-1]){
        for(const u of [-.32,.32]){
          const glass=(i+j)%4?'#385057':'#657e85'
          box(x+dir*(w/2+.012),floor+.49,z+u,.029,.32,.33,'#eee4cf')
          box(x+dir*(w/2+.029),floor+.49,z+u,.021,.265,.286,glass)
          box(x+dir*(w/2+.043),floor+.49,z+u,.012,.27,.018,'#a5afa7')
          box(x+u,floor+.48,z+dir*(d/2+.012),.31,.29,.03,glass)
        }
      }
      if(j>0){
        box(x+side*w*.47,floor+.02,z,.48,.07,d+.1,'#e3dccc')
        box(x+side*(w*.47+.22),floor+.15,z,.04,.2,d,'#698084')
      }
    }
    box(x+side*(w/2+.028),y+.38,z,.08,.61,.257,'#473a2e')
    box(x+side*(w/2+.1),y+.075,z,.24,.12,.55,'#b5b2a2')
    if(i%3!==0)tree(x+.38,z+.81,.84+rand(i)*.65,i+90,i%2===0)
  }
  for(const x of avenues){
    for(let k=0;k<7;k++){
      const z=-9.5+k*3.04
      if(abs(z-1.14)<1.2)continue
      const dx=x+(x===3.5?1.04:.82),y=elevation(x,z)
      add('pole',dx,y+.81,z,.032,1.58,.032,'#576065')
      box(dx-.13,y+1.59,z,.32,.038,.036,'#64717a')
      box(dx-.32,y+1.57,z,.19,.064,.12,'#e4e2c7')
    }
  }
  for(let i=0;i<38;i++){
    const x=avenues[i%4]+(i%3?.4:-.4), z=-9.6+Math.floor(i/4)*2.1+rand(i)*.32
    if([1.14,...sideStreets].some(a=>abs(z-a)<1.12))continue
    const color=['#d9d9d6','#a73e2c','#457091','#cdc6b0','#424953'][i%5],y=elevation(avenues[i%4],z)+.06
    box(x,y+.165,z,.371,.172,.8,color)
    box(x,y+.283,z,.318,.142,.463,'#35444e')
    box(x,y+.365,z,.313,.029,.379,color)
    for(const sx of [-.18,.18])for(const sz of [-.25,.25])add('pole',x+sx,y+.09,z+sz,.082,.051,.082,'#222626',0,0,PI/2)
  }
  const geo={box:new T.BoxGeometry(),roof:pitchedRoof(),leaf:new T.PlaneGeometry(2.35,2.35),pole:new T.CylinderGeometry(.78,1,1,6),palm:frond()}
  const group=new T.Group()
  for(const key of Object.keys(lists) as Part[]){
    const list=lists[key]
    const mat=new T.MeshStandardMaterial({roughness:.86,side:key==='palm'||key==='leaf'?T.DoubleSide:T.FrontSide})
    if(key==='leaf'){
      mat.map=canopyTexture()
      mat.alphaTest=.36
      mat.shadowSide=T.DoubleSide
      mat.emissive.set('#142409')
      mat.emissiveIntensity=.22
    }
    const mesh=new T.InstancedMesh(geo[key],mat,list.length)
    list.forEach(({matrix,color},i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)})
    mesh.castShadow=true
    mesh.receiveShadow=key!=='leaf'
    group.add(mesh)
  }
  return group
}
