import {features,parseNotes} from './chart.js?v=250'
import {acc,judgementCount} from './plan.js?v=250'
import {median,skills,validAcc} from './insights.js'
const sum=a=>a.reduce((s,v)=>s+v,0)
const validHits=a=>Array.isArray(a)&&a.length===6&&a.every(n=>Number.isSafeInteger(n)&&n>=0)
const zero=()=>Array(6).fill(0)
const reform=/^Dan\s*~\s*REFORM\s*~\s*(?:(?:1st|2nd) Pack(?: v2)?|FINAL)$/i
const lnV2=/^4K LN Dan Courses v2\s*-\s*(?:Level [123]|Extra Level|FINAL)\s*-?$/i
const reformSets=new Set([1079991,1079998,1156299,887733,1593104,1593096,1521010])
const lnV2Sets=new Set([891143,891152,891157,891164,1116467])
const courseCache=new WeakMap()
export function courseFamily(a){
 if(!a||(a.columns??4)!==4||!a.title)return ''
 const title=a.title.trim(),diff=a.diff||''
 if(!/\bmarathon\b/i.test(diff)||/\bfish\b/i.test(diff))return ''
 if(reform.test(title)&&(reformSets.has(a.sid)||!(a.sid>0)))return 'REFORM'
 if(lnV2.test(title)&&(lnV2Sets.has(a.sid)||!(a.sid>0)))return 'LN v2'
 return ''
}
export function localCourses(t){
 if(t.config.columns!==4||!t.catalog)return []
 let list=courseCache.get(t.catalog)
 if(!list||list.size!==t.catalog.size){
   const rows=[]
   for(const a of t.catalog.values())if(courseFamily(a))rows.push(a)
   rows.sort((a,b)=>a.title.localeCompare(b.title,'en',{numeric:true})||a.diff.localeCompare(b.diff,'en',{numeric:true}))
   list={size:t.catalog.size,rows};courseCache.set(t.catalog,list)
 }
 return list.rows
}
export function savedCourses(t){
 return (t.notebook?.courses||[]).filter(c=>courseFamily(t.catalog?.get(c.md)))
}
export function validCourse(c){
 return c&&typeof c.md==='string'&&/^[a-f0-9]{32}$/.test(c.md)&&typeof c.title==='string'&&c.title.length<=300&&Number.isFinite(c.goal)&&c.goal>0&&c.goal<=100&&
   Array.isArray(c.parts)&&c.parts.length>=2&&c.parts.length<=12&&c.parts.every(p=>p&&Number.isSafeInteger(p.count)&&p.count>0&&Number.isInteger(p.holds)&&p.holds>=0&&p.holds<=p.count&&
   Number.isFinite(p.start)&&skills.includes(p.tag)&&typeof p.name==='string'&&p.name.length<=90)
}
export function splitCourse(raw,k,num=0,classify=features){
 const {columns,notes}=parseNotes(raw)
 if(columns!==k)throw Error('请先切换到这张谱面的键数。')
 notes.sort((a,b)=>a[0]-b[0])
 const spaces=[]
 let last=-Infinity
 for(let i=0;i<notes.length;i++){
   const [t,,end]=notes[i]
   if(i>0&&t-last>=500)spaces.push({i,gap:t-last})
   last=Math.max(last,t,end)
 }
 const cuts=[0,notes.length],min=Math.max(4,Math.min(40,Math.floor(notes.length/35)))
 for(const {i,gap} of spaces.sort((a,b)=>b.gap-a.gap)){
   if(cuts.length>=(num||12)+1||!num&&gap<4000)break
   if(cuts.every(j=>Math.abs(i-j)>=min))cuts.push(i)
 }
 if(cuts.length<3||num&&cuts.length!==num+1)throw Error('分曲间隔不足，请调整曲数或更换谱面。')
 cuts.sort((a,b)=>a-b)
 return cuts.slice(1).map((to,i)=>{
  const section=notes.slice(cuts[i],to),count=section.length,holds=section.filter(n=>n[2]>0).length
  let tag=columns===1?'Jack':'Stream',sustain=false
  if(holds/count>=.3)tag='LN'
  else if(new Set(section.map(n=>n[0])).size>=3){
    const f=classify(section,1,k);tag=f.style||tag;sustain=f.sustain
  }
  return {start:section[0][0],count,holds,tag,sustain,name:''}
 })
}
export const weights=(course,flags)=>course.parts.map(p=>judgementCount(p,flags))
export function recordCheckpoint(m,d,course){
 if(!m.cp){
  let total=0
  m.cp={targets:new Set(course?weights(course,d.flags).map(n=>total+=n):[]),last:null,saved:new Map()}
 }
 const state=m.cp,p=state.last
 if(d.total===p?.total||!d.total)return
 if(p&&d.total>p.total&&d.pos-p.pos>=1700&&!state.saved.has(p.total)){
   state.saved.set(p.total,{hits:p.hits,gap:d.pos-p.pos})
   if(state.saved.size>24){
     let smallest
     for(const [n,item] of state.saved)if(!smallest||item.gap<smallest.gap)smallest={n,gap:item.gap}
     state.saved.delete(smallest.n)
   }
 }
 if(state.targets.has(d.total))state.saved.set(d.total,{hits:d.hits,gap:Infinity})
 state.last={total:d.total,pos:d.pos,hits:d.hits}
}
export function checkpoints(m,total){
 if(!m?.cp)return []
 return [...m.cp.saved.values()].map(x=>x.hits).filter(h=>sum(h)<total)
}
export function mergeCheckpoints(row,extra){
 if(!Array.isArray(extra)||!extra.length||!validHits(row.hits))return false
 const total=sum(row.hits),marks=new Map()
 function add(h){
   if(!validHits(h)||h.some((x,i)=>x>row.hits[i]))return
   const n=sum(h)
   if(n<=0||n>=total||marks.has(n)||marks.size>=48)return
   for(const [at,previous] of marks){
     if(h.some((x,i)=>at<n?previous[i]>x:previous[i]<x))return
   }
   marks.set(n,h.slice())
 }
 if(Array.isArray(row.splits))row.splits.forEach(add)
 const count=marks.size
 extra.slice(0,48).forEach(add)
 if(marks.size===count)return false
 row.splits=[...marks.entries()].sort((a,b)=>a[0]-b[0]).map(pair=>pair[1])
 return true
}
export function courseResults(c,r){
 const w=weights(c,r.flags),total=sum(w),marks=new Map([[0,zero()]])
 for(const h of [...(Array.isArray(r.splits)?r.splits:[]),r.hits])if(validHits(h)&&sum(h)>0&&sum(h)<=total)marks.set(sum(h),h)
 let n=0
 return w.map((weight,i)=>{
   const start=marks.get(n)
   n+=weight
   const end=marks.get(n),diff=end&&start&&end.map((h,j)=>h-start[j])
   const value=validHits(diff)?acc(diff,r.flags):null
   const cumulative=end?acc(end,r.flags):null
   return {...c.parts[i],weight,value,cumulative,need:required(total,c.goal,n,cumulative)}
 })
}
export function required(total,goal,n,cumulative){
 return n<total&&cumulative!=null?Math.max(0,(goal*total-cumulative*n)/(total-n)):null
}
export function solveCourse(w,values,goal){
 const total=sum(w)
 let n=0,before=0
 return w.map((weight,i)=>{
   n+=weight
   const v=values[i],ok=Number.isFinite(v)&&v>=0&&v<=100
   const current=ok?v*n:null
   const value=current!=null&&before!=null?(current-before)/weight:null
   const epsilon=.005*(2*n-weight)/weight+1e-8
   const invalid=value!=null&&(value>100+epsilon||value< -epsilon)
   before=invalid?null:current
   return {value:value==null||invalid?null:Math.min(100,Math.max(0,value)),invalid,need:!ok||invalid?null:required(total,goal,n,v)}
 })
}
export function courseSummary(c,all,flags){
 const w=weights(c,flags),count=sum(w)
 const attempts=all.filter(r=>r.md===c.md&&(r.flags??0)===flags&&validAcc(r)&&validHits(r.hits)&&sum(r.hits)===count).reverse()
 const history=attempts.slice(0,10).map(r=>courseResults(c,r))
 const parts=c.parts.map((p,i)=>{
   const scores=history.map(z=>z[i].value).filter(Number.isFinite)
   const value=median(scores),loss=value==null?null:w[i]*(100-value)/count
   return {...p,value,loss,samples:scores.length}
 })
 const weak=parts.filter(p=>p.loss>0).sort((a,b)=>b.loss-a.loss)[0]
 const prediction=parts.every(p=>p.samples>=3)?100-parts.reduce((a,p)=>a+p.loss,0):null
 const passed=attempts.filter(r=>acc(r.hits,r.flags)>=c.goal).length
 return {attempts,parts,weak,prediction,passed}
}
