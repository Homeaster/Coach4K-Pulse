export const official='https://osu.ppy.sh'
export const validId=id=>Number.isSafeInteger(id)&&id>0&&id<=999999999
const positive=x=>Number.isInteger(x)&&x>0?x:0
const goodMode=b=>b?.mode==='mania'||b?.mode_int===3
export function setsFromApi(data){
 const normalized=Array.isArray(data?.sets)
 const list=Array.isArray(data)?data:normalized?data.sets:data?.beatmapsets
 if(!Array.isArray(list))throw Error('曲包清单格式无效。')
 const results=new Map()
 for(const item of list){
   const a=normalized?{
     id:item?.sid,title:item?.title,artist:item?.artist,status:item?.status,play_count:item?.count,
     beatmaps:Array.isArray(item?.keys)?item.keys.slice(0,10).map(cs=>({mode:'mania',cs})):[]
   }:item
   if(!validId(a?.id)||typeof a.title!=='string'||!a.title.trim()||!Array.isArray(a.beatmaps)||a.deleted_at||a.availability?.download_disabled)continue
   const maps=a.beatmaps.filter(b=>goodMode(b)&&!b.convert&&!b.lazer_only&&!b.deleted_at&&(!b.beatmapset_id||b.beatmapset_id===a.id)&&Number.isInteger(b.cs)&&b.cs<=10&&b.cs>=1&&
      (b.count_circles==null||b.count_circles+(b.count_sliders||0)>25))
   const keys=[...new Set(maps.map(b=>b.cs))].sort((a,b)=>a-b)
   if(!keys.length)continue
   const details=normalized?(Array.isArray(item.maps)?item.maps:[]):maps
   const mapped=new Map()
   for(const b of details){
    if(!validId(b?.id)||!keys.includes(b.cs)||b.convert||b.lazer_only||b.deleted_at||b.beatmapset_id&&b.beatmapset_id!==a.id)continue
    const notes=b.count_circles+b.count_sliders
    if(notes>=0&&notes<=25)continue
    mapped.set(b.id,{id:b.id,cs:b.cs,version:String(b.version||'').slice(0,96),total_length:positive(b.total_length),
     difficulty_rating:Number.isFinite(+b.difficulty_rating)?Math.max(0,+b.difficulty_rating):0,
     ln:notes?Math.round(b.count_sliders/notes*1000):Number.isInteger(b.ln)&&b.ln>=0&&b.ln<=1000?b.ln:-1})
   }
   const extra=mapped.size?{maps:[...mapped.values()]}:{}
   if(item.creator)extra.creator=String(item.creator).slice(0,48)
   results.set(a.id,{...extra,sid:a.id,title:a.title.slice(0,240),artist:String(a.artist||'').slice(0,160),keys,
    status:String(a.status||'').toLowerCase().slice(0,15),count:Number.isSafeInteger(a.play_count)&&a.play_count>=0?a.play_count:0})
 }
 if(!results.size)throw Error('请导入含 osu!mania 难度的曲包清单。')
 return [...results.values()]
}
export function packPage(id){
 return /^(?:LR?|SM)[1-9]\d{0,5}$/.test(id)?official+'/beatmaps/packs/'+id:official+'/beatmaps/packs?type=loved'
}
export function setPage(id){
 if(!validId(id))throw Error('谱集 ID 无效。')
 return official+'/beatmapsets/'+id
}
export function installed(t,k){
 const index=new Map()
 for(const row of t.libraries.get(k)?.values()||[]){
   if(!row.sid||row.sid<1)continue
   if(!index.has(row.sid))index.set(row.sid,[])
   index.get(row.sid).push(row)
 }
 const result=new Map()
 for(const [sid,rows] of index){
   const ids=new Set(rows.map(v=>v.bid).filter(validId))
   const local=ids.size+new Set(rows.filter(v=>!validId(v.bid)).map(v=>v.md||v.diff||v)).size
   result.set(sid,{local,ids,blocked:t.config.columns===k&&rows.every(v=>t.excluded.has(v.family))})
 }
 return result
}
export function checkSet(item,k,index){
 const entry=index.get(item.sid)
 const maps=(item.maps||[]).filter(b=>b.cs===k)
 if(entry?.downloaded)return {downloaded:true,local:entry.local||maps.length||1,blocked:false,partial:false,missing:0,available:maps.length}
 const known=entry?.ids
 const absent=known?.size?maps.filter(b=>!known.has(b.id)).length:entry?0:maps.length
 return {local:entry?.local||0,blocked:!!entry?.blocked,partial:!!entry&&absent>0,missing:absent,available:maps.length}
}
export function matchSets(t,sets,k,missing=false){
 const index=installed(t,k)
 const chosen=sets.filter(a=>a.keys.includes(k)).map(a=>({...a,...checkSet(a,k,index)}))
 return chosen.filter(a=>!missing||!a.blocked&&(!a.local||a.partial)).sort((a,b)=>b.count-a.count||a.sid-b.sid)
}
