import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
const preview = (process.env.PREVIEW_URL ?? 'http://127.0.0.1:4386')+'/?slide=4&build=3&view=latency'
const phases = ['bolivia-rgb','bolivia-truth','bolivia-models','narrow-channel','shoreline']
const record = process.argv.includes('--record')
const review = 'review/slide-4/'
const crops = [[0,156,130,96],[1,50,100,64]]
const matches = [[142,409,616,552],[1275,1980,1913,1701]]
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
        ['4',phase==='iou-latency'?'3':'4',phase,String(busy)])
      if(phase==='iou-latency')assert.equal(await page.locator('.trade-hero').innerText(),'77.29%')
    }
    const check=async i=>{
      await state(phases[i])
      assert.ok(await page.locator('.next').isEnabled())
      const panels=page.locator('.q-frame:visible')
      assert.equal(await panels.count(),[2,4,12,6,6][i])
      const boxes=await page.locator('.q-frame:visible,.current-caption .q-label,.current-caption h2,.current-caption .q-key,.current-caption .q-legend,.current-caption .q-observation,.q-board .result-source,.navigation').evaluateAll(els=>els.map(el=>el.getBoundingClientRect().toJSON()))
      for(const [j,box] of boxes.entries()){
        for(const other of boxes.slice(j+1))assert.ok(box.right<=other.left||other.right<=box.left||box.bottom<=other.top||other.bottom<=box.top,'overlap at '+phases[i]+' '+j)
      }
      if(i<3)return
      // Rasterise the actual SVG boundaries at native resolution. Test each
      // cell against the raw Figure 4.4 pixels, including negative examples.
      const counts=await panels.evaluateAll((panels,[scene,x,y,side])=>{
        const truth=panels[1].querySelector('canvas').getContext('2d').getImageData(x*2,y*2,side*2,side*2).data
        return panels.map((panel,index)=>{
          if(+panel.dataset.scene!==scene||+panel.dataset.column!==index)throw Error('mismatched panel')
          const image=panel.querySelector('canvas')
          const box=panel.getBoundingClientRect(), rect=image.getBoundingClientRect()
          for(const delta of [rect.width/box.width-256/side,(box.left-rect.left)/box.width-x/side,(box.top-rect.top)/box.height-y/side]){
            if(Math.abs(delta)>.001)throw Error('incorrect zoom '+delta)
          }
          if(index<2){
            if(panel.querySelector('.q-lines'))throw Error('unexpected overlay')
            return 0
          }
          const pred=image.getContext('2d').getImageData(x*2,y*2,side*2,side*2).data
          const counts=[0,0,0]
          for(let k=0;k<3;k++){
            const node=panel.querySelector('.new-lines [data-category="'+k+'"] .q-trace')
            const canvas=document.createElement('canvas')
            canvas.width=canvas.height=side
            const ctx=canvas.getContext('2d')
            if(node){
              if(+node.getAttribute('stroke-dashoffset')!==0)throw Error('incomplete trace')
              ctx.fill(new Path2D(node.getAttribute('d')))
            }
            const pixels=ctx.getImageData(0,0,side,side).data
            for(let j=0;j<side*side;j++){
              const n=8*(Math.floor(j/side)*2*side+j%side)
              const category=truth[n]?(pred[n]?0:1):(pred[n]?2:3)
              if((pixels[j*4+3]===255)!==(category===k))throw Error('wrong outline '+j)
              if(category===k)counts[k]++
            }
          }
          return counts[0]
        })
      },crops[i-3])
      assert.deepEqual(counts.slice(2),matches[i-3])
    }
    await page.clock.install({time:new Date('2026-12-18T11:00:00Z')})
    await page.goto(preview)
    await page.locator('main[data-phase="iou-latency"][data-busy="false"]').waitFor()
    await page.clock.pauseAt(new Date((await page.evaluate(()=>Date.now()))+300))
    await page.evaluate(()=>document.fonts.ready)
    await state('iou-latency')
    assert.equal(await page.locator('main').getAttribute('data-mode'),mode==='static'?'static':'3d')
    const nav=await page.locator('.navigation').boundingBox()
    if(record){
      const video=spawn('ffmpeg.exe',['-loglevel','error','-y','-f','image2pipe','-vcodec','mjpeg','-r','30','-i','-','-c:v','libx264','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',review+'qualitative.mp4'],{stdio:['pipe','ignore','inherit']})
      const done=once(video,'exit')
      try{
        for(let frame=0;frame<630;frame++){
          if([30,115,200,315,460].includes(frame))await next()
          await page.clock.fastForward(frame%3===2?34:33)
          const buf=await page.screenshot({type:'jpeg',quality:95})
          if(!video.stdin.write(buf))await once(video.stdin,'drain')
          if([105,190,305,450,610].includes(frame)){
            const i=[105,190,305,450,610].indexOf(frame)
            await check(i)
            await page.screenshot({path:review+String(12+i).padStart(2,'0')+'-'+phases[i]+'.png'})
          }
        }
      }finally{video.stdin.end()}
      assert.equal((await done)[0],0)
      console.log('Recording complete')
      continue
    }
    for(let i=0;i<phases.length;i++){
      await click('Next build')
      if(mode==='3d'){
        await tick([280,420,1100,2830,3530][i])
        await state(phases[i],true)
        assert.deepEqual(await page.locator('.navigation').boundingBox(),nav)
        if(i===0)assert.equal(await page.locator('.latency-origin:visible').count(),1)
        if(i===2)assert.equal(await page.locator('.q-frame:visible').count(),6)
        if(i>2){
          const progress=Number(await page.locator('.new-lines .q-trace').first().getAttribute('stroke-dashoffset'))
          assert.ok(progress>0 && progress<1)
        }
        await key('Space')
        const mid=await page.locator('.qualitative').innerHTML()
        await tick(500)
        assert.equal(mid===await page.locator('.qualitative').innerHTML(),true)
        await key('Space')
        await tick(3000)
      }else assert.equal(await page.locator('.latency-origin').count(),0)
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
    await check(phases.length-1)
    await key('f')
    await page.waitForFunction(()=>!!document.fullscreenElement)
    await key('f')
    await page.waitForFunction(()=>!document.fullscreenElement)
    await click('Previous build')
    await state('iou-latency')
    for(let i=0;i<phases.length;i++){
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
      await state('iou-latency')
    }
    await next()
    await click('Restart')
    assert.equal(await page.locator('main').getAttribute('data-slide'),'1')
    assert.deepEqual(errors,[])
    console.log(mode,'passed')
  } finally {await browser.close()}
}
