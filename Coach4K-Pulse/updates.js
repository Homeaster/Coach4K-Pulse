import {bridgeBase} from './bridge.js'
import {locale} from './i18n.js'

export const installed='2.5.0'
const repo='Homeaster/Coach4K-Pulse'
const site='https://github.com/'+repo
export const endpoint='https://api.github.com/repos/'+repo+'/releases/latest'
const version=/^v?(2)\.(0|[1-9]\d{0,2})(?:\.(0|[1-9]\d{0,2}))?$/
const release=/^Coach(?:4K)?-Pulse-(2\.\d{1,3}(?:\.\d{1,3})?)\.zip$/
const pref='Coach4K.Pulse.Update.'
const save=(k,v)=>{try{localStorage.setItem(pref+k,String(v))}catch{}}
const load=k=>{try{return localStorage.getItem(pref+k)||''}catch{return ''}}
const native=()=>['http://127.0.0.1:24050','http://localhost:24050'].includes(location.origin)
const lang=(cn,en)=>locale()==='en'?en:cn
export function releaseId(s){
 const m=typeof s==='string'&&s.match(version)
 return m?+m[1]*1000000+Number(m[2])*1000+Number(m[3]||0):0
}
export function eligibleUpdate(r,current=installed){
 const id=releaseId(r?.tag_name)
 if(!id||r.draft!==false||r.prerelease!==false||!releaseId(current))throw Error('release')
 if(id<=releaseId(current))return null
 const root=site+'/releases/download/'+r.tag_name+'/'
 const asset=r.assets?.find(a=>a&&typeof a.name==='string'&&releaseId(a.name.match(release)?.[1])===id&&
   a.browser_download_url===root+a.name&&a.state==='uploaded'&&Number.isSafeInteger(a.size)&&a.size>0&&a.size<=67108864&&/^sha256:[a-f0-9]{64}$/.test(a.digest))
 if(!asset)throw Error('asset')
 const notes=String(r.body||'').trim().replace(/[\u0000-\u0009\u000b-\u001f]/g,' ').slice(0,700)
 return {tag:r.tag_name,version:r.tag_name.replace(/^v/,''),notes,download:asset.browser_download_url,
   page:site+'/releases/tag/'+r.tag_name,name:asset.name,size:asset.size,sha:asset.digest.slice(7)}
}
export async function getUpdate(request=fetch,signal){
 const r=await request(endpoint,{credentials:'omit',mode:'cors',referrerPolicy:'no-referrer',redirect:'error',
   headers:{Accept:'application/vnd.github+json'},cache:'no-store',signal:signal||AbortSignal.timeout(8500)})
 if(!r.ok)throw Error('github')
 return eligibleUpdate(await r.json())
}

export function updateControl(t,{unsaved,flush,openPrefs,notify}){
 const el=id=>document.getElementById(id)
 const status=el('updateStatus'),auto=el('updateAuto'),check=el('updateCheck'),install=el('updateApply'),skip=el('updateSkip')
 const view=el('updateBox'),notes=el('updateNotes'),link=el('updateDownload'),message=el('updateSummary')
 auto.checked=load('enabled')!=='0'
 let current,controller,state='idle',later=false,manual=false,retryAt=0,disposed=false
 const inGame=()=>t.playing||t.frame?.scene===2||t.frame?.scene===7
 const busy=()=>inGame()||t.scan?.running||t.ratePending||t.sleeping||t.switching
 const restore=()=>{
   try{
     const r=JSON.parse(load('pending'))
     const found=eligibleUpdate({draft:false,prerelease:false,tag_name:r.tag,body:r.notes,assets:[{name:r.name,browser_download_url:r.download,state:'uploaded',size:r.size,digest:'sha256:'+r.sha}]})
     if(found&&load('skip')!==found.tag){current=found;state='available'}
   }catch{}
 }
 function render(){
   const title=lang('当前版本 ','Installed ')+installed+' Beta'
   status.textContent=({
     idle:title,waiting:lang('训练结束后检查','Checking after play'),checking:lang('正在检查','Checking'),
     current:title+lang('，已是最新版',' is up to date'),available:title,offline:lang('连接失败，可稍后重试','Offline. Try again later.'),
     missing:lang('新版本正在准备安装包','Preparing the new release'),launch:lang('正在打开更新助手','Opening updater'),
     opened:lang('请在更新助手中确认','Confirm in the updater'),manual:lang('请下载更新包，解压后运行安装程序。','Download and extract the ZIP, then run the installer.'),
     skipped:lang('已跳过该版本','Version skipped')
   })[state]||title
   check.disabled=!!controller||state==='launch'
   const show=!!current&&(!inGame()||manual)&&!controller&&state!=='waiting'
   view.hidden=!show
   el('updateHint').hidden=!(show&&auto.checked&&!manual&&!busy()&&state==='available')
   if(show){
     message.textContent=lang('发现新版 ','New version ')+current.version
     notes.textContent=current.notes
     notes.hidden=!current.notes
     link.href=current.download
     install.disabled=busy()||state==='launch'
     skip.disabled=state==='launch'
     install.textContent=busy()?lang('本局结束后更新','Available after play'):lang('下载并更新','Download and update')
   }
 }
 async function run(explicit){
   if(controller||disposed||state==='launch')return
   manual=explicit
   if(busy()){later=true;state='waiting';render();return}
   later=false
   controller=new AbortController()
   const self=controller
   state='checking';render()
   try{
     const found=await getUpdate(fetch,AbortSignal.any([self.signal,AbortSignal.timeout(8500)]))
     if(self.signal.aborted)return
     save('last',Date.now());save('pending',JSON.stringify(found))
     current=found&&(explicit||load('skip')!==found.tag)?found:null
     state=current?'available':found?'skipped':'current'
   }catch(e){if(!self.signal.aborted){
     retryAt=Date.now()+3600000
     if(e.message==='asset'){current=null;save('pending','');state='missing'}
     else state='offline'
   }}
   finally{if(controller===self){controller=null;render()}}
 }
 async function apply(){
   if(!current||controller||busy()||state==='launch')return
   if(unsaved()){notify(lang('先保存当前编辑。','Save your changes first.'),true);return}
   if(!native()){state='manual';render();return}
   const candidate=current
   state='launch';render()
   try{
     await flush()
     if(candidate!==current||unsaved()||busy()||t.storageError||disposed){state='available';return}
     const r=await fetch(bridgeBase+'update/'+candidate.version,{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(4500)})
     if(!r.ok||await r.text()!=='ok')throw Error()
     state='opened'
   }catch{state='manual'}finally{render()}
 }
 function tick(){
   if(disposed)return
   if(busy()&&controller){controller.abort();controller=null;later=true;state='waiting'}
   const now=Date.now(),last=Number(load('last'))
   const due=auto.checked&&native()&&now>=retryAt&&(!Number.isFinite(last)||last>now||now-last>=86400000)
   if(!busy()&&!controller&&state!=='launch'&&(later||due)){
     run(later&&manual);return
   }
   render()
 }
 check.onclick=()=>run(true)
 install.onclick=apply
 auto.onchange=()=>{
   save('enabled',auto.checked?1:0)
   if(!auto.checked&&!manual){
     controller?.abort();controller=null;later=false;state='idle';current=null
   }else if(auto.checked){restore();retryAt=0}
   tick()
 }
 skip.onclick=()=>{if(!current)return;save('skip',current.tag);current=null;state='skipped';render()}
 el('updateHint').onclick=()=>{manual=true;openPrefs();el('updateHint').hidden=true;el('updateSettings').scrollIntoView({block:'center'})}
 if(auto.checked)restore()
 render()
 let prior=''
 const timer=setInterval(()=>{
   const key=[inGame(),!!busy(),t.identity,locale(),auto.checked,Math.floor(Date.now()/3600000)].join('/')
   if(prior!==key||later){prior=key;tick()}
 },1800)
 addEventListener('pagehide',()=>{disposed=true;clearInterval(timer);controller?.abort()},{once:true})
 return {tick}
}