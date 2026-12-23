import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

const base = process.env.PREVIEW_URL ?? 'http://127.0.0.1:4386'
const gauge = base+'/?slide=3&build=6&view=parameters'
const phases = ['validation','hand-test','bolivia-test','improvements']
// FYP2 Table 4.1 in chart order.
const means = [[76.83,75.61,76.32,80.79],[72.63,71.23,73.21,77.29],[73.01,76.66,77.08,76.85]]

for (const mode of ['3d','reduced','static']) {
  const browser = await chromium.launch({channel:'chrome',args:mode==='static' ? ['--disable-webgl'] : ['--enable-webgl','--use-angle=d3d11','--enable-gpu']})
  try {
    const page = await browser.newPage({viewport:{width:1920,height:1080},reducedMotion:mode==='reduced'?'reduce':'no-preference'})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
    const main = page.locator('main')
    const key = k => page.keyboard.press(k)
    const click = name => page.getByRole('button',{name,exact:true}).click()
    const next = () => key('ArrowRight')
    const tick = async ms => {
      for(let t=0;t<ms;t+=50) await page.clock.fastForward(Math.min(ms-t,50))
    }
    const state = async (phase,busy=false) => {
      assert.deepEqual(await main.evaluate(el=>[el.dataset.slide,el.dataset.build,el.dataset.phase,el.dataset.busy]),
        [...(phase==='parameters'?['3','6']:['4','1']),phase,String(busy)])
      if(phase==='parameters')assert.equal(await page.locator('.cost-gauge strong').textContent(),'1.21%')
    }
    const check = async step => {
      await state(phases[step])
      assert.deepEqual(await page.locator('.score-tick').allTextContents(),['70%','75%','80%','85%'])
      const ticks=await page.locator('.score-tick').evaluateAll(els=>els.map(el=>parseFloat(el.style.bottom)))
      ticks.forEach((p,j)=>assert.ok(Math.abs(p-j*100/3)<.001))
      assert.equal(await page.locator('.score-bar').count(),Math.min(step+1,3)*4)
      assert.ok(await page.locator('.next').isEnabled())
      for(let i=0;i<=Math.min(2,step);i++){
        const col = page.locator('[data-split="'+i+'"]')
        const scores = means[i].map(n=>n.toFixed(2))
        assert.deepEqual(await col.locator('.score').allTextContents(),scores)
        const best = Math.max(...means[i]).toFixed(2)
        assert.deepEqual(await col.locator('.leader').allTextContents(),[best])
        assert.deepEqual(await col.locator('.best-bar').allTextContents(),[best])
        const heights = await col.locator('.score-bar').evaluateAll(bars=>bars.map(b=>
          70+15*b.getBoundingClientRect().height/b.parentElement.getBoundingClientRect().height))
        heights.forEach((h,r)=>assert.ok(Math.abs(h-means[i][r])<.01))
      }
      if(step===3){
        assert.deepEqual(await page.locator('.gain-summary strong').allTextContents(),['+3.96','+4.66','+3.84'])
        assert.equal(await page.locator('.gain-summary article:visible').count(),3)
      }
    }
    await page.clock.install({time:new Date('2026-12-14T08:00:00Z')})
    await page.goto(gauge)
    await page.locator('main[data-phase="parameters"][data-busy="false"]').waitFor()
    await page.clock.pauseAt(new Date((await page.evaluate(()=>Date.now()))+270))
    await state('parameters')
    assert.equal(await main.getAttribute('data-mode'),mode==='static'?'static':'3d')
    for (let i=0;i<4;i++){
      if(i%2)await next()
      else await click('Next build')
      if(mode==='3d'){
        await state(phases[i],true)
        if(i<3){
          const scores = page.locator('[data-split="'+i+'"] .score')
          assert.deepEqual(await scores.allTextContents(),Array(4).fill('0.00'))
          await tick(i===0?2180:680)
          const partial=await scores.allTextContents()
          assert.ok(partial.every((n,j)=>Number(n)>70 && Number(n)<means[i][j]))
          const bars=await page.locator('[data-split="'+i+'"] .score-bar').evaluateAll(els=>els.map(el=>
            70+15*el.getBoundingClientRect().height/el.parentElement.getBoundingClientRect().height))
          bars.forEach((n,j)=>assert.ok(Math.abs(n-Number(partial[j]))<.015))
          await key('Space')
          await tick(600)
          assert.deepEqual(await scores.allTextContents(),partial)
          await key('Space')
        }else{
          await tick(460)
          assert.equal(await page.locator('.gain-summary article:visible').count(),1)
        }
        await tick(2400)
      }
      await check(i)
      await click('Notes')
      assert.ok((await page.locator('dialog p').textContent()).length>60)
      await key('Escape')
      await key('r')
      if(mode==='3d'){
        await state(phases[i],true)
        await next()
      }
      await check(i)
    }
    await next()
    if(mode==='3d')await next()
    await state('performance-objective')
    await key('r')
    if(mode==='3d')await next()
    await state('performance-objective')
    await next()
    await key('ArrowLeft')
    await state('performance-objective')
    await key('f')
    await page.waitForFunction(()=>!!document.fullscreenElement)
    await key('f')
    await page.waitForFunction(()=>!document.fullscreenElement)
    await click('Previous build')
    await state('parameters')
    if(mode==='3d'){
      for(let i=0;i<4;i++){
        for(let j=0;j<=i;j++){
          await next()
          if(j<i)await next()
        }
        await tick(300)
        await state(phases[i],true)
        await key('ArrowLeft')
        await state('parameters')
      }
    }
    await next()
    await click('Restart')
    assert.equal(await main.getAttribute('data-slide'),'1')
    assert.deepEqual(errors,[])
    console.log(mode,'passed')
  } finally { await browser.close() }
}
