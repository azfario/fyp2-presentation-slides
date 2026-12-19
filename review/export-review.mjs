import { chromium } from 'playwright-core'
import { readFile, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const browser = await chromium.launch({channel:'chrome', args:['--disable-webgl']})
const url = process.env.PREVIEW_URL ?? 'http://127.0.0.1:4386/'
const source = async path => 'data:image/png;base64,' + (await readFile('review/'+path+'.png')).toString('base64')
try {
  const page = await browser.newPage({viewport:{width:1920,height:1080}})
  for (let i=1;i<=3;i++){
    const data = await page.evaluate(async src=>{
      const image = new Image()
      image.src=src
      await image.decode()
      const canvas=document.createElement('canvas')
      canvas.width=image.width
      canvas.height=image.height
      canvas.getContext('2d').drawImage(image,0,0)
      return canvas.toDataURL('image/webp',.96).split(',')[1]
    },await source('captures/slide2-still-'+i))
    for (const folder of ['public','dist']) await writeFile(folder+'/assets/still-'+(i+3)+'.webp',Buffer.from(data,'base64'))
  }
  const panel=async(name,frames,width)=>{
    const srcs=await Promise.all(frames.map(([path])=>source(path)))
    await page.setViewportSize({width:width*2+60,height:(width*9/16+80)*frames.length/2+20})
    await page.setContent('<style>*{margin:0}body{background:#07131e;padding:20px;display:grid;grid-template-columns:1fr 1fr;gap:20px;font: 500 26px/60px Arial;color:#b2f7ee}img{display:block;width:100%}</style>'+
      frames.map(([,label],i)=>'<figure><figcaption>'+label+'</figcaption><img src="'+srcs[i]+'"/></figure>').join(''))
    await page.screenshot({path:'review/rescue/'+name+'.png'})
  }
  await panel('cloud-descent',[
    ['captures/rescue-sarawak','01   Sarawak'],
    ['captures/rescue-clouds','02   Passing through clouds'],
    ['captures/rescue-emerging','03   The river comes into view'],
    ['rescue/01-dry-town','04   Dry town · Hold until Next']
  ],960)
  await panel('before-after',[
    ['rescue/01-dry-town','Before the storm'],
    ['captures/rescue-flood','After the river overflows']
  ],1280)
  await panel('bridge-sequence',[
    ['bridge/01-walking','01   Residents walk through town'],
    ['bridge/02-running','02   People run towards the bridge'],
    ['bridge/04-flooded','03   The flood cuts off the roads'],
    ['bridge/05-help','04   Residents wave for help']
  ],960)
  await panel('bridge-to-orbit',[
    ['rescue/03-human-impact','01   The group on the bridge'],
    ['captures/rescue-climb','02   Rising above the river'],
    ['captures/rescue-pullback','03   The flooded town recedes'],
    ['captures/rescue-wisps','04   Cloud cover recedes'],
    ['captures/rescue-horizon','05   Earth comes into view'],
    ['captures/rescue-orbit','06   The satellite above Borneo']
  ],960)
  await panel('monitoring-sequence',[
    ['captures/rescue-climb','01   Pulling back from the bridge'],
    ['captures/rescue-acquire','02   The satellite locates Sarawak'],
    ['captures/rescue-scan','03   Scanning Sarawak from west to east'],
    ['captures/rescue-feed','04   The flooded town'],
    ['captures/rescue-office','05   Reviewing the images'],
    ['rescue/04-manual-monitoring','06   Manual flood monitoring']
  ],960)
  await page.setViewportSize({width:1280,height:720})
  await page.goto(url+'?slide=2')
  const failed=[]
  page.on('response',response=>{if(!response.ok())failed.push(response.url())})
  for (const [i,phase] of ['dry','on-bridge','help','city','review','limits','project-title','objectives','dataset','fused'].entries()){
    if(i)await page.keyboard.press('ArrowRight')
    await page.locator('main[data-mode="static"][data-phase="'+phase+'"][data-busy="false"]').waitFor()
    const background=await page.locator('.still').evaluate(el=>el.style.backgroundImage)
    assert.ok(background.includes(phase==='city'?'city-overhead.webp':'still-'+[4,5,6,0,7,8,9,9,10,11][i]+'.webp'))
    await page.screenshot({path:'review/captures/fallback-'+phase+'.png'})
  }
  assert.deepEqual(failed,[])
  console.log('Review images exported and fallback views verified.')
} finally { await browser.close() }
