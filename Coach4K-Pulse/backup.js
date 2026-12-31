import {exportPictures,importPictures} from './artwork.js'
import {openFile,download} from './storage.js?v=250'
import {safe,signature} from './chart.js?v=250'
import {day,savedPlan,validate} from './plan.js?v=250'
import {keyModes,profileId,validColumns} from './keymode.js'

import {packKey,validBasket} from './packBatch.js'
import {validNotebook} from './notebook.js'
const legacy='Coach4K.Pulse.2',fmt='Coach4K.Pulse.multi.1'
import {validJudgements} from './accuracy.js'
function check(ok){if(!ok)throw Error('这份备份不完整或版本不兼容，原数据保留。')}
const hash=async raw=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw))),v=>v.toString(16).padStart(2,'0')).join('')
const isId=x=>typeof x==='string'&&/^[a-f0-9]{32}$/.test(x)
const speed=x=>['NM','DT','HT'].includes(x)
const text=x=>typeof x==='string'
const ids=xs=>Array.isArray(xs)&&xs.every(isId)
const array=(a,test)=>Array.isArray(a)&&a.every(test)
const validSong=a=>isId(a.md)&&validColumns(a.columns??4)&&Number.isSafeInteger(a.bid)&&[a.title,a.artist,a.diff].every(text)
const ownerKey=user=>signature(user.trim().toLowerCase())
const blockList=list=>array(list,a=>validSong(a)&&text(a.family)&&ids(a.members))

const safeItems=a=>array(a,v=>typeof v==='string'&&/^[a-f0-9]{32}:(NM|DT|HT)$/.test(v))
function validResume(s){
 if(!s.carried)return !s.resumeRestore
 const c=s.carried,r=s.resumeRestore
 return /^\d{4}-\d\d-\d\d$/.test(c.date)&&c.date<s.date&&array(c.seen,text)&&c.seen.length<=10000&&
  array(c.totals,v=>v&&Number.isInteger(v.id)&&['局','分钟','键'].includes(v.unit)&&Number.isFinite(v.keys)&&v.keys>=0&&Number.isFinite(v.count)&&v.count>=0)&&
  (c.extraDone==null||Number.isSafeInteger(c.extraDone)&&c.extraDone>=0&&c.extraDone<=s.extraGoal)&&
  r&&(r.extraGoal==null||Number.isSafeInteger(r.extraGoal)&&r.extraGoal>=0)&&(r.startedAt==null||Number.isSafeInteger(r.startedAt)&&r.startedAt>=0)&&
  safeItems(r.queue)&&array(r.skip,text)&&array(r.done,Number.isInteger)&&text(r.current)&&[r.free,r.active,r.paused].every(x=>typeof x==='boolean')
}
const multipart='Coach4K.Pulse.multi.2'
const chunkLimit=128*1024*1024,fileLimit=2*1024*1024*1024
const protectedJson=raw=>JSON.parse(raw,(key,value)=>{
 check(!['__proto__','constructor','prototype'].includes(key))
 return value
})
async function fileFor(data){
 const {catalog:{rows,...catalog},grades,days,...settings}=data
 if(rows.length+grades.length<=32000&&days.length<=500){
   const raw=JSON.stringify(data)
   const body=new Blob([raw])
   if(body.size<256*1024*1024-256)return new Blob([JSON.stringify({fmt,sum:await hash(raw)})+'\n',body],{type:'application/octet-stream'})
 }
 const blocks=[],index=[]
 let total=0
 const append=async(name,part)=>{
   const raw=JSON.stringify(part),b=new Blob([raw])
   total+=b.size
   if(b.size>chunkLimit||total>fileLimit)throw Error('备份过大，请先导出成绩。')
   blocks.push(b)
   index.push([name,b.size,await hash(raw)])
 }
 await append('settings',{...settings,catalog})
 for(const [name,items,batch] of [['rows',rows,1024],['grades',grades,1024],['days',days,12]]){
   for(let i=0;i<items.length;i+=batch)await append(name,items.slice(i,i+batch))
 }
 const list=JSON.stringify(index)
 const header=JSON.stringify({fmt:multipart,sum:await hash(list),bytes:list.length})+'\n'
 if(header.length+list.length+total>fileLimit||list.length>1048576)throw Error('备份过大，请先导出成绩。')
 return new Blob([header,list,...blocks],{type:'application/octet-stream'})
}
async function unpack(f){
 check(f.size>90&&f.size<=fileLimit)
 const head=await f.slice(0,160).text(),i=head.indexOf('\n')
 check(i>0&&i<160&&/^[\x20-\x7e]+$/.test(head.slice(0,i)))
 const h=protectedJson(head.slice(0,i))
 if(h.fmt!==multipart){
   check((h.fmt===fmt||h.fmt===legacy)&&f.size<256*1024*1024)
   const raw=await f.slice(i+1).text()
   check(h.sum===await hash(raw))
   return [h,protectedJson(raw)]
 }
 check(Number.isSafeInteger(h.bytes)&&h.bytes>0&&h.bytes<=1048576)
 let start=i+1+h.bytes
 const raw=await f.slice(i+1,start).text()
 check(h.sum===await hash(raw))
 const index=protectedJson(raw)
 check(Array.isArray(index)&&index.length>=2&&index[0][0]==='settings')
 const arrays={rows:[],grades:[],days:[]}
 let options
 for(const [key,len,sum] of index){
   check(Number.isSafeInteger(len)&&len>0&&len<=chunkLimit&&start+len<=f.size)
   const chunk=await f.slice(start,start+len).text()
   check(sum===await hash(chunk))
   const part=protectedJson(chunk)
   if(key==='settings'){
     check(!options&&part.catalog)
     options=part
   }else{
     check(Object.hasOwn(arrays,key)&&Array.isArray(part)&&part.length<=1024)
     arrays[key].push(...part)
   }
   start+=len
 }
 check(start===f.size)
 return [h,{...options,catalog:{...options.catalog,rows:arrays.rows},grades:arrays.grades,days:arrays.days}]
}
export async function backup(t){
 if(!t.ready)throw Error('请先连接曲库。')
 if(t.playing||t.scan.running)throw Error('请等当前操作结束。')
 if(t.switching||t.repairing)throw Error('请等当前操作结束。')
 await t.flush?.()
 const catalog=await t.cache.get('local','catalog'),player=ownerKey(t.user)
 const owners=new Set(keyModes.map(n=>profileId(player,n)))
 const blacklists={},notebooks={},baskets={}
 await Promise.all([t.writingNotes,t.writingPacks])
 for(const k of keyModes){
   const list=await t.cache.get('local',packKey(player,k))
   if(list?.length&&validBasket(list,k))baskets[k]=list
 }
 for(const owner of owners){
   const rows=owner===t.identity?[...t.blacklist.values()]:await t.cache.get('local','blocked:'+owner)
   if(rows?.length)blacklists[owner]=rows
   const note=await t.cache.get('local','notebook:'+owner)
   if(note)notebooks[owner]=note
 }
 const profiles=Object.fromEntries(Object.entries(t.profiles).map(([k,p])=>[k,{...p,config:{...p.config,player:t.config.player}}]))
 const data={
   catalog,config:t.config,included:[...t.included],profiles,blacklists,notebooks,baskets,omitted:[...t.omitted],
   grades:[...t.ranks.values()].filter(a=>t.libraries.get(a.columns??4)?.has(a.md)),
   days:t.allDays.filter(s=>owners.has(s.owner)).map(d=>({...d,active:false,paused:false,startedAt:0}))
 }
 data.artwork=await exportPictures(data)
 download(await fileFor(data),'Coach4K-'+day()+'.pulse')
 return {grades:data.grades.length,days:data.days.length}
}
export async function readBackup(file){
 const f=file||await openFile('.pulse')
 let h,d
 try{[h,d]=await unpack(f)}catch{check(false)}
 check(text(d?.catalog?.owner)&&d.catalog.rows?.length&&array(d.catalog.rows,a=>validSong(a)&&safe(a.folder)&&safe(a.file)&&/\.osu$/i.test(a.file)&&text(a.audio)&&Number.isFinite(a.count)&&Number.isInteger(a.status)&&a.stars&&Object.values(a.stars).every(Number.isFinite)))
 const c=d.config=savedPlan(d.config)
 check(text(c.player)&&ids(d.included)&&Array.isArray(c.stages)&&c.stages.length>0&&c.stages.every(t=>['局','键','分钟'].includes(t.unit)&&Number.isFinite(t.amount)&&t.amount>0&&[t.low,t.high,t.lnLow,t.lnHigh,t.short,t.long].every(Number.isFinite))&&array(c.mods,speed)&&array(c.status,Number.isInteger)&&['all','only','except'].includes(c.scope))
 validate(c)
 const player=ownerKey(c.player||d.catalog.owner)
 const owners=new Map(keyModes.map(k=>[profileId(player,k),k]))
 const owner=profileId(player,c.columns)
 if(h.fmt===legacy){
   check(c.columns===4&&blockList(d.blacklist))
   d.profiles={};d.blacklists={[owner]:d.blacklist}
 }
 check(d.profiles&&d.blacklists)
 d.baskets??={}
 check(typeof d.baskets==='object'&&!Array.isArray(d.baskets)&&Object.entries(d.baskets).every(([k,v])=>validColumns(+k)&&String(+k)===k&&validBasket(v,+k)))
 d.notebooks??={}
 check(Object.entries(d.notebooks).every(([key,value])=>owners.has(key)&&validNotebook(value,owners.get(key))))
 for(const [k,v] of Object.entries(d.profiles)){
   check(validColumns(+k)&&String(+k)===k&&+k!==c.columns&&v.config?.columns===+k&&ids(v.included))
   validate(v.config=savedPlan(v.config))
 }
 const modes=new Map(d.catalog.rows.map(a=>[a.md,a.columns??4]))
 check([...modes.values()].includes(c.columns))
 check(Object.entries(d.blacklists).every(([key,list])=>owners.has(key)&&blockList(list)))
 check(array(d.grades,a=>isId(a.md)&&(a.columns??4)===modes.get(a.md)&&speed(a.mode)&&text(a.mark)&&text(a.style)&&Number.isFinite(a.ln)&&Number.isFinite(a.sec)))
 check(array(d.omitted,a=>isId(a[0])&&['short','stale'].includes(a[1])))
 check(array(d.days,s=>validResume(s)&&owners.has(s.owner)&&/^\d{4}-\d\d-\d\d$/.test(s.date)&&array(s.queue,x=>typeof x==='string'&&/^[0-9a-f]{32}:(NM|DT|HT)$/.test(x))&&array(s.done,Number.isInteger)&&array(s.skip,text)&&array(s.plays,r=>(r.columns??4)===owners.get(s.owner)&&isId(r.md)&&validJudgements(r.hits)&&Number.isFinite(r.at)&&text(r.title)&&text(r.diff))))
 await importPictures(d)
 return {...d,owner}
}
const playId=r=>r.md+':'+r.at+':'+(r.flags||0)
function mergedDay(from,local){
 const restored={...from,active:false,paused:false,startedAt:0}
 if(!local?.plays?.length)return restored
 const plays=new Map(from.plays.map(r=>[playId(r),r]))
 for(const row of local.plays){
   const key=playId(row)
   plays.set(key,{...plays.get(key),...row})
 }
 restored.plays=[...plays.values()].sort((a,b)=>a.at-b.at)
 return restored
}
function ensureIdle(t){
 if(t.playing||t.repairing||t.switching||t.scan?.running||t.dbWorker||t.patternIndex?.busy||t.scores?.size||t.frame?.settling||t.pendingDb&&t.ready)throw Error('请等当前操作结束。')
 if(t.storageError||t.writes?.dirty)throw Error('训练记录保存后再试。')
}
export async function restore(t,data,{merge=false}={}){
 const db=t.cache.db
 if(!merge&&(t.ready||await t.cache.get('local','catalog')||t.allDays.length))throw Error('当前已有训练数据，请在设置中选择「从备份还原」。')
 ensureIdle(t)
 await Promise.all([t.writingNotes,t.writingPacks,t.flush?.(),importPictures(data,true)])
 ensureIdle(t)
 const owner=ownerKey(data.config.player||data.catalog.owner)
 const profiles={...data.profiles}
 if(merge&&owner===ownerKey(t.user)){
   for(const [k,v] of Object.entries(t.options().profiles))if(+k!==data.config.columns)profiles[k]??=v
   if(t.config.columns!==data.config.columns)profiles[t.config.columns]??={config:t.config,included:[...t.included]}
 }
 const snapshot=new Map(data.days.map(d=>[d.owner+':'+d.date,d]))
 check(snapshot.size===data.days.length)
 return new Promise((resolve,reject)=>{
   const tx=db.transaction(['local','grades','days'],'readwrite')
   tx.oncomplete=resolve
   tx.onabort=()=>reject(Error('还原失败，原数据已保留。'))
   const local=tx.objectStore('local')
   try{
     if(merge)local.put(data.catalog,'catalog')
     else local.add(data.catalog,'catalog')
     local.put({config:data.config,included:data.included,profiles},'options')
     for(const k of keyModes){
       const id=profileId(owner,k)
       local.put(data.blacklists[id]||[],'blocked:'+id)
       local.put(data.notebooks?.[id]||{},'notebook:'+id)
       local.put(data.baskets?.[k]||[],packKey(owner,k))
     }
     local.put(data.omitted,'omitted')
     local.delete('requestedRegrade')
     local.put('done','walkthrough-1')
     const grades=tx.objectStore('grades'),days=tx.objectStore('days')
     for(const a of data.grades)grades.put(a,a.md+':'+a.mode)
     for(const [id,s] of snapshot){
       if(!merge)days.add(mergedDay(s),id)
       else days.get(id).onsuccess=e=>days.put(mergedDay(s,e.target.result),id)
     }
   }catch{try{tx.abort()}catch{ /* The transaction is already aborting. */ }}
 })
}
