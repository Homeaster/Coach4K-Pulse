import {replayPrompt,bridgeBase as host,bridgeOptions as options,localClient,bridgeCan,songReader,forgetSession,resetSongReader} from './bridge.js'
export {localClient,bridgeCan,songReader,resetSongReader} from './bridge.js'
export async function nativeSong(kind,dir,name,signal){
 if(!localClient||!['bg','chart','audio'].includes(kind)||[dir,name].some(s=>!s||/[\x00-\x1f/\\:]/.test(s)))return null
 for(let tries=0;tries<2;tries++){
   const key=await songReader()
   if(!key||kind==='audio'&&!await bridgeCan('audio'))return null
   signal?.throwIfAborted()
   try{
     return await fetch(host+'songs/'+kind+'/'+key,{...options,signal:signal||AbortSignal.timeout(12000),method:'POST',body:dir+'\n'+name})
   }catch{
     signal?.throwIfAborted()
     forgetSession(key)
   }
 }
 return null
}
export async function bridgeDatabase(){
 const key=await songReader(true)
 if(!key||!await bridgeCan('db'))throw Error('请打开 PulseBridge.exe，或选择 osu!.db。')
 let response
 try{response=await fetch(host+'songs/db/'+key,{...options,method:'POST',signal:AbortSignal.timeout(45000)})}catch{resetSongReader()}
 if(!response?.ok)throw Error('请在 PulseBridge 托盘菜单中关联 osu!.db。')
 return new File([await response.blob()],'osu!.db',{type:'application/octet-stream'})
}
export async function installSong(op,sid,keys,file,signal){
 if(!['queue','state','pause','resume','stop','cancel','practice'].includes(op)||!Number.isInteger(sid)||sid<0||sid>999999999||!Number.isInteger(keys)||keys<1||keys>10)throw Error('谱包参数无效。')
 const key=await songReader()
 if(!key||!await bridgeCan('install'))throw Error('请打开 PulseBridge.exe。')
 try{
   const init={...options,method:'POST',signal:signal||AbortSignal.timeout(op==='practice'?120000:10000)}
   if(op==='queue'){
     if(!Array.isArray(file)||!file.length||file.length>50000||file.some(n=>!Number.isSafeInteger(n)||n<1||n>999999999))throw Error('谱包参数无效。')
     init.body=file.join(',')
   }
   if(op==='practice'){
     if(!file?.size)throw Error('练习谱为空。')
     init.body=file;init.headers={'Content-Type':'text/plain'}
   }
   const res=await fetch(host+'install/'+op+'/'+sid+'/'+keys+'/'+key,init)
   if(!res.ok)throw Error()
   return await res.json()
 }catch(e){
   signal?.throwIfAborted()
   forgetSession(key)
   throw Error('请打开 PulseBridge.exe。')
 }
}

async function replayRequest(op,body){
 const key=await songReader()
 if(!key||!await bridgeCan('replays'))throw Error(replayPrompt())
 try{
   const res=await fetch(host+'songs/'+op+'/'+key,{...options,method:'POST',body,signal:AbortSignal.timeout(10000)})
   if(res.ok)return res
 }catch{}
 forgetSession(key)
 throw Error(replayPrompt())
}
export async function nativeReplayFiles(from,to,filter,limit,ended){
 const ids=filter?[...filter].filter(s=>/^[a-f0-9]{32}$/i.test(s)):null
 const files=new Map()
 if(ids&&!ids.length||to<from||!ids&&to-from>26*3600000)return []
 for(let at=0;at<(ids?.length||1)&&!ended();at+=40){
   const body=[Math.max(0,Math.floor(from)),Math.ceil(to),Math.min(600,limit),ids?.slice(at,at+40).join(',')||''].join('\n')
   const list=await (await replayRequest('replays',body)).json()
   if(ended())break
   for(const {name,size,head} of list){
     if(!/^[a-f0-9]{32}-\d{18,19}\.osr$/i.test(name)||size<80||size>10e6||!head||head.length>5500)continue
     const meta=new Blob([Uint8Array.from(atob(head),c=>c.charCodeAt(0))])
     files.set(name,{name,size,slice:(start,end)=>meta.slice(start,end),async arrayBuffer(){
       const buf=await (await replayRequest('replay',name)).arrayBuffer()
       if(buf.byteLength!==size)throw Error('回放已更新，请重新读取。')
       const before=new Uint8Array(await meta.arrayBuffer()),after=new Uint8Array(buf)
       if(before.some((v,i)=>v!==after[i]))throw Error('回放已更新，请重新读取。')
       return buf
     }})
   }
 }
 return files.values()
}
