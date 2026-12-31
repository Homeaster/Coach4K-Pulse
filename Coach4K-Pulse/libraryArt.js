import {nativeSong,resetSongReader} from './nativeSongs.js'
import {safe,songDir} from './chart.js?v=250'
import {pathKey} from './storage.js?v=250'
import {cachedText} from './lanes.js?v=250'

const headSize=65536,maxPic=16*1024*1024
const filePart=x=>safe(x)&&!/[. ]$|[\x00-\x1f]|%[0-9a-f]{2}/i.test(x)
export function backgroundFile(text){
 const header=text.slice(0,headSize).split(/^\[HitObjects\]/mi,1)[0]
 let events=false
 for(const line of header.split(/\r?\n/)){
   const s=line.trim()
   if(s[0]==='['){if(events)break;events=/^\[events\]$/i.test(s);continue}
   if(!events||!s||s.startsWith('//'))continue
   const m=s.match(/^(?:0|background)\s*,\s*-?\d+\s*,\s*(?:"([^"]+)"|([^,]+))\s*(?:,|$)/i)
   if(!m)continue
   const parts=(m[1]||m[2]).trim().replace(/\\/g,'/').split('/')
   if(parts[0]==='.')parts.shift()
   if(parts.length>6||!parts.every(filePart)||!/\.(jpe?g|png|webp|bmp)$/i.test(parts.at(-1)))continue
   return parts.join('/')
 }
 return ''
}
async function localBytes(t,dir,parts,signal,header=false){
 signal.throwIfAborted()
 if(!filePart(dir)||!parts.every(filePart))return
 const size=header?headSize:maxPic
 if(t.songs?.getDirectoryHandle){
   let h=await t.songs.getDirectoryHandle(dir)
   for(const part of parts.slice(0,-1))h=await h.getDirectoryHandle(part)
   const file=await (await h.getFileHandle(parts.at(-1))).getFile()
   signal.throwIfAborted()
   if(!header&&file.size>size)return
   return header?file.slice(0,size):file
 }
 const url='/Songs/'+[dir,...parts].map(encodeURIComponent).join('/')
 const r=await fetch(url,{signal,mode:'same-origin',redirect:'error',cache:'no-store',headers:header?{Range:'bytes=0-'+(size-1)}:{}})
 if(!r.ok&&r.status>=500){
   await r.body?.cancel()
   throw Object.assign(Error('Songs unavailable'),{songsOffline:true})
 }
 if(!r.ok||!r.body||!header&&+r.headers.get('content-length')>size){await r.body?.cancel();return}
 const rd=r.body.getReader(),chunks=[]
 let length=0
 try{
   for(;;){
     const {done,value}=await rd.read()
     if(done)break
     if(!header&&length+value.byteLength>size)return
     chunks.push(value.subarray(0,size-length))
     length+=value.byteLength
     if(header&&length>=size)break
   }
 }finally{await rd.cancel().catch(()=>{})}
 return new Blob(chunks)
}
async function decode(blob,signal){
 if(!blob||blob.size<12)return
 const bytes=new Uint8Array(await blob.slice(0,12).arrayBuffer())
 const code=String.fromCharCode(...bytes)
 if(!(/^\xff\xd8\xff|^\x89PNG\r\n\x1a\n|^BM|^RIFF....WEBP/s.test(code)))return
 signal.throwIfAborted()
 let im,url
 try{
   try{im=await createImageBitmap(blob)}
   catch{
     signal.throwIfAborted()
     im=new Image();url=URL.createObjectURL(blob)
     im.src=url;await im.decode()
   }
   signal.throwIfAborted()
   const w=224,h=148,c=document.createElement('canvas')
   c.width=w;c.height=h
   const scale=Math.max(w/im.width,h/im.height)
   c.getContext('2d',{alpha:false}).drawImage(im,(w-im.width*scale)/2,(h-im.height*scale)/2,im.width*scale,im.height*scale)
   return c
 }finally{if(url)URL.revokeObjectURL(url);im?.close?.()}
}
function clear(c){c.width=0;c.height=0}
export function libraryArt(t,onProblem=()=>{}){
 let offlineUntil=0,shown=false
 const missing=new Set()
 function resetStatus(){
   missing.clear();shown=false;offlineUntil=0;onProblem(false)
 }
 function unavailable(node,all=false){
   if(!parent?.contains(node))return
   if(all||!shown){
     missing.add(node.dataset.art)
     if(all||missing.size>=3)onProblem(true)
   }
 }
 let parent,source,catalog,observer,busy=0,suspended=document.hidden
 const paths=new Map(),tiles=new Map(),waiting=new Set(),jobs=new Map()
 function remember(map,id,value,cap){
   if(map.size>=cap&&!map.has(id)){
     const key=map.keys().next().value
     if(map===tiles&&map.get(key))clear(map.get(key))
     map.delete(key)
   }
   map.set(id,value)
 }
 async function read(node,signal){
   if(offlineUntil>Date.now()&&!t.songs?.getDirectoryHandle)return
   const row=catalog?.get(node.dataset.art)
   if(!row||!safe(row.file)||!/\.osu$/i.test(row.file))return
   const dir=songDir(row.folder)
   const chartKey=pathKey(dir,row.file)
   let key=paths.get(chartKey)||chartKey
   if(!tiles.has(key)){
     let file
     if(!t.songs?.getDirectoryHandle){
       const r=await nativeSong('bg',dir,row.file,signal)
       if(r?.status===204)return
       if(r?.ok){
         if(+r.headers.get('content-length')>maxPic){await r.body?.cancel();return}
         file=await r.blob()
       }
     }
     if(!file){
       const raw=cachedText(row.md)||(await (await localBytes(t,dir,[row.file],signal,true))?.text())
       signal.throwIfAborted()
       if(!raw){unavailable(node);return}
       const name=backgroundFile(raw)
       if(!name)return
       key=pathKey(dir,name);remember(paths,chartKey,key,96)
       if(!tiles.has(key))file=await localBytes(t,dir,name.split('/'),signal)
     }
     if(file){
       const image=await decode(file,signal)
       if(signal.aborted){if(image)clear(image);return}
       if(tiles.has(key)){if(image)clear(image)}
       else if(image)remember(tiles,key,image,24)
     }
   }
   const img=tiles.get(key)
   if(signal.aborted||!node.isConnected)return
   if(!img){unavailable(node);return}
   if(!shown||offlineUntil){resetStatus();shown=true}
   const canvas=document.createElement('canvas')
   canvas.width=img.width;canvas.height=img.height
   canvas.getContext('2d',{alpha:false}).drawImage(img,0,0)
   node.replaceChildren(canvas)
 }
 function pump(){
   while(!suspended&&waiting.size&&busy<2){
     const node=waiting.values().next().value
     waiting.delete(node)
     if(!node.isConnected||!parent?.contains(node)||node.firstElementChild)continue
     busy++
     const abort=new AbortController()
     const timer=setTimeout(()=>abort.abort(),6500)
     jobs.set(node,abort)
     read(node,abort.signal).catch(error=>{
       if(abort.signal.aborted)return
       if(error.songsOffline)offlineUntil=Date.now()+4500
       unavailable(node,error.songsOffline||error.name==='NotAllowedError')
     }).finally(()=>{
       clearTimeout(timer)
       if(jobs.get(node)===abort)jobs.delete(node)
       busy--;pump()
     })
   }
 }
 function release(node){
   waiting.delete(node)
   jobs.get(node)?.abort();jobs.delete(node)
   const c=node.querySelector('canvas')
   if(c){clear(c);c.remove()}
 }
 function stop(){
   observer?.disconnect();observer=null
   waiting.clear()
   for(const a of jobs.values())a.abort()
   jobs.clear()
   if(parent)for(const node of parent.querySelectorAll('[data-art]'))release(node)
   for(const img of tiles.values())if(img)clear(img)
   tiles.clear();paths.clear();resetStatus();parent=null;catalog=null;source=null
 }
 function show(root){
   if(!root){stop();return}
   const handle=t.songs
   if(parent!==root||catalog!==t.catalog||source!==handle)stop()
   if(!root.querySelector('[data-art]')){stop();return}
   parent=root;catalog=t.catalog;source=handle
   if(suspended||document.hidden||!window.IntersectionObserver)return
   if(observer&&root.querySelector('[data-art]')?.__pulseObserved)return
   observer?.disconnect()
   waiting.clear()
   for(const [node,job] of jobs)if(!root.contains(node))job.abort()
   observer=new IntersectionObserver((entries,io)=>{
     if(io!==observer)return
     for(const {target,isIntersecting} of entries){
       if(isIntersecting){if(!target.firstElementChild&&!jobs.has(target))waiting.add(target)}
       else release(target)
     }
     pump()
   })
   for(const n of root.querySelectorAll('[data-art]')){n.__pulseObserved=true;observer.observe(n)}
 }
 function suspend(value){
   if(suspended===value)return
   suspended=value
   const root=parent
   if(value){stop();parent=root}
   else if(root)show(root)
 }
 document.addEventListener('visibilitychange',()=>suspend(document.hidden))
 window.addEventListener('pagehide',()=>suspend(true))
 window.addEventListener('pageshow',()=>suspend(document.hidden))
 return {show,stop,suspend,retry(){
   const root=parent
   resetSongReader();stop()
   if(root)show(root)
 }}
}
