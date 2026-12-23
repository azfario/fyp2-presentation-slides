import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'

const base=process.env.PREVIEW_URL ?? 'http://127.0.0.1:4386'
const folder='review/slide-3/model-objective/'
mkdirSync(folder,{recursive:true})
for (const mode of ['3d','reduced','static']) {
  const browser=await chromium.launch({channel:'chrome',args:mode==='static'?['--disable-webgl']:['--use-angle=d3d11','--enable-webgl','--enable-gpu']})
  try {
    const p=await browser.newPage({viewport:{width:1920,height:1080},reducedMotion:mode==='reduced'?'reduce':'no-preference'})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
    p.on('console',m=>{if(m.text().includes('GSAP target'))errors.push(m.text())})
    const shot=name=>p.screenshot({path:folder+mode+'-'+name+'.png'})
    const key=k=>p.keyboard.press(k)
    const next=()=>key('ArrowRight')
    const hold=phase=>p.locator('main[data-phase="'+phase+'"][data-busy=false]').waitFor({timeout:10000})
    const tick=async ms=>{for(let i=0;i<ms;i+=40)await p.clock.fastForward(Math.min(40,ms-i))}
    await p.clock.install({time:new Date('2026-12-20T10:00:00Z')})
    await p.goto(base+'/?slide=3&build=5')
    await hold('model-objective')
    await p.clock.pauseAt(new Date(await p.evaluate(()=>Date.now())+300))
    await p.evaluate(()=>document.fonts.ready)
    const objective=p.locator('.model-objective')
    const text=objective.locator('h1')
    assert.equal(await text.textContent(),'To develop and improve lightweight deep neural network models for flood segmentation using satellite imagery.')
    await tick(10000)
    await hold('model-objective')
    assert.ok(await text.isVisible())
    assert.equal(await p.locator('.model-row').count(),0)
    await shot('objective')
    await key('ArrowLeft')
    await hold('training')
    if(mode==='3d' && process.argv.includes('--record')){
      const video=spawn('ffmpeg.exe',['-loglevel','error','-y','-f','image2pipe','-vcodec','mjpeg','-r','25','-i','-','-c:v','libx264','-preset','veryfast','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',folder+'transition.mp4'],{stdio:['pipe','ignore','inherit']})
      const done=once(video,'exit')
      try{
        for(let i=0;i<260;i++){
          if(i===18 || i===157)await next()
          await tick(40)
          if(i===140)await hold('model-objective')
          if(i===240)await hold('comparison')
          const frame=await p.screenshot({type:'jpeg',quality:94})
          if(!video.stdin.write(frame))await once(video.stdin,'drain')
        }
      }finally{video.stdin.end()}
      assert.equal((await done)[0],0)
      await key('ArrowLeft')
      await hold('training')
    }
    await next()
    await tick(2800)
    await hold('model-objective')
    await shot('after-training')
    await next()
    if(mode==='3d'){
      await tick(480)
      await key('Space')
      const scale=()=>objective.locator('strong').evaluate(el=>getComputedStyle(el).transform)
      const before=await scale()
      await tick(1000)
      assert.equal(await scale(),before)
      await key('Space')
      await tick(230)
      await shot('zoom')
      await tick(360)
      await shot('reveal')
      await tick(1600)
    }
    await hold('comparison')
    // Let the new WebGL scene paint after immediate navigation.
    await tick(240)
    await shot('overview')
    assert.equal(await p.locator('.model-row article:visible').count(),4)
    assert.ok(await objective.isHidden())
    await key('r')
    if(mode==='3d')await next()
    await hold('comparison')
    await key('ArrowLeft')
    await hold('training')
    await next()
    if(mode==='3d')await next()
    await hold('model-objective')
    await key('r')
    if(mode==='3d')await next()
    await hold('model-objective')
    assert.equal(await text.locator('strong').evaluate(el=>getComputedStyle(el).opacity),'1')
    assert.deepEqual(errors,[])
    console.log(mode,'passed')
  } finally {await browser.close()}
}
