import {tr,locale} from './i18n.js'

export const rowUnit=(n,unit)=>n===1&&unit==='张谱面'&&locale()==='en'?'chart':tr(unit)

export function pageControls(host,index,total,size,pack=false,key=pack?'packsPage':'page',unit=''){
 const last=Math.max(1,Math.ceil(total/size))
 const stamp=[index,total,size,pack,key,unit,document.documentElement.lang].join('/')
 if(host.dataset.pageStamp===stamp&&host.childElementCount)return
 host.dataset.pageStamp=stamp
 host.replaceChildren()
 host.hidden=!total||pack&&last===1
 if(host.hidden)return
 const part=(tag,caption,css='')=>{
   const node=document.createElement(tag)
   node.className=css
   node.textContent=caption
   host.append(node)
   return node
 }
 if(!pack)part('span',unit?total.toLocaleString('en-US')+' '+rowUnit(total,unit):tr('共 '+total.toLocaleString('en-US')+' 张'))
 if(last===1)return
 const step=(name,target)=>{
   const b=part('button',tr(name),'small')
   b.type='button'
   b.dataset[key]=target
   b.disabled=target===index||target<0||target>=last
   return b
 }
 step('首页',0)
 step('上一页',index-1)
 const field=part('input','','pageNumber')
 field.type='text'
 field.inputMode='numeric'
 field.autocomplete='off'
 field.maxLength=12
 field.setAttribute('aria-label',tr('页码'))
 field.value=String(index+1)
 field.style.width=(Math.max(3,String(last).length)+2.4)+'ch'
 part('span','/ '+last,'pageTotal')
 const jump=part('button',tr('跳转'),'small jumpPage')
 jump.type='button'
 // Update before the existing page handler runs, for clicks and keyboard activation.
 jump.onclick=e=>{
   const value=field.value.trim().normalize('NFKC')
   const target=/^\d+$/.test(value)?Math.min(last,Math.max(1,Number(value))):index+1
   field.value=String(target)
   if(target===index+1){e.stopPropagation();field.focus();field.select();return}
   jump.dataset[key]=target-1
 }
 field.onfocus=()=>field.select()
 field.onkeydown=e=>{
   if(e.isComposing||!['Enter','Escape'].includes(e.key))return
   e.preventDefault();e.stopPropagation()
   if(e.key==='Enter'){if(!e.repeat)jump.click()}
   else{field.value=String(index+1);field.blur()}
 }
 step('下一页',index+1)
 step('末页',last-1)
}
