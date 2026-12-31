import {acc} from './plan.js?v=250'
import {perLane} from './keymode.js'

const grades=['MISS','50','100','200','300','MAX']
function upper(a,t){
 let lo=0,hi=a.length
 while(lo<hi){
   const j=(lo+hi)>>>1
   if(a[j].at<=t)lo=j+1
   else hi=j
 }
 return lo
}
function mean(events,pos,n){
 let count=0,sum=0
 for(let i=upper(events,pos)-1;i>=0&&count<n;i--){
   const sample=events[i].ms
   if(!Number.isFinite(sample))continue
   count++;sum+=sample
 }
 return count?{mean:Math.round(100*sum/count)/100,samples:count}:null
}
export function playback(track){
 const {rate,columns,events,downs,flags}=track
 const split=perLane(columns,()=>[])
 const errors=[],perErrors=perLane(columns,()=>[])
 const totals=[0,0,0,0,0,0]
 for(const q of events){
   const a=split[q.i],h=a.length?a.at(-1).hits.slice():[0,0,0,0,0,0]
   h[q.grade]++;totals[q.grade]++
   a.push({...q,hits:h})
   if(Number.isFinite(q.ms)){errors.push(q);perErrors[q.i].push(q)}
 }
 function read(pos,range='song',n=4){
   const k=[],lanes=[],hits=[0,0,0,0,0,0]
   let mask=0
   for(let i=0;i<columns;i++){
     const keys=downs[i],held=upper(keys,pos)
     k.push(held-upper(keys,pos-rate*1000))
     if(held&&keys[held-1].up>pos)mask|=1<<i
     const a=split[i],end=upper(a,pos)
     const start=range==='keys'?Math.max(0,end-10):range==='seconds'?upper(a,pos-rate*10000):0
     const last=a[end-1],h=last?.hits.map((v,j)=>v-(a[start-1]?.hits[j]||0))
     if(last)for(let j=0;j<6;j++)hits[j]+=last.hits[j]
     lanes.push({mean:mean(perErrors[i],pos,n)?.mean??null,
       last:last&&pos-last.at<rate*175?grades[last.grade]:null,
       n:end-start,max:h?.[5]||0,miss:h?.[0]||0,acc:end>start?acc(h,flags):null})
   }
   return {review:true,reviewAcc:hits.some(Boolean)?acc(hits,flags):null,columns,hits,timing:mean(errors,pos,n),keyData:{mask,k,kps:k.reduce((a,b)=>a+b,0),lanes}}
 }
 return {read,totals,track}
}
export function sameViewing(first,second){
 return !!first&&!!second&&first.md===second.md&&first.flags===second.flags&&first.columns===second.columns&&
  (first.user||'').trim().toLowerCase()===(second.user||'').trim().toLowerCase()
}
export const isWatching=d=>d?.watching&&d.nativeMania&&d.scene===2
export function matchReview(r,d){
 return isWatching(d)&&d.user&&sameViewing(r,d)&&d.hits.every((n,i)=>n<=r.hits[i])&&d.pos>=-30000
}
export function judgementFrame(d,n=4){
 const recent=Array.isArray(d.errors)?d.errors.filter(Number.isFinite):[]
 const diff=recent.slice(-Math.min(64,Math.max(1,n)))
 const timing=diff.length?{mean:diff.reduce((a,b)=>a+b,0)/diff.length/(d.rate||1),samples:diff.length}:null
 const avg=recent.length?recent.reduce((a,b)=>a+b,0)/recent.length:null
 return {timing,review:true,reviewHits:d.hits,reviewFlags:d.flags,reviewAcc:d.total?acc(d.hits,d.flags):null,columns:d.columns,
   reviewMean:avg==null?null:avg/d.rate,reviewSd:avg==null?null:Math.sqrt(recent.reduce((s,x)=>s+(x-avg)**2,0)/recent.length)/d.rate}
}
