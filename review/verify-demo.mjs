import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {chromium} from 'playwright-core'
const out='review/slide-4/'
mkdirSync(out,{recursive:true})
for(const mode of ['3d','reduced','static']){
  const browser=await chromium.launch({channel:'chrome',args:mode==='static'?['--disable-webgl']:['--enable-webgl','--use-angle=d3d11','--enable-gpu']})
  try {
    const p=await browser.newPage({viewport:{width:1920,height:1080},reducedMotion:mode==='reduced'?'reduce':'no-preference'})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
    const key=k=>p.keyboard.press(k)
    const hold=phase=>p.locator('main[data-busy=false][data-phase="'+phase+'"]').waitFor({timeout:11000})
    await p.goto((process.env.PREVIEW_URL??'http://127.0.0.1:4386')+'/?slide=4&build=2&view=objective')
    await hold('efficiency-objective')
    await key('ArrowRight')
    await hold('segmentation-demo')
    const img=p.locator('.demo-screen')
    await img.evaluate(el=>el.decode())
    await p.screenshot({path:out+'demo-'+mode+'.png'})
    assert.equal(await p.locator('.seg-demo > h1').innerText(),'Improved Fast-SCNN Segmentation Demonstration')
    assert.equal(await p.locator('.demo-score strong').innerText(),'91.54%')
    const box=await img.boundingBox()
    const footer=await p.locator('.navigation').boundingBox()
    assert.ok(Math.abs(box.width/box.height-1280/1055)<.002 && box.y+box.height<footer.y)
    await key('r')
    if(mode==='3d'){
      await key('Space')
      await p.waitForTimeout(200)
      assert.equal(await p.locator('main').getAttribute('data-paused'),'true')
      await key('Space')
      await key('ArrowRight')
    }
    await hold('segmentation-demo')
    await key('ArrowRight')
    await hold('improved-architecture')
    await key('ArrowLeft')
    await hold('segmentation-demo')
    await key('ArrowLeft')
    await hold('efficiency-objective')
    assert.deepEqual(errors,[])
    console.log(mode,'passed')
  } finally {await browser.close()}
}
