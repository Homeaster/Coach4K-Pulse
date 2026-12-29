import {Reader} from './chart.js?v=240'
export class Cache{
 async start(){
  this.db=await new Promise((ok,bad)=>{
    const req=indexedDB.open('Coach4K.Pulse.2',1)
    req.onupgradeneeded=()=>{for(const name of ['local','grades','days'])req.result.createObjectStore(name)}
    req.onblocked=()=>bad(Error('请先关闭其他训练面板。'))
    req.onsuccess=()=>ok(req.result);req.onerror=()=>bad(req.error)
  })
 }
 async use(name,fn,write=false){
   const tx=this.db.transaction(name,write?'readwrite':'readonly')
   const action=fn(tx.objectStore(name))
   return new Promise((ok,bad)=>{
      tx.oncomplete=()=>ok(action?.result)
      tx.onabort=()=>bad(tx.error||Error('本地存储空间不足。'))
   })
 }
 get(name,key){return this.use(name,s=>s.get(key))}
 all(name){return this.use(name,s=>s.getAll())}
 put(name,key,item){return this.use(name,s=>s.put(item,key),true)}
 batch(items){return this.use('grades',s=>{for(const x of items)s.put(x,x.md+':'+x.mode)},true)}
}
export class Job{
 constructor(url){this.url=url}
 async run(p,timeout=40000,transfer=[],onProgress){
   if(this.reject)throw Error('请等上一次计算完成。')
   return new Promise((ok,bad)=>{
     this.reject=bad
     const w=this.worker??=new Worker(new URL(this.url,import.meta.url),{type:'module'})
     const arm=()=>{clearTimeout(this.timer);this.timer=setTimeout(()=>this.cancel(p.task==='grade'?'谱面计算超时。':'文件处理超时。','TIMEOUT'),timeout)}
     w.onmessage=e=>{
        if(this.worker!==w||this.reject!==bad)return
        if(e.data.progress){arm();onProgress?.(e.data.progress);return}
        clearTimeout(this.timer);this.reject=null
        if(e.data.error)bad(Object.assign(Error(e.data.error),{code:e.data.code}))
        else ok(e.data.value??e.data.result)
     }
     w.onerror=e=>{if(this.worker===w&&this.reject===bad)this.cancel(e.message||'请用最新版浏览器从 tosu 打开插件。')}
     arm()
     try{w.postMessage(p,transfer)}catch(e){this.cancel(e.message)}
   })
 }
 cancel(msg='已取消',code){
   clearTimeout(this.timer);this.reject?.(Object.assign(Error(msg),{code}));this.reject=null
   this.worker?.terminate();this.worker=null
 }
}
export function openFile(accept,multiple=false){
 return new Promise((ok,bad)=>{
  const input=document.createElement('input')
  input.type='file';input.accept=accept;input.multiple=multiple
  input.onchange=()=>{if(!input.files.length)bad(Error('未选择文件'));else ok(multiple?[...input.files]:input.files[0])}
  input.oncancel=()=>bad(new DOMException('已取消','AbortError'))
  input.click()
 })
}
export const pathKey=(folder,name)=>(folder.replace(/[. ]+$/,'')+'/'+name).toLowerCase()
export async function songFiles(){
 const input=document.createElement('input')
 if(!('webkitdirectory' in input))throw Error('请启动 osu!stable 和 tosu，选择 osu!.db 读取谱面。')
 const list=await new Promise((ok,bad)=>{
   input.type='file';input.webkitdirectory=true;input.multiple=true;input.accept='.osu'
   input.onchange=()=>ok(input.files)
   input.oncancel=()=>bad(new DOMException('已取消','AbortError'))
   input.click()
 })
 const charts=new Map()
 for(let i=0;i<list.length;i++){
   const file=list[i]
   if(!/\.osu$/i.test(file.name))continue
   const parts=file.webkitRelativePath.split('/')
   if(parts.length===3)charts.set(pathKey(parts[1],parts[2]),file)
 }
 if(!charts.size)throw Error('请选择 Songs 本身，文件夹下要有谱面子目录。')
 return charts
}
export async function directory(id){
 if(typeof window.showDirectoryPicker!=='function')throw Error(id==='replays'?'请点击「导入 .osr」选择回放。':'请点击「选择 osu!.db」连接曲库。')
 return window.showDirectoryPicker({id:'pulse-'+id,mode:'read'})
}
export async function readFile(h,name){return (await h.getFileHandle(name)).getFile()}
export function download(blob,name){
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
export function csv(data){
 function quote(x){let v=String(x??'');if(typeof x==='string'&&/^\s*[=\-+@]/.test(v))v="'"+v;return '"'+v.replaceAll('"','""')+'"'}
 return new Blob(['\ufeff'+data.map(row=>row.map(quote).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'})
}
function number(n){
 const b=new Uint8Array(4);new DataView(b.buffer).setInt32(0,n,true);return b
}
function string(x){
 const data=new TextEncoder().encode(x),prefix=[11];let n=data.length
 while(n>=128){prefix.push((n&127)|128);n>>=7}
 prefix.push(n)
 return new Uint8Array([...prefix,...data])
}
export function mergedCollection(raw,date,list){
 if(!list.length)throw Error('没有符合条件的谱面。')
 const f=new Reader(raw),ver=f.int(),n=f.int(),names=new Set()
 if(ver<20070000||n<0||n>100000)throw Error('请选择有效的 collection.db。')
 for(let i=0;i<n;i++){
   names.add(f.text());const k=f.int()
   if(k<0||k>1e6)throw Error('收藏夹文件格式异常。')
   for(let j=0;j<k;j++)f.text(true)
 }
 if(f.i!==f.u.length)throw Error('收藏夹内容不完整。')
 let title='Coach4K '+date,j=1
 while(names.has(title))title='Coach4K '+date+' ('+(++j)+')'
 return new Blob([number(ver),number(n+1),f.u.slice(8),string(title),number(list.length),...list.map(a=>string(a.md))],{type:'application/octet-stream'})
}
