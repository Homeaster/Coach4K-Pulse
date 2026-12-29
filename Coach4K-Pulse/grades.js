import {acc} from './plan.js?v=240'

const four=make=>Array.from({length:4},make)
function weights(od,rate,flags){
 const scale=(flags&2?1.4:1)/(flags&16?1.4:1)
 const max=(flags&(1<<29))?19.4-(od-5)*(od>5?1.1:.6):16
 return [max,64-3*od,97-3*od,127-3*od,151-3*od,188-3*od].map(ms=>Math.floor(ms*rate*scale))
}
function severity(error,edges){
 let last=0
 for(let j=0;j<5;j++){
   const edge=edges[j]
   if(error<=edge)return j+Math.max(0,(error-last)/(edge-last+0.5))
   last=edge
 }
 return 5+Math.min(.99,(error-last)/Math.max(1,edges[5]-last))
}
export function laneGrades(cols,touches,meta,rate,od){
 const v2=!!(meta.flags&(1<<29)),w=weights(od,rate,meta.flags)
 const events=[],hist=[0,0,0,0,0,0]
 const ln=[1.2,1.1,1,1,1,1].map((factor,j)=>factor*w[j])
 for(let i=0;i<4;i++){
   const keys=touches[i]
   let k=0
   const add=cost=>{hist[5-Math.floor(cost)]++;events.push({i,cost})}
   for(const note of cols[i]){
     while(k<keys.length&&keys[k].at<note.time-w[5])k++
     const key=keys[k]?.at<=note.time+w[3]?keys[k++]:null
     const error=key?Math.abs(key.at-note.time):Infinity
     if(!note.end||v2)add(severity(error,w))
     if(!note.end)continue
     const tailScale=v2?1.5:1
     let held=key,broken=!key
     while((held?.up??-Infinity)<note.end-w[4]*tailScale&&k<keys.length&&keys[k].at<=note.end+w[3]*tailScale){
       held=keys[k++];broken=true
     }
     const release=held?(held.up-note.end)/tailScale:Infinity
     if(!held||release>w[3]||release< -w[4])add(5.98)
     else if(broken)add(4.98)
     else if(v2)add(severity(Math.abs(release),w))
     else add(severity(Math.max(error,(error+Math.abs(release))/2),ln))
   }
 }
 const n=events.length,hits=meta.hits
 if(!n||hits?.length!==6||!hits.every(x=>Number.isSafeInteger(x)&&x>=0)||hits.reduce((a,b)=>a+b,0)!==n)return null
 const errors=hist.reduce((s,x,j)=>s+Math.max(x-hits[j],0),0)
 if(errors>Math.max(4,n*.08))return null
 const groups=four(()=>[0,0,0,0,0,0])
 if(errors){
   events.sort((a,b)=>a.cost-b.cost)
   let pos=0
   for(let j=5;j>=0;j--)for(let a=0;a<hits[j];a++)groups[events[pos++].i][j]++
 }else for(const e of events)groups[e.i][5-Math.floor(e.cost)]++
 return groups.map(h=>{
   const n=h.reduce((a,b)=>a+b,0)
   return {acc:n?acc(h,meta.flags):null,n,max:h[5]}
 })
}
