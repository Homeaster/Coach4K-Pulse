import {points} from './review.js?v=250'
import {scoreTier,gradeScale} from './plan.js?v=250'
const mid=xs=>{
 if(!xs.length)return null
 const a=xs.slice().sort((a,b)=>a-b),n=a.length>>1
 return a.length%2?a[n]:(a[n]+a[n-1])/2
}
export const scoreNames={dan:'段位分',ett:'Etterna'}
export const availableScores=cols=>cols===4?['dan','ett']:cols===6||cols===7?['ett']:[]
export function scoreOf(r,key){
 if(r.complete===false||!availableScores(r.columns??4).includes(key))return null
 const value=key==='dan'?points(r):r.ett
 return Number.isFinite(value)&&value>0?value:null
}
export function primaryScore(cols,rows){
 return availableScores(cols).find(k=>rows.some(r=>scoreOf(r,k)!=null))
}
export function strongestCharts(rows,key){
 const result=new Map()
 for(const r of rows){
   const value=scoreOf(r,key)
   if(value==null||!r.md)continue
   const prior=result.get(r.md)
   if(!prior||prior.value<value)result.set(r.md,{value,r})
 }
 return [...result.values()].sort((a,b)=>b.value-a.value)
}
export function performancePair(now,prior,key){
 const a=strongestCharts(now,key),b=strongestCharts(prior,key)
 const count=Math.min(5,a.length,b.length)
 const nowScore=mid(a.slice(0,count>=3?count:5).map(x=>x.value))
 const oldScore=mid(b.slice(0,count>=3?count:5).map(x=>x.value))
 return {now:nowScore,before:oldScore,count,change:count>=3?nowScore-oldScore:null,peak:a[0],previous:b[0],n:a.length}
}
export function recordsBySkill(now,older,key){
 const result=[]
 for(const tag of new Set(now.map(r=>r.tag))){
   const pair=performancePair(now.filter(r=>r.tag===tag),older.filter(r=>r.tag===tag),key)
   if(!pair.peak||!pair.previous)continue
   const diff=pair.peak.value-pair.previous.value
   if(diff>=.005)result.push({tag,r:pair.peak.r,old:pair.previous.value,value:pair.peak.value,diff})
 }
 return result.sort((a,b)=>b.diff-a.diff)
}
export function scoreTracks(rows,cols,prior=[]){
 const tracks=[]
 for(const score of availableScores(cols))for(const family of ['RC','LN']){
   const match=r=>(r.columns??4)===cols&&(r.tag==='LN')===(family==='LN')
   const sample=rows.filter(match),pair=performancePair(sample,prior.filter(match),score)
   if(!pair.n)continue
   const key=family==='RC'?score:score+'LN',title=family+' '+scoreNames[score]
   const day=items=>performancePair(items.filter(match),[],score).now
   tracks.push({score,family,key,title,match,day,pair})
 }
 return tracks
}
export function trackDefault(tracks){
 const sufficient=tracks.filter(x=>x.pair.n>=3)
 const pool=sufficient.length?sufficient:tracks
 const families=pool.filter(x=>x.score===pool[0]?.score)
 return families.reduce((a,b)=>a?.pair.n>=b.pair.n?a:b,null)
}
export function scoreLevel(value,tag){
 if(!Number.isFinite(value))return null
 const scale=gradeScale(4,tag==='LN'),label=scoreTier(value,tag)
 const p=scale.steps.findIndex(step=>scale.label(step)===label)
 if(p>=0)return p
 if(value>20.99)return scale.steps.length-1
 return null
}
export function scoreRows(rows,prior,cols){
 return Object.fromEntries(availableScores(cols).map(k=>[k,performancePair(rows,prior,k)]))
}
export function dailyScores(today,before,cols){
 const out=[]
 for(const tag of new Set(today.map(x=>x.tag))){
   const rows=today.filter(x=>x.tag===tag),prior=before.filter(x=>x.tag===tag)
   const options=availableScores(cols).map(key=>{
     const a=strongestCharts(rows,key),b=strongestCharts(prior,key)
     const value=mid(a.map(x=>x.value)),baseline=b.length>=3?mid(b.map(x=>x.value)):null
     const diff=value!=null&&baseline!=null?value-baseline:null
     const mad=baseline==null?null:mid(b.map(x=>Math.abs(x.value-baseline)))
     const relative=diff==null?null:diff/Math.max(key==='dan'?.2:.5,mad)
     return {tag,key,n:a.length,reference:b.length,value,baseline,diff,relative}
   })
   const best=options.find(x=>x.relative!=null)||options.find(x=>x.value!=null)
   if(best)out.push(best)
 }
 const good=out.filter(x=>x.relative!=null),samples=good.reduce((n,x)=>n+x.n,0)
 const score=mid(good.flatMap(x=>Array(Math.min(3,x.n)).fill(x.relative)))
 return {out,samples,label:samples<3?null:score>=.5?'高于平时':score<=-.5?'低于平时':'接近平时'}
}
