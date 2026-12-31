import {setsFromApi,setPage} from './packIndex.js'
import {sayoPage,needs} from './packShelf.js'
import {csv} from './storage.js?v=250'
const item=x=>({sid:x.sid,title:x.title,artist:x.artist,creator:x.creator||'',status:x.status,keys:x.keys,count:x.count,
 ...(!x.collection&&x.maps?.length?{maps:x.maps}:{})})
export function planFiles(rows){
 const entries=[...new Map(rows.filter(needs).map(row=>[row.sid,item(row)])).values()]
 return {
  json:()=>new Blob([JSON.stringify({format:'Pulse-pack-list',sets:entries})],{type:'application/json;charset=UTF-8'}),
  csv:()=>csv([['Set ID','Artist','Title','Mapper','Keys','osu!','Sayobot'],...entries.map(a=>[a.sid,a.artist,a.title,a.creator,a.keys.join('/'),setPage(a.sid),sayoPage(a.sid)])]),
  links:()=>entries.map(a=>sayoPage(a.sid)).join('\n')
 }
}
export const packKey=(profile,k)=>'packBasket:1:'+profile.replace(/@(?:[1-9]|10)K$/,'')+':'+k
export function validBasket(list,k){
 if(!Array.isArray(list)||list.length>50000)return false
 if(!list.length)return true
 try{
   const rows=setsFromApi({sets:list})
   return list.length===rows.length&&rows.every(row=>row.keys.includes(k))
 }catch{return false}
}
export function batchControl(t,onChange,onError){
 let view,writes=Promise.resolve()
 const save=()=>{
    const current=view,revision=++current.revision
    t.writingPacks=writes=writes.then(()=>{
       if(revision!==current.revision||current.offline)return
       return t.cache.put('local',current.key,Array.from(current.queue.values()))
    }).catch(onError)
 }
 return {
   select(profile,k){
     const key=packKey(profile,k)
     if(view?.key===key)return
     const current=view={key,revision:0,ready:false,removed:new Set(),queue:new Map()}
     t.writingPacks=writes=writes.then(async()=>{
       let value
       try{
         value=await t.cache.get('local',key)
         const legacy='packBasket:1:'+profile+':'+k
         if(!value&&key!==legacy){
            value=await t.cache.get('local',legacy)
            if(value?.length&&validBasket(value,k))await t.cache.put('local',key,value)
         }
       }
       catch(e){current.offline=true;onError(e);return}
       if(!value?.length||current.reset)return
       const rows=setsFromApi({sets:value}).filter(r=>r.keys.includes(k))
       const saved=rows.filter(r=>!current.removed.has(r.sid)).map(r=>[r.sid,item(r)])
       current.queue=new Map([...saved,...current.queue])
       if(current===view)onChange()
     }).catch(onError).finally(()=>{current.ready=true;current.removed.clear()})
   },
   rows(index){return Array.from(view.queue.values(),x=>index?.get(x.sid)||x)},
   has:id=>view.queue.has(id),
   add(rows){
      const old=view.queue.size
      for(const x of rows)if(needs(x))view.queue.set(x.sid,item(x))
      if(view.queue.size!==old)save()
      return view.queue.size-old
   },
   remove(ids){
      let changed=false
      for(const id of ids){
         if(!view.ready)view.removed.add(id)
         if(view.queue.delete(id))changed=true
      }
      if(changed||!view.ready&&ids.length)save()
   },
   clear(){view.reset=true;view.queue.clear();save()}
 }
}
