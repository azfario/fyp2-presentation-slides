import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const url=process.env.PREVIEW_URL??'http://127.0.0.1:4386'
const out='review/slide-3/architectures/'
const flat=process.argv.includes('--static')
const exportFrames=process.argv.includes('--export')&&!flat
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:flat?['--disable-webgl']:['--use-angle=d3d11','--enable-webgl','--enable-gpu']})
try {
  const p=await browser.newPage({viewport:{width:1920,height:1080},reducedMotion:'reduce'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  const main=p.locator('main')
  p.setDefaultTimeout(12000)
  await p.goto(url+'/?slide=3&build=5')
  await p.locator('main[data-phase=model-objective][data-busy=false]').waitFor()
  await p.keyboard.press('ArrowRight')
  await p.locator('main[data-phase=comparison][data-busy=false]').waitFor()
  assert.equal(await main.getAttribute('data-mode'),flat?'static':'3d')
  const names=['overview','original','bisenet','deeplab','improved']
  for(const [i,name] of names.entries()){
    if(i)await p.keyboard.press('ArrowRight')
    await p.waitForTimeout(i?420:800)
    assert.equal(await main.getAttribute('data-phase'),i?'model-'+i:'comparison')
    await p.screenshot({path:out+(flat?'static-':'')+name+'.png'})
    if(exportFrames){
      const raw=out+name+'-raw.png'
      await p.screenshot({path:raw,style:'.models-copy,.navigation,.shade,.stage-label{visibility:hidden!important}'})
      execFileSync('ffmpeg.exe',['-y','-loglevel','error','-i',raw,'-quality','94','public/assets/still-'+(i?11+i:16)+'.webp'])
      if(i===4)await p.screenshot({path:'public/assets/improved-model.png',omitBackground:true,style:'.models-copy,.navigation,.shade,.stage-label{visibility:hidden!important}html,body,#root,.presentation,.screen{background:transparent!important}'})
    }
    console.log(name)
  }
  await p.goto(url+'/?slide=5')
  await p.locator('main[data-phase=improved-architecture]').waitFor()
  await p.waitForTimeout(550)
  await p.screenshot({path:out+(flat?'static-':'')+'conclusion.png'})
  await p.keyboard.press('ArrowRight')
  await p.waitForTimeout(400)
  await p.screenshot({path:out+(flat?'static-':'')+'summary.png'})
  assert.deepEqual(errors,[])
}finally{await browser.close()}
