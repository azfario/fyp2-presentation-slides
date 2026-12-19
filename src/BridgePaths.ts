import { MathUtils } from 'three'
import type { RescueMotion } from './Rescue'

const {sin,cos,PI,atan2,abs}=Math
const {lerp,smoothstep,clamp}=MathUtils
const rowOffsets=[.01,.13,-.11,-.18,-.15,-.03,.07,-.11]
type Terrain=(x:number,z:number)=>number
const moveAngle=(a:number,b:number,u:number)=>a+atan2(sin(b-a),cos(b-a))*u
function roadHeight(x:number,z:number,elevation:Terrain){
  if(x>=-3.52 && x<=.54)return .656
  if(x> -5.06 && x< -3.52)return .355+(x+4.29)*Math.tan(.362)
  if(x>.54 && x<3.51)return .347-(x-2.02)*Math.tan(.2)
  return elevation(x,z)+(abs(z-1.14)<.69&&(x<=-5||x>=3.5) ? .133 : .059)
}
const arriveLane=(time:number)=>smoothstep(time,.73,1)
export function residentPath(i:number,m:Pick<RescueMotion,"seconds"|"walkStart"|"stormTime">,elevation:Terrain){
  const side=i<4?-1:1
  const along=i%4>=2
  const lane=i%2?1:-1
  const junction=side<0?-5.02:3.5
  const destination=-1.46+side*((along ? .85 : .32)+lane*.048)
  const start=2.03+.11*(i*5%7)
  const elapsed=m.stormTime
  const walk=elapsed<0?m.seconds:m.walkStart+Math.min(elapsed,start)
  const phase=walk*(.39+.018*(i%4))+i*2.44
  const stride=2/PI*Math.asin(.986*sin(phase))
  const away=along?2.56+stride*1.49:2.48+stride*1.54
  const row=1.14+lane*(along ? .51 : .215)
  const run=elapsed-start
  const toRamp=along?away-abs(row-1.14):away
  const distance=toRamp+abs(destination-junction)
  // The inner lanes must clear the stopping spots of the outer lanes.
  // Fix arrival order independently of where everyone was when Next was pressed.
  const arrival=(side<0?6.36:7.08)+(along ? .61 : 0)+lane*.084
  const duration=arrival-start
  const time=clamp(run/duration,0,1)
  // Smooth acceleration and braking with constant ground speed between them.
  const ramp=.105
  const eased=time<ramp?time*time/(2*ramp):time>1-ramp?1-ramp-(1-time)**2/(2*ramp):time-ramp/2
  const fraction=eased/(1-ramp)
  const offset=distance*fraction-toRamp
  const bend=along?Math.sqrt(offset*offset+.055):0
  const x=junction-side*(along?lerp((offset+bend)/2,offset,arriveLane(time)):offset)
  const z=row+(along?lane*(bend-offset)/2*(1-arriveLane(time)):0)+rowOffsets[i]*arriveLane(time)
  const heading=along?atan2(-side*(1+offset/bend),-lane*(1-offset/bend)):-side*PI/2
  const out=along?(lane<0?PI:0):side*PI/2
  const walking=out+PI*smoothstep(-cos(phase),-.14,.14)
  const facing=moveAngle(walking,heading,smoothstep(run,-.22,.2))
  const arrived=smoothstep(time,.89,1)
  const walkingSpeed=smoothstep(abs(cos(phase)),0,.32)*(1-smoothstep(run,-.17,.09))
  const running=smoothstep(time,0,.1)*(1-arrived)
  return {x,z,y:roadHeight(x,z,elevation), arrived, running, walkingSpeed,
    yaw:moveAngle(facing,-side*.15+.1*sin(m.seconds*1.3+i),arrived),
    cycle:walk*5.1+distance*fraction*8.35+i*1.53}
}

