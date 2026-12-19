import assert from 'node:assert/strict'
import {residentPath} from '../src/BridgePaths.ts'
import {elevation} from '../src/Town.ts'

let closest=Infinity, clearance=Infinity, latest=0
// Simulate different presenter hold lengths over nearly ten minutes.
for(let sample=0;sample<600;sample++){
  const walkStart=sample*.997
  const path=(i,t)=>residentPath(i,{seconds:walkStart+Math.max(t,0),walkStart,stormTime:t},elevation)
  for(let i=0;i<8;i++){
    assert.deepEqual(path(i,-1),path(i,0))
  }
  for(let frame=0;frame<=210;frame++){
    const t=frame/25
    const people=Array.from({length:8},(_,i)=>path(i,t))
    const water=-.395+.46*(1-Math.cos(Math.PI*Math.max(0,t-4.6)/3.8))
    people.forEach(({x,y,z,arrived},i)=>{
      clearance=Math.min(clearance,y-water)
      if(arrived<1) latest=Math.max(t,latest)
      for(let j=0;j<i;j++)closest=Math.min(closest,Math.hypot(x-people[j].x,z-people[j].z))
      if(frame===210)assert.ok(x>-3.5 && x<.5 && z>.45 && z<1.83 && arrived===1)
    })
  }
}
console.log({closest,clearance,latest})
assert.ok(closest>.27 && clearance>.1 && latest<8)
