import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'

const base=(process.env.PREVIEW_URL ?? 'http://127.0.0.1:4386')+'/?slide=3&build='
const preview=base+'5&view=improved'
const staticMode=Boolean(process.env.CHECK_STATIC)
const browser=await chromium.launch({channel:'chrome',args:staticMode?['--disable-webgl']:['--enable-webgl','--use-angle=d3d11','--enable-gpu']})
try {
  const page=await browser.newPage({viewport:{width:1920,height:1080}})
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  const main=page.locator('main')
  const key=k=>page.keyboard.press(k)
  const click=name=>page.getByRole('button',{name,exact:true}).click()
  const next=()=>key('ArrowRight')
  const back=()=>key('ArrowLeft')
  const state=async(phase,busy=false)=>{
    const actual=await main.evaluate(m=>[m.dataset.phase,m.dataset.busy,m.dataset.build])
    assert.deepEqual(actual,[phase,String(busy),phase==='savings'?'2':['improvements','improved-architecture'].includes(phase)?'1':phase==='iou-latency'?'3':phase==='shoreline'?'4':phase==='model-4'?'5':'6'])
  }
  const tick=async ms=>{
    while(ms>0){
      const step=Math.min(ms,40)
      await page.clock.fastForward(step)
      ms-=step
    }
  }
  await page.clock.install({time:new Date('2026-12-18T10:00:00Z')})
  await page.goto(preview)
  await page.locator('main[data-phase="model-4"][data-busy="false"]').waitFor()
  await page.clock.pauseAt(new Date((await page.evaluate(()=>Date.now()))+250))
  await state('model-4')
  assert.equal(await main.getAttribute('data-mode'),staticMode?'static':'3d')
  if(!staticMode){
    for(const [time,phase] of [[550,'model-pullback'],[1350,'model-lineup'],[2390,'original-zoom'],[3190,'original-architecture'],[4410,'downsampling-focus'],[5250,'contribution-fade'],[5690,'downsampling']]){
      await next()
      await tick(time)
      await state(phase,true)
      await key('Space')
      await tick(1200)
      await state(phase,true)
      await next()
      await tick(80)
      await state('downsampling')
      assert.ok(await page.locator('.loss-example small').isVisible())
      await key('Space')
      await back()
      await state('model-4')
      await next()
      await tick(time)
      await back()
      await tick(300)
      await state('model-4')
      console.log('Pause, finish and reverse:',phase)
    }
    // Verify natural completion and replay using actual elapsed animation time.
    await next()
    await tick(1400)
    await state('model-lineup',true)
    assert.equal(await page.locator('.return-lineup span:visible').count(),4)
    await tick(1250)
    await state('original-zoom',true)
    await tick(600)
    await state('original-architecture',true)
    await tick(1810)
    await state('downsampling-focus',true)
    const label=page.locator('.stage-focus span')
    assert.equal(await label.innerText(),'Downsampling')
    const box=await label.boundingBox()
    assert.ok(Math.abs(box.x+box.width/2-960)<2 && box.y>800 && box.y+box.height<990)
    assert.equal(await page.locator('.contribution-heading p').isVisible(),false)
    await tick(190)
    await state('contribution-fade',true)
    assert.equal(await page.locator('.contribution-heading p').isVisible(),true)
    await tick(420)
    await state('downsampling',true)
    await tick(6000)
    await state('downsampling')
    await key('r')
    await state('downsampling',true)
    await next()
    await state('downsampling')
    await back()
    await key('End')
    await state('improved-architecture',true)
    await back()
    await state('shoreline')
    await back()
    await state('iou-latency')
    await back()
    await state('savings')
    await back()
    await state('improvements')
    await back()
    await state('parameters')
    await back()
    await page.emulateMedia({reducedMotion:'reduce'})
  }
  for(const phase of ['downsampling','decoder','predictions','parameters']){
    await next()
    await state(phase)
  }
  await back()
  await state('model-4')
  await page.clock.resume()
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.goto(base+'6')
  await page.locator('main[data-phase="downsampling"]').waitFor()
  assert.equal(await page.locator('.return-copy').count(),0)
  await click('Previous build')
  await state('model-4')
  await click('Next build')
  if(!staticMode){
    await state('model-pullback',true)
    await click('Next build')
  }
  await state('downsampling')
  await click('Restart')
  assert.equal(await main.getAttribute('data-slide'),'1')
  assert.deepEqual(errors,[])
  console.log('Preview, playback, replay, End, direct entry and restart passed')
} finally { await browser.close() }
