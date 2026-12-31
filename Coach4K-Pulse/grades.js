import {acc} from './plan.js?v=250'

export function judgementWindows(od,rate,flags){
 const scale=(flags&2?1.4:1)/(flags&16?1.4:1)
 const max=(flags&(1<<29))?19.4-(od-5)*(od>5?1.1:.6):16
 return [max,64-3*od,97-3*od,127-3*od,151-3*od,188-3*od].map(ms=>Math.floor(ms*rate*scale))
}
export function severity(error,edges){
 let last=0
 for(let j=0;j<5;j++){
   const edge=edges[j]
   if(error<=edge)return j+Math.max(0,(error-last)/(edge-last+0.5))
   last=edge
 }
 return 5+Math.min(.99,(error-last)/Math.max(1,edges[5]-last))
}
export function holdCost(w,v2,head,tail,broken=false){
 const released=tail/(v2?1.5:1)
 if(!Number.isFinite(released)||released>w[3]||released< -w[4])return 5.98
 if(broken)return 4.98
 if(v2)return severity(Math.abs(released),w)
 const error=Math.max(head,(head+Math.abs(released))/2)
 return Math.min(4.98,severity(error,[w[0]*1.2,w[1]*1.1,w[2],w[3],w[4],w[5]]))
}
export function laneGrades(cols,touches,meta,rate,od,track,locked){
 const v2=!!(meta.flags&(1<<29)),w=judgementWindows(od,rate,meta.flags)
 const events=[],hist=[0,0,0,0,0,0]
 if(!cols.length||cols.length!==touches.length)return null
 for(let i=0;i<cols.length;i++){
   const keys=touches[i]
   let k=0
   const add=(cost,at,ms=null)=>{
     hist[5-Math.floor(cost)]++
     events.push(track?{i,cost,at,ms}:{i,cost})
   }
   for(let j=0;j<cols[i].length;j++){
     const note=cols[i][j],next=cols[i][j+1]
     while(k<keys.length&&keys[k].at<note.time-w[5])k++
     const at=keys[k]?.at
     const closer=next&&Math.abs(at-next.time)<=w[1]&&Math.abs(at-next.time)<Math.abs(at-note.time)
     const key=!closer&&at<=note.time+w[3]?keys[k++]:null
     const error=key?Math.abs(key.at-note.time):Infinity
     if((!note.end||v2)&&!(locked&&note.taken))add(severity(error,w),key?.at??note.time+w[3],key&&!note.end?(key.at-note.time)/rate:null)
     if(!note.end)continue
     const tailScale=v2?1.5:1
     let held=key,broken=!key
     while((held?.up??-Infinity)<note.end-w[4]*tailScale&&k<keys.length&&keys[k].at<=note.end+w[3]*tailScale&&
       !(next&&Math.abs(keys[k].at-next.time)<=w[1]&&Math.abs(keys[k].at-next.time)<Math.abs(keys[k].at-note.end))){
       held=keys[k++];broken=true
     }
     const release=held?held.up-note.end:Infinity
     const tail=holdCost(w,v2,error,release,broken)
     if(!(locked&&note.tailTaken))add(tail,tail>=5?note.end+w[3]*tailScale:held.up)
   }
 }
 const n=events.length,hits=locked?meta.hits.map((v,j)=>v-locked.reduce((s,h)=>s+h[j],0)):meta.hits
 if(!n||hits?.length!==6||!hits.every(x=>Number.isSafeInteger(x)&&x>=0)||hits.reduce((a,b)=>a+b,0)!==n)return null
 const errors=hist.reduce((s,x,j)=>s+Math.max(x-hits[j],0),0)
 // The confidence limit applies to the complete play, including locked judgements.
 const total=locked?meta.hits.reduce((a,b)=>a+b,0):n
 if(errors>Math.max(4,total*.08)&&!(locked&&(hits.includes(n)||events.every(e=>e.i===events[0].i))))return null
 const groups=locked?locked.map(h=>h.slice()):cols.map(()=>[0,0,0,0,0,0])
 const put=(e,grade)=>{
   groups[e.i][grade]++
   if(track)track.push({i:e.i,at:e.at,grade,ms:grade?e.ms:null})
 }
 if(errors){
   events.sort((a,b)=>a.cost-b.cost)
   let pos=0
   for(let j=5;j>=0;j--)for(let a=0;a<hits[j];a++)put(events[pos++],j)
 }else for(const e of events)put(e,5-Math.floor(e.cost))
 if(track)track.sort((a,b)=>a.at-b.at||a.i-b.i)
 return groups.map(h=>{
   const n=h.reduce((a,b)=>a+b,0)
   return {acc:n?acc(h,meta.flags):null,n,max:h[5],miss:h[0]}
 })
}
