import {bridgeBase} from './bridge.js'
import {download} from './storage.js?v=250'

export function browserName(ua){
 return /\bFirefox\//.test(ua)?'firefox':/\bEdg\//.test(ua)?'msedge':/\bOPR\//.test(ua)?'opera':/\bChrome\//.test(ua)?'chrome':'default'
}
export function launchScript(browser,host,lang='zh'){
 const en=lang==='en'
 const app=['firefox','chrome','msedge','opera','brave'].includes(browser)?browser:'default'
 const origin=host==='localhost'?'localhost':'127.0.0.1'
 return [
  '@echo off','setlocal DisableDelayedExpansion','chcp 65001 >nul',
  'set "coach="',
  'for /f "tokens=2,*" %%A in (\'%SystemRoot%\\System32\\reg.exe query "HKCU\\Software\\Classes\\coach4kpulse" /v Launcher 2^>nul\') do if /i "%%A"=="REG_SZ" set "coach=%%B"',
  'if not defined coach goto missing',
  'if not exist "%coach%" goto missing',
  'for %%A in ("%coach%") do if /i not "%%~nxA"=="启动训练.exe" goto missing',
  'start "" "%coach%" --quick '+app+' '+origin+(en?' en':' zh'),'exit /b 0',
  ':missing',en?'echo Run the Coach installer or start PulseBridge.exe from the plugin folder.':'echo 请先运行安装或更新 Coach.exe，或从 tosu 的插件目录运行一次 PulseBridge.exe。','pause','exit /b 1',''
 ].join('\r\n')
}
export function saveLauncher(){
 const app=navigator.brave?'brave':browserName(navigator.userAgent)
 const en=document.documentElement.lang==='en'
 download(new Blob([launchScript(app,location.hostname,en?'en':'zh')],{type:'application/octet-stream'}),en?'Coach Pulse Start Training.cmd':'Coach Pulse 启动训练.cmd')
}
export function startup(){
 const value=new URLSearchParams(location.search).get('quick')
 const ticket=/^[0-9a-f]{32}$/.test(value)?value:''
 const native=['http://127.0.0.1:24050','http://localhost:24050'].includes(location.origin)
 const app=navigator.brave?'brave':browserName(navigator.userAgent)
 let resumed=false,working
 let label=ticket||crypto.randomUUID().replaceAll('-',''),owner=false,act
 const bus=globalThis.BroadcastChannel?new BroadcastChannel('Coach4K.Pulse.Start'):null
 async function bind(){
   if(!native||!owner)return
   try{await fetch(bridgeBase+'owner/'+app+'/'+label,{method:'POST',signal:AbortSignal.timeout(1200)})}catch{}
 }
 function ready(){
   if(!native&&!ticket)return
   document.title='Coach Pulse • '+label.slice(0,10)
   bind()
 }
 if(bus)bus.onmessage=async({data})=>{
   if(!data||!/^[a-f0-9]{32}$/.test(data.ticket))return
   if(owner&&data.action==='resume'){
     if(!working)working=act().catch(()=>false).finally(()=>{working=null})
     const active=await working
     bind()
     bus.postMessage({ticket:data.ticket,action:'using',active})
   }else if(!owner&&ticket&&data.ticket===ticket&&data.action==='using'){
     resumed=true
     window.dispatchEvent(new CustomEvent('coach-resumed',{detail:{active:data.active}}))
     window.close()
   }
 }
 if(ticket)bus?.postMessage({ticket,action:'resume'})
 const interval=native?setInterval(bind,15000):null
 addEventListener('pagehide',()=>{clearInterval(interval);bus?.close()},{once:true})
 return {
   ticket,get resumed(){return resumed},
   async start(fn){
     owner=true;act=fn
     if(!ticket||await fn())ready()
     else {
       label=crypto.randomUUID().replaceAll('-','')
       ready()
     }
   },
   retry(){if(ticket&&!owner)bus?.postMessage({ticket,action:'resume'})},
   bind
 }
}
