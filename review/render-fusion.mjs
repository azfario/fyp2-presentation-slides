import {chromium} from 'playwright-core'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
const bytes=await readFile('review/captures/sen1-planes.bin')
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage()
 const rasters=await page.evaluate(data=>{
  const a=Uint8Array.from(atob(data),s=>s.charCodeAt(0))
  const n=512*512
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=512
  const ctx=canvas.getContext('2d')
  const image=ctx.createImageData(512,512)
  const results={}
  for(let b=0;b<18;b++){
    for(let i=0;i<n;i++){
      const v=a[i+n*b]
      let r=v,g=v,blue=v
      if(b===15){
        const x=a[i]*.62+a[i+n]*.38
        r=x*.91;g=x;blue=x*1.08
      }
      if(b===16){
        r=a[i+5*n];g=a[i+4*n];blue=a[i+3*n]
      }
      if(b===17){
        const label=a[i+15*n]
        ;[r,g,blue]=label===1?[36,225,243]:label===0?[4,17,32]:[133,143,155]
      }
      image.data.set([r,g,blue,255],i*4)
    }
    ctx.putImageData(image,0,0)
    if(b<15){
      const small=document.createElement('canvas')
      small.width=small.height=192
      small.getContext('2d').drawImage(canvas,0,0,192,192)
      results['band-'+b+'.webp']=small.toDataURL('image/webp',.91)
    }else results[['radar.webp','optical.webp','mask.png'][b-15]]=canvas.toDataURL(b===17?'image/png':'image/webp',.96)
  }
  return results
 },bytes.toString('base64'))
 await mkdir('public/assets/sen1',{recursive:true})
 for(const [name,src] of Object.entries(rasters)) await writeFile('public/assets/sen1/'+name,Buffer.from(src.split(',')[1],'base64'))
}finally{await browser.close()}
