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
  await page.goto((process.env.PREVIEW_URL??'http://127.0.0.1:4386')+'/?slide=2&build=5')
  await page.locator('main[data-busy="false"][data-phase="limits"]').waitFor()
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.clock.pauseAt(new Date((await page.evaluate(()=>Date.now()))+250))
  await page.evaluate(()=>document.fonts.ready)
  assert.equal(await main.getAttribute('data-mode'),'3d')
  const video=spawn('ffmpeg.exe',['-loglevel','error','-y','-f','image2pipe','-vcodec','mjpeg','-r','25','-i','-','-c:v','libx264','-preset','veryfast','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',out+'objectives.mp4'],{stdio:['pipe','ignore','inherit']})
  const done=once(video,'exit')
  const heading=page.locator('.research-heading')
  const rows=page.locator('.objectives li')
  let opening
  try{
    for(let frame=0;frame<345;frame++){
      if([20,165].includes(frame))await key('ArrowRight')
      await page.clock.fastForward(40)
      const buf=await page.screenshot({type:'jpeg',quality:95})
      if(!video.stdin.write(buf))await once(video.stdin,'drain')
      if(frame===145){
        await phase('project-title')
        assert.equal(await page.locator('.research-copy .presenters,.research-copy .supervisor').count(),0)
        assert.equal(await rows.first().isVisible(),false)
        assert.match(await page.locator('.research-id').textContent(),/Final Year Project 2 17003R/)
        opening=await heading.boundingBox()
        await page.screenshot({path:out+'01-title.png'})
      }
      if(frame===320){
        await phase('objectives')
        const header=await heading.boundingBox()
        assert.ok(header.y<opening.y && header.width<opening.width)
        assert.deepEqual(await page.locator('.objectives strong').allTextContents(),['Develop','Evaluate','Analyse'])
        for(const row of await rows.all()){
          const box=await row.boundingBox()
          assert.ok(box.y>header.y+header.height && box.y+box.height<1000)
          assert.equal(await row.evaluate(r=>r.scrollWidth<=r.clientWidth && r.scrollHeight<=r.clientHeight),true)
        }
        await page.screenshot({path:out+'01-objectives.png'})
      }
    }
  }finally{video.stdin.end()}
  assert.equal((await done)[0],0)
  const tick=async n=>{for(let i=0;i<n;i++)await page.clock.fastForward(40)}
  await key('r')
  await tick(37)
  const opacity=()=>rows.evaluateAll(rs=>rs.map(r=>Number(getComputedStyle(r).opacity)))
  const mid=await opacity()
  console.log('replay',mid)
  assert.ok(mid[0]>0 && mid[1]===0 && mid[2]===0)
  await key('Space')
  await tick(12)
  assert.deepEqual(await opacity(),mid)
  await key('Space')
  await tick(3)
  await key('ArrowRight')
  await tick(2)
  await phase('objectives')
  assert.deepEqual(await opacity(),[1,1,1])
  await page.locator('.notes-button').evaluate(el=>el.click())
  assert.match(await page.locator('dialog[open] p').innerText(),/frame per second/)
  await key('Escape')
  await key('ArrowRight')
  await tick(4)
  if(await main.getAttribute('data-busy')==='true')await key('ArrowRight')
  await phase('methodology')
  await key('ArrowLeft')
  await tick(7)
  await phase('objectives')
  assert.deepEqual(await opacity(),[1,1,1])
  await key('ArrowLeft')
  await tick(7)
  await phase('limits')
  await key('Home')
  await tick(5)
  assert.deepEqual(await page.locator('.project-credits .presenters small').allTextContents(),['2319457','2315419'])
  assert.ok(await page.locator('.project-credits .supervisor').isVisible())
  assert.deepEqual(errors,[])
  console.log('Research objectives, notes, navigation and opening credits verified.')
}finally{await browser.close()}
