// wasm-media-encoders 0.7.0 Ogg Vorbis ABI. One encoder instance per audio stream.
let api,ref,channels,frames
const fail=()=>{throw Error('Vorbis')}
async function open(n,hz){
 const url=new URL('./lib/ogg-0.7.0.wasm',import.meta.url)
 const response=await fetch(url,{credentials:'omit',redirect:'error'})
 if(!response.ok||!(n===1||n===2)||hz!==44100)fail()
 const bytes=await response.arrayBuffer()
 if(bytes.byteLength!==450589)fail()
 const {instance}=await WebAssembly.instantiate(bytes,{
   env:{emscripten_notify_memory_growth(){}},wasi_snapshot_preview1:{proc_exit:fail}
 })
 api=instance.exports
 api._initialize()
 const string=p=>{const b=new Uint8Array(api.memory.buffer,p,64);return new TextDecoder().decode(b.subarray(0,b.indexOf(0)))}
 if(string(api.version())!=='wasm-media-encoders-0.7.0'||string(api.mime_type())!=='audio/ogg')fail()
 const ptr=api.malloc(16)
 if(!ptr)fail()
 try{
   const data=new DataView(api.memory.buffer,ptr,16)
   data.setUint32(0,n,true)
   data.setUint32(4,hz,true)
   data.setFloat32(8,6,true)
   data.setUint32(12,Math.floor(Math.random()*4294967296),true)
   ref=api.enc_init(ptr)
   if(!ref)fail()
 }finally{api.free(ptr)}
 channels=n;frames=0
}
function chunk(input,last){
 if(!ref||input.length!==channels||!input[0].length)fail()
 const take=length=>{
   if(length<0)fail()
   if(!length)return
   const ptr=api.enc_get_out_buf(ref)
   if(!ptr)fail()
   const part=new Uint8Array(api.memory.buffer,ptr,length).slice()
   postMessage({part},[part.buffer])
 }
 for(let i=0;i<input[0].length;i+=8192){
   const length=Math.min(8192,input[0].length-i)
   const p=api.enc_get_pcm(ref,length)
   if(!p)fail()
   const offsets=new Uint32Array(api.memory.buffer,p,channels)
   for(let c=0;c<channels;c++)new Float32Array(api.memory.buffer,offsets[c],length).set(input[c].subarray(i,i+length))
   take(api.enc_encode(ref,length))
   frames+=length
 }
 if(last){
   take(api.enc_flush(ref))
   api.enc_free(ref)
   ref=0
   postMessage({done:frames})
 }else postMessage({ready:true})
}
self.onmessage=async e=>{
 try{
   if(e.data.channels){await open(e.data.channels,e.data.hz);postMessage({ready:true})}
   else chunk(e.data.input,e.data.last)
 }catch{postMessage({error:true})}
}
