import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdirSync} from 'node:fs'

const base=process.env.PREVIEW_URL ?? 'http://127.0.0.1:4386'
const phases=['standardisation','augmentation','splits','training']
const review='review/slide-3/training/'
const record=process.argv.includes('--record')
mkdirSync(review,{recursive:true})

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
    // Local assets only, including when served from the production preview.
    await page.route('**/*',route=>{
      if(route.request().url().startsWith(base+'/')) return route.continue()
      errors.push(route.request().url())
      return route.abort()
    })
    const state=async(phase,busy=false)=>{
      const build=phase==='fused'?3:phase==='model-objective'||phase==='training-zoom'?5:4
      assert.deepEqual(await main.evaluate(m=>[m.dataset.slide,m.dataset.build,m.dataset.phase,m.dataset.busy]),
        ['3',String(build),phase,String(busy)])
      assert.equal(await page.locator('.progress-track i').count(),6)
    }
    const paired=async()=>{
      for(const selector of ['.paired-patch','.paired-patch img']){
        const [image,mask]=await page.locator(selector).evaluateAll(els=>els.map(el=>getComputedStyle(el).transform))
        assert.ok(image && image!=='none')
        assert.equal(image,mask)
      }
    }
    const check=async i=>{
      await state(phases[i])
      const view=page.locator('.training-scene > .training-view')
      assert.equal(await page.locator('.prep-previous:visible,.model-entry:visible').count(),0)
      await view.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(img=>img.decode())))
      const problems=await view.evaluate(v=>{
        const box=v.getBoundingClientRect()
        const footer=document.querySelector('.navigation').getBoundingClientRect()
        return [...v.querySelectorAll('h1,h2,figure,p,li,svg,.test-line,.aug-key')].filter(el=>{
          const r=el.getBoundingClientRect()
          return r.left<box.left-1 || r.right>box.right+1 || r.bottom>footer.top || r.top<box.top-1
        }).map(el=>el.innerText||el.tagName)
      })
      assert.deepEqual(problems,[])
      if(i===0){
        assert.equal(await view.locator('.band-list img').count(),13)
        assert.equal(await view.locator('.hist-score').isVisible(),true)
        assert.equal(await view.locator('.hist-raw').isVisible(),false)
        assert.equal(await view.locator('.hist-bars rect').count(),80)
      }else if(i===1){
        await paired()
        assert.equal(await view.locator('.aug-ops li:visible').count(),4)
      }else if(i===2){
        assert.deepEqual(await view.locator('strong').allTextContents(),['4,160','252','89','90'])
      }else{
        assert.deepEqual(await view.locator('.train-path strong').allTextContents(),['20 epochs','30 epochs'])
        assert.deepEqual(await view.locator('.seed-line b').allTextContents(),['42','123','2026'])
        assert.deepEqual(await view.locator('.test-line b').allTextContents(),['90','15'])
        assert.match(await view.locator('.train-best').textContent(),/epoch 26 · 81.11%/)
      }
    }
    await page.clock.install({time:new Date('2026-12-19T10:00:00Z')})
    await page.goto(base+'/?slide=3&build=3&view=fused')
    await page.locator('main[data-phase="fused"][data-busy="false"]').waitFor()
    await page.clock.pauseAt(new Date((await page.evaluate(()=>Date.now()))+350))
    await page.evaluate(()=>document.fonts.ready)
    await state('fused')
    assert.equal(await main.getAttribute('data-mode'),mode==='static'?'static':'3d')
    if(record){
      const video=spawn('ffmpeg.exe',['-loglevel','error','-y','-f','image2pipe','-vcodec','mjpeg','-r','30','-i','-','-c:v','libx264','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',review+'preprocessing.mp4'],{stdio:['pipe','ignore','inherit']})
      const done=once(video,'exit')
      try{
        for(let frame=0;frame<999;frame++){
          if([30,276,477,636,876].includes(frame))await next()
          await page.clock.fastForward(frame%3===2?34:33)
          if(frame===988)await state('model-objective')
          const buf=await page.screenshot({type:'jpeg',quality:95})
          if(!video.stdin.write(buf))await once(video.stdin,'drain')
          const i=[256,457,617,858].indexOf(frame)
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
    for(let i=0;i<4;i++){
      await click('Next build')
      if(mode==='3d'){
        await tick([4800,2750,1000,5510][i])
        await state(phases[i],true)
        if(i===0)assert.equal(await page.locator('.hist-raw').isVisible(),true)
        if(i===1)await paired()
        if(i===2){
          const vals=await page.locator('.split-stacks strong').allTextContents()
          assert.ok(Number(vals[0].replace(',',''))>0 && vals[3]==='0')
        }
        if(i===3){
          assert.equal(await page.locator('.train-best').isVisible(),true)
          assert.equal(await page.locator('.train-path strong span').last().textContent(),'27')
        }
        await key('Space')
        const start=await page.locator('.training-scene').innerHTML()
        await tick(540)
        assert.ok(start===await page.locator('.training-scene').innerHTML())
        await key('Space')
        await tick(4500)
      }
      await check(i)
      await page.screenshot({path:'review/captures/training-'+mode+i+'.png'})
      await click('Notes')
      assert.ok((await page.locator('dialog p').textContent()).length>80)
      await key('Escape')
      await key('r')
      if(mode==='3d')await next()
      await check(i)
    }
    await next()
    if(mode==='3d'){
      await state('training-zoom',true)
      await tick(950)
      const target=await page.locator('.model-entry .train-path li:last-child').boundingBox()
      assert.ok(Math.abs(target.x+target.width/2-960)<6 && Math.abs(target.y+target.height/2-540)<6)
      await tick(2550)
    }
    await state('model-objective')
    await key('ArrowLeft')
    await check(3)
    await key('ArrowLeft')
    await state('fused')
    for(let i=0;i<4;i++){
      for(let j=0;j<=i;j++){
        await next()
        if(mode==='3d'){
          await tick(270)
          if(j<i)await next()
        }
      }
      await key('ArrowLeft')
      await state('fused')
    }
    await next()
    await key('f')
    await page.waitForFunction(()=>!!document.fullscreenElement)
    await key('f')
    await page.waitForFunction(()=>!document.fullscreenElement)
    await click('Restart')
    assert.equal(await main.getAttribute('data-slide'),'1')
    await page.clock.resume()
    await page.setViewportSize({width:1280,height:720})
    await page.goto(base+'/?slide=3&build=4')
    await page.locator('main[data-phase="standardisation"]').waitFor()
    if(await main.getAttribute('data-busy')==='true')await next()
    await check(0)
    await key('ArrowLeft')
    await state('fused')
    assert.deepEqual(errors,[])
    console.log(mode,'passed')
  }finally{await browser.close()}
}
