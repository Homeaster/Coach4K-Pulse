import {bridgeStatus} from './bridge.js'
import {tr} from './i18n.js'
export function classifyFault(error){
 const type=error?.name||'',m=String(error?.message||error||'')
 if(type==='AbortError')return null
 if(type==='QuotaExceededError'||/quota|容量|磁盘空间/i.test(m))return ['space','存储空间不足，先导出备份并释放空间。']
 if(type==='NotAllowedError'||type==='NotFoundError'||/permission denied|目录权限/i.test(m))return ['folder','请重新选择文件。']
 if(/indexeddb|存储|database/i.test(m)||['InvalidStateError','TransactionInactiveError','VersionError','DataError'].includes(type))return ['storage','本地数据暂时不可写，请保留页面并导出备份。']
 if(type==='TimeoutError'||/failed to fetch|networkerror|tosu/i.test(m))return ['connection','检查 tosu 连接后重试。']
 if(/worker|memory|allocation|计算中断/i.test(m))return ['workers','降低扫描负载后重试评级。']
 return ['unexpected','本次操作未完成，请检查运行状态。']
}
export function startupMessage(error){
 if(error?.message==='请先关闭其他训练面板。')return error.message
 const code=classifyFault(error)?.[0]
 if(code==='space')return '请释放磁盘空间后重新加载。'
 if(code==='storage'||error?.name==='SecurityError')return '读取训练数据失败，请检查浏览器的站点存储权限。'
 if(code==='connection')return '请启动 tosu 后重新加载。'
 return '训练面板加载失败，请重新加载。'
}
export function serviceStatus(key,cols){
 if(!key||!['PulseKeys','PulseBridge'].includes(key.service)||!Number.isFinite(key.version))return '离线'
 if(key.version<(cols===4?3:4))return '请更新 PulseBridge'
 if(key.status==='paused')return '请在托盘恢复'
 if(key.status==='unbound')return '请保存 '+cols+'K 键位'
 return '已连接'
}
export function healthRows(t,key,now=Date.now()){
 const c=t.config,a=t.scan
 const bridge=!t.sleeping&&!t.bridge.lost&&t.bridge.lastRead&&now-t.bridge.lastRead<9000
 const app=bridge?'已连接':'等待连接'
 const db=t.storageError?'保存失败':t.cache.db?'正常':'读取中'
 const cue=t.feed?.song
 const game=t.frame.online?(cue?.nativeMania&&cue.columns!==c.columns?'当前 '+cue.columns+'K，计划 '+c.columns+'K':'已连接'):'等待游戏'
 const rating=!t.ready?'选择 osu!.db':a.waitingGame?'等待谱面文件':a.error||a.failed?'重试评级':a.running||a.remaining?'处理中':'就绪'
 const k=key===undefined?'点击检测':serviceStatus(key,c.columns)
 const sync=!t.s.active?'未开始':t.synced&&bridge?'已同步':'等待同步'
 return [['tosu',app],['osu!stable',game],['PulseBridge',k],['本地存储',db],['谱面评级',rating],['叠加层',sync],['回放',(t.replayDir&&!t.replayDir.nativeReplays)||key?.replays||t.files?.length?'已连接':'可选']]
}
export function monitor(t,toast,onKeys=()=>{}){
 const panel=document.getElementById('health'),label=document.getElementById('healthLast')
 const check=document.getElementById('healthCheck'),copy=document.getElementById('healthCopy')
 const rows=document.getElementById('healthRows')
 let lastFault,key,ts=0,code='',same='',lastProbe=0
 const report=(err,alert=false)=>{
   const fault=classifyFault(err)
   if(!fault)return
   const at=Date.now()
   if(code===fault[0]&&at-ts<3500)return
   lastFault=fault[1];code=fault[0];ts=at
   label.textContent=lastFault;label.hidden=false
   if(alert)toast(lastFault,true,code)
 }
 const clearFault=()=>{code='';lastFault='';label.textContent='';label.hidden=true;ts=0}
 t.onSaveFault=err=>report(err?.name==='QuotaExceededError'?err:new Error('storage database'),true)
 t.onSaveRecovered=()=>{if(['space','storage'].includes(code))clearFault()}
 const paint=()=>{
   if(Date.now()-lastProbe>45000)key=undefined
   const entries=healthRows(t,key)
   const stamp=JSON.stringify(entries)
   if(same===stamp)return
   same=stamp
   rows.replaceChildren(...entries.map(([name,value])=>{
    const row=document.createElement('div'),span=document.createElement('span'),v=document.createElement('b')
    span.textContent=name;v.textContent=value
    if(['正常','已连接','就绪','已同步'].includes(value))v.classList.add('green')
    row.append(span,v);return row
   }))
 }
 const diagnose=async()=>{
   if(check.disabled)return
   check.disabled=true
   try{
     const result=await Promise.allSettled([
       bridgeStatus(true,true),
       t.bridge.read(true),
       t.cache.get('local','options')
     ])
     key=result[0].value||null;lastProbe=Date.now();onKeys(key)
     if(result[2].status==='rejected')report(result[2].reason)
     else if(t.storageError){
       await t.writes.retry(Date.now(),true)
       if(t.storageError)await t.persist(true)
     }
     if(result[1].status==='rejected')report(result[1].reason)
     else{
       if(t.s.active&&!t.synced)await t.sync()
       if(code==='connection'&&!t.bridge.lost&&(!t.s.active||t.synced))clearFault()
     }
     paint()
   }catch(e){report(e,true)}finally{check.disabled=false}
 }
 check.onclick=diagnose
 copy.onclick=async()=>{
   const list=['Pulse '+t.config.columns+'K',...healthRows(t,key).map(p=>p.map(v=>tr(v)).join('  '))]
   if(code)list.push('code '+code)
   try{await navigator.clipboard.writeText(list.join('\n'));toast('已复制运行状态')}
   catch{toast('请在运行状态中选择文本复制。',true)}
 }
 window.addEventListener('error',e=>{if(e.error)report(e.error,true)})
 window.addEventListener('unhandledrejection',e=>report(e.reason,true))
 return {report,paint:()=>{if(panel.getClientRects().length)paint()}}
}
