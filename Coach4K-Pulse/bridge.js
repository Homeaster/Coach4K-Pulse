// One status request per panel, independent from the tosu training transport.
export const localClient=['http://127.0.0.1:24050','http://localhost:24050'].includes(globalThis.location?.origin)
export const replayPrompt=()=>localClient?'打开 PulseBridge 自动读取，或导入 .osr。':'请在「成绩 → 成绩补录」导入 .osr。'
export const bridgeBase='http://127.0.0.1:24058/'
export const bridgeOptions={cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'}
const accepted=s=>['PulseKeys','PulseBridge'].includes(s?.service)&&Number.isFinite(s.version)
let pending,session='',caps=null,stamp=0,auth
export function resetSongReader(){session='';caps=null;stamp=0}
export async function bridgeStatus(force=false,manual=false){
 if(!localClient&&!manual)return null
 if(stamp&&Date.now()-stamp<(force?250:caps?5000:3500))return caps
 if(!pending)pending=(async()=>{
   let state
   try{
     const r=await fetch(bridgeBase+'ready',{...bridgeOptions,signal:AbortSignal.timeout(1500)})
     if(r.ok)state=await r.json()
   }catch{}
   if(!accepted(state)||state.version!==caps?.version||state.instance!==caps?.instance)session=''
   caps=accepted(state)?state:null;stamp=Date.now()
   return caps
 })().finally(()=>{pending=null})
 return pending
}
export async function bridgeCan(name,refresh=false){
 return (await bridgeStatus(refresh))?.[name]===true
}
export async function songReader(force=false){
 if(!localClient)return ''
 if(session&&!force&&Date.now()-stamp<30000)return session
 if(!await bridgeCan('songs',force))return ''
 if(session)return session
 if(!auth)auth=(async()=>{
   try{
     const r=await fetch(bridgeBase+'art/ready',{...bridgeOptions,signal:AbortSignal.timeout(1800)})
     const key=await r.text()
     if(r.ok&&/^[a-f0-9]{32}$/.test(key))return session=key
   }catch{}
   resetSongReader()
   return ''
 })().finally(()=>{auth=null})
 return auth
}
export function forgetSession(key){if(session===key)resetSongReader()}
