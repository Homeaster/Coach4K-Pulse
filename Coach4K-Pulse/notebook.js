import {patternsFor} from './patterns.js'
import {validFavorites} from './favorites.js'
import {validCycle,validDrill,drillFor} from './coach.js'
import {gradeScale,enabledFocus} from './plan.js?v=250'
import {validCourse} from './course.js'
import {skills} from './insights.js'
export function weakOptions(cols){
 return [...skills.map(tag=>({id:tag,name:tag})),...patternsFor(cols).map(p=>({id:'detail/'+p.id,name:p.name}))]
}
export function validNotebook(x,k){
 if(!x||typeof x!=='object'||Array.isArray(x))return false
 if(['showAdvice','showDrills'].some(key=>x[key]!==undefined&&typeof x[key]!=='boolean'))return false
 if(x.showDrills===false&&x.drill)return false
 if(x.cycle!==undefined&&!validCycle(x.cycle,t=>gradeScale(k,t==='LN').steps))return false
 if(x.drill!==undefined&&!validDrill(x.drill))return false
 if(x.favorites!==undefined&&!validFavorites(x.favorites))return false
 if(x.courses!==undefined&&(!Array.isArray(x.courses)||!x.courses.every(validCourse)||new Set(x.courses.map(c=>c.md)).size!==x.courses.length))return false
 const allowed=new Set(weakOptions(k).map(p=>p.id))
 if(x.weak!==undefined&&(!Array.isArray(x.weak)||x.weak.length>allowed.size||new Set(x.weak.map(v=>v?.id)).size!==x.weak.length||
   !x.weak.every(v=>allowed.has(v?.id)&&typeof v.note==='string'&&v.note.length<=180&&Number.isFinite(v.at)&&typeof v.done==='boolean')))return false
 return true
}
export const drillsEnabled=b=>b?.showDrills===true||b?.showDrills===undefined&&!!b?.drill
export function availableKeys(hot,book){
 const keys={...hot}
 if(!drillsEnabled(book))delete keys.drill
 return keys
}
export function requestedDrill(t,r){
 if(!r||t.excluded?.has(r.family)||!t.catalog.has(r.md))return null
 const d=drillFor(r,t)
 if(!d)return null
 if(!enabledFocus(t.config,d.tag))return null
 const source=t.s.plays.includes(r)?t.s:Object.values(t.days).find(day=>day.plays.some(p=>p.at===r.at&&p.md===r.md))
 if(!source)return null
 const end=day=>day.plays.reduce((n,p)=>Math.max(n,p.at||0),0)
 const after=source===t.s?end(t.s):Object.values(t.days).reduce((n,day)=>day.date<source.date?n:Math.max(n,end(day)),0)
 return drillFor(r,t,after,source.date)
}
export function saveNotes(t,patch){
 const id=t.identity,k=t.config.columns
 const pending=(t.writingNotes||Promise.resolve()).catch(()=>{}).then(async()=>{
   if(id!==t.identity)throw Error('训练档案已切换，请重试。')
   const before=t.notebook||{},next={...before,...patch(before)}
   if(!validNotebook(next,k))throw Error('请检查记录内容。')
   await t.cache.put('local','notebook:'+id,next)
   if(t.identity===id)t.notebook=next
 })
 t.writingNotes=pending
 return pending
}
export function suggestions(stats){
 return stats.flatMap(s=>{
   const candidates=['dan','ett'].filter(k=>Number.isFinite(s.scores?.[k]?.change))
   if(!candidates.length&&s.level.count>=3&&s.matched.groups>=2&&Number.isFinite(s.matched.change))candidates.push(null)
   const changes=candidates.map(key=>{
     const diff=key?s.scores[key].change:s.matched.change
     return {key,diff,severity:-diff/(key==='dan'?.2:.5)}
   }).sort((a,b)=>b.severity-a.severity)
   return changes[0]?.severity>=1-1e-9?[{...s,...changes[0]}]:[]
 }).sort((a,b)=>b.severity-a.severity)
}
