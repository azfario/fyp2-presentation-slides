import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
const preview = (process.env.PREVIEW_URL ?? 'http://127.0.0.1:4386')+'/?slide=4&build=1&view=improvements'
const phases = ['structure','runtime','savings']
const record = process.argv.includes('--record')
const review = 'review/slide-4/'
const values = [
  '1.384 0.528 5.716 3.341 6.350 13.519 4.390 3.598 17.872 1.401 0.623 5.797',
  '9.559 104.647 13.806 10.449 95.715 35.804 9.236 108.277 53.887 10.621 94.170 17.790',
]
for (const mode of (record?['3d']:['3d','reduced','static'])) {
  const browser=await chromium.launch({channel:'chrome',args:mode==='static'?['--disable-webgl']:['--use-angle=d3d11','--enable-gpu','--enable-webgl']})
  try {
    const page=await browser.newPage({viewport:{width:1920,height:1080},reducedMotion:mode==='reduced'?'reduce':'no-preference'})
    const errors=[]
    page.on('pageerror',err=>errors.push(err.message))
    page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
    const key=k=>page.keyboard.press(k)
    const click=name=>page.getByRole('button',{name,exact:true}).click()
    const next=()=>key('ArrowRight')
    const tick=async ms=>{for(let t=0;t<ms;t+=50)await page.clock.fastForward(Math.min(50,ms-t))}
    const state=async (phase,busy=false)=>{
      assert.deepEqual(await page.locator('main').evaluate(m=>[m.dataset.slide,m.dataset.build,m.dataset.phase,m.dataset.busy]),
        ['4',['improvements','performance-objective'].includes(phase)?'1':'2',phase,String(busy)])
      if(phase==='improvements')assert.deepEqual(await page.locator('.gain-summary strong').allTextContents(),['+3.96','+4.66','+3.84'])
    }
    const check=async i=>{
      await state(phases[i])
      const table=page.locator('.benchmark table')
      assert.ok(await page.locator('.next').isEnabled())
      assert.equal((await table.locator('td').allTextContents()).join(' '),values[Math.min(i,1)])
      assert.deepEqual(await table.locator('.leader').allTextContents(),i===0?['1.384','0.528','5.716']:['13.806','9.236','108.277'])
      if(i===0){
        assert.equal(await page.locator('.outgoing:visible').count(),0)
        const heights=await page.locator('.block-top').evaluateAll(els=>els.map(el=>-el.getCTM().f/el.getCTM().d))
        heights.forEach((h,j)=>assert.ok(Math.abs(h-80*[1.384,3.341,4.39,1.401][j]/4.39)<.02, String(h)))
      }
      if(i===1){
        const bars=await page.locator('.memory-fill').evaluateAll(els=>els.map(el=>60*el.getBoundingClientRect().height/el.parentElement.getBoundingClientRect().height))
        bars.forEach((bar,j)=>assert.ok(Math.abs(bar-[13.806,35.804,53.887,17.790][j])<.01))
        assert.deepEqual(await page.locator('.timer-face span').allTextContents(),['9.559','10.449','9.236','10.621'])
      }
      if(i===2){
        assert.deepEqual(await page.locator('.saving-cards strong').allTextContents(),['68.1%','67.0%','90.2%'])
        assert.deepEqual(await page.locator('.saving-cards p').allTextContents(),['vs DeepLabV3+','vs DeepLabV3+','vs BiSeNetV2'])
      }
    }
    await page.clock.install({time:new Date('2026-12-18T11:00:00Z')})
    await page.goto(preview)
    await page.locator('main[data-phase="improvements"][data-busy="false"]').waitFor()
    await page.clock.pauseAt(new Date((await page.evaluate(()=>Date.now()))+300))
    await page.evaluate(()=>document.fonts.ready)
    await state('improvements')
    await next()
    await tick(2000)
    await state('performance-objective')
    assert.ok(await page.locator('.model-objective strong').isVisible())
    await page.screenshot({path:review+'performance-objective.png'})

    assert.equal(await page.locator('main').getAttribute('data-mode'),mode==='static'?'static':'3d')
    const nav=await page.locator('.navigation').boundingBox()
    if(record){
      const video=spawn('ffmpeg.exe',['-loglevel','error','-y','-f','image2pipe','-vcodec','mjpeg','-r','30','-i','-','-c:v','libx264','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',review+'efficiency.mp4'],{stdio:['pipe','ignore','inherit']})
      const done=once(video,'exit')
      try{
        for(let frame=0;frame<360;frame++){
          if([30,160,255].includes(frame))await next()
          await page.clock.fastForward(frame%3===2?34:33)
          const buf=await page.screenshot({type:'jpeg',quality:95})
          if(!video.stdin.write(buf))await once(video.stdin,'drain')
          if([145,245,350].includes(frame)){
            const i=[145,245,350].indexOf(frame)
            await check(i)
            await page.screenshot({path:review+'0'+(5+i)+'-'+phases[i]+'.png'})
          }
        }
      }finally{video.stdin.end()}
      assert.equal((await done)[0],0)
      console.log('Recording complete')
      continue
    }
    for(let i=0;i<3;i++){
      await click('Next build')
      if(mode==='3d'){
        await tick(i===2?410:675)
        await state(phases[i],true)
        assert.deepEqual(await page.locator('.navigation').boundingBox(),nav)
        if(i===0){
          assert.equal(await page.locator('.outgoing:visible').count(),1)
          await page.screenshot({path:'review/captures/turn.png'})
        }
        if(i===1)assert.ok(Number(await page.locator('.timer-face span').first().textContent())>0)
        if(i===2)assert.equal(await page.locator('.saving-cards article:visible').count(),1)
        await key('Space')
        const mid=await page.locator('.efficiency').innerHTML()
        await tick(500)
        assert.equal(mid===await page.locator('.efficiency').innerHTML(),true)
        await key('Space')
        await tick(3000)
      }else assert.equal(await page.locator('.outgoing').count(),0)
      if(mode==='3d')await page.screenshot({path:'review/captures/'+phases[i]+'.png'})
      await check(i)
      await click('Notes')
      assert.ok((await page.locator('dialog p').textContent()).length>65)
      await key('Escape')
      await key('r')
      if(mode==='3d')await next()
      await check(i)
    }
    await next()
    if(mode==='3d')await next()
    await state('efficiency-objective')
    await key('r')
    if(mode==='3d')await next()
    await state('efficiency-objective')
    await next()
    await key('ArrowLeft')
    await state('efficiency-objective')
    await key('f')
    await page.waitForFunction(()=>!!document.fullscreenElement)
    await key('f')
    await page.waitForFunction(()=>!document.fullscreenElement)
    await click('Previous build')
    await state('performance-objective')
    for(let i=0;i<3;i++){
      for(let j=0;j<=i;j++){
        await next()
        if(mode==='3d'){
          await tick(250)
          if(j<i)await next()
          else await state(phases[j],true)
        }
        if(j<i)await check(j)
      }
      await key('ArrowLeft')
      await state('performance-objective')
    }
    await next()
    await click('Restart')
    assert.equal(await page.locator('main').getAttribute('data-slide'),'1')
    assert.deepEqual(errors,[])
    console.log(mode,'passed')
  } finally {await browser.close()}
}
