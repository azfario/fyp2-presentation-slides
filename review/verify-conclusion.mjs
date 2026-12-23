import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdirSync} from 'node:fs'

const base=process.env.PREVIEW_URL ?? 'http://127.0.0.1:4386'
const phases=['improved-architecture','conclusion','future-work']
const review='review/slide-5/'
const record=process.argv.includes('--record')
mkdirSync(review,{recursive:true})
const target=['80.79%','77.29%','1.401M','1.21%','17.79 MB','94.17 FPS']
const topics=['Hyperparameter Tuning','Advanced Data Augmentation','Real-World Deployment Evaluation']

for(const mode of record?['3d']:['3d','reduced','static']){
  const browser=await chromium.launch({channel:'chrome',args:mode==='static'?['--disable-webgl']:['--use-angle=d3d11','--enable-webgl','--enable-gpu']})
  try{
    const page=await browser.newPage({viewport:{width:1920,height:1080},reducedMotion:mode==='reduced'?'reduce':'no-preference'})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
    page.on('console',m=>{if(m.text().includes('GSAP target'))errors.push(m.text())})
    const main=page.locator('main')
    const key=k=>page.keyboard.press(k)
    const next=()=>key('ArrowRight')
    const click=name=>page.getByRole('button',{name,exact:true}).click()
    const tick=async ms=>{for(let t=0;t<ms;t+=40)await page.clock.fastForward(Math.min(ms-t,40))}
    const state=async(phase,busy=false)=>{
      assert.deepEqual(await main.evaluate(m=>[m.dataset.slide,m.dataset.build,m.dataset.phase,m.dataset.busy]),
        [...(phase==='segmentation-demo'?['4','3']:['5','1']),phase,String(busy)])
      if(phase==='segmentation-demo'){
        assert.equal(await page.locator('.demo-screen:visible').count(),1)
        assert.match(await page.locator('.seg-demo > h1').innerText(),/Improved Fast-SCNN Segmentation Demonstration/)
      }
    }
    const check=async i=>{
      await state(phases[i])
      assert.equal(await page.locator('.next').isDisabled(),i===2)
      assert.equal(await page.locator('.conclusion-still').count(),mode==='static'?1:0)
      assert.equal(await page.locator('.demo-origin:visible').count(),0)
      assert.equal(await page.locator('.conclusion-card:visible').count(),i===0?0:3)
      const boxes=await page.locator('.conclusion-heading h1:visible,.conclusion-heading h2:visible,.decoder-glow,.conclusion-card,.decoder-takeaway:visible,.conclusion-source:visible,.navigation,.decoder-name:visible').evaluateAll(els=>els.map(el=>({name:el.className||el.tagName,...el.getBoundingClientRect().toJSON()})))
      for(const [j,a] of boxes.entries()){
        for(const b of boxes.slice(j+1)){
          assert.ok(a.right<=b.left||b.right<=a.left||a.bottom<=b.top||b.bottom<=a.top,'Overlap in '+phases[i]+' at '+JSON.stringify([a,b]))
        }
      }
      if(i===0){
        assert.equal(await page.locator('.decoder-name').innerText(),'Detail decoder')
        assert.equal(await page.locator('.network-labels span:visible').count(),5)
      }else {
        const faces=page.locator(i===1?'.metric-face':'.future-face')
        assert.equal(await faces.count(),3)
        assert.ok(await faces.evaluateAll(f=>f.every(el=>el.scrollHeight<=el.clientHeight+1 && el.scrollWidth<=el.clientWidth+1)))
        if(i===1){
          assert.deepEqual(await page.locator('.conclusion-metric strong').allTextContents(),target)
          assert.equal(await page.locator('.card-2 .metric-context').innerText(),'NVIDIA GeForce RTX 3060')
        }else{
          assert.deepEqual(await page.locator('.future-face h3').allTextContents(),topics)
          assert.equal(await page.locator('.metric-face:visible').count(),0)
          const tops=await page.locator('.conclusion-card').evaluateAll(els=>els.map(el=>el.getBoundingClientRect().top))
          assert.ok(tops.every(t=>Math.abs(t-tops[0])<1))
        }
      }
    }
    await page.clock.install({time:new Date('2026-12-19T10:00:00Z')})
    await page.goto(base+'/?slide=4&build=3')
    await page.locator('main[data-phase="segmentation-demo"][data-busy="false"]').waitFor()
    await page.clock.pauseAt(new Date((await page.evaluate(()=>Date.now()))+350))
    await page.evaluate(()=>document.fonts.ready)
    await state('segmentation-demo')
    assert.equal(await main.getAttribute('data-mode'),mode==='static'?'static':'3d')
    if(record){
      const video=spawn('ffmpeg.exe',['-loglevel','error','-y','-f','image2pipe','-vcodec','mjpeg','-r','30','-i','-','-c:v','libx264','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',review+'conclusion.mp4'],{stdio:['pipe','ignore','inherit']})
      const done=once(video,'exit')
      try{
        for(let frame=0;frame<495;frame++){
          if([30,165,360].includes(frame))await next()
          await page.clock.fastForward(frame%3===2?34:33)
          const buf=await page.screenshot({type:'jpeg',quality:95})
          if(!video.stdin.write(buf))await once(video.stdin,'drain')
          const i=[145,340,470].indexOf(frame)
          if(i>=0){
            await check(i)
            await page.screenshot({path:review+'0'+(i+1)+'-'+phases[i]+'.png'})
          }
        }
      }finally{video.stdin.end()}
      assert.equal((await done)[0],0)
      assert.deepEqual(errors,[])
      console.log('Recording complete')
      continue
    }
    for(let i=0;i<3;i++){
      await click('Next build')
      if(mode==='3d'){
        await state(phases[i],true)
        if(i===1)assert.deepEqual(await page.locator('[data-counter]').allTextContents(),['0.00','0.00','0.000','0.00','0.00','0.00'])
        await tick([300,1100,750][i])
        if(i===0)assert.equal(await page.locator('.demo-origin:visible .demo-screen:visible').count(),1)
        if(i===1){
          const mid=await page.locator('[data-counter]').allTextContents()
          assert.ok(Number(mid[0])>0 && Number(mid[0])<80.79)
          assert.ok(mid.slice(1).every(n=>Number(n)===0))
        }
        await key('Space')
        const before=await page.locator('.conclusion-scene').innerHTML()
        await tick(600)
        assert.ok(before===await page.locator('.conclusion-scene').innerHTML())
        await key('Space')
        await tick(i===1?3800:2800)
      }
      // Let Three.js render the new pose even when reduced motion skips the timeline.
      if(mode!=='3d')await tick(240)
      await check(i)
      await page.screenshot({path:'review/captures/'+mode+'-s5-'+i+'.png'})
      await click('Notes')
      assert.ok((await page.locator('dialog p').textContent()).length>80)
      await key('Escape')
      await key('r')
      if(mode==='3d')await next()
      await check(i)
    }
    await next()
    await check(2)
    await key('f')
    await page.waitForFunction(()=>!!document.fullscreenElement)
    await key('f')
    await page.waitForFunction(()=>!document.fullscreenElement)
    await click('Previous build')
    await state('segmentation-demo')
    for(let i=0;i<3;i++){
      for(let j=0;j<=i;j++){
        await next()
        if(mode==='3d'){
          await tick(280)
          if(j<i)await next()
          else await state(phases[j],true)
        }
        if(j<i)await check(j)
      }
      await key('ArrowLeft')
      await state('segmentation-demo')
    }
    await next()
    await click('Restart')
    assert.equal(await main.getAttribute('data-slide'),'1')
    await page.clock.resume()
    await page.goto(base+'/?slide=5&build=1')
    await page.locator('main[data-phase="improved-architecture"]').waitFor()
    if(await main.getAttribute('data-busy')==='true')await next()
    await check(0)
    await key('ArrowLeft')
    await state('segmentation-demo')
    assert.deepEqual(errors,[])
    console.log(mode,'passed')
  }finally{await browser.close()}
}
