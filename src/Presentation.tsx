import { StageLabel } from './Methodology'
import { Canvas } from '@react-three/fiber'
import gsap from 'gsap'
import { Component, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { asset, formatCount, incidents2025 } from './Globe'
import { ModelOverlay, models, animateModels, enterModelLab } from './ModelOverlay'
import { World, datasetFrame, blendGlobeApproach, frames, type Frame, type Scene } from './World'
import { dryRescue } from './Rescue'
import { AnalysisOverlay } from './AnalysisOverlay'
import { TeamCredits } from './TeamCredits'
import { ResearchOverlay, revealObjectives, objectiveNotes } from './ResearchOverlay'
import { FusionOverlay, animateDataset } from './FusionOverlay'
import { Contribution, animateContribution, contributionStops } from './Contribution'
import { Performance, animatePerformance, performanceStops } from './Performance'
import { Efficiency, animateEfficiency, efficiencyStops } from './Efficiency'
import { Tradeoff, animateTradeoff, tradeoffStops } from './Tradeoff'
import { Qualitative, animateQualitative, qualitativeStops } from './Qualitative'
import { Conclusion, animateConclusion, conclusionStops } from './Conclusion'
import { Training, animateTraining, trainingStops } from './Training'
import { addRescueSequence, trainingBuild, conclusionBuild, qualitativeBuild, tradeoffBuild, efficiencyBuild, performanceBuild, contributionBuild, modelBuild, datasetBuild, methodologyBuild, researchBuild, segmentationBuild, monitorBuild, bridgeBuild, floodBuild, sarawakBuild } from './RescueSequence'

const builds = [
  { name: 'Project title', note: 'Introduce the team, supervisor and project. Click Next or press Right Arrow to zoom into Malaysia.' },
  { name: 'Malaysia total', note: 'Malaysia recorded 8,197 reported flood incidents between 2016 and 2025. The count covers Peninsular Malaysia and East Malaysia.' },
  { name: 'Sarawak in 2025', note: 'In 2025 alone, Malaysia recorded 1,639 flood incidents. Of those, 558 were in Sarawak, the highest count of any state.' },
  { name: 'Journey into Sarawak', note: 'Follow the camera into this illustrative Sarawak town. Point out the residents walking along the streets on both sides of the bridge. Hold here until you are ready for the rain.' },
  { name: 'When a flood hits…', note: 'When a flood hits… Follow the people heading for the bridge as the water rises. The roads leading to it disappear under water. Pause on this wide shot, then press Next.' },
  { name: 'Every second matters.', note: 'Every second matters. Watch the residents waving for help. The road they used a few seconds ago is now under water. How can responders see which other areas are affected?' },
  { name: 'Manual flood monitoring', note: 'Follow the camera from the bridge into orbit. The satellite scans Sarawak. Point out the river and submerged roads in the overhead view. Press Next to follow the bridge image onto the centre monitor. The team compares it with an earlier image to check where water has spread. Manual flood monitoring is time-consuming.' },
  { name: 'Automated Flood Segmentation', note: 'The network uses local details and surrounding patterns to mark water in cyan. Automation can speed up repeat mapping. Larger models can need more computation and memory, which can slow inference on smaller devices. The prediction and resource readings are illustrative.' },
  { name: 'Research Objectives', note: objectiveNotes },
  { name: 'Research Methodology', note: 'We prepare and preprocess the satellite data, develop four models, evaluate their accuracy and computational cost, and compare the results. Press Next to zoom into Data Preparation.' },
  { name: 'Dataset and satellite data fusion', note: 'Sen1Floods11 covers eleven flood events. The markers show their approximate locations. Press Next to compare the radar and optical views of the same area in India. We combine the two radar channels and thirteen optical bands. The hand-labelled mask is the reference used to evaluate predictions.' },
  { name: 'Data Preprocessing and Training Strategy', note: trainingStops[0].note },
  { name: 'The Four Lightweight Deep Learning Models', note: 'All four models use the same 15-channel input. Press Next to examine each model in turn, starting with Original Fast-SCNN. Compare how each combines local detail with the wider scene. The diagrams show data flow, and their animation speeds do not represent measured inference times.' },
  { name: 'Research contribution · Improved Fast-SCNN', note: contributionStops[0].note },
  { name: 'Segmentation Performance Results', note: performanceStops[0].note },
  { name: 'Computational Efficiency Results', note: efficiencyStops[0].note },
  { name: 'Segmentation Performance vs Computational Efficiency', note: tradeoffStops[0].note },
  { name: 'Qualitative Comparison of Predictions', note: qualitativeStops[0].note },
  { name: 'Conclusion and Future Work', note: conclusionStops[0].note },
] as const

const finalBuild = builds.length - 1
const incidentTotal = 8197

function requiresStaticView() {
  const context = document.createElement('canvas').getContext('webgl2')
  context?.getExtension('WEBGL_lose_context')?.loseContext()
  return !context
}

class SceneBoundary extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch() { this.props.onError() }
  render() { return this.state.failed ? null : this.props.children }
}

function Loaded({ onReady }: { onReady: () => void }) {
  useEffect(onReady, [onReady])
  return null
}

function TitleScreen({ disabled, advance }: { disabled: boolean; advance: () => void }) {
  return <section className="title-screen" aria-label="Project title">
    <div className="project-heading">
      <div className="eyebrow"><span /> Final Year Project 2</div>
      <h1><span>Lightweight</span> Deep Networks<br />{' for Flood Segmentation'}<br />{' Using Satellite Images'}</h1>
    </div>
    <footer className="project-credits">
      <TeamCredits />
      <button className="title-next" aria-label="Next build" title="Zoom into Malaysia (Right Arrow)" disabled={disabled} onClick={advance}>
        Next <span aria-hidden="true">→</span>
      </button>
    </footer>
  </section>
}

function BridgeTitle(){
  return <div className="copy-rescue">
    <div className="copy">
      <h1>Every second<br /><em>matters.</em></h1>
    </div>
  </div>
}

function Overlay({ index, step, overlayRef, rewind, gaugeZoom, rotate, fromSavings, fromLatency, fromShoreline, staticMode }: { fromShoreline?: boolean; staticMode: boolean; fromLatency?: boolean; fromSavings?: boolean; rotate?: boolean; gaugeZoom?: boolean; rewind?: boolean; index: number; step: number; overlayRef: React.RefObject<HTMLElement | null> }) {
  if (index === 0) return null
  if (index === sarawakBuild) return null
  if (index === floodBuild) return <section ref={overlayRef} className="flood-line"><h1>When a flood hits…</h1></section>
  if (index === bridgeBuild) return <section ref={overlayRef}>
    <div aria-hidden="true" className="flood-line">When a flood hits…</div>
    <BridgeTitle/>
  </section>
  if (index === conclusionBuild) return <Conclusion step={step} overlayRef={overlayRef} fromShoreline={fromShoreline} staticMode={staticMode}/>
  if (index === qualitativeBuild) return <Qualitative step={step} overlayRef={overlayRef} fromLatency={fromLatency} />
  if (index === tradeoffBuild) return <Tradeoff step={step} overlayRef={overlayRef} fromSavings={fromSavings} />
  if (index === efficiencyBuild) return <Efficiency step={step} overlayRef={overlayRef} rotate={rotate} />
  if (index === performanceBuild) return <Performance step={step} overlayRef={overlayRef} gaugeZoom={gaugeZoom} />
  if (index === contributionBuild) return <Contribution step={step} overlayRef={overlayRef} rewind={rewind} />
  if (index === trainingBuild) return <Training step={step} overlayRef={overlayRef}/>
  if (index === modelBuild) return <ModelOverlay overlayRef={overlayRef} step={step} title={builds[index].name} />
  if (index === methodologyBuild || index === datasetBuild) return <FusionOverlay overview={index === methodologyBuild} overlayRef={overlayRef} />
  if (index === researchBuild) return <ResearchOverlay overlayRef={overlayRef} />
  if (index === segmentationBuild) return <AnalysisOverlay overlayRef={overlayRef} />
  if (index === monitorBuild) return <section ref={overlayRef}>
    <div aria-hidden="true" className="bridge-origin"><BridgeTitle/></div>
    <div className="copy copy-monitor">
      <div className="eyebrow"><span /> Satellite imagery review</div>
      <h1>Manual flood<br />monitoring is<br /><em>time-consuming.</em></h1>
    </div>
  </section>
  const annual = index === 2
  const total = formatCount.format(annual ? incidents2025.malaysia : incidentTotal)
  return <section ref={overlayRef} className="copy copy-national" aria-label={builds[index].name}>
    <div className="eyebrow"><span /> {annual ? 'In 2025 alone' : 'Malaysia · 2016–2025'}</div>
    <h1 aria-label={total + ' reported flood incidents in Malaysia'}>
      <em aria-hidden="true">{total}</em> reported flood incidents{annual && <><br /> in Malaysia</>}
    </h1>
    <p className="source">{annual ? 'DOSM · Compendium of Environment Statistics 2026, Exhibit 4.1' : 'JPS and DOSM · Compendia 2021, 2025 and 2026'}</p>
    {annual && <p className="sr-only">Sarawak recorded {incidents2025.sarawak} of these incidents.</p>}
  </section>
}

export function Presentation() {
  const [step, setStep] = useState(0)
  const [index, setIndex] = useState(0)
  const [scene, setScene] = useState<Scene>('globe')
  const [phase, setPhase] = useState('globe')
  const [paused, setPaused] = useState(false)
  const [staticMode, setStaticMode] = useState(requiresStaticView)
  const [ready, setReady] = useState(staticMode)
  const [busy, setBusy] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)
  const [fullscreenError, setFullscreenError] = useState(false)
  const reduced = useRef(matchMedia('(prefers-reduced-motion: reduce)'))
  const pose = useRef({ ...frames[0] })
  const highlights = useRef({ opacity: 0, labelOpacity: 1, countryOpacity: 0, progress: 1 })
  const timeline = useRef<gsap.core.Timeline | null>(null)
  const command = useRef<{ from: number; to: number; revision: number; openingPose?: Frame; showObjectives?: boolean; fusion?: boolean; monitorView?: 'office'; rewind?: boolean; previewModel?: boolean; previewGauge?: boolean; previewImprovements?: boolean; previewSavings?: boolean; previewLatency?: boolean; previewShoreline?: boolean; fromShoreline?: boolean; fromLatency?: boolean; fromSavings?: boolean; rotate?: boolean; gaugeZoom?: boolean }>({ from: 0, to: 0, revision: 0 })
  const lock = useRef(false)
  const [revision, setRevision] = useState(0)
  const overlay = useRef<HTMLElement>(null)
  const cover = useRef<HTMLDivElement>(null)
  const motion = useRef({ ...dryRescue })
  const [entry] = useState(() => {
    const params = new URLSearchParams(location.search)
    const build = Number(params.get('build'))
    if (params.get('slide') === '1' && (build === 2 || build === 3)) return build - 1
    const slide = params.get('slide')
    if (slide === '5') return conclusionBuild
    if (slide === '4') return build === 4 ? qualitativeBuild : build === 3 ? tradeoffBuild : build === 2 ? efficiencyBuild : performanceBuild
    if (slide === '3') return [researchBuild, methodologyBuild, datasetBuild, trainingBuild, modelBuild, contributionBuild][build-1] ?? researchBuild
    if (slide !== '2') return null
    // Previous review links for Slide 2 Build 6 still open the relocated title.
    if (build === 6) return researchBuild
    return Number.isInteger(build) && build >= 1 && build <= 5 ? sarawakBuild + build - 1 : sarawakBuild
  })
  const entered = useRef(false)
  const stage = useRef<HTMLElement>(null)
  const notes = useRef<HTMLDialogElement>(null)

  const loadReady = useCallback(() => setReady(true), [])
  const useStatic = useCallback(() => { setStaticMode(true); setReady(true) }, [])
  const move = useCallback((destination: number, replay = false, jump = false) => {
    if (!ready) return
    const forward = !jump && !replay && destination === index + 1
    // A timeline ends at one presenter stop. Run its callbacks, including
    // camera and scene changes, without also dispatching the next stop.
    if (lock.current && forward) {
      timeline.current?.totalProgress(1, false)
      return
    }
    if (lock.current && replay) return
    if (!replay && (destination < 0 || destination === index)) return

    // Only forward navigation visits intermediate stops within a build.
    const monitorView = index === monitorBuild &&
      ((forward && phase === 'city') || (replay && phase === 'review')) ? 'office' : undefined
    const fusion = forward && index === datasetBuild && phase === 'dataset'
    const showObjectives = index === researchBuild &&
      ((forward && phase === 'project-title') || (replay && phase === 'objectives'))
    const previewModel = !entered.current && destination === modelBuild &&
      new URLSearchParams(location.search).get('view') === 'improved'
    const previewGauge = !entered.current && destination === contributionBuild &&
      new URLSearchParams(location.search).get('view') === 'parameters'
    const previewImprovements = !entered.current && destination === performanceBuild &&
      new URLSearchParams(location.search).get('view') === 'improvements'
    const previewSavings = !entered.current && destination === efficiencyBuild &&
      new URLSearchParams(location.search).get('view') === 'savings'
    const previewLatency = !entered.current && destination === tradeoffBuild &&
      new URLSearchParams(location.search).get('view') === 'latency'
    const previewShoreline = !entered.current && destination === qualitativeBuild &&
      new URLSearchParams(location.search).get('view') === 'shoreline'
    let nextStep = 0
    if (forward && index === conclusionBuild) {
      if (step === conclusionStops.length - 1) return
      nextStep = step + 1
      destination = index
    } else if (forward && index === qualitativeBuild && step < qualitativeStops.length - 1) {
      nextStep = step + 1
      destination = index
    } else if (forward && index === tradeoffBuild && step < tradeoffStops.length - 1) {
      nextStep = step + 1
      destination = index
    } else if (forward && index === efficiencyBuild && step < efficiencyStops.length - 1) {
      nextStep = step + 1
      destination = index
    } else if (forward && index === performanceBuild && step < performanceStops.length - 1) {
      nextStep = step + 1
      destination = index
    } else if (forward && index === contributionBuild && step < contributionStops.length - 1) {
      nextStep = step + 1
      destination = index
    } else if (forward && index === trainingBuild && step < trainingStops.length - 1) {
      nextStep = step + 1
      destination = index
    } else if (forward && index === modelBuild && step !== models.length - 1) {
      nextStep = step === models.length ? 0 : step + 1
      destination = index
    } else if (replay) {
      nextStep = step
    } else if (destination === qualitativeBuild && (index === conclusionBuild || previewShoreline)) {
      nextStep = qualitativeStops.length - 1
    } else if (destination === tradeoffBuild && (index === qualitativeBuild || previewLatency)) {
      nextStep = tradeoffStops.length - 1
    } else if (destination === efficiencyBuild && (index === tradeoffBuild || previewSavings)) {
      nextStep = efficiencyStops.length - 1
    } else if (destination === performanceBuild && (index === efficiencyBuild || previewImprovements)) {
      nextStep = performanceStops.length - 1
    } else if (destination === contributionBuild && (index === performanceBuild || previewGauge)) {
      nextStep = contributionStops.length - 1
    } else if (destination === trainingBuild && index === modelBuild) {
      nextStep = trainingStops.length - 1
    } else if (destination === modelBuild) {
      // Back from any contribution stop restores the finished fourth model.
      nextStep = index === contributionBuild || previewModel ? models.length - 1 : models.length
    }
    if (monitorView || fusion || showObjectives) destination = index
    if (destination > finalBuild) return
    lock.current = true
    setBusy(true)
    const nextRevision = command.current.revision + 1
    command.current = {
      from: replay ? Math.max(0, index - 1) : index,
      to: destination,
      revision: nextRevision,
      showObjectives, fusion, monitorView, previewModel, previewGauge, previewImprovements, previewSavings, previewLatency, previewShoreline,
      fromShoreline: forward && index === qualitativeBuild && destination === conclusionBuild,
      fromLatency: forward && index === tradeoffBuild && destination === qualitativeBuild,
      fromSavings: forward && index === efficiencyBuild && destination === tradeoffBuild,
      rotate: forward && index === performanceBuild && destination === efficiencyBuild,
      gaugeZoom: forward && index === contributionBuild && destination === performanceBuild,
      rewind: forward && index === modelBuild && destination === contributionBuild,
      openingPose: index === 0 && destination > 0 ? { ...pose.current } : undefined,
    }
    setStep(nextStep)
    setIndex(destination)
    setRevision(nextRevision)
  }, [index, ready, phase, step])

  const restart = () => {
    timeline.current?.kill()
    timeline.current = null
    entered.current = true
    lock.current = false
    command.current = { from: 0, to: 0, revision: 0 }
    Object.assign(pose.current, frames[0])
    Object.assign(motion.current, dryRescue)
    highlights.current.progress = 1
    highlights.current.opacity = 0
    highlights.current.countryOpacity = 0
    gsap.set(cover.current, { autoAlpha: 1 })
    setRevision(0)
    setPaused(false)
    setBusy(false)
    setScene('globe')
    setPhase('globe')
    setIndex(0)
    const url = new URL(window.location.href)
    if (url.searchParams.has('slide')) {
      url.searchParams.delete('slide')
      url.searchParams.delete('build')
      url.searchParams.delete('view')
      window.history.replaceState(window.history.state, '', url)
    }
  }

  useEffect(() => {
    if (ready && entry !== null && !entered.current) {
      move(entry, entry === 2)
      entered.current = true
    }
  }, [ready, move, entry])

  useLayoutEffect(() => {
    if (!ready || !revision) return
    const { from, to, openingPose, showObjectives, fusion } = command.current
    const previewFusion = revision === 1 && entry === datasetBuild && new URLSearchParams(location.search).get('view') === 'fused'
    const reducedMotion = reduced.current.matches || staticMode
    const animation = gsap.timeline({
      paused: true,
      onComplete: () => { lock.current = false; setBusy(false) },
    })
    timeline.current = animation
    if (openingPose && to === 1 && !reducedMotion) {
      animation.to(cover.current, { autoAlpha: 0, duration: 0.32 }, 0)
    } else if (to === 0 && from !== 0 && !reducedMotion) {
      animation.fromTo(cover.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 }, 2.35)
    } else {
      gsap.set(cover.current, { autoAlpha: to === 0 ? 1 : 0 })
    }
    if (to === conclusionBuild && overlay.current) {
      if (from !== conclusionBuild && step === 0) Object.assign(motion.current, dryRescue)
      Object.assign(motion.current, {reduced:reducedMotion, modelFrom:-1, modelStep:3, modelMix:1, modelFade:0})
      setScene('models')
      setPhase(conclusionStops[step].phase)
      animateConclusion(animation, overlay.current, step, pose.current, datasetFrame)
    } else if ((to === performanceBuild || to === efficiencyBuild || to === tradeoffBuild || to === qualitativeBuild) && overlay.current) {
      Object.assign(motion.current, dryRescue, { reduced: reducedMotion })
      Object.assign(pose.current, datasetFrame)
      setScene('results')
      if (to === qualitativeBuild) {
        setPhase(qualitativeStops[step].phase)
        animateQualitative(animation, overlay.current, step)
      } else if (to === tradeoffBuild) {
        setPhase(tradeoffStops[step].phase)
        animateTradeoff(animation, overlay.current, step)
      } else if (to === efficiencyBuild) {
        setPhase(efficiencyStops[step].phase)
        animateEfficiency(animation, overlay.current, step)
      } else {
        setPhase(performanceStops[step].phase)
        animatePerformance(animation, overlay.current, step)
      }
    } else if (to === contributionBuild && overlay.current) {
      const rewind = command.current.rewind && !reducedMotion
      if (!rewind) {
        Object.assign(motion.current, dryRescue, { reduced: reducedMotion })
        Object.assign(pose.current, datasetFrame)
      }
      setScene(rewind ? 'rewind' : step === 0 ? 'baseline' : step === 1 ? 'decoder' : 'results')
      setPhase(rewind ? 'model-pullback' : contributionStops[step].phase)
      animateContribution(animation, overlay.current, motion.current, pose.current, step,
        rewind ? {wide:datasetFrame, setPhase} : undefined)
    } else if (to === trainingBuild && overlay.current) {
      Object.assign(motion.current, dryRescue, { reduced:reducedMotion })
      Object.assign(pose.current, datasetFrame)
      const zoom = from === datasetBuild && step === 0 && !reducedMotion
      setScene(zoom ? 'dataset' : 'results')
      setPhase(zoom ? 'input-zoom' : trainingStops[step].phase)
      animateTraining(animation, overlay.current, step, zoom, motion.current, pose.current, () => {
        setScene('results')
        setPhase(trainingStops[step].phase)
      })
    } else if (to === modelBuild && overlay.current) {
      const overview = step === models.length
      const zoom = overview && from === trainingBuild && !reducedMotion
      const previous = from === modelBuild ? motion.current.modelStep : overview ? -1 : step === 0 ? models.length : step - 1
      if (from !== modelBuild) Object.assign(motion.current, dryRescue)
      Object.assign(pose.current, datasetFrame)
      const reveal = () => {
        Object.assign(pose.current, datasetFrame)
        setScene('models')
        setPhase(overview ? 'comparison' : 'model-' + (step + 1))
      }
      if (zoom) {
        setScene('results')
        setPhase('training-zoom')
        enterModelLab(animation, overlay.current, reveal)
      } else reveal()
      animateModels(animation, overlay.current, motion.current, pose.current, datasetFrame.z,
        previous, step, reducedMotion)
    } else if (previewFusion && overlay.current) {
      Object.assign(pose.current, datasetFrame)
      Object.assign(motion.current, dryRescue, { reduced: reducedMotion })
      setScene('dataset')
      animateDataset(animation, overlay.current, motion.current, true, true, setPhase)
    } else if (fusion && overlay.current) {
      motion.current.reduced=reducedMotion
      animateDataset(animation, overlay.current, motion.current, fusion, reducedMotion, setPhase)
    } else if (showObjectives && overlay.current) {
      setPhase('revealing-objectives')
      revealObjectives(animation, overlay.current, reducedMotion)
      animation.call(setPhase, ['objectives'])
    } else if (to >= sarawakBuild) {
      if (overlay.current) gsap.set(overlay.current, { opacity: 1 })
      addRescueSequence({
        monitorView: command.current.monitorView,
        timeline: animation, previous: from, destination: to, instant: reducedMotion,
        pose: pose.current, motion: motion.current, highlights: highlights.current,
        overlay: overlay.current, setScene, setPhase,
      })
    } else {
      Object.assign(motion.current, dryRescue)
      setScene('globe')
      setPhase('globe')
      const start = Math.min(from, 2)
      const zooming = (start === 0) !== (to === 0)
      const duration = reducedMotion ? 0.16 : zooming ? 2.75 : 1.45
      const revealAt = zooming && !reducedMotion ? duration - 0.4 : 0
      const startFrame = openingPose ?? frames[start]
      Object.assign(pose.current, reducedMotion ? frames[to] : startFrame)
      highlights.current.opacity = start === 2 ? 1 : 0
      highlights.current.countryOpacity = start === 1 ? 0.85 : 0
      if (overlay.current) gsap.set(overlay.current, { opacity: zooming ? 0 : 1 })
      if (openingPose && !reducedMotion) {
        const clock = { progress: 0 }
        animation.to(clock, {
          progress: 1, duration, ease: 'none',
          onUpdate: () => blendGlobeApproach(pose.current, startFrame, frames[to], clock.progress),
          onComplete: () => Object.assign(pose.current, frames[to]),
        }, 0)
      } else {
        animation.to(pose.current, { ...frames[to], duration, ease: 'power2.inOut' }, 0)
      }
      animation.to(highlights.current, {
        opacity: to === 2 ? 1 : 0,
        countryOpacity: to === 1 ? 0.85 : 0,
        duration: reducedMotion ? 0.16 : 0.55,
      }, revealAt)
      if (overlay.current && zooming) animation.to(overlay.current, { opacity: 1, duration: 0.4 }, revealAt)
      const countSarawak = to === 2 && start === 1 && !reducedMotion
      highlights.current.progress = countSarawak ? 0 : 1
      highlights.current.labelOpacity = countSarawak ? 0 : 1
      if (countSarawak) {
        animation.to(highlights.current, { labelOpacity: 1, duration: 0.25 }, 0.65)
        animation.to(highlights.current, { progress: 1, ease: 'sine.inOut', duration: 1.5 }, 0.95)
      }
      const incidentCounter = overlay.current?.querySelector('h1 em')
      if (incidentCounter) {
        const total = to === 2 ? incidents2025.malaysia : incidentTotal
        const countUp = countSarawak || (to === 1 && start === 0 && !reducedMotion)
        incidentCounter.textContent = countUp ? '0' : formatCount.format(total)
        if (countUp) {
          const value = { incidents: 0 }
          animation.to(value, {
            incidents: total, duration: 1.45, ease: 'sine.inOut',
            onUpdate: () => { incidentCounter.textContent = formatCount.format(Math.round(value.incidents)) },
          }, revealAt + 0.3)
        }
      }
    }
    if (from > to || reducedMotion || previewFusion || command.current.previewModel || command.current.previewGauge || command.current.previewImprovements || command.current.previewSavings || command.current.previewLatency || command.current.previewShoreline) animation.totalProgress(1, false)
    else if (!paused) animation.play()
    return () => { animation.kill() }
    // Playback state updates the current timeline without rebuilding it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, revision, staticMode])

  useEffect(() => { timeline.current?.paused(paused) }, [paused])

  const toggleFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await stage.current?.requestFullscreen()
      setFullscreenError(false)
    } catch {
      setFullscreenError(true)
    }
  }, [])

  useEffect(() => {
    const change = () => setFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', change)
    return () => document.removeEventListener('fullscreenchange', change)
  }, [])

  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.altKey || event.metaKey ||
        (event.target as HTMLElement | null)?.closest('input, textarea, select, [contenteditable]') ||
        notes.current?.open) return
      const key = event.key.toLowerCase()
      if (!['arrowleft', 'arrowright', 'home', 'end', ' ', 'f', 'r'].includes(key)) return
      event.preventDefault()
      if (event.repeat) return
      if (key === ' ') setPaused(value => !value)
      if (key === 'f') void toggleFullscreen()
      if (key === 'arrowleft') move(index - 1)
      if (key === 'arrowright') move(index + 1)
      if (key === 'home') move(0)
      if (key === 'end') move(finalBuild, false, true)
      if (key === 'r') move(index, true)
    }
    window.addEventListener('keydown', keydown)
    return () => window.removeEventListener('keydown', keydown)
  }, [index, move, toggleFullscreen])

  const slideStarts = [0, sarawakBuild, researchBuild, performanceBuild, conclusionBuild]
  const slide = slideStarts.filter(start => index >= start).length
  const slideStart = slideStarts[slide - 1]
  const slideBuilds = builds.slice(slideStart, slideStarts[slide])
  const build = index - slideStart + 1
  const atCity = index === monitorBuild && phase === 'city'
  const atOffice = index === monitorBuild && phase === 'review'
  const stageNumber = index === datasetBuild ? 1
    : index === trainingBuild ? (step === trainingStops.length - 1 ? 3 : 2)
    : index === modelBuild || index === contributionBuild ? 3
    : index === performanceBuild || index === efficiencyBuild ? 4
    : index === tradeoffBuild || index === qualitativeBuild ? 5 : 0
  const atDataset = index === datasetBuild && phase === 'dataset'
  const atFusion = index === datasetBuild && phase === 'fused'
  const atModels = index === modelBuild
  const model = atModels ? models[step] : undefined
  const atProjectTitle = index === researchBuild && phase === 'project-title'
  const contribution = index === contributionBuild ? contributionStops[step] : undefined
  const result = index === trainingBuild ? trainingStops[step]
    : index === performanceBuild ? performanceStops[step]
    : index === efficiencyBuild ? efficiencyStops[step]
    : index === tradeoffBuild ? tradeoffStops[step]
    : index === qualitativeBuild ? qualitativeStops[step]
    : index === conclusionBuild ? conclusionStops[step] : undefined
  const atEnd = index === finalBuild && step === conclusionStops.length - 1 && !busy
  const nextTitle = atModels ? (models[model ? step+1 : 0]?.name ?? contributionStops[0].title)
    : index === trainingBuild ? (trainingStops[step+1]?.title ?? builds[modelBuild].name)
    : contribution ? (contributionStops[step+1]?.title ?? performanceStops[0].title)
    : index === performanceBuild ? (performanceStops[step+1]?.title ?? efficiencyStops[0].title)
    : index === efficiencyBuild ? (efficiencyStops[step+1]?.title ?? tradeoffStops[0].title)
    : index === tradeoffBuild ? (tradeoffStops[step+1]?.title ?? qualitativeStops[0].title)
    : index === qualitativeBuild ? (qualitativeStops[step+1]?.title ?? conclusionStops[0].title)
    : index === conclusionBuild ? conclusionStops[step+1]?.title : undefined

  return <main ref={stage} className={`presentation scene-${index}`} data-slide={slide} data-build={build} data-phase={phase} data-busy={busy} data-paused={paused} data-mode={staticMode ? 'static' : '3d'} aria-label="Flood segmentation presentation">
    <div className="screen">
      <div className="visual" aria-hidden="true">
        {staticMode ? (index === methodologyBuild || result || (contribution && step >= 2) ? null : <div className="still" style={{ backgroundImage: `url(${asset(contribution ? 'contribution/still-'+step+'.webp' : atCity ? 'city-overhead.webp' : `still-${atModels ? 12 + step : atFusion ? 11 : atDataset ? 10 : index + 1}.webp`)})` }} />) :
          <SceneBoundary onError={useStatic}>
            <Canvas shadows="percentage" dpr={[1, 1.4]} camera={{ fov: 39, near: 0.025, far: 320 }} gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
              onCreated={({ gl }) => {
                gl.domElement.addEventListener('webglcontextlost', event => { event.preventDefault(); useStatic() }, { once: true })
              }}>
              <Suspense fallback={null}>
                <World pose={pose.current} highlights={highlights.current} scene={scene} motion={motion.current}
                  paused={paused} openingRotation={ready && index === 0 && !busy && !reduced.current.matches} />
                <Loaded onReady={loadReady} />
              </Suspense>
            </Canvas>
          </SceneBoundary>}
      </div>
      {index === 0 && <button className="globe-start" aria-label="Zoom into Malaysia" disabled={!ready || busy} onClick={() => move(1)} />}
      <div ref={cover} aria-hidden={index !== 0}>
        {(index === 0 || (index === 1 && busy && command.current.openingPose)) &&
          <TitleScreen disabled={!ready || busy} advance={() => move(1)} />}
      </div>
      {index > 0 && <div className="shade" aria-hidden="true" />}
      {(index === sarawakBuild && phase === 'dry' || (index === floodBuild && phase === 'overcast')) && scene === 'neighbourhood' && <span className="view-caption">Illustrative town · Sarawak</span>}
      {index === bridgeBuild && phase === 'help' && <span className="sr-only">Eight residents are stranded on the bridge. One calls out “Help!”</span>}
      <Overlay key={contribution || result ? 'stop-'+revision : index === methodologyBuild ? datasetBuild : index}
        staticMode={staticMode} fromShoreline={command.current.fromShoreline && !staticMode && !reduced.current.matches}
        fromLatency={command.current.fromLatency && !staticMode && !reduced.current.matches}
        fromSavings={command.current.fromSavings && !staticMode && !reduced.current.matches}
        rotate={command.current.rotate && !staticMode && !reduced.current.matches}
        gaugeZoom={command.current.gaugeZoom && !staticMode && !reduced.current.matches} rewind={command.current.rewind && !staticMode && !reduced.current.matches} index={index} step={step} overlayRef={overlay} />
      {stageNumber > 0 && <StageLabel number={stageNumber}/>}
      {index > 0 && fullscreenError && <div className="fullscreen-error" role="status">Fullscreen is unavailable in this window.</div>}
      {index > 0 && <footer className="navigation">
        <div className="progress" aria-live="polite">
          <strong>Slide 0{slide}</strong><span>·</span><span>Build {build} / {slideBuilds.length}</span>
          <div className="progress-track" aria-hidden="true">
            {slideBuilds.map((view, i) => <i key={view.name} className={i < build ? 'filled' : ''} />)}
          </div>
        </div>
        <nav className="buttons" aria-label="Presentation controls">
          <button className="notes-button" onClick={() => notes.current?.showModal()}>Notes</button>
          <button className="restart-button" title="Return to the opening globe" disabled={!ready} onClick={restart}>Restart</button>
          <button title="Replay (R)" aria-label="Replay current build" disabled={!ready || busy} onClick={() => move(index, true)}>↻</button>
          <button title="Pause or resume (Space)" aria-label={paused ? 'Resume animation' : 'Pause animation'} onClick={() => setPaused(value => !value)}>{paused ? '▶' : 'Ⅱ'}</button>
          <button title="Fullscreen (F)" aria-label={fullscreen ? 'Exit fullscreen' : 'Enter fullscreen'} onClick={() => void toggleFullscreen()}>⛶</button>
          <button title="Previous build (Left Arrow)" aria-label="Previous build" disabled={!ready || index === 0} onClick={() => move(index - 1)}>←</button>
          <button className="next" title={busy ? 'Finish animation (Right Arrow)' : atEnd ? 'End of presentation' :
            atCity ? 'Reveal the monitoring office (Right Arrow)' : nextTitle ? nextTitle + ' (Right Arrow)' :
            index === methodologyBuild ? 'Zoom into Data Preparation (Right Arrow)' : atDataset ? 'Show satellite fusion (Right Arrow)' : atProjectTitle ? 'Show research objectives (Right Arrow)' : 'Next build (Right Arrow)'}
            aria-label="Next build" disabled={!ready || atEnd} onClick={() => move(index + 1)}>→</button>
        </nav>
      </footer>}
    </div>
    <dialog ref={notes} className="notes">
      <h2>{result ? result.title : contribution ? contribution.title : model ? model.name : atProjectTitle ? 'Final Year Project 2 · 17003R' : builds[index].name}</h2>
      <p>{result ? result.note : contribution ? contribution.note : atOffice ? 'The team compares the current flood image with the reference image, checking one area at a time. Press Next to show how automated segmentation works.' : model ? model.note : atProjectTitle ? 'Introduce the project and pause on the title. Press Next to present the three research objectives.' : builds[index].note}</p>
      <form method="dialog"><button autoFocus>Close</button></form>
    </dialog>
  </main>
}
