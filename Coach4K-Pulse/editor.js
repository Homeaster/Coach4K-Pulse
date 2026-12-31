import {prepareArtwork,discardDraft,keepArtwork} from './artwork.js'
import {layoutsFor,cleanLayouts,cleanPiece,styleNames,sceneFor} from './layouts.js?v=250'

const $=id=>document.getElementById(id)
const bound=(v,lo,hi)=>Math.max(lo,Math.min(v,hi))
const round=x=>Math.round(x*10)/10
const copy=value=>structuredClone(value)
const defKeys={total:'rate',lanes:'value0',accuracy:'value0',select:'kind',keys:'scene',brief:'brief',finish:'finishTitle',warning:'hot',replay:'watchRate'}
const inputTags='input,select,textarea,[contenteditable]'
function colorHex(value){
 const rgb=value.match(/\d+(\.\d+)?/g)
 return rgb&&rgb.length>=3?'#'+rgb.slice(0,3).map(c=>Math.round(+c).toString(16).padStart(2,'0')).join(''):'#c0fe64'
}
import {tr,layoutText} from './i18n.js'
export function createEditor({sample,visual,save}){
 const modal=$('layoutEditor'),frame=$('layoutFrame')
 const themes=[...$('layoutTheme').querySelectorAll('[data-theme]')],surface=$('layoutSurface')
 let appearance={},columns=4,laneOrder,layouts=layoutsFor()
 let style='',key='',data={},start='',real=false,saving=false,drag=null,doc,undo=[],redo=[],group=null
 const spec=()=>layouts[style].find(s=>s.key===key)
 const props=()=>data[style]?.[key]||{}
 const node=()=>doc?.getElementById(key)
 const snap=()=>({style,key,data:copy(data),appearance:{...appearance}})
 const changed=()=>JSON.stringify(data)!==start||Object.keys(appearance).length>0
 const look=()=>({theme:themes[0].dataset.theme,surface:surface.options[0].value,...visual(),...appearance})
 const notice=(text='',error=false)=>{
   $('layoutStatus').textContent=text
   $('layoutStatus').classList.toggle('error',error)
 }
 const groupChoices={select:'选歌',play:'打歌',results:'结算',keys:'提示',brief:'提示',warning:'提示',replay:'打歌',finish:'结算'}
 for(const category of ['选歌','打歌','结算','提示']){
   const groupEl=document.createElement('optgroup')
   groupEl.label=category
   for(const [id,title] of Object.entries(styleNames)){
     if(groupChoices[sceneFor(id)]===category)groupEl.append(new Option(title,id))
   }
   $('layoutPage').append(groupEl)
 }
 function controls(){
   $('undoPart').disabled=real||saving||!undo.length
   $('redoPart').disabled=real||saving||!redo.length
   $('resetLayout').disabled=real||saving||!data[style]
   $('inspector').disabled=real||saving
   const current=look()
   for(const button of themes){
     button.disabled=saving
     button.setAttribute('aria-pressed',button.dataset.theme===current.theme)
   }
   surface.disabled=saving
   surface.value=current.surface
   $('saveLayout').disabled=saving||!frame.contentWindow.previewLayout
   $('layoutPage').disabled=$('layoutClose').disabled=$('cancelLayout').disabled=$('realView').disabled=saving
   $('realView').setAttribute('aria-pressed',real)
   $('realView').querySelector('span').textContent=real?'继续编辑':'实际效果'
   $('moveHint').textContent=real?'模拟数据':'拖动改位置，双击改字，方向键微调'
   const n=Object.values(data[style]||{}).filter(x=>x.hide).length
   $('hideCount').textContent=n?tr('已隐藏 '+n+' 项'):''
 }
 function refreshPicker(){
   const picker=$('pieceList')
   const items=layouts[style].map(p=>{
     const text=data[style]?.[p.key]?.text
     const title=text&&p.text!==null?text+' ('+tr(p.label)+')':tr(p.label)
     const item=new Option((data[style]?.[p.key]?.hide?tr('已隐藏')+'　':'')+title,p.key)
     item.setAttribute('translate','no')
     return item
   })
   picker.replaceChildren(...items);picker.value=key
   $('switchTarget').replaceChildren(...items.filter(n=>n.value!==key).map(n=>new Option(n.text,n.value)))
 }
 function inspect(focus=null){
   const a=spec(),p=props()
   const val=(id,x)=>{if(focus!==id)$(id).value=x}
   $('layoutPage').value=style
   $('pieceList').value=key
   $('textBlock').hidden=a.text===null||!!p.picture
   $('fontBlock').hidden=!!p.picture||!!a.width
   $('clearImage').hidden=!p.picture
   $('pickImage').textContent=p.picture?'更换图片':'替换为图片'
   val('partFont',p.font||'')
   val('pieceText',p.text??layoutText(style,a)??'')
   val('partX',round(p.x??a.x));val('partY',round(p.y??a.y))
   const panel=key==='panel'||!!p.picture
   $('panelDimensions').hidden=!panel
   $('sizeLabel').textContent=panel?'缩放':'大小'
   $('sizeValue').setAttribute('aria-label',panel?'底色缩放百分比':'大小百分比')
   if(panel){
     val('partWidth',p.width??a.width);val('widthValue',p.width??a.width)
     val('partHeight',p.height??a.height);val('heightValue',p.height??a.height)
   }
   val('partSize',p.s??100);val('sizeValue',p.s??100)
   val('partAlpha',p.a??100);val('alphaValue',p.a??100)
   $('motionBlock').hidden=key!=='scan'||!!p.picture
   $('partMotion').checked=!p.still
   const el=node()
   let color=p.color
   if(!color&&el){
     const css=doc.defaultView.getComputedStyle(el)
     color=colorHex(['panel','tile','rule','judgeBox'].includes(a.type)?css.backgroundColor:css.color)
   }
   val('partTint',color||'#c0fe64')
   $('tintLabel').textContent=p.color?.toUpperCase()||'跟随样式'
   $('clearTint').disabled=!p.color
   $('togglePart').classList.toggle('restore',!!p.hide)
   $('togglePart').textContent=p.hide?'恢复显示':'隐藏元素'
   $('resetPart').disabled=!Object.keys(p).length
   controls()
 }
 function paint(){
   if(!frame.contentWindow.previewLayout||!modal.open)return
   const d=sample(style)
   d.layouts=data
   if(!real&&d.scene===2){d.showKps=true;d.liveOffsets=true}
   frame.contentWindow.previewLayout({style:look(),sample:d,edit:!real})
   const selected=doc.querySelector('[data-selected]')
   if(selected!==node())selected?.removeAttribute('data-selected')
   node()?.toggleAttribute('data-selected',!real)
   $('editWaiting').hidden=true
 }
 function choose(page,id){
   style=page
   key=layouts[style].some(p=>p.key===id)?id:defKeys[style]||'bias'
   group=null;drag=null
   refreshPicker();paint();inspect()
 }
 function remember(prev,id=null){
   if(!id||id!==group){
     undo.push(prev)
     if(undo.length>100)undo.shift()
   }
   group=id;redo.length=0
   notice(changed()?'未保存':'')
 }
 function revert(source,dest){
   if(real||saving||!source.length)return
   dest.push(snap())
   const state=source.pop()
   data=state.data;appearance=state.appearance;choose(state.style,state.key)
   notice(changed()?'未保存':'')
 }
 function setLook(field,value){
   if(saving||look()[field]===value)return
   const before=snap()
   if(visual()[field]===value)delete appearance[field]
   else appearance[field]=value
   remember(before);paint();inspect()
 }
 function modify(patch,opts={}){
   if(real||saving)return
   const prev=props(),next=cleanPiece(spec(),opts.reset?{}:{...prev,...patch})
   if(JSON.stringify(prev)===JSON.stringify(next))return
   const before=opts.record===false?null:snap()
   const current={...data[style]}
   if(Object.keys(next).length)current[key]=next
   else delete current[key]
   if(Object.keys(current).length)data[style]=current
   else delete data[style]
   if(before)remember(before,opts.group)
   if(prev.text!==next.text||prev.hide!==next.hide||prev.picture!==next.picture)refreshPicker()
   paint();inspect(opts.focus)
 }
 function toggle(){
   const hidden=props().hide
   modify({hide:!hidden})
   notice(hidden?'已恢复显示':'已隐藏')
 }
 function reset(){
   if(!data[style]||real||saving)return
   const before=snap()
   delete data[style];remember(before)
   choose(style,key);notice('已恢复本页默认，可撤销')
 }
 function position(){
   const a=spec(),p=props()
   return {x:p.x??a.x,y:p.y??a.y}
 }
 function limits(){
   const r=doc.getElementById('hud').getBoundingClientRect(),box=node().getBoundingClientRect()
   const scale=r.width/480,at=position()
   const left=(box.left-r.left)/scale,top=(box.top-r.top)/scale
   const w=box.width/scale,h=box.height/scale
   return {scale,minX:at.x-left,maxX:at.x-left+480-w,minY:at.y-top,maxY:at.y-top+282-h}
 }
 function moved(x,y,bounds){
   const {minX,maxX,minY,maxY}=bounds
   return {x:round(bound(x,Math.min(minX,maxX),Math.max(minX,maxX))),y:round(bound(y,Math.min(minY,maxY),Math.max(minY,maxY)))}
 }
 function selectText(){
   if(spec().text===null||real||saving)return
   $('pieceText').focus();$('pieceText').select()
 }
 function begin(e){
   if(!modal.open||real||saving||e.button!==0||drag||!e.isPrimary)return
   const hit=e.target.closest('[data-piece]')
   if(!hit)return
   e.preventDefault()
   const id=hit.dataset.piece
   if(id!==key)choose(style,id)
   group=null
   doc.body.focus({preventScroll:true})
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,at:position(),limits:limits(),before:snap(),moving:false}
   hit.setPointerCapture(e.pointerId)
 }
 function move(e){
   if(!drag||drag.id!==e.pointerId)return
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y
   if(!drag.moving&&Math.hypot(dx,dy)<2)return
   const s=drag.limits.scale
   drag.moving=true
   const step=e.shiftKey?5:1
   const x=drag.at.x+Math.round(dx/s/step)*step,y=drag.at.y+Math.round(dy/s/step)*step
   modify(moved(x,y,drag.limits),{record:false})
 }
 function end(e){
   if(!drag||drag.id!==e.pointerId)return
   const old=drag
   drag=null
   if(old.moving&&JSON.stringify(data)!==JSON.stringify(old.before.data)){
     remember(old.before);controls()
   }
 }
 function keys(e){
   if(!modal.open||saving||e.isComposing||e.defaultPrevented)return
   if(CSS.supports('selector(select:open)')&&modal.querySelector('select:open'))return
   if(e.key==='Escape'){e.preventDefault();close();return}
   const k=e.key.toLowerCase(),ctrl=e.ctrlKey||e.metaKey
   if(ctrl&&k==='s'){e.preventDefault();commit();return}
   if(real||e.target.closest(inputTags))return
   if(ctrl&&(k==='z'||k==='y')){
     e.preventDefault()
     if(k==='y'||e.shiftKey)revert(redo,undo)
     else revert(undo,redo)
   }else if(!e.altKey&&!ctrl&&(e.key==='Delete'||e.key==='Backspace')){
     e.preventDefault();if(!e.repeat)toggle()
   }else if(e.key==='F2'){e.preventDefault();selectText()}
   else if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)&&node()){
     e.preventDefault()
     const step=e.shiftKey?10:1,at=position()
     at.x+=step*((e.key==='ArrowRight')-(e.key==='ArrowLeft'))
     at.y+=step*((e.key==='ArrowDown')-(e.key==='ArrowUp'))
     modify(moved(at.x,at.y,limits()),{group:'arrow'})
   }
 }
 function wire(){
   if(doc===frame.contentDocument||!frame.contentWindow.previewLayout)return
   doc=frame.contentDocument;doc.body.tabIndex=-1
   for(const [name,fn] of Object.entries({pointerdown:begin,pointermove:move,pointerup:end,lostpointercapture:end,pointercancel:end,keydown:keys}))doc.addEventListener(name,fn)
   doc.addEventListener('dblclick',e=>{if(e.target.closest('[data-piece]')?.dataset.piece===key)selectText()})
   doc.addEventListener('keyup',()=>{group=null})
   if(modal.open){paint();inspect()}
 }
 frame.addEventListener('load',wire)
 modal.addEventListener('keydown',keys)
 modal.addEventListener('keyup',e=>{if(e.key.startsWith('Arrow'))group=null})
 modal.addEventListener('cancel',e=>{e.preventDefault();close()})
 $('layoutPage').onchange=()=>{choose($('layoutPage').value)}
 for(const button of themes)button.onclick=()=>setLook('theme',button.dataset.theme)
 surface.onchange=()=>setLook('surface',surface.value)
 $('pieceList').onchange=()=>choose(style,$('pieceList').value)
 $('undoPart').onclick=()=>revert(undo,redo)
 $('redoPart').onclick=()=>revert(redo,undo)
 $('realView').onclick=()=>{real=!real;group=null;paint();inspect()}
 $('togglePart').onclick=toggle
 $('resetLayout').onclick=reset
 $('resetPart').onclick=()=>modify({},{reset:true})
 $('partFont').onchange=()=>{
   const font=$('partFont').value.trim()
   if(font&&!cleanPiece(spec(),{font}).font){notice('请输入本机字体名称',true);return}
   modify({font})
   notice()
 }
 $('pickImage').onclick=()=>$('partImage').click()
 $('partImage').onchange=async()=>{
   const input=$('partImage'),file=input.files?.[0]
   input.value=''
   if(!file||saving||real)return
   const before=style,target=key,box=node()?.getBoundingClientRect()
   const density=frame.contentWindow.innerWidth/480
   try{
     const {id,ratio}=await prepareArtwork(file)
     if(!modal.open||style!==before||key!==target||saving||real)return
     const original=spec(),p=props()
     const nativeSize=v=>Math.round(v/(density||1)*100/(p.s||100))
     const limitX=bound(p.width||original.width||nativeSize(box?.width||80),2,480)
     const limitY=bound(p.height||original.height||nativeSize(box?.height||24),2,282)
     const width=key==='panel'?limitX:bound(Math.round(Math.min(limitX,limitY*ratio)),2,480)
     const height=key==='panel'?limitY:bound(Math.round(Math.min(limitY,limitX/ratio)),2,282)
     modify({picture:id,width,height})
     notice()
   }catch(e){notice(e.message||'图片导入失败',true)}
 }
 $('clearImage').onclick=()=>modify({picture:null,...(key==='panel'?{}:{width:null,height:null})})
 $('switchPiece').onclick=()=>{
   const other=layouts[style].find(x=>x.key===$('switchTarget').value)
   if(!other||key===other.key||saving||real)return
   const here=spec(),a=props(),b=data[style]?.[other.key]||{}
   const original=snap()
   const centered=(s,p)=>{
     const el=doc.getElementById(s.key),w=(el?.offsetWidth||s.width)*(p.s??100)/100
     return (p.x??s.x)+(s.align==='center'?0:s.align==='right'?-w/2:w/2)
   }
   const dx=centered(other,b)-centered(here,a)
   const page=data[style]={...data[style]}
   for(const [s,p,x,y] of [[here,a,(a.x??here.x)+dx,b.y??other.y],[other,b,(b.x??other.x)-dx,a.y??here.y]]){
     const v=cleanPiece(s,{...p,x,y})
     if(Object.keys(v).length)page[s.key]=v
     else delete page[s.key]
   }
   remember(original);paint();inspect();notice()
 }
 $('partMotion').onchange=()=>modify({still:!$('partMotion').checked})
 $('clearTint').onclick=()=>modify({color:null})
 $('toFront').onclick=()=>modify({z:Math.min(300,1+Math.max(...layouts[style].map(s=>data[style]?.[s.key]?.z??s.z)))})
 $('toBack').onclick=()=>modify({z:spec().type==='panel'?0:1})
 for(const [id,prop] of Object.entries({partX:'x',partY:'y',
   partWidth:'width',widthValue:'width',partHeight:'height',heightValue:'height',
   partSize:'s',sizeValue:'s',partAlpha:'a',alphaValue:'a',pieceText:'text',partTint:'color'})){
   const field=$(id)
   field.addEventListener('input',()=>{
     const raw=field.value,number=['number','range'].includes(field.type)
     if(number&&!raw)return
     modify({[prop]:number?Number(raw):raw},{group:id,focus:id})
   })
   field.addEventListener('change',()=>{group=null;inspect()})
   field.addEventListener('blur',()=>{group=null;inspect()})
   field.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();field.blur();doc.body.focus()}})
 }
 function close(){
   if(saving)return
   modal.close();drag=null;group=null
 }
 async function commit(){
   if(saving||!modal.open||!frame.contentWindow.previewLayout)return
   saving=true;controls();notice('正在保存')
   try{
     const layout=cleanLayouts(data,columns,laneOrder)
     await keepArtwork(layout)
     await save(layout,style,{...appearance},laneOrder)
     modal.close()
   }
   catch(e){notice(e.message||'保存失败，请重试',true)}
   finally{saving=false;controls()}
 }
 modal.addEventListener('close',()=>{if(!modal.open)discardDraft().catch(()=>{})})
 $('saveLayout').onclick=commit
 $('layoutClose').onclick=$('cancelLayout').onclick=close
 return {
   get opened(){return modal.open},
   get modified(){return modal.open&&changed()},
   refreshLook(){
     if(!modal.open||saving)return
     paint();inspect(document.activeElement?.id)
   },
   open(page,value,id){
     if(modal.open||!Object.hasOwn(styleNames,page))return
     const mode=sample(page)
     columns=mode.columns??4;laneOrder=mode.laneOrder;layouts=layoutsFor(columns,laneOrder)
     undo=[];redo=[];appearance={};data=copy(value);start=JSON.stringify(data);real=false
     wire();notice();$('editWaiting').hidden=!!frame.contentWindow.previewLayout
     modal.showModal();choose(page,id);$('layoutPage').blur()
     if(doc)doc.body.focus({preventScroll:true})
   }
 }
}
