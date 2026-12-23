import { animateMethodology, zoomToDataset } from './Methodology'
import { animateDataset } from './FusionOverlay'
import { animateResearch, revealObjectives, researchEnd } from './ResearchOverlay'
import { analysisEnd, animateAnalysis } from './AnalysisOverlay'
import gsap from 'gsap'
import type { GlobeHighlights } from './Globe'
import { atBridge, callingForHelp, dryRescue, floodDuration, type RescueMotion } from './Rescue'
import { datasetFrame, labEntry, labFrame, groupFrame, bridgeMove, riseFromBridge, orbitAt, orbitEntry, orbitFrame, satelliteFrame, approachFrame, valleyFrame, cityFrame, bridgeFrame, displayFrame, screenFrame, officeFrame, frames, aerialFrame, floodedFrame, sarawakFrame, townFrame, type Frame, type Scene } from './World'

export const sarawakBuild = 3
export const floodBuild = 4
export const bridgeBuild = 5
export const monitorBuild = 6
export const segmentationBuild = 7
export const researchBuild = 8
export const methodologyBuild = 9
export const datasetBuild = 10
export const trainingBuild = 11
export const modelBuild = 12
export const contributionBuild = 13
export const performanceBuild = 14
export const efficiencyBuild = 15
export const demoBuild = 16
export const conclusionBuild = 17

interface RescueSequence {
  timeline: gsap.core.Timeline
  monitorView?: 'office'
  previous: number
  destination: number
  instant: boolean
  pose: Frame
  motion: RescueMotion
  highlights: GlobeHighlights
  overlay: HTMLElement | null
  setScene: (scene: Scene) => void
  setPhase: (phase: string) => void
}

export function addRescueSequence({
  timeline, previous, destination, instant, pose, motion, highlights, overlay, setScene, setPhase, monitorView,
}: RescueSequence) {
  if (destination === methodologyBuild) {
    Object.assign(pose,datasetFrame)
    Object.assign(motion,dryRescue,{datasetZoom:0,reduced:instant})
    setScene('dataset')
    setPhase('methodology')
    if(overlay)animateMethodology(timeline,overlay,instant || previous===datasetBuild)
    return
  }
  if (destination === datasetBuild) {
    const zoom = previous === methodologyBuild && !instant
    const longitude = motion.longitude
    Object.assign(motion,dryRescue,{reduced:instant})
    Object.assign(pose,datasetFrame)
    setScene('dataset')
    const restore = previous === trainingBuild
    if(overlay && zoom){
      Object.assign(motion,{longitude,datasetZoom:0})
      zoomToDataset(timeline,overlay,motion,setPhase)
    } else if(overlay)animateDataset(timeline,overlay,motion,restore,instant || restore,setPhase)
    return
  }
  if (destination === researchBuild) {
    if(previous===methodologyBuild && overlay){
      Object.assign(pose,labFrame)
      Object.assign(motion,dryRescue,{research:researchEnd,reduced:instant})
      setScene('research')
      setPhase('objectives')
      animateResearch(timeline,overlay,true)
      revealObjectives(timeline,overlay,true)
      return
    }
    Object.assign(motion, dryRescue, { reduced: instant, analysis: analysisEnd })
    if (overlay) animateResearch(timeline, overlay, instant, previous === segmentationBuild)
    if (instant) {
      Object.assign(pose, labFrame)
      motion.research = researchEnd
      setScene('research')
      setPhase('project-title')
      timeline.to({}, {duration:.12})
      return
    }
    // Keep the exact final network and laptop in place until the fade covers them.
    Object.assign(pose, screenFrame)
    setScene('analysis')
    setPhase('lab-fade')
    timeline.call(()=>{
      Object.assign(pose,labEntry)
      setScene('research')
      setPhase('research-title')
    },[],.76)
    timeline.to(pose,{...labFrame,duration:researchEnd-.82,ease:'sine.out'},.82)
    timeline.to(motion,{research:researchEnd,duration:researchEnd-.76,ease:'none'},.76)
    timeline.call(setPhase,['project-title'],researchEnd)
    return
  }

  if (destination === segmentationBuild) {
    Object.assign(motion, dryRescue, { seconds: motion.seconds, reduced: instant })
    const restore = instant || previous === researchBuild
    Object.assign(pose, restore ? screenFrame : officeFrame)
    if (overlay) animateAnalysis(timeline, overlay, restore)
    if (restore) {
      motion.analysis = analysisEnd
      setScene('analysis')
      setPhase('limits')
      timeline.to({}, {duration:.12})
      return
    }
    setScene('office')
    setPhase('monitor-zoom')
    timeline.to(pose, {...screenFrame, duration:2.04, ease:'power2.inOut'}, 0)
    timeline.to(motion, {analysis:analysisEnd, duration:analysisEnd, ease:'none'}, 0)
    timeline.call(setScene, ['analysis'], 2.06)
    timeline.call(setPhase, ['input'], 2.06)
    timeline.call(setPhase, ['features'], 4.1)
    timeline.call(setPhase, ['mask'], 7.1)
    timeline.call(setPhase, ['prediction'], 9.85)
    timeline.call(setPhase, ['expansion'], 13.55)
    timeline.call(setPhase, ['resources'], 16.6)
    timeline.call(setPhase, ['limits'], analysisEnd)
    // Scale the 3D animation, overlay and gauges together.
    timeline.duration(17.6)
    return
  }

  if (destination === sarawakBuild) {
    Object.assign(motion, dryRescue, { reduced: instant })
    if (instant || previous === floodBuild) {
      setScene('neighbourhood')
      setPhase('dry')
      Object.assign(pose, townFrame)
      timeline.to({}, { duration: 0.12 })
      return
    }
    setScene('globe')
    setPhase('sarawak')
    Object.assign(pose, frames[2])
    Object.assign(highlights, { opacity: 1, countryOpacity: 0, progress: 1 })
    timeline.to(highlights, { opacity: 0, duration: 0.52 }, 0.96)
    timeline.to(pose, { ...sarawakFrame, duration: 1.72, ease: 'power1.inOut' }, 0)
    timeline.to(pose, {
      x: sarawakFrame.targetX + .46 * (sarawakFrame.x-sarawakFrame.targetX),
      y: sarawakFrame.targetY + .46 * (sarawakFrame.y-sarawakFrame.targetY),
      z: sarawakFrame.targetZ + .46 * (sarawakFrame.z-sarawakFrame.targetZ),
      duration: .72, ease: 'power1.in'
    }, 1.72)
    timeline.call(setPhase, ['clouds'], 1.5)
    timeline.to(motion, { flythrough: 1, duration: 2.85, ease: 'none' }, 1.33)
    // Switch coordinate systems only inside the opaque core of the cloud bank.
    timeline.call(() => {
      Object.assign(pose, aerialFrame)
      setScene('neighbourhood')
      setPhase('emerging')
    }, [], 2.7)
    timeline.to(pose, { ...townFrame, duration: 2.30, ease: 'power1.out' }, 2.7)
    timeline.call(setPhase, ['dry'], 5)
    // Retime the entire descent so the scene change stays inside the clouds.
    timeline.duration(3.5)
    return
  }

  if (destination === floodBuild) {
    setScene('neighbourhood')
    const seconds=motion.seconds
    if (instant || previous === bridgeBuild) {
      Object.assign(motion, atBridge, {seconds,reduced:instant})
      Object.assign(pose, floodedFrame)
      setPhase('on-bridge')
      timeline.to({}, {duration:.1})
      return
    }
    Object.assign(pose,townFrame)
    Object.assign(motion,dryRescue,{seconds,walkStart:seconds,stormTime:0})
    setPhase('overcast')
    const camera={t:0}
    timeline.to(motion,{stormTime:floodDuration,duration:floodDuration,ease:'none'},0)
      .to(motion,{overcast:1,duration:2,ease:'sine.inOut'},0)
      .to(camera,{t:1,duration:7.8,ease:'sine.inOut',onUpdate:()=>bridgeMove(pose,townFrame,floodedFrame,camera.t)},.18)
      .call(setPhase,['rain'],2)
      .to(motion,{rain:1,duration:1.35,ease:'power1.out'},1.87)
      .fromTo(overlay,{autoAlpha:0,y:-12},{autoAlpha:1,y:0,duration:.84},2)
      .call(setPhase,['flood'],4.6)
      .to(motion,{flood:1,duration:3.8,ease:'sine.inOut'},4.6)
      .call(setPhase,['on-bridge'],floodDuration)
    // Keep the residents, river and camera in sync on the shorter playback.
    timeline.duration(7.4)
    return
  }

  if (destination === bridgeBuild && overlay) {
    setScene('neighbourhood')
    const restore=instant || previous===monitorBuild
    Object.assign(motion,restore?callingForHelp:atBridge,{seconds:motion.seconds,reduced:instant})
    Object.assign(pose,restore?groupFrame:floodedFrame)
    const copy=overlay.querySelector('.copy-rescue')
    const intro=overlay.querySelector('.flood-line')
    if(restore){
      setPhase('help')
      gsap.set(intro,{autoAlpha:0})
      gsap.set(copy,{autoAlpha:1})
      timeline.to({},{duration:.1})
      return
    }
    setPhase('approach')
    const camera={t:0}
    timeline.fromTo(intro,{autoAlpha:1},{autoAlpha:0,duration:.47},0)
      .to(camera,{t:1,duration:2.92,ease:'power2.inOut',onUpdate:()=>bridgeMove(pose,floodedFrame,groupFrame,camera.t)},.03)
      .fromTo(copy,{autoAlpha:0,y:18},{autoAlpha:1,y:0,duration:.79,ease:'sine.out'},1.8)
      .to(motion,{help:1,duration:.48,ease:'power1.out'},2.53)
      .call(setPhase,['help'],3.01)
    return
  }

  const monitorCopy=overlay!.querySelector<HTMLElement>('.copy-monitor')!
  const origin=overlay!.querySelector<HTMLElement>('.bridge-origin')!
  const widerView=overlay!.querySelector<HTMLElement>('.wider-view')!
  gsap.set(origin,{autoAlpha:0})
  gsap.set(widerView,{autoAlpha:1,y:0})
  // Back from Build 5 restores the completed office view.
  if(previous === segmentationBuild || (instant && monitorView === 'office')){
    gsap.set(widerView,{autoAlpha:0})
    Object.assign(motion,dryRescue,{reduced:instant})
    gsap.set(monitorCopy,{opacity:1,y:0})
    Object.assign(pose, officeFrame)
    setScene('office')
    setPhase('review')
    timeline.to({}, {duration:.12})
    return
  }
  gsap.set(monitorCopy,{opacity:0,y:0})
  if (monitorView || instant){
    Object.assign(motion,dryRescue,{flood:1,reduced:instant,cursor:0})
    Object.assign(pose,cityFrame)
    setScene('overhead')
    if(monitorView!=='office'){
      setPhase('city')
      timeline.to({},{duration:.1})
      return
    }
    setPhase('bridge-zoom')
    timeline.to(widerView,{autoAlpha:0,duration:.45,ease:'sine.out'},0)
    timeline.to(pose,{...bridgeFrame,duration:2.05,ease:'sine.inOut'},0)
    // The live overhead camera now matches the monitor's image. Hold the
    // same composition on both sides of the change of coordinate systems.
    timeline.call(()=>{
      Object.assign(pose,displayFrame)
      setScene('office')
      setPhase('monitor-reveal')
    },[],2.22)
    timeline.to(pose,{...officeFrame,duration:3.12,ease:'power1.inOut'},2.46)
    timeline.to(motion,{cursor:1,duration:.5,ease:'sine.out'},4.42)
    timeline.call(setPhase,['review'],4.94)
    timeline.fromTo(monitorCopy,{opacity:0,y:12},{opacity:1,y:0,duration:.72},5.12)
    timeline.duration(4.84)
    return
  }
  Object.assign(motion,callingForHelp,{seconds:motion.seconds,climb:1})
  setScene('neighbourhood')
  setPhase('pullback')
  Object.assign(pose,groupFrame)
  const camera={t:0}
  const acquireAt=5.35
  const scanAt=acquireAt+.6
  const zoomAt=scanAt+3.9
  const enterAt=zoomAt+2.15
  timeline.to(camera,{t:1,duration:orbitAt,ease:'power1.in',onUpdate:()=>riseFromBridge(pose,camera.t)},0)
  timeline.to(motion,{help:0,duration:.38},0)
  timeline.to(motion,{rain:0,duration:1.65},.62)
  timeline.fromTo(origin,{autoAlpha:1},{autoAlpha:0,duration:.48},0)
  timeline.fromTo(widerView,{autoAlpha:0,y:14},{autoAlpha:1,y:0,duration:.46,ease:'power2.out'},.5)
  // The cloud layer fully covers the change of scale at the midpoint.
  timeline.to(motion, { flythrough: 1, duration: 2.8, ease: 'none' }, orbitAt - 1.4)
  timeline.call(() => {
    Object.assign(pose, orbitEntry)
    setScene('orbit')
    setPhase('orbit')
  }, [], orbitAt)
  // Continue the pullback immediately as the cloud deck recedes.
  timeline.to(pose, { ...orbitFrame, duration: acquireAt-orbitAt, ease: 'power1.inOut' }, orbitAt)
  timeline.call(setPhase, ['acquire'], acquireAt)
  timeline.to(motion,{focus:1,duration:.6,ease:'sine.inOut'},acquireAt)
  timeline.to(pose,{...satelliteFrame,duration:zoomAt-acquireAt,ease:'sine.inOut'},acquireAt)
  timeline.call(setPhase,['scan'],scanAt)
  timeline.to(motion,{sweep:1,duration:3.9,ease:'sine.inOut'},scanAt)
  timeline.call(setPhase,['city-descent'],zoomAt)
  timeline.to(motion,{focus:0,duration:.78,ease:'sine.inOut'},zoomAt)
  timeline.to(pose,{...approachFrame,duration:2.15,ease:'sine.inOut'},zoomAt)
  // Descend through the cloud layer as the camera changes from orbit to
  // the local 3D town. No intermediate map or place labels.
  timeline.set(motion,{climb:0,flythrough:0,overcast:0},zoomAt)
  timeline.to(motion,{flythrough:1,duration:2.4,ease:'none'},enterAt-1.2)
  timeline.call(()=>{
    Object.assign(pose,valleyFrame)
    motion.seconds=0
    setScene('overhead')
    setPhase('valley')
  },[],enterAt)
  timeline.to(pose,{...cityFrame,duration:2.4,ease:'power1.out'},enterAt)
  timeline.call(setPhase,['city'],enterAt+2.4)
  // Retime the complete flight so the scan and both cloud passes stay aligned.
  timeline.duration(11.4)
}
