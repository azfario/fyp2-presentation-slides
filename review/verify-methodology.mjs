import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'

const base=(process.env.PREVIEW_URL ?? 'http://127.0.0.1:4386')+'/?slide='
const out='review/methodology/'
mkdirSync(out,{recursive:true})
for (const mode of ['3d','reduced','static']) {
  const browser=await chromium.launch({channel:'chrome',args:mode==='static'?['--disable-webgl']:['--enable-webgl','--use-angle=d3d11','--enable-gpu']})
  try {
    const p=await browser.newPage({viewport:{width:1920,height:1080},reducedMotion:mode==='reduced'?'reduce':'no-preference'})
    p.setDefaultTimeout(13000)
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
    const main=p.locator('main')
    const shot=async name=>p.screenshot({path:out+mode+'-'+name+'.png'})
    const hold=async phase=>{
      await p.locator('main[data-busy=false][data-phase="'+phase+'"]').waitFor()
      await p.evaluate(()=>document.fonts.ready)
    }
    const go=async (link,phase)=>{await p.goto(base+link);await hold(phase)}
    const next=async phase=>{
      await p.keyboard.press('ArrowRight')
      if(await main.getAttribute('data-busy')==='true')await p.keyboard.press('ArrowRight')
      await hold(phase)
    }
    const stage=async label=>assert.equal((await p.locator('.stage-label').textContent()).toUpperCase(),label)
    await go('3&build=2','methodology')
    await p.waitForTimeout(510)
    assert.equal(await main.getAttribute('data-mode'),mode==='static'?'static':'3d')
    await shot('overview')
    assert.equal(await p.locator('.method-map li:visible').count(),5)
    assert.equal(await p.locator('.method-map img').evaluateAll(els=>els.every(e=>e.naturalWidth>0)),true)
    await p.keyboard.press('ArrowRight')
    await hold('dataset')
    await p.keyboard.press('ArrowLeft')
    await hold('methodology')
    await go('3&build=4','standardisation')
    for(const phase of ['standardisation','augmentation','splits','training']){
      if(phase!=='standardisation')await next(phase)
      await stage('01DATA PREPARATION')
    }
    assert.equal(await p.locator('.train-path li:last-child').innerText(),'Model Development')
    await shot('training')
    await next('model-objective')
    await go('4&build=1&view=improvements','improvements')
    const combined='04–05MODEL EVALUATION AND COMPARATIVE ANALYSIS'
    await stage(combined)
    await shot('performance')
    await next('performance-objective')
    await stage(combined)
    await next('structure')
    await stage(combined)
    await shot('efficiency')
    await next('runtime')
    await next('savings')
    await next('efficiency-objective')
    await stage(combined)
    await next('segmentation-demo')
    await stage('05COMPARATIVE ANALYSIS')
    await shot('demo')
    for(const url of ['4&build=4','4&build=3&view=latency','4&build=3']){
      await go(url,'segmentation-demo')
      assert.equal(await main.getAttribute('data-build'),'3')
      assert.equal(await p.locator('.progress-track i').count(),3)
    }
    assert.deepEqual(errors,[])
    console.log(mode,'passed')
  }finally{await browser.close()}
}
