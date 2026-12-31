import {setPalette} from './libraryColors.js'
import {Bridge,packet,unpackGame} from './tosu.js?v=250'
import {actionNames,quickStyles,day,restorePlan,remaining} from './plan.js?v=250'
import {tr} from './i18n.js'
const busName='Coach4K.Pulse.Menu'
export function menuPresent(redraw){
 if(!globalThis.BroadcastChannel)return ()=>false
 let seen=0
 const bc=new BroadcastChannel(busName)
 bc.onmessage=e=>{
   const had=Date.now()-seen<4200
   if(e.data==='ready')seen=Date.now()
   if(e.data==='bye')seen=0
   if(had!==(Date.now()-seen<4200))redraw()
 }
 bc.postMessage('hello')
 window.addEventListener('pagehide',()=>bc.close(),{once:true})
 return ()=>Date.now()-seen<4200
}
export async function openCoach(){
 const w=window.open(new URL('control.html',location.href),'PulseControl')
 if(w){w.focus();return}
 try{await navigator.clipboard.writeText(new URL('control.html',location.href).href);return '已复制面板网址'}catch{throw Error('请允许浏览器打开训练面板。')}
}
export function paintActions({nodes,put,tag,plan,c,next,local,running,song,done}){
   const decorate=(n,op,allowed,label)=>{
     if(!n)return
     n.dataset.command=op
     n.setAttribute('role','button');n.tabIndex=allowed?0:-1
     n.title=label;n.setAttribute('aria-label',label)
     n.setAttribute('aria-disabled',String(!allowed))
   }
   decorate(tag,'panel',true,tr('打开训练面板'))
   for(const [i,op] of Object.keys(actionNames).entries()){
     if(op==='drill'){
       for(const prefix of ['bind','op']){
         const item=nodes.get(prefix+i)
         if(item)item.hidden=!plan?.drillsEnabled
       }
       if(!plan?.drillsEnabled)continue
     }
     const key=plan?.hot?.[op]||(plan?.hot&&({harder:'＋',easier:'−'})[op])||'–'
     const label=op==='drill'?(plan.drilling?'结束专项':'练上局同类'):op==='copy'&&next&&!(next.bid>0)?'复制推荐歌名':op==='practice'?(plan?.ratePending?'正在生成':'生成 '+(c?.practiceRate??1.1)+'×'):op==='free'?(local?.s.free?'返回计划':'自由练习'):op==='skip'&&done?'再练三首':op==='help'?'收起菜单':actionNames[op]
     const allowed=op==='panel'||op==='help'||running&&(op==='quit'||op==='free'||op==='focus'||
       (op==='drill'?plan.drilling||!!plan.canDrill:['favorite','practice','block'].includes(op)?!!song.md&&(op!=='practice'||!plan?.ratePending):op==='skip'&&done||!done&&!local.s.free&&
       (op==='back'?plan.canUndo:op==='copy'?!!next:op==='harder'||op==='easier'||!!next)))
     const name=nodes.get('op'+i)
     if(!c?.layouts?.keys?.['op'+i]?.text)put('op'+i,label)
     const desc=tr(label)+(['favorite','practice','block'].includes(op)&&song.title?'　'+tr('当前选曲')+' '+song.title+' ['+song.diff+']':['copy','title'].includes(op)&&next?'　'+tr('推荐')+' '+next.title:'')
     decorate(put('bind'+i,key),op,allowed,desc)
     decorate(name,op,allowed,desc)
   }
   quickStyles.forEach((name,i)=>decorate(nodes.get('quick'+i),name,running&&!done&&!local.s.free,tr(name)))
}
export function bindActions(hud,read,collapse,notify){
 let pending=false
 async function use(op){
   if(pending||!op)return
   const {plan,local,song,channel}=read()
   pending=true
   try{
     if(op==='panel'){const text=await openCoach();if(text)notify(text);return}
     if(op==='help'){collapse();return}
     if(!local?.s.active||![5,13].includes(song.scene))return
     if(['copy','title'].includes(op)){
        const next=local.pool.find(a=>a.id===local.s.current)
        const id=op==='copy'&&next?.bid>0
        const value=id?next?.bid:next?.title
        if(!value)return
        try{await navigator.clipboard.writeText(String(value))}catch{throw Error('请在训练面板复制。')}
        notify(id?'已复制谱面 ID':'已复制歌名');return
     }
     if(op==='skip'&&remaining(local.s,local.c,local.pool).celebrate)op='more'
     await channel.quick(plan,op==='quit'?'stop':op,song.md)
   }catch(e){notify(e.message)}finally{pending=false}
 }
 const run=e=>{
   const node=e.target.closest('[data-command]')
   if(!node||hud.hidden||node.getAttribute('aria-disabled')!=='false'||node.hidden||node.hasAttribute('data-removed'))return
   e.preventDefault();use(node.dataset.command)
 }
 hud.addEventListener('click',run)
 hud.addEventListener('keydown',e=>{if(['Enter',' '].includes(e.key)&&!e.repeat)run(e)})
}
export function startMenu({hud,mount,hide,put,nodes,appearance}){
 document.body.classList.add('companion')
 const standalone=window.top===window&&!/obs|cef|electron|streamlabs/i.test(navigator.userAgent)
 const handle=document.createElement('button')
 handle.className='menuHandle'
 handle.type='button';handle.hidden=true
 const bc=globalThis.BroadcastChannel?new BroadcastChannel(busName):null
 const ping=()=>bc?.postMessage('ready')
 const heartbeat=setInterval(ping,1600)
 if(bc)bc.onmessage=e=>{if(e.data==='hello')ping()}
 ping()
 let plan,local,song={},stamp=0,visible=true,timer,tip='',expires=0
 const notify=m=>{
   tip=m;expires=Date.now()+3400;clearTimeout(timer);timer=setTimeout(draw,3450);draw()
 }
 function draw(){
   const select=[5,13].includes(song.scene)
   const enabled=!!local?.s.active&&local.s.date===day()
   const running=enabled&&select
   const now=Date.now(),show=plan?.helpUntil>now
   const idle=standalone&&!select&&![2,7].includes(song.scene)
   if(!idle&&!select&&(!show||!enabled||![2,7].includes(song.scene)))return hide()

   const c=local?.c,next=local?.pool.find(a=>a.id===local.s.current)
   const done=enabled&&remaining(local.s,c,local.pool).celebrate
   mount('keys',{columns:c?.columns,layouts:c?.layouts,laneOrder:c?.laneOrder})
   const compact=(select||idle)&&(!visible||!enabled)
   hud.classList.toggle('compactMenu',compact)
   handle.hidden=!compact
   if(compact){
     if(handle.parentNode!==hud)hud.append(handle)
     handle.dataset.command=enabled?'help':'panel'
     handle.textContent=tr(enabled?'展开菜单':'打开训练面板')+' ↗'
     handle.setAttribute('aria-disabled','false')
     return
   }
   if(tip&&now>=expires)tip=''
   const status=tip||((now-plan?.feedback?.at)<3400&&plan?.feedback?.message)
   const title=status||(running?song.title||'快捷操作':idle?'等待选歌':enabled?'快捷键':'打开训练面板 ↗')
   const tag=put('tag',title,!status&&running&&!!song.title)
   tag.title=title
   paintActions({nodes,put,tag,plan,c,next,local,running,song,done})
 }
 bindActions(hud,()=>({plan,local,song,channel}),()=>{visible=!visible;draw()},notify)
 const channel=new Bridge(v=>{
   const prior=plan
   plan=v.plan
   setPalette(plan?.cfg?.palette)
   appearance(v.styles,plan?.language)
   local=restorePlan(plan,v.history)
   if(plan?.state?.startedAt!==prior?.state?.startedAt)visible=true
   if(plan?.helpAt>stamp){
     if([5,13].includes(song.scene)&&stamp&&Date.now()-plan.helpAt<2000)visible=!visible
     else if([5,13].includes(song.scene)&&!stamp&&prior&&Date.now()-plan.helpAt<2000)visible=!visible
     stamp=plan.helpAt
     if(plan.helpUntil>Date.now())setTimeout(draw,plan.helpUntil-Date.now()+5)
   }
   draw()
 },()=>{local=null;draw()})
 const disconnect=packet('/websocket/v2',p=>{
   const newScene=p.state?.number
   if(newScene===song.scene&&!([5,13].includes(newScene)&&song.md!==(p.beatmap?.checksum||'').toLowerCase()))return
   song=unpackGame(p);draw()
 },()=>{song={};draw()})
 draw()
 channel.start()
 window.addEventListener('pagehide',()=>{clearInterval(heartbeat);bc?.postMessage('bye');bc?.close();channel.close();disconnect()},{once:true})
}
