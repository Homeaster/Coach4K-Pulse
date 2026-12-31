import {gradeScale} from './plan.js?v=250'
import {rankPoint,rankLabel,skills} from './insights.js'
import {hasKind} from './kind.js'
import {scoreOf} from './progressScores.js'

import {accText} from './accuracy.js'
export const dayMetrics={level:'谱面难度',dan:'段位分',ett:'Etterna',acc:'ACC',gold:'彩率',bias:'偏移'}
const bounded=new Set(['acc','gold'])
const separate=new Set(['level','dan','ett'])
const finite=Number.isFinite
const groupTag=r=>r.tag==='LN'?'LN':'RC'
const pct=v=>finite(v)&&v>=0&&v<=100?v:null
const asTime=v=>{
 const parts=String(v||'').match(/^(\d\d?):([0-5]\d)(?::([0-5]\d))?/)
 return parts?(+parts[1]*60+Number(parts[2]))*60+Number(parts[3]||0):NaN
}
function position(r){
 const pos=rankPoint(r)
 if(pos!=null)return pos
 const ln=r.tag==='LN',mark=ln?r.lnMark:r.mark
 if(!mark)return null
 const {steps,label}=gradeScale(r.columns??4,ln)
 const i=steps.findIndex(n=>label(n)===mark)
 return i>=0?i:null
}
export function prepareDay(rows){
 const byDate=rows.every(r=>finite(r.at)&&r.at>0),byClock=!byDate&&rows.every(r=>finite(asTime(r.time)))
 const list=rows.map((r,index)=>{
   const hits=r.hits,count=Array.isArray(hits)&&hits.length===6&&hits.every(n=>Number.isSafeInteger(n)&&n>=0)?hits.reduce((s,n)=>s+n,0):0
   return {r,index,tag:skills.includes(r.tag)?r.tag:'Other',scale:groupTag(r),order:byDate?r.at:byClock?asTime(r.time):-index,
      level:position(r),acc:pct(r.acc),gold:count?100*hits[5]/count:null,bias:finite(r.mean)&&r.n>0?r.mean:null,
      dan:scoreOf(r,'dan'),ett:scoreOf(r,'ett')}
 }).reverse().sort((a,b)=>a.order-b.order)
 return list.map((row,i)=>({...row,num:i+1}))
}
export function dayGroups(rows,metric='level',size=1,filter=''){
 const playable=filter?rows.filter(a=>filter==='Other'?a.tag==='Other':hasKind(a.r,filter)):rows
 const separateRanks=separate.has(metric)
 const groupSize=Math.max(1,Math.floor(Number(size)||1)),joined=groupSize>1
 const slots=Math.ceil(playable.length/groupSize)
 const scales=separateRanks?['RC','LN']:['all']
 const tracks=[]
 for(const scale of scales){
   const lines=new Map(),points=[]
   for(let i=0;i<playable.length;i+=groupSize){
     const members=playable.slice(i,i+groupSize).filter(a=>!separateRanks||a.scale===scale)
     if(!members.length)continue
     const tag=filter||(joined?'All':members[0].tag)
     const valid=members.filter(a=>finite(a[metric]))
     const value=valid.length?valid.reduce((sum,a)=>sum+a[metric],0)/valid.length:null
     const p={tag,slot:i/groupSize,scale,members,value,count:valid.length,partial:members.some(a=>a.r.complete===false)}
     points.push(p)
     if(!lines.has(tag))lines.set(tag,[])
     lines.get(tag).push(p)
   }
   if(points.length)tracks.push({scale,points,lines})
 }
 return {tracks,slots,joined,playable,groupSize}
}
export function dayScale(track,metric,columns){
 const values=track.points.map(p=>p.value).filter(finite)
 if(!values.length)return {ticks:[],y:()=>50}
 const rank=metric==='level',bias=metric==='bias'
 let high=Math.max(...values),low=Math.min(...values)
 if(bias){low=Math.min(low,0);high=Math.max(high,0)}
 if(rank){high=Math.ceil(high);low=Math.floor(low)}
 const distance=high-low
 const step=rank?Math.max(1,Math.ceil(distance/4)):
   [.25,.5,1,1.5,2,2.5,3,4,5,7.5,10,12.5,15,20,25,30,40,50,100].find(v=>v*4>=distance&&Math.floor(low/v)*v+4*v>=high)||Math.ceil(distance/3)
 const gap=step*4
 low=rank?Math.floor((low+high-gap)/2):Math.floor((low+high-gap)/2/step+.5)*step
 if(low+gap<high)low+=step
 else if(low>Math.min(...values))low-=step
 high=low+gap
 const bound=rank?gradeScale(columns,track.scale==='LN').steps.length-1:bounded.has(metric)?100:Infinity
 if(!bias&&low<0){low=0;high=gap}
 if(high>bound){high=bound;low=Math.max(0,high-gap)}
 const ticks=Array.from({length:5},(_,i)=>low+(high-low)*i/4)
 const y=v=>finite(v)?100-(v-low)*100/(high-low):50
 return {ticks,y,low,high}
}
export function dayValue(v,metric,columns,scale,axis=false){
 if(!finite(v))return '—'
 if(metric==='level')return rankLabel(columns,scale,v)
 if(metric==='bias')return (v>.0049?'+':'')+(Math.abs(v)<.005?0:v).toFixed(2)+(axis?'':' ms')
 return bounded.has(metric)?accText(v):v.toFixed(2)
}
export function dayPath(points,smooth){
 let d='',last=null
 for(const p of points){
   if(p.value==null){last=null;continue}
   if(!last)d+='M'+p.x+' '+p.y
   else if(smooth){
     const mid=(last.x+p.x)/2
     d+='C'+mid+' '+last.y+' '+mid+' '+p.y+' '+p.x+' '+p.y
   }else d+='L'+p.x+' '+p.y
   last=p
 }
 return d
}
