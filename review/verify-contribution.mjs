import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'

const url=(process.env.PREVIEW_URL ?? 'http://127.0.0.1:4386')+'/?slide=3&build=6'
for(const mode of ['3d','reduced','static']){
  const live=mode==='3d'
  const browser=await chromium.launch({channel:'chrome',args:mode==='static'?['--disable-webgl']:['--enable-webgl','--enable-gpu','--use-angle=d3d11']})
  try{
    const page=await browser.newPage({viewport:{width:1920,height:1080},reducedMotion:mode==='reduced'?'reduce':'no-preference'})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
    const key=k=>page.keyboard.press(k)
    const main=page.locator('main')
    const button=name=>page.getByRole('button',{name,exact:true})
    const next=button('Next build')
    const stop=async phase=>{
      await page.locator('main[data-phase="'+phase+'"][data-busy="false"]').waitFor({timeout:15000})
      assert.equal(await main.getAttribute('data-slide'),'3')
      assert.equal(await main.getAttribute('data-build'),phase==='model-4'?'5':'6')
    }
    await page.goto(url)
    await page.locator('.contribution').waitFor()
    assert.equal(await main.getAttribute('data-mode'),mode==='static'?'static':'3d')
    for(const [i,phase] of ['downsampling','decoder','predictions','parameters'].entries()){
      if(i)await key('ArrowRight')
      if(live){
        await page.locator('main[data-busy="true"]').waitFor()
        await key('Space')
        assert.equal(await main.getAttribute('data-paused'),'true')
        await page.waitForTimeout(150)
        await next.click()
        await stop(phase)
        await key('Space')
      }
      await stop(phase)
      await button('Replay current build').click()
      if(live)await key('ArrowRight')
      await stop(phase)
      await page.waitForTimeout(260)
      assert.equal(await main.getAttribute('data-phase'),phase)
      assert.ok(await next.isEnabled())
      if(i<2 && mode==='static')assert.ok((await page.locator('.still').getAttribute('style')).includes('contribution/still-'+i))
      if(i===2){
        assert.deepEqual(await page.locator('.mask-row figure').evaluateAll(figures=>figures.map(f=>[
          f.querySelector('figcaption').textContent, f.querySelector('img').src.split('/').pop()
        ])),[['Ground Truth','reference.png'],['Original Fast-SCNN','P1.png'],['Improved Fast-SCNN','P2.png']])
      }
      if(i===2)assert.deepEqual(await page.locator('.mask-image').evaluateAll(imgs=>imgs.map(el=>[el.naturalWidth,new DOMMatrix(getComputedStyle(el).transform).a])),[[512,4],[512,4],[512,4]])
      if(i===3){
        assert.equal(await page.locator('.cost-gauge strong').textContent(),'1.21%')
        assert.deepEqual(await page.locator('.parameter-layout dd').allTextContents(),['1,384,433','1,401,250','+16,817'])
      }
      await button('Notes').click()
      assert.ok((await page.locator('dialog p').textContent()).length>60)
      await key('Escape')
      if(!live)await page.screenshot({path:'review/captures/'+mode+'-b4-'+i+'.png'})
      console.log(mode,phase)
    }
    await key('f')
    await page.waitForFunction(()=>Boolean(document.fullscreenElement))
    await key('f')
    await page.waitForFunction(()=>!document.fullscreenElement)
    await key('ArrowLeft')
    await stop('model-4')
    if(live){
      for(let n=0;n<4;n++){
        for(let i=0;i<=n;i++){
          await next.click()
          if(i<n)await key('ArrowRight')
        }
        await page.locator('main[data-busy="true"]').waitFor()
        await button('Previous build').click()
        await stop('model-4')
      }
    }
    await next.click()
    await button('Restart').click()
    await page.locator('main[data-slide="1"][data-build="1"]').waitFor()
    assert.deepEqual(errors,[])
    console.log(mode,'passed')
  }finally{await browser.close()}
}