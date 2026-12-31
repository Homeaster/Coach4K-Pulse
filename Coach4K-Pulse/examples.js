import {resultAcc,measuredKeys} from './accuracy.js'
import {perLane} from './keymode.js'

export function examplePlay(columns,window){
 const n=({keys:10,seconds:51})[window]||3400
 return perLane(columns,i=>{
   const lane=i%4
   const good=lane<2?0:lane===2?1:Math.max(2,Math.round(n*.11))
   const great=lane===0?0:Math.max(1,Math.round(n*.13))
   return {mean:[-4.25,2.5,-2.75,-4.5][lane],...resultAcc({hits:[0,0,0,good,great,n-good-great]})}
 })
}

export function exampleReview(columns){
 const r=exampleResult(columns)
 const k=perLane(columns,i=>[6,5,7,6][i%4])
 const lanes=r.byLane.map((l,i)=>({...l,mean:r.lanes[i].mean}))
 return {scene:2,review:true,reviewHits:r.hits,reviewFlags:0,reviewMean:r.mean,reviewAcc:r.acc,
   keyData:{k,kps:k.reduce((a,b)=>a+b,0),mask:1<<Math.min(1,columns-1),lanes}}
}

export function exampleResult(columns){
 const parts=perLane(columns,i=>[[1,1,5,18,101,442],[1,1,6,26,116,401],[1,0,4,17,87,463],[2,2,5,21,166,377]][i%4])
 const hits=parts[0].map((_,i)=>parts.reduce((s,h)=>s+h[i],0))
 const seconds=115
 const byLane=parts.map((h,i)=>{
   const keys=[572,551,578,577][i%4]
   return {...resultAcc({hits:h}),keys,kps:keys/seconds}
 })
 const lanes=byLane.map((l,i)=>({mean:[-4.1,-1.4,1.6,-5.3][i%4],n:l.n-l.miss,sd:[12.7,13.2,14.1,13.8][i%4]}))
 const n=lanes.reduce((s,l)=>s+l.n,0)
 const mean=lanes.reduce((s,l)=>s+l.mean*l.n,0)/n
 const sd=Math.sqrt(lanes.reduce((s,l)=>s+l.n*(l.sd*l.sd+(l.mean-mean)**2),0)/n)
 return {columns,title:'Afterglow',mode:'NM',tag:'Speed',mark:'δ',seconds,keys:measuredKeys(byLane,columns),score:976251,
   kps:Math.round(47*columns/4),previous:96.14,ett:28.76,dan:14.21,reliable:true,hits,acc:resultAcc({hits}).acc,n,mean,sd,lanes,byLane}
}
