import {historyRows,profiles,splitRange,validAcc,median} from './insights.js'
import {courseSummary,savedCourses} from './course.js'
import {kinds,lnPercent} from './plan.js?v=250'
export const intentions={normal:'按计划',push:'冲极限',accuracy:'练准度',stamina:'Stamina',dan:'冲段位',relax:'轻松打歌',discover:'探索曲库'}
const hints={push:'优先稳定键型',accuracy:'优先稳定发挥',stamina:'优先长曲',dan:'优先失分键型',relax:'优先简单短曲',discover:'优先未练曲目'}
const limits={push:2,accuracy:-2,stamina:0,dan:1,relax:-3,discover:0}
const available=(c,k)=>k==='LN'?lnPercent(c)>0:lnPercent(c)<100&&c.weights[k]>0
export function intention(t,type,md,selectedFlags){
 if(!Object.hasOwn(intentions,type)||type==='normal')return null
 const c=t.config,date=t.s.date
 const all=historyRows(t.days,date,c.columns)
 const {now,prior}=splitRange(all,date,14)
 const stats=profiles(now,prior)
 const gain={},bias={},priority=new Set()
 let label=''
 const focus=(tag,n)=>{if(kinds.includes(tag)&&available(c,tag)){gain[tag]=Math.max(n,gain[tag]||1);priority.add(tag)}}
 for(const s of stats){
   const k=s.tag
   if(!kinds.includes(k)||!available(c,k))continue
   const latest=s.rows.filter(validAcc).slice(-10)
   const typical=median(latest.map(r=>r.acc))
   const dan=s.scores.dan?.change,ett=s.scores.ett?.change
   const delta=dan!=null?dan/.2:ett!=null?ett/.5:s.matched.change
   const trend=delta>=1?1:delta<=-1?-1:0
   const stable=latest.length>=3&&typical>=c.highAcc&&trend>=0
   const weak=trend<0||latest.length>=3&&typical<c.lowAcc
   gain[k]=1
   bias[k]=Math.max(-4,Math.min(3,limits[type]+(stable?1:weak?-1:0)))
   if(type==='push'&&(stable||trend>0))focus(k,1.6)
   if(type==='accuracy'&&latest.length>=3&&typical<c.highAcc)focus(k,1.5)
 }
 if(type==='dan'){
   const list=savedCourses(t),course=md?list.find(v=>v.md===md):list[0]
   if(course){
     md=course.md
     const flags=selectedFlags??all.findLast(r=>r.md===md&&validAcc(r))?.flags??0
     const {parts,weak}=courseSummary(course,all,flags)
     for(const p of parts)focus(p.tag,weak&&p.loss!=null?1+3*p.loss/weak.loss:1.5)
     label=weak?.tag||''
   }else return null
 }
 return {type,gain,bias,md:type==='dan'?md:null,...(type==='dan'&&Number.isInteger(selectedFlags)?{flags:selectedFlags}:{}),priority:[...priority].sort((a,b)=>gain[b]-gain[a]),label}
}
export function goalControl(t,dirty,form){
 const el=id=>document.getElementById(id)
 const picker=el('goalChoice'),courses=el('goalCourse'),summary=el('planIntent'),preview=el('goalPreview')
 let scope,stamp='',draft=null,book,catalog,plan,previous
 picker.replaceChildren(...Object.entries(intentions).map(([id,v])=>new Option(v,id)))
 const now=()=>Object.hasOwn(intentions,t.s?.intent?.type)?t.s.intent:null
 const scopeKey=()=>t.identity+'/'+t.s?.date
 const value=g=>(g?.type||'normal')+'/'+(g?.type==='dan'?g.md||'':'')
 const show=()=>{
   const selected=picker.value
   courses.hidden=selected!=='dan'||!courses.options.length
   const c=form()||t.config
   if(!c||!t.s)return
   const g=selected==='normal'?null:intention({config:c,catalog:t.catalog,notebook:t.notebook,s:t.s,days:t.days,choices:t.choices},selected,courses.value,(!draft?now()?.flags:undefined))
   const lead=g?.priority?.slice(0,2).join(' / ')
   preview.textContent=lead||hints[selected]||''
   preview.hidden=!preview.textContent

 }
 const sync=(reset=false)=>{
   const active=now(),next=scopeKey()
   if(reset||scope!==next){scope=next;draft=null;stamp=''}
   if(book!==t.notebook||catalog!==t.catalog||!stamp){
     book=t.notebook;catalog=t.catalog
     const list=savedCourses(t)
     courses.replaceChildren(...list.map(c=>new Option(c.title,c.md)))
     const option=picker.querySelector('option[value="dan"]')
     option.hidden=option.disabled=!list.length
     if(!list.length&&draft?.type==='dan')draft=null
     stamp=''
   }
   const token=value(active)+'/'+(t.s?.plays?.length||0)+'/'+(t.scan?.revision||0)
   if(stamp===token&&plan===t.config&&previous===active)return
   stamp=token;plan=t.config;previous=active
   const g=draft||active
   picker.value=g?.type||'normal'
   if(g?.md&&[...courses.options].some(o=>o.value===g.md))courses.value=g.md
   summary.hidden=!active?.type
   summary.textContent=intentions[active?.type]||''
   show()
 }
 picker.onchange=courses.onchange=()=>{
   draft={type:picker.value,md:picker.value==='dan'?courses.value||null:null}
   if(value(draft)===value(now()))draft=null
   show();dirty()
 }
 return {sync,preview:show,read:()=>scope===scopeKey()?draft:null}
}
