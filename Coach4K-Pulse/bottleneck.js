import {acc,validJudgements} from './accuracy.js'

const sum=h=>h.reduce((a,b)=>a+b,0)
const empty=()=>[0,0,0,0,0,0]
const second=(pos,rate)=>Math.max(0,Math.floor(pos/(1000*rate)))

function push(bins,key,delta){
 const h=bins.get(key)||empty()
 for(let i=0;i<6;i++)h[i]+=delta[i]
 bins.set(key,h)
}

// Keep game time in the original chart's clock. A window always spans 12 seconds of play.
const lostPart=(gaps,start,end)=>gaps?.some(([a,b])=>b>start&&a<end)
export function observeWindow(m,d){
 if(!Number.isFinite(d.pos)||d.rate<=0||!Number.isFinite(d.rate)||!validJudgements(d.hits))return
 const s=m.windows??={bins:new Map(),rate:d.rate}
 const before=s.last
 s.last={hits:d.hits.slice(),pos:d.pos}
 if(!before)return
 if(s.rate!==d.rate||d.pos<before.pos-150){
   s.rate=d.rate;s.bins.clear();s.gaps=[]
   return
 }
 const diff=d.hits.map((n,i)=>n-before.hits[i])
 if(d.pos-before.pos>1200*d.rate||diff.some(x=>x<0)||sum(diff)>100){
   const from=Math.min(before.pos,d.pos),to=Math.max(before.pos,d.pos,from+1)
   const last=s.gaps?.at(-1)
   if(last&&last[1]>=from){last[0]=Math.min(from,last[0]);last[1]=Math.max(last[1],to)}
   else (s.gaps??=[]).push([from,to])
   return
 }
 if(!sum(diff)||s.bins.size>=14400)return
 push(s.bins,second(d.pos,d.rate),diff)
}

export function hardestWindow(bins,rate,flags,source='live',gaps){
 if(!(bins instanceof Map)||!Number.isFinite(rate)||!(rate>0&&rate<5))return
 const times=[...bins.keys()].sort((a,b)=>a-b)
 if(times.length<4)return
 const h=empty(),total=empty()
 for(const n of times)for(let k=0;k<6;k++)total[k]+=bins.get(n)[k]
 const whole=acc(total,flags)
 if(whole==null)return
 let best,weight=0,j=0
 for(let i=0;i<times.length;i++){
   const start=times[i]
   while(j<times.length&&times[j]<start+12){
     const part=bins.get(times[j++])
     for(let k=0;k<6;k++)h[k]+=part[k]
   }
   const count=sum(h),value=acc(h,flags),loss=h[0]+h[1]+h[2]+h[3]
   if(count>=12&&j-i>=4&&value!=null&&(h[0]||loss>=2)){
     const score=(Math.max(0,whole-value)+.22*(100-value))*Math.sqrt(count/(count+30))+h[0]*.5
     if(score>weight&&(h[0]>0||whole-value>=.8||value<94)&&!lostPart(gaps,Math.round(start*1000*rate),Math.round((start+12)*1000*rate))){
       weight=score
       best={start:Math.round(start*1000*rate),end:Math.round((start+12)*1000*rate),count,miss:h[0],acc:+value.toFixed(2),source}
     }
   }
   for(let k=0;k<6;k++)h[k]-=bins.get(start)[k]
 }
 return best
}

function replayBins(events,rate){
 const bins=new Map()
 for(const a of events){
   if(!Number.isFinite(a.at)||a.at<0||!Number.isInteger(a.grade)||a.grade<0||a.grade>5)continue
   const key=second(a.at,rate),h=bins.get(key)||empty()
   h[a.grade]++
   bins.set(key,h)
 }
 return bins
}
export function replayWindow(events,rate,flags){
 return hardestWindow(replayBins(events,rate),rate,flags,'replay')
}

// A repeat always uses the original clock interval, even if another passage is now harder.
export function sameWindow(data,rate,flags,w,source='live'){
 if(!isWindow(w)||!Number.isFinite(rate)||rate<=0||!data)return
 const replay=source==='replay'
 const bins=replay?replayBins(data,rate):data.bins
 if(!(bins instanceof Map)||!replay&&(data.rate!==rate||lostPart(data.gaps,w.start,w.end)))return
 const first=Math.round(w.start/(1000*rate)),end=Math.round(w.end/(1000*rate)),h=empty()
 if(end-first!==12)return
 for(let t=first;t<end;t++){
   const p=bins.get(t)
   if(p)for(let i=0;i<6;i++)h[i]+=p[i]
 }
 const count=sum(h),value=acc(h,flags)
 if(value==null||count<12)return
 return {start:w.start,end:w.end,count,miss:h[0],acc:+value.toFixed(2),source}
}

export function describeWindow(w,notes,rate,columns,split,features){
 if(!w||!isWindow(w))return
 const rows=notes.filter(n=>n[0]>=w.start&&n[0]<w.end)
 if(rows.length<6||rows.at(-1)[0]-rows[0][0]<1000*rate)return w
 const data=features(rows,rate,columns)
 const tag=data.ln*100>=(split??20)&&data.ln>0?'LN':data.style
 return {...w,tag,density:+(rows.length*rate*1000/(w.end-w.start)).toFixed(2)}
}

export function isWindow(w){
 return w&&Number.isSafeInteger(w.start)&&w.start>=0&&Number.isSafeInteger(w.end)&&w.end-w.start>=2000&&w.end-w.start<=60000&&
   Number.isFinite(w.acc)&&w.acc>=0&&w.acc<=100&&Number.isSafeInteger(w.count)&&w.count>=12&&Number.isSafeInteger(w.miss)&&w.miss>=0&&w.miss<=w.count
}
