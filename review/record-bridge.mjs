import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdirSync} from 'node:fs'
const base=process.env.PREVIEW_URL??'http://127.0.0.1:4386'
const out='review/bridge/'
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-webgl','--enable-gpu','--use-angle=d3d11']})
try {
  const page=await browser.newPage({viewport:{width:1920,height:1080}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  page.on('console',m=>{if(m.type()==='error'||m.text().includes('GSAP target'))errors.push(m.text())})
  const main=page.locator('main')
  await page.clock.install({time:new Date('2026-12-19T11:00:00Z')})
  await page.goto(base+'/?slide=2&build=1')
  await page.locator('main[data-slide="2"][data-build="1"]').waitFor()
  await page.clock.pauseAt(new Date((await page.evaluate(()=>Date.now()))+250))
  await page.evaluate(()=>document.fonts.ready)
  assert.equal(await main.getAttribute('data-mode'),'3d')
  const checks=new Map([
    [35,['dry','01-walking']],[153,['rain','02-running']],[214,['flood','03-rising']],
    [298,['on-bridge','04-flooded']],[430,['help','05-help']],[501,['pullback','06-pullback']],
    [613,['scan','07-satellite']],[855,['city','08-overhead']],[1030,['review','09-office']]
  ])
  const video=spawn('ffmpeg.exe',['-loglevel','error','-y','-f','image2pipe','-vcodec','mjpeg','-r','25','-i','-','-c:v','libx264','-preset','veryfast','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',out+'bridge-to-satellite.mp4'],{stdio:['pipe','ignore','inherit']})
  const done=once(video,'exit')
  try{
    await page.keyboard.press('ArrowRight')
    await page.clock.fastForward(80)
    for(let frame=0;frame<1060;frame++){
      if([68,319,450,873].includes(frame))await page.keyboard.press('ArrowRight')
      await page.clock.fastForward(40)
      const buf=await page.screenshot({type:'jpeg',quality:95})
      if(!video.stdin.write(buf))await once(video.stdin,'drain')
      if(checks.has(frame)){
        const [phase,name]=checks.get(frame)
        assert.equal(await main.getAttribute('data-phase'),phase)
        await page.screenshot({path:out+name+'.png'})
        console.log(name)
      }
    }
  }finally{video.stdin.end()}
  assert.equal((await done)[0],0)
  assert.deepEqual(errors,[])
  console.log('Bridge review complete')
}finally{await browser.close()}
