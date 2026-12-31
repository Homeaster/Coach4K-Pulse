import {validId,packPage} from './packIndex.js'
import {selectPacks,needs} from './packShelf.js'
const tagPattern=/^SM[1-9]\d{0,5}$/
const validKey=k=>Number.isInteger(k)&&k>=1&&k<=10
const number=n=>Number.isFinite(n)&&n>=0?n:0
const count=n=>n.toLocaleString('en-US')
const label=(tag,k,n,total)=>tag+'　'+k+'K '+n+' / '+total
export function readGroups(data){
 if(!Array.isArray(data))throw Error('曲包目录读取失败。')
 const index=new Map()
 for(const batch of data){
   if(!Array.isArray(batch))continue
   const [tag,rows]=batch
   if(typeof tag!=='string'||!tagPattern.test(tag)||index.has(tag)||!Array.isArray(rows))continue
   const sets=new Map()
   for(const member of rows){
     if(!Array.isArray(member))continue
     const [sid,artist,title,keys,details,status,creator]=member
     if(!validId(sid)||sets.has(sid)||!title||!Array.isArray(keys)||!Array.isArray(details)||
       ![artist,title,creator].every(s=>typeof s==='string')||!keys.every(validKey))continue
     const items=new Map()
     let total=0
     for(const diff of details){
       if(!Array.isArray(diff))continue
       const [id,cs,version,rating,seconds,ln,plays]=diff
       if(!validId(id)||items.has(id)||!keys.includes(cs)||typeof version!=='string')continue
       items.set(id,{id,cs,version,difficulty_rating:number(rating)/100,total_length:number(seconds),ln:ln>=0&&ln<=1000?ln:-1})
       total+=number(plays)
     }
     if(!items.size)continue
     const maps=Array.from(items.values())
     sets.set(sid,{sid,title,artist,creator,status,keys:[...new Set(maps.map(m=>m.cs))],maps,count:total,official:true})
   }
   if(sets.size)index.set(tag,{tag,total:rows.length,sets:Array.from(sets.values()),url:packPage(tag)})
 }
 if(!index.size)throw Error('曲包目录读取失败。')
 return index
}
let loading
export function loadGroups(request=fetch){
 if(!loading){
   const url=new URL('./shelf/official.json',import.meta.url)
   loading=Promise.resolve().then(()=>request(url,{credentials:'same-origin',cache:'no-cache'})).then(async res=>{
    if(!res.ok)throw Error('曲包目录读取失败。')
    return readGroups(await res.json())
   }).catch(e=>{loading=null;throw e})
 }
 return loading
}
export function officialGroups({open,add,fail}){
 const el=id=>document.getElementById(id)
 const outer=el('packOfficial'),period=el('packSeason'),meta=el('packSeasonMeta'),link=el('packWhole'),show=el('packOpenSeason'),save=el('packAddSeason')
 let index,mode,local,loading=false,items=[],entry,forMode
 const picked=new Map()
 const update=()=>{
   if(!index||!mode)return
   if(mode!==forMode){
     forMode=mode
     const options=[]
     for(const item of index.values()){
        const n=item.sets.filter(a=>a.keys.includes(mode)).length
        if(n)options.push(new Option(label(item.tag,mode,n,item.total),item.tag))
     }
     period.replaceChildren(...options)
     const last=picked.get(mode)
     if(last&&options.some(o=>o.value===last))period.value=last
   }
   entry=index.get(period.value)
   items=entry?selectPacks(entry.sets,mode,local,{sort:'order'}):[]
   const left=items.filter(needs)
   meta.textContent=period.options.length+' 期可选　'+count(items.reduce((s,a)=>s+a.available,0))+' 个难度　缺 '+count(left.length)+' 个'
   period.disabled=show.disabled=!entry
   link.hidden=!entry
   if(entry)link.href=entry.url
   save.disabled=!left.length
 }
 async function initialize(){
   if(loading||index||!outer.open)return
   loading=true
   meta.textContent='正在读取曲包'
   try{index=await loadGroups();update()}
   catch(e){meta.textContent='曲包目录读取失败。';fail(e)}
   finally{loading=false}
 }
 outer.ontoggle=()=>{initialize();if(el('packKind').value==='numbered')el('packLink').hidden=outer.open}
 period.onchange=()=>{picked.set(mode,period.value);update();if(entry)open(entry)}
 show.onclick=()=>{if(entry)open(entry)}
 save.onclick=()=>add(items)
 return (k,installed,selected)=>{
   local=installed;mode=k
   if(selected&&index?.has(selected)&&index.get(selected).sets.some(a=>a.keys.includes(mode))){
      picked.set(mode,selected)
      if(mode===forMode&&selected!==period.value)period.value=selected
   }
   if(outer.open){initialize();update()}
   return index?.get(selected)
 }
}
