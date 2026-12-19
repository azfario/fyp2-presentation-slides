import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdirSync} from 'node:fs'
const out='review/slide-3/'
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-webgl','--enable-gpu','--use-angle=d3d11']})
try {
  const page=await browser.newPage({viewport:{width:1920,height:1080},reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  const key=k=>page.keyboard.press(k)
  const main=page.locator('main')
  const phase=async name=>{
    assert.equal(await main.getAttribute('data-phase'),name)
    assert.equal(await main.getAttribute('data-busy'),'false')
    console.log(name)
  }
  await page.clock.install({time:new Date('2026-12-19T11:00:00Z')})
  await page.goto((process.env.PREVIEW_URL??'http://127.0.0.1:4386')+'/?slide=3&build=1')
  await page.locator('main[data-busy="false"][data-phase="project-title"]').waitFor()
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.clock.pauseAt(new Date((await page.evaluate(()=>Date.now()))+250))
  await page.evaluate(()=>document.fonts.ready)
  assert.equal(await main.getAttribute('data-mode'),'3d')
  const video=spawn('ffmpeg.exe',['-loglevel','error','-y','-f','image2pipe','-vcodec','mjpeg','-r','25','-i','-','-c:v','libx264','-preset','veryfast','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',out+'methodology.mp4'],{stdio:['pipe','ignore','inherit']})
  const done=once(video,'exit')
  await key('ArrowRight')
  await page.clock.fastForward(80)
  await key('ArrowRight')
  await phase('objectives')

  try{
    for(let frame=0;frame<255;frame++){
      if([23,135].includes(frame))await key('ArrowRight')
      await page.clock.fastForward(40)
      const buf=await page.screenshot({type:'jpeg',quality:95})
      if(!video.stdin.write(buf))await once(video.stdin,'drain')
      if(frame===112 || frame===235){
        const name=frame===112?'methodology':'dataset'
        await phase(name)
        await page.screenshot({path:out+(frame===112?'02-methodology':'03-overview')+'.png'})
      }
    }
  }finally{video.stdin.end()}
  assert.equal((await done)[0],0)
  const tick=async n=>{for(let i=0;i<n;i++)await page.clock.fastForward(40)}
  await key('ArrowLeft')
  await tick(5)
  await phase('methodology')
  assert.equal(await page.locator('.method-map li:visible').count(),5)
  await key('ArrowRight')
  await tick(8)
  await key('Space')
  const z=()=>page.locator('.method-map').evaluate(el=>el.style.transform)
  const before=await z()
  await tick(10)
  assert.equal(await z(),before)
  await key('Space')
  await key('ArrowLeft')
  await tick(4)
  await phase('methodology')
  assert.ok(await page.locator('.method-map').isVisible())
  await key('ArrowLeft')
  await tick(4)
  await phase('objectives')
  assert.deepEqual(errors,[])
}finally{await browser.close()}
