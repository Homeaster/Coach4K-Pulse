import {parseSearch,matchesSearch} from './libraryQuery.js'
import {fits,playedFamilies} from './plan.js?v=250'
const field=s=>typeof s==='string'&&s.length<=512
export function validFavorites(list){
 return Array.isArray(list)&&list.every(a=>a&&typeof a.md==='string'&&/^[a-f0-9]{32}$/.test(a.md)&&
  field(a.title)&&field(a.diff)&&Number.isSafeInteger(a.bid)&&Number.isFinite(a.at))&&new Set(list.map(a=>a.md)).size===list.length
}
export async function toggleFavorite(t,md){
 const {saveNotes}=await import('./notebook.js')
 let added=false
 await saveNotes(t,({favorites=[]})=>{
   if(favorites.some(f=>f.md===md))return {favorites:favorites.filter(f=>f.md!==md)}
   const a=t.catalog.get(md)
   if(!a)throw Error('请先收录该谱面。')
   added=true
   return {favorites:[{md,title:a.title.slice(0,512),diff:a.diff.slice(0,512),bid:a.bid||0,at:Date.now()},...favorites]}
 })
 return added
}
export function favoriteRows(t,q=''){
 const terms=parseSearch(q)
 const found=new Map(),played=playedFamilies(t.s)
 const fav=t.notebook?.favorites||[]
 const want=new Set(fav.map(x=>x.md))
 for(const a of t.choices){
   if(!want.has(a.md))continue
   if(!found.has(a.md))found.set(a.md,[])
   found.get(a.md).push(a)
 }
 const stage=t.config.stages[t.progress.phase]
 return fav.flatMap(f=>{
   const a=t.catalog.get(f.md),v=a||f
   if(!matchesSearch(v,terms))return []
   const rows=found.get(f.md)||[]
   const ready=rows.filter(r=>fits(r,stage,t.config))
   const why=!a?'曲库中缺失':t.excluded.has(a.family)?'已拉黑':!rows.length?'收录范围外或待评级':
     !ready.length?'超出阶段范围':!t.config.repeat&&played.has(a.family)?'本次已打过':''
   return [{...v,why,versions:why?[]:ready,at:f.at}]
 })
}
