// Render local reference and flood views of the same illustrative valley for the office displays.
import { createServer } from 'vite'
import { chromium } from 'playwright-core'
import { writeFile } from 'node:fs/promises'

const vite = await createServer({server:{host:'127.0.0.1',port:4419,open:false,hmr:false}})
await vite.listen()
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--use-angle=d3d11']})
try {
  const page=await browser.newPage({viewport:{width:2560,height:1440}})
  page.on('pageerror',console.warn)
  const entry = `
    import * as T from 'three'
    import {createRoot} from 'react-dom/client'
    import {createElement as h} from 'react'
    import {Canvas} from '@react-three/fiber'
    import {Neighbourhood} from '/src/Neighbourhood.tsx'
    document.body.style.margin=0
    const m={seconds:0,flood:location.search?1:0,rain:0,overcast:0,flythrough:0,reduced:true}
    createRoot(document.getElementById('root')).render(h(Canvas,{
      style:{width:'100vw',height:'100vh'},shadows:'percentage',gl:{preserveDrawingBuffer:true,antialias:true},
      camera:{position:[0,36,100.01],fov:36,near:.1,far:300},
      onCreated:({camera,scene,gl})=>{
        camera.lookAt(0,0,100)
        // A separate visibility pass keeps the illustrated mask aligned with the original camera.
        window.waterMask=()=>{
          const background=new T.MeshBasicMaterial({color:0,fog:false,side:T.DoubleSide})
          const water=new T.MeshBasicMaterial({color:0xffffff,fog:false,side:T.DoubleSide})
          const restore=[]
          scene.traverse(mesh=>{
            if(!mesh.isMesh)return
            const {material,onBeforeRender}=mesh
            restore.push(()=>Object.assign(mesh,{material,onBeforeRender}))
            mesh.material=mesh.isReflector?water:background
            mesh.onBeforeRender=()=>{}
          })
          gl.render(scene,camera)
          const mask=gl.domElement.toDataURL().split(',')[1]
          restore.forEach(fn=>fn())
          background.dispose()
          water.dispose()
          return mask
        }
        setTimeout(()=>document.title='Ready',900)
      }
    },h(Neighbourhood,{motion:m,overhead:true})))
  `
  await vite.transformRequest('/src/main.tsx')
  const result=await vite.environments.client.pluginContainer.transform(entry,vite.config.root+'/src/main.tsx')
  await page.route('**/src/main.tsx', route=>route.fulfill({contentType:'application/javascript',body:result.code}))
  for (const mode of process.argv.includes('--mask')?['mask']:['reference','inundated','mask']){
    await page.goto(vite.resolvedUrls.local[0]+(mode==='reference'?'':'?flood=1'))
    await page.waitForFunction(()=>document.title==='Ready',null,{timeout:13000})
    if(mode==='mask'){
      const data=await page.evaluate(()=>window.waterMask())
      await writeFile('public/assets/town-mask.png', Buffer.from(data,'base64'))
      continue
    }
    const data=await page.locator('canvas').evaluate(el=>el.toDataURL('image/webp',.94).split(',')[1])
    await writeFile('public/assets/town-'+mode+'.webp', Buffer.from(data,'base64'))
  }
}finally{await browser.close();await vite.close()}
