import {planRange,quickStyles,actionNames} from './plan.js?v=240'
const $=id=>document.getElementById(id)
const key='walkthrough-1'
const titles=['读取本机曲库','设定训练范围','试一下快捷键','在游戏里查看']
const labels=actionNames
export function keyNotice(){
 const banner=$('keyState').cloneNode(true)
 banner.removeAttribute('id')
 return banner
}
export function shortcut(e,hot){
 if(e.repeat||!e.ctrlKey||!e.altKey||e.metaKey||e.isComposing||e.getModifierState?.('AltGraph'))return
 if(['Equal','NumpadAdd'].includes(e.code)||['+','=','＋'].includes(e.key))return 'harder'
 if(['Minus','NumpadSubtract'].includes(e.code)||['-','−'].includes(e.key))return 'easier'
 if(/^Numpad[1-6]$/.test(e.code))return quickStyles[Number(e.code.slice(-1))-1]
 const code=e.code?.match(/^(?:Key|Digit)([A-Z0-9])$/)?.[1]||e.key.toUpperCase()
 return Object.keys(hot).find(k=>hot[k]===code)||quickStyles[Number(code)-1]
}
export function guide(trainer,done){
 const dialog=$('guide'),host=$('walkSpace'),next=$('guideNext'),prev=$('guidePrev'),origins=new Map()
 let i=0,repeat=false,linked=false,practice=false,manual=false
 function mount(id,to=host){
   const node=$(id)
   if(!origins.has(node))origins.set(node,[node.parentElement,node.nextSibling])
   to.append(node)
 }
 function restore(){
   for(const [node,[p,after]] of [...origins].reverse())p.insertBefore(node,after?.parentNode===p?after:null)
   origins.clear()
 }
 function hint(text,error=false){
   $('walkAlert').hidden=!text
   $('walkAlert').classList.toggle('issue',error)
   $('walkAlert').textContent=text
 }
 function example(op){
   const sample=$('walkSample')
   if(!sample)return
   const answers={title:'已复制歌名',back:'恢复上一首',focus:'训练类型　只练 RC',block:'已拉黑 Afterglow　再按一次恢复',help:'显示快捷键速查表',copy:'已复制 #1196412',skip:'下一首  /  Tech    γ+',harder:'升 1 小段    γ+ 至 δ+',easier:'降 1 小段    γ- 至 δ-',free:'自由练习　记录成绩，暂停推荐和调档',quit:'训练结束    已保存进度'}
   practice=true;next.disabled=false
   sample.textContent=answers[op]||'下一首　'+op
   for(const b of host.querySelectorAll('[data-practice]'))b.classList.toggle('pressed',b.dataset.practice===op)
 }
 function present(index){
   restore();host.replaceChildren();hint('')
   i=index;dialog.dataset.step=i
   $('guideTitle').textContent=titles[i]
   $('walkIndex').textContent='0'+(i+1)+'   /   04'
   Array.from(dialog.querySelectorAll('.walkSteps i')).forEach((s,j)=>s.classList.toggle('ready',j<=i))
   prev.hidden=!i||(!repeat&&linked&&i===2)
   next.disabled=false;next.hidden=false
   next.textContent=i===3?(repeat?'完成':manual?'去勾选曲目':'进入今日训练'):'下一步'
   let sub=''
   if(i===0){
     sub=linked?'已连接 '+trainer.catalog.size.toLocaleString()+' 张 4K 谱，数据已保存在本机。':
       typeof window.showDirectoryPicker==='function'?'启动 osu!stable，选择游戏目录或 osu!.db。':'启动 osu!stable，选择游戏目录中的 osu!.db 文件。'
     if(linked)host.innerHTML='<div class="walkTip">在「设置」更新曲库，已有评级自动沿用。</div>'
     else{mount('pathForm');next.disabled=!trainer.pendingDb}
   }else if(i===1){
     if(linked){
       sub='按局数、键数或时长设定目标。'
       const c=trainer.config
       for(const t of c.stages)if(t.on){
         const row=document.createElement('div');row.className='walkTip'
         row.textContent=t.name+'　'+planRange(t,c)+'　'+t.amount+' '+t.unit
         host.append(row)
       }
     }else{
       sub='首张匹配谱面评级后即可开练。'
       mount('initialOpts');mount('scanbar',$('walkScan'));next.hidden=true
     }
   }else if(i===2){
     sub='按 Ctrl + Alt 组合键，或点击下方任意键。'
     const actions={...trainer.config.hot,harder:'＋',easier:'−'}
     host.innerHTML='<div class="walkKeys"></div><div id="walkSample" role="status">示例范围　γ 至 δ</div>'
     for(const [op,name] of Object.entries(labels)){
       const b=document.createElement('button'),kbd=document.createElement('kbd')
       b.dataset.practice=op;kbd.textContent=actions[op];b.append(kbd,name);host.firstChild.append(b)
     }
     host.prepend(keyNotice())
     const note=document.createElement('p');note.className='caption';note.textContent='Ctrl + Alt + 数字选键型　1 叠　2 切换　3 高速　4 技术　5 耐力　6 长条';host.append(note)
     next.disabled=!practice
   }else{
     sub='在 tosu 游戏内布局添加 Coach4K Pulse，建议尺寸 480 × 282。'
     host.innerHTML='<div class="walkTip"><b>选歌</b>　复制 ID，在游戏中搜索。<br><b>打歌</b>　查看总 KPS、分轨 KPS 或 ACC。<br><b>结算</b>　在「设置」切换 6 种样式，点击预览编辑。</div>'
     if(manual)hint('勾选曲目后保存范围。')
   }
   $('walkSub').textContent=sub
   if(!dialog.open)dialog.showModal()
   $('guideTitle').focus({preventScroll:true});dialog.scrollTop=0
 }
 function open(replay){
   repeat=!!replay;linked=trainer.ready;manual=linked&&trainer.config.scope==='only'&&!trainer.included.size;practice=false
   present(linked&&!repeat?2:0)
 }
 dialog.addEventListener('cancel',e=>{if(!repeat)e.preventDefault()})
 dialog.addEventListener('close',()=>{restore();done()})
 return {
   get active(){return dialog.open},
   async first(){if(!trainer.ready||await trainer.cache.get('local',key)==='linked')open(false)},
   open:()=>open(true),hint,
   source(){if(dialog.open&&i===0){hint('');next.disabled=!trainer.pendingDb}},
   async attached(isManual){
     if(!dialog.open)return
     linked=true;manual=isManual
     await trainer.cache.put('local',key,'linked')
     present(2)
   },
   key(e){
     if(!dialog.open)return false
     if(i===2){
       const op=shortcut(e,trainer.config.hot)
       if(op){e.preventDefault();example(op)}
     }
     return true
   },
   async button(b){
     if(b.dataset.practice){example(b.dataset.practice);return}
     if(b===prev){present(i-1);return}
     if(b===next){
       if(i===3){
         if(!repeat)await trainer.cache.put('local',key,'done')
         dialog.close()
       }else present(i+1)
     }
   }
 }
}
