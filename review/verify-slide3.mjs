import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {mkdir} from 'node:fs/promises'
const base=process.env.PREVIEW_URL ?? 'http://127.0.0.1:4386'
const flat=!!process.env.CHECK_STATIC
const browser=await chromium.launch({channel:'chrome',args:flat?['--disable-webgl']:['--enable-webgl','--enable-gpu','--use-angle=d3d11']})
try{
  const page=await browser.newPage({viewport:{width:1920,height:1080},reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  page.on('response',resp=>{if(!resp.ok() && resp.status()!==304) errors.push([resp.status(),resp.url()])})
  const key=k=>page.keyboard.press(k)
  const main=page.locator('main')
  const done=async(phase,slide,build)=>{
    await page.locator('main[data-busy="false"][data-phase="'+phase+'"]').waitFor({timeout:18000})
    assert.equal(await main.getAttribute('data-slide'),String(slide))
    assert.equal(await main.getAttribute('data-build'),String(build))
    assert.equal(await page.locator('.progress-track i').count(),slide===3?6:5)
    console.log(phase,slide,build)
  }
  const next=page.getByRole('button',{name:'Next build'})
  const capture=async name=>{
    if(flat)await page.waitForTimeout(300)
    await page.screenshot({path:'review/slide-3/'+(flat?'static-':'')+name+'.png'})
  }
  await mkdir('review/slide-3',{recursive:true})
  await page.goto(base+'/?slide=2&build=5')
  await done('limits',2,5)
  assert.equal(await main.getAttribute('data-mode'),flat?'static':'3d')
  await page.emulateMedia({reducedMotion:'no-preference'})
  await key('ArrowRight')
  await done('project-title',3,1)
  await capture('01-title')
  assert.ok(await page.locator('.research-title-block').isVisible())
  await next.click()
  await done('objectives',3,1)
  await capture('01-objectives')
  assert.equal(await page.locator('.objectives li:visible').count(),3)
  await key('ArrowRight')
  await done('methodology',3,2)
  await capture('02-methodology')
  await key('ArrowRight')
  await done('dataset',3,3)
  const still=await page.screenshot()
  await page.waitForTimeout(1200)
  assert.equal(await main.getAttribute('data-phase'),'dataset')
  if(!flat)assert.ok(!still.equals(await page.screenshot()))
  await capture('03-overview')
  if(!flat){
    const labels=page.locator('.country-callout')
    assert.deepEqual((await labels.allTextContents()).sort(),[
      'Bolivia','Cambodia','Ghana','India','Nigeria','Pakistan','Paraguay','Somalia','Spain','Sri Lanka','United States'
    ])
    assert.ok(await page.locator('.country-callout:visible').count()>0)
  }
  assert.deepEqual(await page.locator('.dataset-overview dd').allTextContents(),['11','120,406 km²','6','14','357'])
  await next.click()
  if(!flat){
    await page.locator('main[data-phase="paired-scan"]').waitFor()
    assert.equal(await page.locator('.country-callout:visible').count(),0)
    await key('Space')
    await page.waitForTimeout(700)
    assert.equal(await main.getAttribute('data-paused'),'true')
    assert.equal(await main.getAttribute('data-phase'),'paired-scan')
    await key('Space')
  }
  await done('fused',3,3)
  await capture('03-complete')
  assert.ok(await next.isEnabled())
  assert.equal(await page.locator('.fusion-total').innerText(),'2 + 13 = 15 Input Channels')
  assert.ok(await page.locator('.fusion-view img').evaluateAll(imgs=>imgs.every(img=>img.naturalWidth===512)))
  const names=['Original Fast-SCNN','BiSeNetV2','DeepLabV3+ (MobileNetV2)','Improved Fast-SCNN']
  await key('ArrowRight')
  for(const phase of ['standardisation','augmentation','splits','training']){
    await done(phase,3,4)
    await next.click()
  }
  await done('model-objective',3,5)
  await next.click()
  await done('comparison',3,5)
  assert.deepEqual(await page.locator('.model-row h2').allTextContents(),names)
  for(const [i,name] of names.entries()){
    await next.click()
    await done('model-'+(i+1),3,5)
    assert.equal(await page.locator('.models-copy h1').innerText(),name)
    assert.ok(await next.isEnabled())
    const image=await page.screenshot()
    await page.waitForTimeout(700)
    assert.equal(await main.getAttribute('data-phase'),'model-'+(i+1))
    if(!flat)assert.ok(!image.equals(await page.screenshot()))
    if(i===1){
      await key('r')
      await done('model-2',3,5)
      await key('Space')
      await page.waitForTimeout(250)
      const frozen=await page.screenshot()
      await page.waitForTimeout(350)
      // GPU antialiasing can change a channel by one level on a stationary edge.
      const maxDelta=await page.evaluate(async frames=>{
        const canvas=document.createElement('canvas')
        const ctx=canvas.getContext('2d')
        const [before,after]=await Promise.all(frames.map(async src=>{
          const bitmap=await createImageBitmap(await (await fetch('data:image/png;base64,'+src)).blob())
          canvas.width=bitmap.width
          canvas.height=bitmap.height
          ctx.drawImage(bitmap,0,0)
          return ctx.getImageData(0,0,canvas.width,canvas.height).data
        }))
        let max=0
        for(let i=0;i<before.length;i++)max=Math.max(max,Math.abs(before[i]-after[i]))
        return max
      },[frozen,await page.screenshot()].map(frame=>frame.toString('base64')))
      assert.ok(maxDelta<=1,'Paused frame changed by '+maxDelta)
      await key('Space')
    }
  }
  for(const phase of ['downsampling','decoder','predictions','parameters']){
    await next.click()
    await done(phase,3,6)
  }
  assert.ok(await next.isEnabled())
  await key('ArrowLeft')
  await done('model-4',3,5)
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.setViewportSize({width:1280,height:720})
  for(const [phase,slide,build] of [['training',3,4],['fused',3,3],['methodology',3,2],['objectives',3,1],['limits',2,5]]){
    await key('ArrowLeft')
    await done(phase,slide,build)
  }
  await page.goto(base+'/?slide=3&build=3')
  await done('dataset',3,3)
  await key('ArrowRight')
  await done('fused',3,3)
  await key('r')
  await done('dataset',3,3)
  await page.getByRole('button',{name:'Restart'}).click()
  await page.locator('main[data-slide="1"]').waitFor()
  assert.deepEqual(errors,[])
  console.log('Slide 3 passed')
}finally{await browser.close()}
