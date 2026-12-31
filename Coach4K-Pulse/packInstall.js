import {bridgeStatus,localClient} from './bridge.js'
import {installSong} from './nativeSongs.js'
import {setDownload} from './packOnline.js'
import {locale} from './i18n.js'
import {pageControls} from './pageJump.js'
const text=(zh,en)=>locale()==='en'?en:zh
const busy=state=>['queued','connecting','transferring','checking'].includes(state)
const success=state=>['installed','present'].includes(state)
const messages={
 queued:['已排队','Queued'],connecting:['正在连接','Connecting'],transferring:['下载中','Downloading'],checking:['校验并安装','Verifying'],
 installed:['已安装','Installed'],present:['已收录','In Songs'],cancelled:['已取消','Cancelled'],
 mismatch:['谱包 ID 或键数不符','Set ID or key count mismatch'],invalid:['谱包校验失败','Invalid package'],
 songs:['在托盘关联 osu!.db','Link osu!.db in the tray menu'],expired:['下载超时','Timed out'],
 incomplete:['文件未下载完整','Incomplete file'],audio:['谱包缺少音频','Missing audio'],
 path:['请缩短 Songs 路径','Choose a shorter Songs path'],tooLarge:['文件超过 600 MB','File exceeds 600 MB'],
 access:['请检查 Songs 写入权限','Check write access to Songs'],io:['请检查可用空间','Check free disk space'],
 busy:['队列已满','Queue full'],network:['网络连接失败','Network error'],limited:['请稍后重试','Try again later'],
 missing:['没有可用来源','No download source'],login:['请在官网登录下载','Sign in to osu! to download'],
 interrupted:['下载中断','Interrupted'],offline:['请打开 PulseBridge.exe','Open PulseBridge.exe'],upgrade:['请更新 PulseBridge','Update PulseBridge']
}
const desc=state=>text(...(messages[state]||messages.invalid))
const valid=id=>Number.isSafeInteger(id)&&id>0&&id<=999999999
const size=n=>n<1048576?(n/1024).toFixed(1)+' KB':(n/1048576).toFixed(1)+' MB'
export function packInstall({pane,mode,tips,onDone,queued,titleOf,modal}){
 const output=document.getElementById('installStatus')
 const jobs=new Map(),known=new Set(),submitting=new Set()
 let chain=Promise.resolve(),pendingPage=0,failurePage=0
 const pageSize=10
 let active=false,ready=false,upgrade=false,changing=false,reading=false,timer,instance,revision=0,hidden=false
 let paused=false,live,failed=[],pending=[],expanded=false,warning='',generation=0,skipped=0,completed=0
 let layoutKey=''
 const recentlyDone=(sid)=>known.has(sid)||submitting.has(sid)
 const labels=sid=>titleOf?.(sid)||'#'+sid
 function paint(){
   for(const link of pane.querySelectorAll('[data-download]:not([hidden])')){
     const sid=+link.dataset.download
     if(!valid(sid))continue
     const quick=link.id==='packQuickDownload',primary=link.classList.contains('packDirect')
     const state=submitting.has(sid)?'queued':jobs.get(sid)?.state
     const count=quick?queued().filter(n=>!recentlyDone(n)&&!busy(jobs.get(n)?.state)).length:0
     const showQueue=quick&&count===0&&pending.length
     const label=showQueue?text('查看队列','View queue'):quick&&count>1?text('连续下载并安装 ','Download & install ')+count:
       !quick&&(busy(state)||success(state))?desc(state):text('下载并安装','Download & install')
     link.dataset.install=busy(state)||success(state)?state:ready?'ready':'offline'
     if(primary&&link.textContent!==label)link.textContent=label
     link.setAttribute('role','button')
     link.tabIndex=0
     link.removeAttribute('href')
     link.setAttribute('aria-busy',String(!quick&&busy(state)))
     if(!primary)link.setAttribute('aria-label',link.textContent+' '+label)
   }
 }
 function button(host,key,label,value='1'){
   const b=document.createElement('button')
   b.type='button';b.className='link';b.textContent=label;b.dataset[key]=String(value);host.append(b)
   return b
 }
 function span(host,value,cls=''){
   const el=document.createElement('span')
   el.textContent=value;el.className=cls;host.append(el)
   return el
 }
 function paginate(parent,count,type,page){
   if(count<=pageSize)return 0
   const at=Math.max(0,Math.min(page,Math.ceil(count/pageSize)-1))
   const nav=document.createElement('div')
   nav.className='packTransferHeader pager';nav.dataset.jump=type
   parent.append(nav)
   pageControls(nav,at,count,pageSize,true,type)
   return at*pageSize
 }
 function render(){
   output.hidden=!active||hidden||!jobs.size&&!warning
   if(output.hidden)return
   const started=live&&busy(live.state)
   const canStop=live&&['transferring','connecting'].includes(live.state)
   const same=[ready,locale(),paused,live?.sid,live?.state,revision,expanded,warning,mode.value,pendingPage,failurePage].join('/')
   if(layoutKey!==same){
     layoutKey=same
     const focus=document.activeElement
     const editing=output.contains(focus)&&focus.matches('.pageNumber')&&focus.closest('[data-jump]')?.dataset.jump
     output.replaceChildren()
     const summary=document.createElement('div');summary.className='packTransferHeader';output.append(summary)
     summary.setAttribute('role','status')
     if(pending.length)span(summary,text('队列 '+pending.length,pending.length+' pending'),'installHead')
     if(completed)span(summary,text('已完成 '+completed,completed+' complete'),'installOK')
     if(skipped)span(summary,text('已取消 '+skipped,skipped+' cancelled'))
     if(warning)span(summary,desc(warning))
     else if(!ready&&pending.length)span(summary,text('等待 PulseBridge 重连','Waiting for PulseBridge'))
     if(failed.length)span(summary,text('失败 '+failed.length,failed.length+' failed'),'installFail')
     const ops=document.createElement('div');ops.className='packTransferActions';summary.append(ops)
     if(pending.length&&ready){
       if(paused||pending.length>Number(!!live))button(ops,'batchAction',paused?text('继续','Resume'):text('本包后暂停','Pause after this pack'),paused?'resume':'pause')
       if(pending.length>1||!live)button(ops,'batchAction',text('停止队列','Stop queue'),'stop')
     }
     if(!pending.length){
       button(ops,'closeInstall','×').setAttribute('aria-label',text('关闭','Dismiss'))
     }
     if(started){
       const line=document.createElement('div');line.className='packTransferHeader';output.append(line)
       span(line,labels(live.sid),'packTransferTitle').title=labels(live.sid)
       span(line,live.origin==='official'?text('官网','osu!'):'Sayobot')
       span(line,desc(live.state))
       span(line,'','installBytes')
       if(canStop&&ready)button(line,'cancelInstall',text('取消本包','Cancel pack'),live.sid)
       const bar=document.createElement('progress')
       bar.setAttribute('aria-label',text('下载进度','Progress'));output.append(bar)
     }
     if(expanded&&pending.length){
       const next=pending.filter(j=>j.sid!==live?.sid)
       const from=paginate(output,next.length,'pendingPage',pendingPage)
       for(const job of next.slice(from,from+pageSize)){
         const line=document.createElement('div');line.className='packTransferHeader';output.append(line)
         span(line,labels(job.sid),'packTransferTitle')
         button(line,'cancelInstall',text('取消','Cancel'),job.sid)
       }
     }
     if(pending.length&&(pending.length>Number(!!live)||failed.length))button(output,'batchAction',expanded?text('收起队列','Collapse queue'):text('展开队列','Expand queue'),'errors').setAttribute('aria-expanded',String(expanded))
     if(failed.length&&(expanded||!pending.length)){
       const area=document.createElement('div');area.className='packFailures';output.append(area)
       if(failed.length>1&&failed.some(j=>j.state!=='login'))button(area,'batchAction',text('重试失败项','Retry failed'),'retry')
       const from=paginate(area,failed.length,'failurePage',failurePage)
       for(const job of failed.slice(from,from+pageSize)){
         const row=document.createElement('div');row.className='packTransferHeader';area.append(row)
         span(row,labels(job.sid),'packTransferTitle').title=labels(job.sid)
         span(row,desc(job.state))
         if(job.state==='login'){
           const a=document.createElement('a')
           a.href=setDownload(job.sid);a.target='_blank';a.rel='noreferrer noopener'
           a.textContent=text('前往官网 ↗','Open osu! ↗');row.append(a)
         }else button(row,'retryInstall',text('重试','Retry'),job.sid)
       }
     }
     if(editing){
       const next=output.querySelector('[data-jump="'+editing+'"] .pageNumber')
       if(next){
         next.value=focus.value
         next.focus({preventScroll:true})
         next.setSelectionRange(focus.selectionStart,focus.selectionEnd)
       }
     }
   }
   const bar=output.querySelector('progress')
   if(bar&&live){
     const n=Math.max(0,live.received||0),t=Math.max(0,live.total||0)
     if(t){bar.max=t;bar.value=Math.min(t,n)}
     else bar.removeAttribute('value')
     output.querySelector('.installBytes').textContent=t?Math.min(100,Math.floor(n*100/t))+'%　'+size(n)+' / '+size(t):n?size(n):''
   }
 }
 function take(reply){
   if(!Number.isSafeInteger(reply?.revision))throw Error('state')
   if(reply.revision<revision&&revision!==999999999)return
   live=reply.current;paused=reply.paused
   if(Array.isArray(reply.jobs)){
     revision=reply.revision
     jobs.clear();failed=[];pending=[];skipped=completed=0
     const removed=[]
     const incoming=new Set(reply.jobs.map(row=>row[0]))
     for(const item of interrupted.values()){
       if(incoming.has(item.sid)){interrupted.delete(item.sid);continue}
       jobs.set(item.sid,item);failed.push(item)
     }
     for(const [sid,keys,state,origin] of reply.jobs){
       if(!valid(sid)||!Object.hasOwn(messages,state))continue
       const item={sid,keys,state,origin}
       jobs.set(sid,item)
       if(success(state)){
         completed++;if(!known.has(sid)){known.add(sid);removed.push(sid)}
       }else if(busy(state))pending.push(item)
       else if(state==='cancelled')skipped++
       else failed.push(item)
     }
     savePending()
     if(removed.length)onDone(removed)
     paint()
   }
   render()
 }
 function schedule(immediate=false){
   clearTimeout(timer)
   if(active&&localClient&&!document.hidden)timer=setTimeout(refresh,immediate?0:pending.length?650:5200)
 }
 const interrupted=new Map()
 const handoffKey='pulse.transfer.'+location.pathname
 function savePending(){
   try{
     const rows=[...pending,...interrupted.values()].map(j=>[j.sid,j.keys])
     if(rows.length)sessionStorage.setItem(handoffKey,JSON.stringify(rows))
     else sessionStorage.removeItem(handoffKey)
   }catch{}
 }
 try{
   const cache=JSON.parse(sessionStorage.getItem(handoffKey)||'[]')
   if(Array.isArray(cache)&&cache.length<=50000)for(const row of cache){
     if(!Array.isArray(row))continue
     const [sid,keys]=row
     if(valid(sid)&&Number.isInteger(keys)&&keys>=1&&keys<=10)interrupted.set(sid,{sid,keys,state:'interrupted'})
   }
 }catch{}
 function status(v){
   const before=ready
   ready=v?.packQueue===true
   upgrade=!!v&&!ready
   if(ready)tips.bridge(false)
   if(v&&instance!==v.instance){
     if(instance!=null){
       for(const item of pending)interrupted.set(item.sid,{...item,state:'interrupted'})
       known.clear();onDone([])
     }
     instance=v.instance;revision=0;live=null;layoutKey=''
     if(warning==='offline'||warning==='upgrade')warning=''
   }
   if(before!==ready){paint();render()}
 }
 async function refresh(){
   if(reading||changing||!active||document.hidden)return
   reading=true
   const ticket=generation
   try{
     const info=await bridgeStatus(!ready)
     if(!active||ticket!==generation)return
     status(info)
     if(!ready)return
     const reply=await installSong('state',revision,+mode.value)
     if(!active||ticket!==generation)return
     take(reply)
   }catch{if(ticket===generation)status(null)}
   finally{reading=false;schedule(ticket!==generation)}
 }
 function request(op,sid=0,keys=+mode.value,ids){
   if(ids){
     const fresh=ids.filter(n=>!recentlyDone(n)&&!busy(jobs.get(n)?.state))
     if(!fresh.length)return chain
     ids=fresh
     for(const id of ids)submitting.add(id)
     paint()
   }
   chain=chain.then(()=>submit(op,sid,keys,ids)).finally(()=>{
     if(ids){for(const id of ids)submitting.delete(id);paint()}
   }).catch(()=>tips.bridge(true))
   return chain
 }
 async function submit(op,sid,keys,ids){
   changing=true;generation++;hidden=false;warning=''
   try{
     if(!ready)status(await bridgeStatus(true))
     if(!ready){
       if(upgrade){warning='upgrade';render()}
       else tips.bridge(true)
       return
     }
     const reply=await installSong(op,sid,keys,ids)
     if(reply.state!=='accepted'){warning=reply.state;render();return}
     revision=0
     take(await installSong('state',0,+mode.value))
   }catch{status(null);tips.bridge(true)}
   finally{changing=false;schedule()}
 }
 async function command(action){
   const d=action.dataset
   if(d.closeInstall){hidden=true;render();return}
   if(d.failurePage!=null){failurePage=+d.failurePage;render();return}
   if(d.pendingPage!=null){pendingPage=+d.pendingPage;render();return}
   if(d.batchAction==='errors'){expanded=!expanded;render();return}
   if(d.cancelInstall)return request('cancel',+d.cancelInstall)
   if(d.batchAction==='retry'){
     for(const keys of new Set(failed.map(x=>x.keys))){
       const ids=failed.filter(x=>x.keys===keys&&x.state!=='login').map(x=>x.sid)
       if(ids.length)await request('queue',0,keys,ids)
     }
     return
   }
   if(d.batchAction)return request(d.batchAction)
   const sid=+(d.download||d.retryInstall)
   const quick=action.id==='packQuickDownload'
   const ids=[...new Set(quick?queued():[sid])].filter(n=>valid(n)&&!known.has(n)&&!busy(jobs.get(n)?.state))
   if(!ids.length){
     hidden=false;render();output.scrollIntoView({block:'nearest'});return
   }
   const keys=d.retryInstall?jobs.get(sid)?.keys:+mode.value
   if(quick&&ready&&ids.length>200){
     if(document.querySelector('dialog[open]'))return
     const n=ids.length.toLocaleString('en-US')
     const confirm=await modal(text('批量安装','Batch install'),
       '<p>'+text('将下载 '+n+' 个谱包并安装到 Songs，请确认磁盘空间充足。','Download '+n+' sets to Songs? Check available disk space first.')+'</p>',
       text('开始安装','Install'))
     if(!confirm||!active||keys!==+mode.value)return
     const selected=new Set(queued())
     return request('queue',0,keys,ids.filter(id=>selected.has(id)))
   }
   await request('queue',0,keys,ids)
 }
 pane.addEventListener('click',e=>{
   const action=e.target.closest('[data-download],[data-cancel-install],[data-close-install],[data-batch-action],[data-retry-install],[data-failure-page],[data-pending-page]')
   if(!action)return
   e.preventDefault();e.stopPropagation()
   command(action).catch(()=>tips.bridge(true))
 })
 pane.addEventListener('keydown',e=>{
   const link=e.target.closest('[data-download]')
   if(link&&!e.repeat&&['Enter',' '].includes(e.key)){e.preventDefault();link.click()}
 })
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&active)refresh();else clearTimeout(timer)})
 window.addEventListener('focus',()=>{if(active)refresh()})
 function leave(){active=false;clearTimeout(timer);generation++;tips.bridge(false)}
 window.addEventListener('pagehide',leave)
 return {start(){if(!active){active=true;render();refresh()}},leave,paint,
   done:sid=>known.has(sid),installed:()=>known,available:()=>ready}
}
