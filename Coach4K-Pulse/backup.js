import {openFile,download} from './storage.js?v=240'
import {safe,signature} from './chart.js?v=240'
import {day,savedPlan,validate} from './plan.js?v=240'

const fmt='Coach4K.Pulse.2'
function check(ok){if(!ok)throw Error('这份备份不完整或版本不兼容，原数据保留。')}
const hash=async raw=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw))),v=>v.toString(16).padStart(2,'0')).join('')
const isId=x=>typeof x==='string'&&/^[a-f0-9]{32}$/.test(x)
const speed=x=>['NM','DT','HT'].includes(x)
const text=x=>typeof x==='string'
const ids=xs=>Array.isArray(xs)&&xs.every(isId)
const array=(a,test)=>Array.isArray(a)&&a.every(test)
const validSong=a=>isId(a.md)&&Number.isSafeInteger(a.bid)&&[a.title,a.artist,a.diff].every(text)

export async function backup(t){
 if(!t.ready)throw Error('请先连接曲库。')
 if(t.playing||t.scan.running)throw Error('请等当前操作结束。')
 const data={
   catalog:await t.cache.get('local','catalog'),
   config:t.config,included:[...t.included],
   blacklist:[...t.blacklist.values()],omitted:[...t.omitted],
   grades:[...t.ranks.values()].filter(a=>t.catalog.has(a.md)),
   days:Object.values(t.days).map(d=>({...d,owner:t.identity,active:false,paused:false,startedAt:0}))
 }
 const raw=JSON.stringify(data),sum=await hash(raw)
 download(new Blob([JSON.stringify({fmt,sum})+'\n',raw],{type:'application/octet-stream'}),'Coach4K-'+day()+'.pulse')
 return {grades:data.grades.length,days:data.days.length}
}
export async function readBackup(){
 const f=await openFile('.pulse')
 check(f.size>90&&f.size<256*1024*1024)
 const all=await f.text(),i=all.indexOf('\n')
 check(i>0&&i<160)
 const h=JSON.parse(all.slice(0,i)),raw=all.slice(i+1)
 check(h.fmt===fmt&&h.sum===await hash(raw))
 const d=JSON.parse(raw,(key,value)=>{
   check(!['__proto__','constructor','prototype'].includes(key))
   return value
 })
 check(text(d.catalog?.owner)&&d.catalog.rows?.length&&array(d.catalog.rows,a=>validSong(a)&&safe(a.folder)&&safe(a.file)&&/\.osu$/i.test(a.file)&&text(a.audio)&&Number.isFinite(a.count)&&Number.isInteger(a.status)&&a.stars&&Object.values(a.stars).every(Number.isFinite)))
 const c=d.config=savedPlan(d.config)
 check(text(c.player)&&ids(d.included)&&Array.isArray(c.stages)&&c.stages.length>0&&c.stages.every(t=>['局','键','分钟'].includes(t.unit)&&Number.isFinite(t.amount)&&t.amount>0&&[t.low,t.high,t.lnLow,t.lnHigh,t.short,t.long].every(Number.isFinite))&&array(c.mods,speed)&&array(c.status,Number.isInteger)&&['all','only','except'].includes(c.scope))
 validate(c)
 check(array(d.grades,a=>isId(a.md)&&speed(a.mode)&&text(a.mark)&&text(a.style)&&Number.isFinite(a.ln)&&Number.isFinite(a.sec)))
 check(array(d.omitted,a=>isId(a[0])&&['short','stale'].includes(a[1])))
 check(array(d.blacklist,a=>validSong(a)&&text(a.family)&&ids(a.members)))
 const owner=signature((c.player||d.catalog.owner).trim().toLowerCase())
 check(array(d.days,s=>s.owner===owner&&/^\d{4}-\d\d-\d\d$/.test(s.date)&&array(s.queue,x=>typeof x==='string'&&/^[0-9a-f]{32}:(NM|DT|HT)$/.test(x))&&array(s.done,Number.isInteger)&&array(s.skip,text)&&array(s.plays,r=>isId(r.md)&&array(r.hits,Number.isFinite)&&r.hits.length===6&&Number.isFinite(r.at)&&text(r.title)&&text(r.diff))))
 return {...d,owner}
}
export async function restore(t,data){
 const db=t.cache.db
 if(t.ready||await t.cache.get('local','catalog')||t.allDays.length)throw Error('当前浏览器已有训练数据，已保留。请在空白配置中恢复备份。')
 return new Promise((resolve,reject)=>{
   const tx=db.transaction(['local','grades','days'],'readwrite')
   tx.oncomplete=resolve
   tx.onabort=()=>reject(Error('没有完成导入，原数据保留。'))
   const local=tx.objectStore('local')
   try{
     local.add(data.catalog,'catalog')
     local.put({config:data.config,included:data.included},'options')
     local.put(data.blacklist,'blocked:'+data.owner)
     local.put(data.omitted,'omitted')
     local.put('done','walkthrough-1')
     const grades=tx.objectStore('grades'),days=tx.objectStore('days')
     for(const a of data.grades)grades.put(a,a.md+':'+a.mode)
     for(const s of data.days)days.add({...s,active:false,paused:false,startedAt:0},data.owner+':'+s.date)
   }catch{tx.abort()}
 })
}
