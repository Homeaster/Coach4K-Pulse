import {toneLabel} from './libraryColors.js'
import {actionNames,quickStyles} from './plan.js?v=250'
import {tr} from './i18n.js'

export const cardOps=['more','stop','skip','back','free','focus','harder','easier','block','favorite','practice','drill',...quickStyles]
export function comparePick(next,song){
 if(!next||!song)return ''
 const leadIn=song.scene===2&&song.nativeMania&&!song.watching&&!song.total&&!song.paused&&
   (!Number.isFinite(song.first)||song.pos<=song.first+200)
 if(!leadIn&&![5,13].includes(song.scene))return ''
 const same=next.md&&song.md?next.md===song.md:next.bid>0&&song.bid===next.bid
 if(same){
   if(!song.selectedMode||!next.mode)return ''
   if(song.selectedMode!==next.mode)return next.mode==='DT'?'! 未开启 DT':next.mode==='HT'?'! 未开启 HT':'! 请切回原速'
   return leadIn?'':'已选中推荐难度'
 }
 if(leadIn)return ''
 if((next.sid>0&&next.sid===song.sid)||(next.title&&song.title&&next.title===song.title&&next.diff!==song.diff))return '! 核对难度'
 return ''
}

export function quickMenu(root,read,run,onError){
 const btn=document.createElement('button'),box=document.createElement('div')
 btn.type='button';btn.className='quickToggle'
 btn.setAttribute('aria-controls',root.id+'List')
 btn.setAttribute('aria-expanded','false')
 box.className='quickList';box.id=root.id+'List';box.hidden=true
 root.append(btn,box)
 let pending=false,fingerprint=''
 function close(){
   box.hidden=true;btn.setAttribute('aria-expanded','false')
 }
 function update(){
   const d=read()
   const label=tr('快捷操作')
   btn.title=label;btn.setAttribute('aria-label',label)
   btn.textContent=root.id==='quickHud'?'•••':label+' ▾'
   const v=[d?.next?.id,d?.free,d?.done,d?.active,d?.back,d?.drilling,d?.canDrill,document.documentElement.lang].join('/')
   root.hidden=!d
   if(v!==fingerprint||!d){close();fingerprint=v}
 }
 function open(){
   const d=read()
   if(!d||pending)return
   box.replaceChildren()
   const actions=['copy','title','skip','back','easier','harder','free','focus','block','favorite','practice','drill',...quickStyles]
   for(const op of actions){
     if(op==='drill'&&!d.canDrill&&!d.drilling)continue
     const b=document.createElement('button')
     b.type='button';b.dataset.fast=op
     const index=quickStyles.indexOf(op)
     const name=op==='free'?(d.free?'返回计划':'自由练习'):op==='drill'?(d.drilling?'结束专项':'练上局同类'):op==='practice'?'生成倍速谱':op==='favorite'?'收藏或取消':op==='block'?'拉黑推荐曲':op==='focus'?'切换 RC / LN':index>=0?op:actionNames[op]
     b.textContent=tr(name)
     if(index>=0){b.className='pickStyle';toneLabel(b,op)}
     b.disabled=op==='free'||op==='focus'||op==='drill'&&d.drilling?false:d.done||d.free||
       (['copy','title','skip','block','favorite','practice'].includes(op)&&!d.next)||(op==='copy'&&!(d.next?.bid>0))||(op==='back'&&!d.back)||
       (index>=0&&d.styles&&!d.styles.includes(op))
     const hot=d.hot?.[op]||({easier:'−',harder:'＋'})[op]
     if(hot&&d.hot)b.title='Ctrl + Alt + '+hot
     box.append(b)
   }
   box.hidden=false;btn.setAttribute('aria-expanded','true')
   if(!btn.matches(':hover'))box.querySelector('button:enabled')?.focus()
 }
 root.addEventListener('click',async e=>{
   e.stopPropagation()
   const b=e.target.closest('button')
   if(!b||b.disabled||pending)return
   if(b===btn)return box.hidden?open():close()
   const d=read(),op=b.dataset.fast
   close()
   if(!op||!d)return
   pending=true;btn.disabled=true
   try{await run(op,d)}catch(e){onError(e)}finally{pending=false;btn.disabled=false}
 })
 document.addEventListener('pointerdown',e=>{if(!root.contains(e.target))close()},true)
 document.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&!box.hidden){e.preventDefault();e.stopPropagation();close();btn.focus()}
 },true)
 root.addEventListener('focusout',e=>{if(e.relatedTarget&&!root.contains(e.relatedTarget))close()})
 return {update,close}
}
