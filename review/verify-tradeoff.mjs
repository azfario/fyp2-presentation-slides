import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
const preview = (process.env.PREVIEW_URL ?? 'http://127.0.0.1:4386')+'/?slide=4&build=2&view=savings'
const phases = ['iou-parameters','iou-operations','iou-memory','iou-latency']
const record = process.argv.includes('--record')
const review = 'review/slide-4/'
// Report values in model order. Verify the rendered points independently of their labels.
const hand = [72.63,71.23,73.21,77.29]
const horizontal = [
  [1.384,3.341,4.390,1.401],
  [.528,6.350,3.598,.623],
  [13.806,35.804,53.887,17.790],
  [9.559,10.449,9.236,10.621],
]
const units = ['M',' GFLOPs',' MB',' ms']
const bounds = [[0,5],[0,7],[0,60],[9,11]]
const fraction = (step,r) => (horizontal[step][r]-bounds[step][0])/(bounds[step][1]-bounds[step][0])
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
        ['4',phase==='savings'?'2':'3',phase,String(busy)])
      if(phase==='savings')assert.deepEqual(await page.locator('.saving-cards strong').allTextContents(),['68.1%','67.0%','90.2%'])
    }
    const points = () => page.locator('.trade-point i').evaluateAll(dots=>dots.map(el=>{
      const plot=el.closest('.trade-plot').getBoundingClientRect()
      const d=el.getBoundingClientRect()
      return [(d.left+d.width/2-plot.left)/plot.width,70+15*(plot.bottom-d.top-d.height/2)/plot.height]
    }))
    const check=async i=>{
      await state(phases[i])
      assert.ok(await page.locator('.next').isEnabled())
      assert.deepEqual(await page.locator('.iou-tick span').allTextContents(),['70%','75%','80%','85%'])
      assert.deepEqual(await page.locator('.trade-highlight strong').allTextContents(),['80.79%','76.85%'])
      assert.equal(await page.locator('.trade-hero').innerText(),'77.29%')
      assert.equal(await page.locator('.trade-point.selected span:visible').count(),1)
      assert.equal(await page.locator('.previous-axis:visible,.savings-origin:visible').count(),0)
      assert.deepEqual(await page.locator('.current-axis .trade-label span').allTextContents(),
        hand.map((n,r)=>n.toFixed(2)+'% · '+horizontal[i][r].toFixed(3)+units[i]))
      const positions=await points()
      assert.equal(positions.length,4)
      positions.forEach(([x,y],r)=>{
        assert.ok(Math.abs(x-fraction(i,r))<.0002,'incorrect horizontal position')
        assert.ok(Math.abs(y-hand[r])<.002,'incorrect Hand Test IoU')
      })
      const labels=await page.locator('.current-axis .trade-label,.trade-point i,.current-axis .trade-finding,.trade-highlight,.result-source,.navigation').evaluateAll(els=>els.map(el=>el.getBoundingClientRect().toJSON()))
      for(const [j,box] of labels.entries()){
        for(const other of labels.slice(j+1))assert.ok(box.right<=other.left||other.right<=box.left||box.bottom<=other.top||other.bottom<=box.top,'overlap at '+phases[i]+' '+j)
      }
    }
    await page.clock.install({time:new Date('2026-12-18T11:00:00Z')})
    await page.goto(preview)
    await page.locator('main[data-phase="savings"][data-busy="false"]').waitFor()
    await page.clock.pauseAt(new Date((await page.evaluate(()=>Date.now()))+300))
    await page.evaluate(()=>document.fonts.ready)
    await state('savings')
    assert.equal(await page.locator('main').getAttribute('data-mode'),mode==='static'?'static':'3d')
    const nav=await page.locator('.navigation').boundingBox()
    if(record){
      const video=spawn('ffmpeg.exe',['-loglevel','error','-y','-f','image2pipe','-vcodec','mjpeg','-r','30','-i','-','-c:v','libx264','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',review+'tradeoff.mp4'],{stdio:['pipe','ignore','inherit']})
      const done=once(video,'exit')
      try{
        for(let frame=0;frame<450;frame++){
          if([30,135,240,345].includes(frame))await next()
          await page.clock.fastForward(frame%3===2?34:33)
          const buf=await page.screenshot({type:'jpeg',quality:95})
          if(!video.stdin.write(buf))await once(video.stdin,'drain')
          if([125,230,335,440].includes(frame)){
            const i=[125,230,335,440].indexOf(frame)
            await check(i)
            await page.screenshot({path:review+String(8+i).padStart(2,'0')+'-'+phases[i]+'.png'})
          }
        }
      }finally{video.stdin.end()}
      assert.equal((await done)[0],0)
      console.log('Recording complete')
      continue
    }
    for(let i=0;i<4;i++){
      await click('Next build')
      if(mode==='3d'){
        await tick(i===0?280:775)
        await state(phases[i],true)
        assert.deepEqual(await page.locator('.navigation').boundingBox(),nav)
        if(i===0)assert.equal(await page.locator('.savings-origin:visible').count(),1)
        else {
          const positions=await points()
          positions.forEach(([x,y],r)=>{
            const a=fraction(i-1,r), b=fraction(i,r)
            assert.ok(x>Math.min(a,b) && x<Math.max(a,b))
            assert.ok(Math.abs(y-hand[r])<.002)
          })
        }
        await key('Space')
        const mid=await page.locator('.tradeoff').innerHTML()
        await tick(500)
        assert.equal(mid===await page.locator('.tradeoff').innerHTML(),true)
        await key('Space')
        await tick(3000)
      }else assert.equal(await page.locator('.savings-origin').count(),0)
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
    await key('ArrowLeft')
    await check(3)
    await key('f')
    await page.waitForFunction(()=>!!document.fullscreenElement)
    await key('f')
    await page.waitForFunction(()=>!document.fullscreenElement)
    await click('Previous build')
    await state('savings')
    for(let i=0;i<4;i++){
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
      await state('savings')
    }
    await next()
    await click('Restart')
    assert.equal(await page.locator('main').getAttribute('data-slide'),'1')
    assert.deepEqual(errors,[])
    console.log(mode,'passed')
  } finally {await browser.close()}
}
