import { useFrame } from '@react-three/fiber'
import { useMemo } from 'react'
import { MathUtils, PerspectiveCamera, Vector3 } from 'three'
import { useTexture } from '@react-three/drei'
import { ContributionLab, detailFiles } from './ContributionLab'
import { ModelLab, modelFigure } from './ModelLab'
import { downsamplingView } from './ModelOverlay'
import { Dataset } from './Dataset'
import { ResearchLab } from './ResearchLab'
import { Segmentation, maskFile } from './Segmentation'
import { Monitoring, monitorImages } from './Monitoring'
import { CloudPass } from './CloudPass'
import { Globe, globePoint, type GlobeHighlights } from './Globe'
import { Neighbourhood } from './Neighbourhood'
import { Residents, type RescueMotion } from './Rescue'

function frame(position: Vector3, target: Vector3, shift: number, lift = 0) {
  return { x: position.x, y: position.y, z: position.z, targetX: target.x, targetY: target.y, targetZ: target.z, shift, lift }
}

export type Frame = ReturnType<typeof frame>

export function blendGlobeApproach(pose: Frame, start: Frame, end: Frame, progress: number) {
  // Turn along the globe before moving closer, including when Malaysia starts on the far side.
  const startAngle = Math.atan2(-start.z, start.x)
  const endAngle = Math.atan2(-end.z, end.x)
  const difference = endAngle - startAngle
  const turn = MathUtils.smoothstep(progress, 0, 0.73)
  const push = MathUtils.smoothstep(progress, 0.18, 1)
  const angle = startAngle + Math.atan2(Math.sin(difference), Math.cos(difference)) * turn
  const distance = MathUtils.lerp(Math.hypot(start.x, start.z), Math.hypot(end.x, end.z), push)
  pose.x = Math.cos(angle) * distance
  pose.z = -Math.sin(angle) * distance
  pose.y = MathUtils.lerp(start.y, end.y, push)
  pose.targetX = MathUtils.lerp(start.targetX, end.targetX, push)
  pose.targetY = MathUtils.lerp(start.targetY, end.targetY, push)
  pose.targetZ = MathUtils.lerp(start.targetZ, end.targetZ, push)
  pose.shift = MathUtils.lerp(start.shift, end.shift, push)
  pose.lift = MathUtils.lerp(start.lift, end.lift, push)
}

const opening = frame(globePoint(108, 9, 10.9), new Vector3(), 0.26, 0.085)
const malaysia = frame(globePoint(109.6, 7.2, 3.88), globePoint(109.6, 3.6, 2.48), 0.175)
const sarawakOverview = frame(globePoint(112.9, 4.5, 3.08), globePoint(112.9, 2.65, 2.49), .145)
export const frames = [opening, malaysia, sarawakOverview]
export const sarawakFrame = frame(globePoint(112.9, 4.5, 3.05), globePoint(112.9, 2.65, 2.49), 0)
export const aerialFrame = frame(new Vector3(10, 75, 128), new Vector3(-1, 0, 98), 0)
export const townFrame = frame(new Vector3(9.1, 19.4, 129.7), new Vector3(0, 0.4, 100), 0, 0.024)
export const floodedFrame = frame(new Vector3(1.14,7.28,110.2),new Vector3(-1.46,.72,101.14),0,-.04)
export const groupFrame = frame(new Vector3(-1.21,2.61,104.23),new Vector3(-1.46,1.06,101.14),.178)
const highFrame = frame(new Vector3(4.8,103,128),new Vector3(-1.46,.64,101.14),0)
export const orbitAt = 3.6

// Change distance on a logarithmic scale so the last metres of a zoom
// take as much screen time as the first, even with a large change in scale.
export function bridgeMove(pose:Frame,from:Frame,to:Frame,t:number){
  const polar=(f:Frame)=>{
    const x=f.x-f.targetX,y=f.y-f.targetY,z=f.z-f.targetZ
    return [Math.log(Math.hypot(x,y,z)),Math.atan2(y,Math.hypot(x,z)),Math.atan2(x,z)]
  }
  const a=polar(from),b=polar(to)
  const [log,angle,heading]=a.map((v,i)=>MathUtils.lerp(v,b[i],t))
  const d=Math.exp(log),r=d*Math.cos(angle)
  for(const k of ['targetX','targetY','targetZ','shift','lift'] as const)pose[k]=MathUtils.lerp(from[k],to[k],t)
  pose.x=pose.targetX+r*Math.sin(heading)
  pose.y=pose.targetY+d*Math.sin(angle)
  pose.z=pose.targetZ+r*Math.cos(heading)
}

export function riseFromBridge(pose:Frame,t:number){
  bridgeMove(pose,groupFrame,highFrame,t)
  pose.shift=groupFrame.shift*(1-MathUtils.smoothstep(t,0,.42))
}

export const orbitEntry = frame(new Vector3(.09,-1.54,.37),new Vector3(0,-2.31,0),0)
export const orbitFrame = frame(new Vector3(.4,4.6,12),new Vector3(0,.55,0),0)
export const satelliteFrame = frame(new Vector3(-.47,5.8,10.3),new Vector3(0,.29,0),0)
// Look towards central Sarawak as the sensor clears the top of the frame.
export const approachFrame = frame(new Vector3(.06,.97,1.51),new Vector3(.06,-2.31,0),0)
const verticalView=(height:number,z:number)=>frame(new Vector3(0,height,z+.01),new Vector3(0,0,z),0)
export const valleyFrame = verticalView(128,91)
export const cityFrame = verticalView(74,94.6)
export const bridgeFrame = verticalView(36,100)
// The central display is 3.6 units tall. Match its edges to the lens exactly.
export const displayFrame = frame(new Vector3(0,3.4,1.8/Math.tan(MathUtils.degToRad(19.5))),new Vector3(0,3.4,0),0)
export const screenFrame = frame(new Vector3(0,3.4,5.02),new Vector3(0,3.4,0),0)
export const officeFrame = frame(new Vector3(-1.13,3.13,10.9),new Vector3(0,2.35,0),.154)

export const labEntry = frame(new Vector3(-2.4,3.14,7.8),new Vector3(0,1.25,0),0)
export const labFrame = frame(new Vector3(0,2.67,10.1),new Vector3(0,2.05,0),0)

export const datasetFrame=frame(new Vector3(0,0,4.5/Math.tan(MathUtils.degToRad(19.5))),new Vector3(),0)

export type Scene = 'globe' | 'neighbourhood' | 'overhead' | 'orbit' | 'office' | 'analysis' | 'research' | 'dataset' | 'models' | 'baseline' | 'decoder' | 'results' | 'rewind'

export function World({ pose, highlights, scene, motion, paused, openingRotation }: {
  pose: Frame
  highlights: GlobeHighlights
  scene: Scene
  motion: RescueMotion
  paused: boolean
  openingRotation: boolean
}) {
  useTexture(modelFigure)
  useTexture(detailFiles)
  useTexture(monitorImages)
  useTexture(maskFile)
  const look = useMemo(() => new Vector3(), [])
  useFrame(({ camera, size }, delta) => {
    if (openingRotation && !paused) {
      const step = Math.min(delta, 0.045) * 0.17
      const { x, z } = pose
      pose.x = x * Math.cos(step) + z * Math.sin(step)
      pose.z = z * Math.cos(step) - x * Math.sin(step)
    }
    if (!paused && scene !== 'globe' && scene !== 'overhead' && !motion.reduced) motion.seconds += Math.min(delta, 0.045)
    camera.position.set(pose.x, pose.y, pose.z)
    camera.lookAt(look.set(pose.targetX, pose.targetY, pose.targetZ))
    const perspective = camera as PerspectiveCamera
    // Same vertical field of view as the simulated monitor image.
    perspective.fov=scene==='overhead'?36:39
    perspective.setViewOffset(size.width, size.height, -pose.shift * size.width, pose.lift * size.height, size.width, size.height)
  }, -1)
  return <>
    <CloudPass motion={motion} />
    {(scene==='models' || scene==='rewind') && <ModelLab motion={motion}/>}
    {scene === 'globe' ? <Globe highlights={highlights} /> : scene === 'neighbourhood' ? <>
      <Neighbourhood motion={motion} />
      <Residents motion={motion} />
    </> : scene === 'overhead' ? <Neighbourhood motion={motion} overhead/> : scene === 'results' ? null : scene === 'baseline' || scene === 'decoder' ?
      <ContributionLab motion={motion} improved={scene==='decoder'}/> : scene === 'models' ? null : scene === 'rewind' ?
      <group position={[downsamplingView.x,downsamplingView.y,0]} scale={downsamplingView.z/datasetFrame.z}>
        <ContributionLab motion={motion} improved={false}/>
      </group>
      : scene === 'dataset' ? <Dataset motion={motion} paused={paused}/> : scene === 'research' ? <ResearchLab motion={motion}/> : scene === 'analysis' ? <Segmentation motion={motion}/> : <Monitoring scene={scene} motion={motion}/>}
  </>
}
