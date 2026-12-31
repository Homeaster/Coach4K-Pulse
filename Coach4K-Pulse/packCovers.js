import {coverBatches,hostedCovers,missingArt} from './coverIds.js'
import {validId} from './packIndex.js'

const source='https://raw.githubusercontent.com/Homeaster/Coach4K-Pulse/covers/v1/'
const cacheName='CoachPulse-pack-art-v1'
const batches=coverBatches.map(([hash,ids])=>({ids,hash,url:source+hash+'.bin'}))
const groupFor=new Map(batches.flatMap(batch=>batch.ids.map(id=>[id,batch])))
const groups=new WeakMap(),watching=new Map(),pending=new Set(),current=new Map()
const recovery=new Set(),fallback=new Set(),retry=new Map(),memory=new Map(),urgent=new Set()
let enabled=false,prepared=false,disk,epoch=0,wake,failures=0,restUntil=0
const coverUrl=id=>'https://assets.ppy.sh/beatmaps/'+id+'/covers/card.jpg'
const storageKey='pulseShelfCovers'
const savedChoice=()=>{try{return localStorage.getItem(storageKey)!=='0'}catch{return true}}
const viewing=id=>!!watching.get(id)?.size
const needed=task=>typeof task==='number'?viewing(task):task.ids.some(viewing)
const cachedLimit=6

function remember(batch,images){
 memory.delete(batch)
 memory.set(batch,images)
 if(disk&&memory.size>cachedLimit)memory.delete(memory.keys().next().value)
}
async function unpack(batch,bytes){
 if(bytes.byteLength>4*1024*1024)throw Error()
 const digest=await crypto.subtle.digest('SHA-256',bytes)
 if(Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('')!==batch.hash)throw Error()
 const view=new DataView(bytes),images=new Map()
 let p=0
 for(const id of batch.ids){
   const n=view.getUint32(p,true)
   p+=4
   if(!n||p+n>bytes.byteLength)throw Error()
   images.set(id,new Blob([new Uint8Array(bytes,p,n)],{type:missingArt.has(id)?'image/svg+xml':'image/jpeg'}))
   p+=n
 }
 if(p!==bytes.byteLength)throw Error()
 return images
}
async function loadBatch(batch,signal){
 if(memory.has(batch))return memory.get(batch)
 if(disk){
   try{
     const saved=await disk.match(batch.url)
     if(saved)return await unpack(batch,await saved.arrayBuffer())
   }catch{await disk.delete(batch.url).catch(()=>{})}
 }
 signal.throwIfAborted()
 const tx=new AbortController(),stop=()=>tx.abort()
 signal.addEventListener('abort',stop,{once:true})
 const timer=setTimeout(stop,5000)
 try{
   const r=await fetch(batch.url,{signal:tx.signal,credentials:'omit',referrerPolicy:'no-referrer',priority:needed(batch)?'high':'low'})
   if(!r.ok||Number(r.headers.get('content-length'))>4194304)throw Error()
   const bytes=await r.arrayBuffer()
   const images=await unpack(batch,bytes)
   tx.signal.throwIfAborted()
   clearTimeout(timer)
   if(disk)try{await disk.put(batch.url,new Response(bytes))}catch{disk=null}
   return images
 }finally{
   clearTimeout(timer)
   signal.removeEventListener('abort',stop)
 }
}
function picture(url,signal,priority){
 return new Promise((ok,bad)=>{
   const img=new Image()
   img.referrerPolicy='no-referrer'
   img.decoding='async'
   img.fetchPriority=priority?'high':'low'
   const end=valid=>{
     clearTimeout(timer)
     signal.removeEventListener('abort',abort)
     img.onload=img.onerror=null
     if(valid)ok(img)
     else{img.removeAttribute('src');bad(Error())}
   }
   const abort=()=>end(false)
   const timer=setTimeout(abort,5000)
   img.onerror=abort
   img.onload=()=>end(img.naturalWidth>0&&img.naturalHeight>0)
   if(signal.aborted)return abort()
   signal.addEventListener('abort',abort,{once:true})
   img.src=url
 })
}
function display(slot,img){
 if(!slot.isConnected||slot.querySelector('canvas'))return
 const canvas=document.createElement('canvas')
 const scale=Math.min(1,320/img.naturalWidth,160/img.naturalHeight)
 canvas.width=Math.max(1,Math.round(img.naturalWidth*scale))
 canvas.height=Math.max(1,Math.round(img.naturalHeight*scale))
 canvas.setAttribute('aria-hidden','true')
 const ctx=canvas.getContext('2d')
 if(!ctx){slot.classList.add('noCanvas');return}
 ctx.drawImage(img,0,0,canvas.width,canvas.height)
 slot.prepend(canvas)
 slot.classList.add('covered')
}
function paint(id,img){
 for(const slot of watching.get(id)||[])display(slot,img)
}
async function fromFile(id,blob,signal){
 if(!viewing(id)||signal.aborted)return
 const url=URL.createObjectURL(blob)
 try{const img=await picture(url,signal,true);if(!signal.aborted)paint(id,img)}
 catch{if(!signal.aborted){fallback.add(id);queue(id,true)}}
 finally{URL.revokeObjectURL(url)}
}
async function direct(id,signal){
 const card=coverUrl(id)
 for(const url of [card,card.replace('card.jpg','cover.jpg')]){
   if(signal.aborted)return
   try{
     const img=await picture(url,signal,viewing(id))
     if(!signal.aborted)paint(id,img)
     return true
   }catch{}
 }
 return false
}
function queue(task,first=false){
 if(!enabled||current.has(task))return
 pending.add(task)
 if(first)urgent.add(task)
}
function retryFailed(id){
 if(!hostedCovers.has(id)||missingArt.has(id))return
 const count=(retry.get(id)?.count||0)+1
 retry.set(id,{count,at:Date.now()+Math.min(1800000,15000*2**Math.min(7,count-1))})
 if(++failures>=6){
   restUntil=Date.now()+Math.min(180000,15000*2**Math.min(4,Math.floor(failures/6)-1))
 }
}
async function run(task,signal){
 if(typeof task==='number'){
   const ok=await direct(task,signal)
   if(signal.aborted)return
   if(ok){retry.delete(task);failures=0;restUntil=0}
   else retryFailed(task)
   return
 }
 try{
   const images=await loadBatch(task,signal)
   if(signal.aborted)return
   remember(task,images)
   await Promise.all(task.ids.filter(viewing).map(id=>fromFile(id,images.get(id),signal)))
 }catch{
   if(signal.aborted)return
   for(const id of task.ids){
     fallback.add(id)
     recovery.add(id)
     queue(id,viewing(id))
   }
 }
}
function pump(){
 clearTimeout(wake)
 if(!enabled||!prepared)return
 const now=Date.now()
 let next=Infinity
 for(const [id,v] of retry){
   if(v.at<=now){queue(id,viewing(id));v.at=Infinity}
   else next=Math.min(next,v.at)
 }
 const offline=navigator.onLine===false
 const stalled=restUntil>now
 if(stalled)next=Math.min(next,restUntil)
 while(current.size<4){
   const task=urgent.values().next().value??(!offline&&!stalled&&current.size<3?(recovery.values().next().value??pending.values().next().value):null)
   if(task==null)break
   urgent.delete(task)
   pending.delete(task)
   recovery.delete(task)
   const tx=new AbortController()
   current.set(task,tx)
   run(task,tx.signal).finally(()=>{
     if(current.get(task)!==tx)return
     current.delete(task)
     if(typeof task==='object'&&memory.has(task)){
       for(const id of task.ids)if(viewing(id)&&!fallback.has(id)&&[...watching.get(id)].some(el=>el.isConnected&&!el.classList.contains('noCanvas')&&!el.querySelector('canvas')))queue(task,true)
     }
     pump()
   })
 }
 if(Number.isFinite(next))wake=setTimeout(pump,Math.max(50,next-Date.now()))
}
async function download(on){
 if(on===enabled)return
 enabled=on
 const token=++epoch
 prepared=false
 if(!enabled){
   clearTimeout(wake)
   for(const tx of current.values())tx.abort()
   current.clear();pending.clear();urgent.clear();retry.clear();fallback.clear();recovery.clear()
   failures=restUntil=0
   return
 }
 let saved=new Set()
 try{
   const store=await caches.open(cacheName)
   const requests=await store.keys()
   if(token!==epoch)return
   disk=store
   saved=new Set(requests.map(req=>req.url))
 }catch{disk=null}
 if(token!==epoch)return
 for(const batch of batches)if(!saved.has(batch.url)&&!memory.has(batch))queue(batch)
 prepared=true
 pump()
}
function enter(slot){
 const id=Number(slot.dataset.cover)
 if(!enabled||!validId(id)||slot.querySelector('canvas'))return
 if(!watching.has(id))watching.set(id,new Set())
 watching.get(id).add(slot)
 const task=fallback.has(id)?id:groupFor.get(id)||id
 queue(task,true)
}
function leave(slot){
 const id=Number(slot.dataset.cover),list=watching.get(id)
 if(list){
   list.delete(slot)
   if(!list.size)watching.delete(id)
   const task=fallback.has(id)?id:groupFor.get(id)||id
   if(!needed(task)){
     urgent.delete(task)
     if(typeof task==='number'&&!hostedCovers.has(id)){
       pending.delete(id)
       current.get(id)?.abort()
     }
   }
 }
 slot.querySelector('canvas')?.remove()
 slot.classList.remove('covered')
}
function paintCovers(root,on){
 let grid=groups.get(root)
 if(!on){
   if(!grid)return
   grid.observer.disconnect()
   groups.delete(root)
   for(const slot of grid.slots)leave(slot)
   return
 }
 if(!grid){
   const observer=new IntersectionObserver(rows=>{
     if(groups.get(root)?.observer!==observer)return
     for(const row of rows){
       const slot=row.target
       if(!grid.slots.has(slot))continue
       if(row.isIntersecting&&root.contains(slot))enter(slot)
       else leave(slot)
     }
     pump()
   })
   grid={observer,slots:new Set()}
   groups.set(root,grid)
 }
 const slots=new Set(root.querySelectorAll('[data-cover]'))
 for(const prior of grid.slots)if(!slots.has(prior)){
   grid.observer.unobserve(prior)
   leave(prior)
 }
 for(const slot of slots)if(!grid.slots.has(slot))grid.observer.observe(slot)
 grid.slots=slots
 pump()
}

export function coverControls(roots){
 const controls=[document.getElementById('packCovers'),document.getElementById('settingsCovers')]
 let visited=false,on=savedChoice()
 const paint=()=>{for(const root of roots)paintCovers(root,on&&visited)}
 const apply=value=>{
   on=value
   for(const control of controls)control.checked=on
   download(on&&visited)
   paint()
 }
 for(const control of controls)control.onchange=()=>{
   const next=control.checked
   try{localStorage.setItem(storageKey,next?'1':'0')}catch{}
   apply(next)
 }
 window.addEventListener('storage',e=>{if(e.key===storageKey||e.key===null)apply(savedChoice())})
 window.addEventListener('online',()=>{
   if(!enabled)return
   restUntil=failures=0
   for(const v of retry.values())v.at=0
   pump()
 })
 window.addEventListener('pagehide',()=>{download(false);for(const root of roots)paintCovers(root,false)})
 window.addEventListener('pageshow',e=>{if(e.persisted)apply(savedChoice())})
 apply(on)
 return {paint,start(){visited=true;apply(on)}}
}
