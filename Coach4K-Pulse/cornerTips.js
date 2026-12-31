import {locale,tr} from './i18n.js'
import {localClient,bridgeStatus} from './bridge.js'
import {serviceStatus} from './health.js'

const $=id=>document.getElementById(id)
const copy=(zh,en)=>[zh,en]
const label=v=>Array.isArray(v)?v[locale()==='en'?1:0]:tr(v||'')
const steps={
 desk:['点「开始训练」跟随推荐，或从曲库选下一首。','Start training for a pick, or choose a chart in Library.'],
 plan:['调整阶段和键型权重，保存后用于下一首。','Adjust stages and pattern weights. Save to apply them to your next pick.'],
 'songs:list':['搜索曲名或输入 bpm>180。点「下一首」直接选谱。','Search by title or try bpm>180. Use Next to pick a chart.'],
 'songs:favorites':['点星标取消收藏，点「入队」按顺序练习。','Click a star to remove a favorite. Queue charts to practice in order.'],
 'songs:range':['加歌后点「读取本机曲库」或选择 osu!.db。','Refresh the local library or select osu!.db after adding songs.'],
 'songs:rate':['选谱后设定倍速，默认生成整曲。','Pick a chart and a rate. Full song is the default.'],
 'songs:blocked':['在这里恢复已拉黑的谱面。','Restore blocked charts here.'],
 'songs:packs':['选择曲包，点「下载并安装」放入 Songs。','Choose a pack and click Download & install.'],
 'log:daily':['切换日期查看当天每一局的成绩。','Pick a date to review each play.'],
 'log:skills':['点键型所在行，查看它的成长曲线。','Select a pattern row to view its progress.'],
 'log:form':['对照近期表现，查看今天的状态变化。','See how today compares with recent sessions.'],
 'log:report':['按周期对比训练量和成绩。','Compare training volume and results across periods.'],
 'log:song':['选一张谱查看历次成绩。','Choose a chart to review its score history.'],
 'log:holds':['对照长条头尾的偏移，检查按下和松开的时机。','Compare hold heads and tails to check press and release timing.'],
 'log:replays':['导入 .osr，补齐分轨成绩。','Import an .osr replay to fill in lane stats.'],
 prefs:['在这里设置快捷键、叠加层和页面提示。','Customize shortcuts, overlays and page tips here.']
}
const key='pulse.pageTips.v1'
export function cornerTips(t,actions){
 let config={}
 try{config=JSON.parse(localStorage.getItem(key))||{}}catch{}
 const seen=new Set(Array.isArray(config.seen)?config.seen:[])
 const muted=new Set(Array.isArray(config.muted)?config.muted:[])
 const box=$('coachTip'),help=$('guideTipsOn'),errors=$('issueTipsOn')
 const issues=new Map(),closed=new Set(),leaving=new Set()
 let ready=false,screen='',paused=false,current,feedback,timer,expire,last=-Infinity,probeAt=-Infinity,probing=false
 help.checked=config.guides!==false
 errors.checked=config.errors!==false
 function save(){
   try{localStorage.setItem(key,JSON.stringify({guides:help.checked,errors:errors.checked,seen:[...seen],muted:[...muted].slice(-80)}))}catch{}
 }
 function blocked(){return !ready||paused||document.hidden||t.sleeping||leaving.size>0||!!document.querySelector('dialog[open]')}
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 const canMove=()=>!reduce.matches&&!document.body.classList.contains('noMotion')&&!!box.animate
 let arrival,departure,clock,remaining=0,started=null
 function hold(pause){
   if(!current||pause===(started===null))return
   if(pause){
     clearTimeout(expire)
     remaining=Math.max(0,remaining-(performance.now()-started))
     started=null
     clock?.pause()
   }else{
     started=performance.now()
     clock?.play()
     expire=setTimeout(()=>close(),remaining)
   }
 }
 function show(duration){
   box.inert=false;box.hidden=false
   remaining=duration;last=performance.now()
   if(canMove()){
     arrival=box.animate([
       {opacity:0,transform:'translate(-6px, 15px) scale(.976)'},
       {opacity:1,transform:'none'}
     ],{duration:260,easing:'cubic-bezier(.2,.86,.26,1)',fill:'backwards'})
     clock=$('tipTime').animate([{transform:'scaleX(1)'},{transform:'scaleX(0)'}],{duration,fill:'both'})
   }
   hold(false)
   if(box.matches(':hover,:focus-within'))hold(true)
 }
 function clearBox(){
   box.hidden=true
   for(const motion of [arrival,departure,clock])motion?.cancel()
   arrival=departure=clock=null
 }
 function hide(immediate=false){
   clearTimeout(expire);started=null;current=null
   if(box.hidden)return
   if(immediate||!canMove()){clearBox();return}
   if(departure)return
   box.inert=true
   clock?.pause()
   const style=getComputedStyle(box)
   const from={opacity:style.opacity,transform:style.transform}
   arrival?.cancel()
   const exit=departure=box.animate([from,{opacity:0,transform:'translateY(8px) scale(.985)'}],
     {duration:145,easing:'cubic-bezier(.4,0,.85,.55)',fill:'forwards'})
   const finish=()=>{if(departure===exit){clearBox();tick()}}
   exit.finished.then(finish,finish)
 }
 function close(permanent=false){
   if(!current)return
   if(current.guide){seen.add(screen);save()}
   if(current.problem){
     closed.add(current.id)
     if(permanent){muted.add(current.id);save()}
   }
   hide();tick()
 }
 function choose(){
   if(help.checked&&!seen.has(screen)&&steps[screen])return {id:screen,guide:true,text:steps[screen]}
   if(feedback){
     const f=feedback;feedback=null
     if((!f.problem||errors.checked&&!muted.has(f.id))&&f.until>performance.now())return f
   }
   if(errors.checked)for(const item of issues.values()){
     if(!closed.has(item.id)&&!muted.has(item.id)&&(!item.page||item.page===screen))return item
   }
 }
 function localize(){
   if(!current)return
   $('toast').textContent=label(current.text)
   $('tipBody').textContent=label(current.detail)
   $('tipAction').textContent=label(current.cta)
 }
 function tick(){
   clearTimeout(timer)
   if(blocked()){
     if(current?.problem&&!current.page&&!issues.has(current.id))feedback=current
     if(current||departure)hide(true)
     return
   }
   if(current||departure)return
   const wait=last+1000-performance.now()
   if(wait>0){timer=setTimeout(tick,Math.ceil(wait));return}
   const item=choose()
   if(!item)return
   current=item
   box.dataset.kind=item.guide?'guide':item.problem?'error':'message'
   localize()
   $('toast').classList.toggle('error',!!item.problem)
   $('tipBody').hidden=!item.detail
   $('tipMute').hidden=!item.problem
   $('tipAction').hidden=!item.action||item.id==='images'
   $('reloadSongs').hidden=item.id!=='images'
   $('tipTools').hidden=!item.problem&&!item.action
   show(item.guide?4200:item.problem?12500:2600)
 }
 function issue(id,on,text,detail,cta,action,page){
   if(!on){
     if(!issues.delete(id))return
     closed.delete(id)
     if(current?.id===id)hide()
   }else{
     const prior=issues.get(id)
     if(prior&&prior.page===page&&label(prior.text)===label(text)&&label(prior.detail)===label(detail)&&label(prior.cta)===label(cta))return
     issues.set(id,{id,text,detail,cta,action,problem:true,page})
     if(current?.id===id)hide()
   }
   tick()
 }
 function page(next){
   if(next===screen)return
   screen=next;closed.clear()
   if(current?.guide||current?.page&&current.page!==next)hide()
   if(!['prefs','desk'].includes(next))issue('keys',false)
   else if(issues.has('keys'))issues.get('keys').page=next
   tick()
   probe()
 }
 function keys(state){
   const status=serviceStatus(state,t.config.columns)
   const need=screen==='prefs'&&t.config.hotkeys
   const msg=status==='离线'?copy('双击插件目录里的 PulseBridge.exe，保持教练面板打开。','Run PulseBridge.exe from the plug-in folder. Keep Coach open.'):status
   issue('keys',need&&status!=='已连接',copy('游戏内快捷键不可用','In-game shortcuts unavailable'),msg,copy('查看快捷键','Shortcuts'),actions.keys,screen)
 }
 async function probe(){
   if(!ready||!localClient||probing||!errors.checked||muted.has('keys')||screen!=='prefs'||blocked())return
   if(!t.config.hotkeys||!t.s.active&&screen!=='prefs'){issue('keys',false);return}
   if(performance.now()-probeAt<30000)return
   probing=true;probeAt=performance.now()
   try{
     keys(await bridgeStatus(true))
   }catch{keys(null)}finally{probing=false}
 }
 function state(s){
   if(paused!==!!s.playing){paused=!!s.playing;tick()}
   if(!ready||paused)return
   if(issues.has('keys')&&(!t.config.hotkeys||screen==='desk'&&!t.s.active))issue('keys',false)
   issue('rating',!!s.scan?.error&&!s.scan.running,copy('评级中断','Rating stopped'),copy('检查曲库连接后补算缺失。','Check the library connection and retry missing charts.'),copy('更新曲库','Library'),actions.range)
   issue('keysDb',screen==='prefs'&&t.ready&&t.config.multiKey&&!t.allKeys,
     copy('其他键数还未载入','Load other key counts'),copy('重新选择 osu!.db，保留已有评级。','Choose osu!.db again to keep your ratings.'),'osu!.db',actions.db,'prefs')
   if(t.bridge?.lost)issue('bridge',true,copy('tosu 连接中断','tosu disconnected'),copy('启动 tosu 后检查连接。','Start tosu and check the connection.'),copy('检测','Check'),actions.check)
   else issue('bridge',false)
   if(performance.now()-probeAt>=30000)probe()
 }
 function images(on){
   issue('images',on,copy('无法显示谱面背景？','Missing backgrounds?'),
     copy('启动 PulseBridge.exe，右键托盘图标，选「关联本机曲库」。选择游戏目录中的 osu!.db，再点下方重试。','Start PulseBridge.exe. Right-click the tray icon, link the library and choose osu!.db next to Songs. Then retry.'),
     '',actions.images,screen)
 }
 box.onclick=e=>{
   e.stopPropagation()
   const b=e.target.closest('button')
   if(!b||!current)return
   const action=current.action
   close(b.id==='tipMute')
   if(['tipAction','reloadSongs'].includes(b.id))action?.()
 }
 box.addEventListener('pointerenter',()=>hold(true))
 box.addEventListener('pointerleave',()=>hold(box.matches(':focus-within')))
 box.addEventListener('focusin',()=>hold(true))
 box.addEventListener('focusout',e=>hold(box.contains(e.relatedTarget)||box.matches(':hover')))
 function configure(reset,showGuides=false){
   if(reset){help.checked=errors.checked=true;muted.clear();closed.clear()}
   if(reset||showGuides)seen.clear()
   save();hide();tick();probe()
 }
 help.onchange=errors.onchange=function(e){e.stopPropagation();configure(false,this===help&&help.checked)}
 $('resetTips').onclick=e=>{e.stopPropagation();configure(true)}
 document.addEventListener('visibilitychange',tick)
 const dialogs=new MutationObserver(changes=>{
   for(const {target} of changes)if(!target.open){
     for(const a of target.getAnimations()){
       if(a.transitionProperty!=='opacity'||leaving.has(a))continue
       leaving.add(a)
       const done=()=>{leaving.delete(a);tick()}
       a.finished.then(done,done)
     }
   }
   tick()
 })
 for(const d of document.querySelectorAll('dialog'))dialogs.observe(d,{attributes:true,attributeFilter:['open']})
 const sheet=()=>document.querySelector('#analysisTabs [aria-pressed="true"]')?.dataset.sheet||'daily'
 new MutationObserver(()=>{if(screen.startsWith('log:'))page('log:'+sheet())}).observe($('analysisTabs'),{attributes:true,subtree:true,attributeFilter:['aria-pressed']})
 return {page:(name,tab)=>page(name==='log'?'log:'+sheet():name==='songs'?'songs:'+tab:name),images,keys,state,localize,
   start(){ready=true;tick();probe()},
   bridge(off=true){
     if(!off){issue('installBridge',false);return}
     const id='installBridge'
     closed.delete(id)
     issue(id,true,copy('下载并安装需要 PulseBridge.exe','Open PulseBridge.exe to install packs'),
       copy('在插件目录启动助手后，再点「下载并安装」。','Run it from the plug-in folder and retry.'),
       copy('打开 PulseBridge','Open PulseBridge'),actions.startBridge,screen)
     tick()
   },
   notify(msg,error,code){
     const text=String(msg),id='msg:'+(code||String(msg).replace(/\d+/g,'#').slice(0,95))
     if(error&&(!errors.checked||muted.has(id)))return
     feedback={text,id,problem:!!error,until:performance.now()+(error?30000:9000)}
     tick()
   }
 }
}
