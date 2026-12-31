const table=Uint32Array.from({length:256},(_,v)=>{
 for(let i=0;i<8;i++)v=v&1?0xedb88320^(v>>>1):v>>>1
 return v>>>0
})
function crc(v,data){
 for(const b of data)v=table[(v^b)&255]^(v>>>8)
 return v
}
const encode=s=>new TextEncoder().encode(s)
function write(len){
 const buffer=new Uint8Array(len),view=new DataView(buffer.buffer)
 let p=0
 return {buffer,u16(n){view.setUint16(p,n,true);p+=2},u32(n){view.setUint32(p,n,true);p+=4},bytes(data){buffer.set(data,p);p+=data.length}}
}
export function packFiles(files){
 const chunks=[],idx=[]
 let start=0
 for(const file of files){
   const name=encode(file.name),bytes=file.data.size??file.data.length
   const local=write(30+name.length),dir=write(46+name.length)
   local.u32(0x04034b50);dir.u32(0x02014b50);dir.u16(20)
   for(const h of [local,dir]){
    h.u16(20);h.u16(0x0800);h.u16(0);h.u16(0);h.u16(0x5021)
    h.u32(file.checksum??(crc(-1,file.data)^-1));h.u32(bytes);h.u32(bytes)
    h.u16(name.length);h.u16(0)
   }
   dir.u16(0);dir.u16(0);dir.u16(0);dir.u32(0);dir.u32(start)
   local.bytes(name);dir.bytes(name)
   chunks.push(local.buffer,file.data);idx.push(dir.buffer)
   start+=local.buffer.length+bytes
 }
 const end=write(22)
 end.u32(0x06054b50);end.u16(0);end.u16(0)
 end.u16(idx.length);end.u16(idx.length)
 end.u32(idx.reduce((n,x)=>n+x.length,0));end.u32(start);end.u16(0)
 return new Blob([...chunks,...idx,end.buffer],{type:'application/octet-stream'})
}
function encodeVorbis(audio,notify,signal){
 signal?.throwIfAborted()
 const {sampleRate:hz,length,numberOfChannels:channels}=audio
 return new Promise((resolve,reject)=>{
   const worker=new Worker(new URL('./rateVorbis.js',import.meta.url),{type:'module'})
   const chunks=[]
   let done=false,state=-1,from=0
   function cleanup(){
     done=true
     signal?.removeEventListener('abort',abort)
     worker.terminate()
   }
   function abort(){cleanup();reject(signal.reason)}
   function fail(){cleanup();reject(Error('OGG 编码失败，请重新加载面板。'))}
   signal?.addEventListener('abort',abort,{once:true})
   worker.onerror=e=>{e.preventDefault();fail()}
   worker.onmessageerror=fail
   worker.onmessage=({data})=>{
    if(done)return
    try{
     if(data.part){
       chunks.push(data.part);state=crc(state,data.part)
     }else if(data.ready&&from<length){
       notify(from/length)
       if(done)return
       const end=Math.min(from+131072,length)
       const input=Array.from({length:channels},(_,c)=>audio.getChannelData(c).slice(from,end))
       from=end
       worker.postMessage({input,last:end===length},input.map(v=>v.buffer))
     }else if(data.done===length&&chunks.length){
       const data=new Blob(chunks,{type:'audio/ogg'})
       cleanup();notify(1)
       resolve({data,checksum:(state^-1)>>>0})
     }else fail()
    }catch{fail()}
   }
   try{worker.postMessage({channels,hz})}catch{fail()}
 })
}
export async function decodePractice(bytes,signal){
 signal?.throwIfAborted()
 const Offline=globalThis.OfflineAudioContext
 if(!Offline)throw Error('当前浏览器无法处理音频。')
 const decoded=await new Offline(1,1,44100).decodeAudioData(bytes).catch(()=>{throw Error('浏览器无法解码这份音频。')})
 signal?.throwIfAborted()
 if(![1,2].includes(decoded.numberOfChannels)||!decoded.length)throw Error('请使用较短的单声道或双声道音频。')
 return decoded
}
export async function changeTempo(decoded,rate,notify=()=>{},signal,keepPitch=false){
 signal?.throwIfAborted()
 if(!Number.isFinite(rate)||rate<.5||rate>2)throw Error('倍速范围为 0.50–2.00。')
 const hz=decoded.sampleRate,length=Math.round(decoded.length/rate),n=decoded.numberOfChannels
 if(!length||length*n>128*1024*1024)throw Error('请使用较短的单声道或双声道音频。')
 let rendered
 if(keepPitch&&rate!==1){
   const {preservePitch}=await import('./ratePitch.js')
   rendered=await preservePitch(decoded,rate,f=>notify(f*.6),signal)
 }else if(rate===1)rendered=decoded
 else{
   const ctx=new OfflineAudioContext(n,length,hz)
   const node=ctx.createBufferSource()
   node.buffer=decoded;node.playbackRate.value=rate;node.connect(ctx.destination);node.start()
   if(ctx.suspend&&length>hz*8)for(let sec=4;sec<length/hz-.1;sec+=4){
     ctx.suspend(sec).then(()=>{if(!signal?.aborted)notify(sec*hz/length*.6);return ctx.resume()}).catch(()=>{})
   }
   rendered=await ctx.startRendering()
 }
 signal?.throwIfAborted()
 return encodeVorbis(rendered,f=>notify(.6+.4*f),signal)
}
