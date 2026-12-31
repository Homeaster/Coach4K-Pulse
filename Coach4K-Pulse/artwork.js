import {bridgeBase} from './bridge.js'
// Imported artwork stays in this profile. PulseBridge relays only display-sized copies to other local renderers.
const name='Coach4K.Pulse.Art.1',base=bridgeBase+'art/'
const trusted=['http://127.0.0.1:24050','http://localhost:24050'].includes(globalThis.location?.origin)
const path=id=>new URL('./_art/'+id,location.href).href
const hash=async blob=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())),v=>v.toString(16).padStart(2,'0')).join('')
const staged=name+'.Draft'
const readCache=async (cache,id)=>(await (await caches.open(cache)).match(path(id)))?.blob()
const readLocal=async id=>await readCache(name,id)||await readCache(staged,id)
const valid=id=>typeof id==='string'&&/^[a-f0-9]{64}$/.test(id)
export async function prepareArtwork(file){
 if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>12*1024*1024)throw Error('选择 12 MB 以内的 PNG、JPG 或 WebP。')
 let bitmap
 try{bitmap=await createImageBitmap(file)}catch{throw Error('图片无法读取，请换一张。')}
 const canvas=document.createElement('canvas')
 const k=Math.min(1,960/bitmap.width,564/bitmap.height)
 canvas.width=Math.max(1,Math.round(bitmap.width*k))
 canvas.height=Math.max(1,Math.round(bitmap.height*k))
 canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height)
 bitmap.close()
 let blob
 for(const q of [.94,.84,.66,.44]){
   blob=await new Promise(done=>canvas.toBlob(done,'image/webp',q))
   if(blob&&blob.size<=262144)break
 }
 if(blob?.type!=='image/webp'||blob.size>262144)throw Error('请选择更小的图片。')
 const id=await hash(blob)
 const cache=await caches.open(staged)
 if(!(await readLocal(id))){
   if((await cache.keys()).length>=256)throw Error('请先保存布局，再继续添加图片。')
   await cache.put(path(id),new Response(blob))
 }
 return {id,ratio:canvas.width/canvas.height}
}
let keep='',lastPid='',busy=false
const sent=new Set()
export async function mirrorPictures(layouts,force=false){
 if(!trusted||busy)return
 const ids=new Set(Object.values(layouts||{}).flatMap(page=>Object.values(page||{}).map(p=>p?.picture).filter(valid)))
 if(!ids.size)return
 const key=[...ids].sort().join(',')
 if(!force&&keep===key)return
 busy=true
 try{
   const status=await (await fetch(base+'ready',{cache:'no-store',signal:AbortSignal.timeout(1500)})).text()
   if(!/^[0-9a-f]{32}$/.test(status))return
   if(lastPid!==status){sent.clear();lastPid=status}
   for(const id of ids){
     if(sent.has(id))continue
     const blob=await readLocal(id)
     if(!blob)continue
     const res=await fetch(base+id,{method:'POST',body:await blob.arrayBuffer(),signal:AbortSignal.timeout(3000)})
     if(res.ok)sent.add(id)
   }
   if([...ids].every(id=>sent.has(id)))keep=key
 }catch{keep=''}finally{busy=false}
}
const memo=new Map()
async function getArt(id){
 const local=await readLocal(id).catch(()=>null)
 if(local)return local
 if(!trusted)return null
 const r=await fetch(base+id,{cache:'no-store',signal:AbortSignal.timeout(1700)})
 if(!r.ok)return null
 const blob=await r.blob()
 return blob.size<=262144&&blob.type==='image/webp'&&await hash(blob)===id?blob:null
}
function resolve(id){
 if(!memo.has(id)){
   if(memo.size>=48)memo.delete(memo.keys().next().value)
   const data=getArt(id).then(blob=>blob&&new Promise(done=>{
     const f=new FileReader()
     f.onload=()=>done(f.result);f.onerror=()=>done(null);f.readAsDataURL(blob)
   })).catch(()=>null)
   memo.set(id,data)
   data.then(value=>{if(!value)memo.delete(id)})
 }
 return memo.get(id)
}
export function artOn(el,p,spec){
 if(el.dataset.image===p.picture)return
 clearTimeout(el._retryArt)
 el.removeAttribute('data-picture')
 el.style.removeProperty('--image')
 if(!valid(p.picture)){
   delete el.dataset.image
   if(spec.key!=='panel'){el.style.width=spec.width?spec.width+'px':'';el.style.height=spec.height?spec.height+'px':''}
   return
 }
 el.dataset.image=p.picture
 const show=async(retry=0)=>{
   const data=await resolve(p.picture)
   if(el.dataset.image!==p.picture||!el.isConnected)return
   if(!data){el._retryArt=setTimeout(()=>{if(el.isConnected)show(retry+1)},Math.min(12000,700*2**Math.min(5,retry)));return}
   el.style.setProperty('--image','url("'+data+'")')
   el.setAttribute('data-picture','')
 }
 show()
}


function imageIds(layouts){
 return Object.values(layouts||{}).flatMap(page=>Object.values(page||{}).map(p=>p?.picture).filter(valid))
}
function savedIds(data){
 const configs=[data.config,...Object.values(data.profiles||{}).map(p=>p.config)]
 return new Set(configs.flatMap(c=>[...imageIds(c?.layouts),...imageIds(c?.alternateLayouts)]))
}
export async function keepArtwork(layouts){
 const ids=new Set(imageIds(layouts))
 if(!ids.size)return
 const store=await caches.open(name)
 for(const id of ids){
   if(await store.match(path(id)))continue
   const blob=await readCache(staged,id)
   if(blob&&await hash(blob)===id)await store.put(path(id),new Response(blob))
 }
}
export const discardDraft=()=>caches.delete(staged)
export async function releaseUnused(data){
 const ids=savedIds(data),store=await caches.open(name)
 const keys=await store.keys()
 for(const r of keys){
   const id=r.url.split('/').at(-1)
   if(valid(id)&&!ids.has(id)&&path(id)===r.url){await store.delete(r);memo.delete(id)}
 }
}
export async function exportPictures(data){
 const images={}
 for(const id of savedIds(data)){
   const b=await readCache(name,id)
   if(!b||b.size>262144||await hash(b)!==id)continue
   const bytes=new Uint8Array(await b.arrayBuffer())
   let raw=''
   for(let n=0;n<bytes.length;n+=8192)raw+=String.fromCharCode(...bytes.subarray(n,n+8192))
   images[id]=btoa(raw)
 }
 return images
}
export async function importPictures(data,write=false){
 if(data.artwork==null)return
 const pairs=Object.entries(data.artwork),ids=savedIds(data)
 if(Array.isArray(data.artwork)||typeof data.artwork!=='object'||pairs.length>1024)throw Error('图片备份无效。')
 const checked=[]
 for(const [id,value] of pairs){
   if(!ids.has(id)||typeof value!=='string'||value.length>349528)throw Error('图片备份无效。')
   const text=atob(value)
   if(!text.startsWith('RIFF')||text.slice(8,12)!=='WEBP'||text.length>262144)throw Error('图片备份无效。')
   const b=new Blob([Uint8Array.from(text,x=>x.charCodeAt(0))],{type:'image/webp'})
   if(await hash(b)!==id)throw Error('图片备份无效。')
   checked.push([id,b])
 }
 if(write&&checked.length){
   const store=await caches.open(name)
   for(const [id,b] of checked)await store.put(path(id),new Response(b))
 }
}
