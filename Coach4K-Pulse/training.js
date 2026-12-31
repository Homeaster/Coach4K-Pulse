import {presets,defaultPreset,focusPlan,curves,newStage,lnBand,lnPercent,gradeScale,kindStage,stageLabel,enabled,fits,defaultGroups,lnDifficulty,validateGroups,balanceGroups} from './plan.js?v=250'

import {rcKinds} from './kind.js'
import {getName,setName} from './i18n.js'
import {laneOrderFor,defaultCps} from './keymode.js'
const $=id=>document.getElementById(id)
const all=(s,root=document)=>Array.from(root.querySelectorAll(s))
const set=(id,text)=>{const el=$(id);if(el.textContent!==text)el.textContent=text}
const visible=(id,show)=>{$(id).hidden=!show}
function typeLabel(focus,n,p){
 const share=lnPercent({focus,lnShare:p})
 if(!Number.isFinite(n))return share===100?'LN 100%':share===0?'RC 100%':'RC '+(100-share)+'%　LN '+share+'%'
 const count=Math.round(n*share/100)
 return share===100?'LN '+n+' 首':share===0?'RC '+n+' 首':'RC '+(n-count)+' 首　LN '+count+' 首'
}
export function trainingForm({trainer,grades,number,picker,options,readForm,replace,dirty,esc}){
 const undo=[]
 let tab='rc',timer=0
 const fields=['on','name','curve','amount','unit','short','long','low','high','lnLow','lnHigh','keyGoal','bias']
 function first(){
   const focus=$('firstFocus').value,share=Number($('firstShare').value),id=Number($('firstPlan').value)
   visible('firstRatio',focus==='both')
   $('firstShare').disabled=focus!=='both'
   set('firstHint','热手 3 局，'+(id===4?'冲极限':'主练')+' 57 局　'+typeLabel(focus,60,Math.max(0,Math.min(100,share))))
 }
 function setup(config){
   const input=$('firstShare')
   if(!input.disabled&&!input.reportValidity())throw Error('LN 抽取比例应在 0% 至 100% 之间。')
   const multiKey=$('firstMultiKey').checked,columns=multiKey?+$('firstColumns').value:4
   const c={...structuredClone(config),columns,multiKey,maxCps:defaultCps(columns),...focusPlan(+$('firstPlan').value,columns),focus:$('firstFocus').value}
   c.laneOrder=laneOrderFor(columns,config.columns===columns?config.laneOrder:null)
   if(!input.disabled)c.lnShare=input.valueAsNumber
   return c
 }
 function build(){
   $('firstPlan').innerHTML=options(presets.map(p=>[p.id,p.name]),defaultPreset)
   for(const id of ['firstPlan','firstFocus','firstShare'])$(id).addEventListener('input',first)
   first()
   $('presets').innerHTML=presets.map(p=>'<button data-profile="'+p.id+'"><b>'+p.name+'</b></button>').join('')
   const cell=(key,min,max,title)=>number('',key,min,max).replace('aria-label="'+key+'"','aria-label="'+title+'"')
   const cols=(name,k,lk,caption)=>'<div class="tt"><div>'+name+'</div>'+cell(k,0,100,caption+' 权重')+cell(lk,-20,20,caption+' 调整档数')+'<output data-range-kind="'+caption+'"></output></div>'
   const headline=name=>'<div class="tt"><small>'+name+'</small><small>抽取权重</small><small>调整档数</small><select id="rangeStage" aria-label="查看阶段范围"></select></div>'
   $('types').innerHTML=headline('键型')+rcKinds.map(k=>cols('<b>'+k+'</b>','weights.'+k,'shifts.'+k,k)).join('')
   $('rangeStage').addEventListener('change',()=>totals(readForm(true)))
   $('staminaSlider').addEventListener('input',()=>{
     $('staminaShare').value=$('staminaSlider').value
     dirty();sync()
   })
   $('mixSlider').addEventListener('input',()=>{
     $('lnShare').value=$('mixSlider').value
     dirty();sync()
   })
 }
 function render(stages){
   const rc=grades(0),ln=grades(0,true)
   $('stages').innerHTML=stages.map((t,i)=>{
     const k='stages.'+i+'.',n=i+1
     const button=(action,caption,hint,disabled=false)=>'<button type="button" class="small" data-stage-op="'+action+'" aria-label="'+hint+'第 '+n+' 阶段" title="'+hint+'"'+(disabled?' disabled':'')+'>'+caption+'</button>'
     return '<div class="stg" data-index="'+i+'"><div class="stageTop"><label class="stageCheck"><input type="checkbox" aria-label="启用第 '+n+' 阶段" data-field="'+k+'on"><span>'+String(n).padStart(2,'0')+'</span></label>'+
       '<input class="stageName" aria-label="第 '+n+' 阶段名称" type="text" data-field="'+k+'name" autocomplete="off" maxlength="16" placeholder="阶段名称">'+
       '<select aria-label="第 '+n+' 阶段难度走向" data-field="'+k+'curve">'+options(Object.entries(curves))+'</select>'+
       '<div class="stageButtons">'+button('up','↑','上移',i===0)+button('down','↓','下移',n===stages.length)+button('copy','复制','复制')+button('remove','删除','删除',stages.length===1)+'</div></div>'+
       '<div class="stageFields">'+number('目标',k+'amount',1,5000000)+picker('单位',k+'unit',options(['局','键','分钟']))+
       picker('RC 下限',k+'low',rc)+picker('RC 上限',k+'high',rc)+picker('LN 下限',k+'lnLow',ln)+picker('LN 上限',k+'lnHigh',ln)+
       number('最短 / 秒',k+'short',0,7200)+number('最长 / 秒',k+'long',1,7200)+number('参考键数',k+'keyGoal',0,5000000)+'</div></div>'
   }).join('')
   visible('undoPlan',!!undo.length)
 }
 const groupDialog=$('lnDialog')
 let openedGroups=[],groupUndo=[],lnTimer=0
 const groupsChanged=()=>groupDialog.open&&JSON.stringify(readLn())!==JSON.stringify(openedGroups)
 function showWeights(focus){
   const current=focus==='both'?tab:focus
   visible('weightTabs',focus==='both')
   set('weightTitle',current==='ln'?'LN 分配':'RC 键型分配')
   visible('staminaMix',current==='rc')
   visible('types',current==='rc');visible('lnTypes',current==='ln')
   visible('rcNote',current==='rc');visible('editLn',current==='ln')
   for(const el of all('[data-weight]')){
     const active=el.dataset.weight===current
     el.classList.toggle('active',active)
     el.setAttribute('aria-pressed',String(active))
   }
   for(const el of all('#types input,#staminaMix input'))el.disabled=focus==='ln'
 }
 function capacities(c,groups){
   const active=c.stages.filter(t=>t.on)
   const view={...c,focus:'ln',lnGroups:groups.map(b=>({...b,weight:1}))}
   const bins=new Map(view.lnGroups.map(b=>[b,new Set()]))
   for(const a of trainer.lookup.values()){
     if(!c.mods.includes(a.mode)||trainer.excluded.has(a.family))continue
     const b=lnBand(a.ln,view)
     if(!b)continue
     const m=a.tag==='LN'?a:{...a,tag:'LN'}
     if(enabled(m,view)&&active.some(t=>fits(m,t,view)))bins.get(b).add(m.family)
   }
   return [...bins.values()].map(s=>s.size)
 }
 function capacity(c){
   clearTimeout(timer)
   if(!c)return
   if(groupDialog.open)updateLn()
   if($('lnTypes').hidden)return
   const groups=c.lnGroups
   const summary=$('lnTypes'),key=JSON.stringify([c.columns,groups])
   if(summary.dataset.groups!==key){
     summary.dataset.groups=key
     summary.innerHTML='<div class="lnSummary lnHead"><span>分组</span><span>LN 占比</span><span>抽取比例</span><span>难度</span><span>曲目</span></div>'+
       groups.map((b,i)=>'<button class="lnSummary" data-edit-group="'+i+'" style="--share:'+b.weight+'%"><b>'+esc(b.label)+'</b><span>'+(b.min===b.max?'100':b.min+'–'+b.max)+'%</span><strong>'+b.weight+'%</strong><span>'+esc(lnDifficulty(b,c.columns))+'</span><span id="cap-'+i+'">—</span></button>').join('')
   }
   timer=setTimeout(()=>capacities(c,groups).forEach((v,i)=>set('cap-'+i,v+' 首')),90)
 }
 function readLn(){
   return all('.lnRow').map(row=>Object.fromEntries(all('[data-ln]',row).map(e=>[e.dataset.ln,e.type==='text'?getName(e):e.type==='number'?e.valueAsNumber:Number(e.value)])))
 }
 function difficultyOptions(){
   const {steps,label,stars}=gradeScale(trainer.config.columns,true)
   const shifts=[...Array.from({length:20},(_,i)=>i+1),...Array.from({length:20},(_,i)=>-i-1)]
   return '<option value="0">跟随阶段</option><optgroup label="指定'+(stars?'星级':'段位')+'">'+options(steps.map(n=>[n,label(n)]))+'</optgroup><optgroup label="随阶段调整">'+options(shifts.map(n=>[n,lnDifficulty({difficulty:n},trainer.config.columns)]))+'</optgroup>'
 }
 function drawLn(groups,index=-1){
   const grades=difficultyOptions()
   const heading=(n,title)=>'aria-label="第 '+n+' 组'+title+'"'
   const num=(n,key,title)=>'<div class="pctInput"><input type="number" required min="0" max="100" step="'+(key==='weight'?1:'.01')+'" data-ln="'+key+'" '+heading(n,title)+'><span>%</span></div>'
   $('lnRows').innerHTML=groups.map((b,i)=>{
     const n=i+1
     const btn=(op,title,symbol,disabled=false)=>'<button class="small" data-group-op="'+op+'" title="'+title+'" '+heading(n,title)+(disabled?' disabled':'')+'>'+symbol+'</button>'
     return '<div class="lnGrid lnRow"><input type="text" autocomplete="off" maxlength="12" required data-ln="label" placeholder="组名" '+heading(n,'名称')+'>'+
       num(n,'min','LN 占比下限')+num(n,'max','LN 占比上限')+num(n,'weight','抽取比例')+
       '<select data-ln="difficulty" '+heading(n,'难度')+'>'+grades+'</select><span class="lnCount">—</span>'+
       '<div class="stageButtons">'+btn('split','拆分','拆分',b.max-b.min<.02)+btn('remove','删除','删除',groups.length===1)+'</div></div>'
   }).join('')
   const rows=all('.lnRow')
   rows.forEach((row,i)=>{for(const e of all('[data-ln]',row)){
     const value=groups[i][e.dataset.ln]??''
     if(e.type==='text')setName(e,value)
     else e.value=value
   }})
   visible('lnUndo',!!groupUndo.length)
   updateLn()
   if(rows[index]){
     const field=rows[index].querySelector('input')
     field.focus();field.select()
   }
 }
 function groupProblem(groups,c){
   if(all('#lnRows input').some(e=>!e.validity.valid))return '请检查组名和百分比。'
   try{validateGroups(groups,c);return ''}catch(e){return e.message}
 }
 function updateLn(){
   clearTimeout(lnTimer)
   const groups=readLn(),c=readForm(true)
   const total=groups.reduce((a,g)=>a+g.weight,0)
   const issue=groupProblem(groups,c)
   set('lnTotal','合计 '+(Number.isFinite(total)?total:'—')+'%')
   $('lnTotal').classList.toggle('invalid',total!==100)
   visible('lnBalance',Number.isFinite(total)&&total!==100&&total>0)
   visible('lnMessage',!!issue);set('lnMessage',issue)
   $('lnApply').disabled=!!issue
   const nodes=all('.lnRow')
   nodes.forEach((row,i)=>{
     row.querySelector('[data-group-op="split"]').disabled=groups[i].max-groups[i].min<.02
     row.classList.toggle('disabled',groups[i].weight===0)
   })
   if(!c)return
   lnTimer=setTimeout(()=>{
     const counts=capacities(c,groups)
     nodes.forEach((row,i)=>{
       const count=row.querySelector('.lnCount')
       count.textContent=counts[i]+' 首'
       count.classList.toggle('none',!counts[i]&&groups[i].weight>0)
     })
   },85)
 }
 function openLn(index){
   const c=readForm()
   openedGroups=structuredClone(c.lnGroups);groupUndo=[]
   const active=c.stages.filter(t=>t.on)
   const n=active.every(t=>t.unit==='局')?active.reduce((a,t)=>a+t.amount,0):null
   set('lnTarget',c.focus==='rc'?'只练 RC，分组保留给 LN 训练':n==null?'按 LN 曲目分配':'计划分配 '+Math.round(n*lnPercent(c)/100)+' 首 LN')
   groupDialog.showModal()
   drawLn(openedGroups,index)
 }
 function addGroup(groups,idx){
   let label='新分组',n=1
   while(groups.some(b=>b.label===label))label='新分组 '+(++n)
   if(idx==null){
     const order=groups.slice().sort((a,b)=>a.min-b.min)
     let from=Math.min(20,order[0].min)
     for(const b of [...order,{min:100,max:100}]){
       if(b.min>from){
         const i=groups.indexOf(b),at=i<0?groups.length:i
         groups.splice(at,0,{label,min:from,max:b.min,weight:Math.max(0,100-groups.reduce((a,b)=>a+b.weight,0)),difficulty:0})
         return at
       }
       from=Math.max(from,b.max)
     }
     idx=groups.reduce((pick,g,i)=>g.max-g.min>groups[pick].max-groups[pick].min?i:pick,0)
   }
   const base=groups[idx]
   if(Math.round((base.max-base.min)*100)<2)throw Error('请先为新分组留出占比区间。')
   const mid=Math.round((base.min+base.max)*50)/100
   const next={...base,label,min:mid,weight:Math.floor(base.weight/2)}
   base.max=mid;base.weight-=next.weight
   groups.splice(idx+1,0,next)
   return idx+1
 }
 function groupAction(button){
   if(button.id==='lnCancel'){groupDialog.close();return}
   if(button.id==='lnUndo'){if(groupUndo.length)drawLn(groupUndo.pop());return}
   const op=button.dataset.groupOp,groups=readLn(),before=structuredClone(groups)
   if(button.id==='lnApply'){
     const c=readForm()
     validateGroups(groups,c)
     c.lnGroups=groups
     tab='ln'
     replace(c);groupDialog.close()
     return
   }
   const i=all('.lnRow').indexOf(button.closest('.lnRow'))
   let focusIndex=-1
   if(button.id==='lnDefault'){
     groupUndo.push(before);drawLn(defaultGroups());return
   }else if(button.id==='lnBalance'){
     balanceGroups(groups)
   }else if(op==='remove'){
     if(groups.length<2)return
     groups.splice(i,1)
     if(groups.some(g=>g.weight>0))balanceGroups(groups)
     else groups[0].weight=100
   }else if(button.id==='addLn'||op==='split'){
     if(all('#lnRows input').some(e=>!e.validity.valid))throw Error('请先填完当前分组。')
     focusIndex=addGroup(groups,op==='split'?i:null)
   }else return
   groupUndo.push(before)
   drawLn(groups,focusIndex)
 }
 $('lnRows').addEventListener('input',updateLn)
 groupDialog.addEventListener('close',()=>{clearTimeout(lnTimer);groupUndo=[]})
 groupDialog.addEventListener('click',e=>{
   const b=e.target.closest('button')
   if(!b)return
   try{groupAction(b)}
   catch(err){set('lnMessage',err.message);visible('lnMessage',true)}
 })
 groupDialog.addEventListener('keydown',e=>{
   if(e.isComposing||e.repeat)return
   if(e.ctrlKey&&e.code==='KeyS'){
     e.preventDefault()
     if(!$('lnApply').disabled)$('lnApply').click()
   }
 })
 function totals(c){
   if(!c)return
   const active=c.stages.filter(t=>t.on),totals=new Map()
   const stage=$('rangeStage'),key=JSON.stringify(active.map(t=>[t.id,t.name]))
   if(stage.dataset.list!==key){
     const selected=active.find(t=>String(t.id)===stage.value)??active.find(t=>t.curve==='rise')??active.at(-1)
     stage.replaceChildren(...active.map(t=>new Option(t.name,t.id,false,t===selected)))
     stage.dataset.list=key
   }
   const preview=active.find(t=>String(t.id)===stage.value)
   for(const out of all('[data-range-kind]')){
     const k=out.dataset.rangeKind
     const label=!preview||!c.weights[k]?'—':stageLabel(kindStage(preview,c,k),'rc')
     if(out.textContent!==label)out.textContent=label
     out.classList.toggle('adjusted',!!(c.weights[k]&&c.shifts[k]))
   }
   for(const t of active)totals.set(t.unit,(totals.get(t.unit)||0)+t.amount)
   set('planTotal',active.length+' 个阶段'+[...totals].map(([unit,n])=>'　'+n.toLocaleString('en-US')+' '+unit).join(''))
   const n=totals.size===1?totals.get('局'):null
   set('focusNote',typeLabel(c.focus,n,lnPercent(c)))
   set('staminaHint',c.staminaShare===100?'只抽取 Stamina RC':c.staminaShare===0?'只抽取常规 RC':'按 RC 曲数分配，段位跟随主键型')
   for(const button of all('[data-profile]')){
     const p=focusPlan(+button.dataset.profile,c.columns)
     const chosen=active.length===p.stages.length&&active.every((t,i)=>fields.every(k=>t[k]===p.stages[i][k]))
     button.classList.toggle('chosen',chosen)
     button.setAttribute('aria-pressed',String(chosen))
   }
 }
 function sync(){
   const focus=$('focus').value,share=$('lnShare')
   const stamina=$('staminaShare').valueAsNumber
   const locked=stamina===100&&focus==='both'
   $('staminaSlider').value=Number.isFinite(stamina)?stamina:0
   share.disabled=focus!=='both'||locked
   visible('lnMix',!share.disabled)
   $('mixSlider').value=share.value
   const mode=locked?'rc':focus
   for(const row of all('.stg')){
     const off=!row.querySelector('input[type=checkbox]').checked
     const byPlay=row.querySelector('[data-field$=".unit"]').value==='局'
     row.classList.toggle('off',off)
     for(const field of all('input[type=number],select',row)){
       const key=field.dataset.field.split('.').at(-1)
       const unused=mode==='ln'&&['low','high'].includes(key)||mode==='rc'&&['lnLow','lnHigh'].includes(key)||!byPlay&&key==='keyGoal'
       field.disabled=off||unused
       if(field.closest('.stageFields'))field.closest('label').hidden=unused
     }
   }
   showWeights(mode)
   const c=readForm(true)
   totals(c);capacity(c)
 }
 function edit(button){
   const a=button.dataset,op=a.stageOp||(button.id==='addStage'?'add':button.id==='undoPlan'?'undo':null)
   if(button.id==='openLn'||button.id==='editLn'||a.editGroup!=null){openLn(Number(a.editGroup));return true}
   if(a.weight){tab=a.weight;sync();return true}
   if(!op&&a.profile==null)return false
   const draft=readForm(),rows=draft.stages
   const i=Number(button.closest('.stg')?.dataset.index)
   let at=-1,focusName=false
   if(op==='undo'){
     if(!undo.length)return true
     Object.assign(draft,undo.pop())
   }else{
     undo.push(structuredClone(a.profile!=null?{stages:rows,weights:draft.weights,shifts:draft.shifts,staminaShare:draft.staminaShare}:{stages:rows}))
     if(undo.length>40)undo.shift()
     if(a.profile!=null){
       const preset=focusPlan(+a.profile,draft.columns)
       draft.stages=preset.stages
       draft.weights=preset.weights
       draft.staminaShare=preset.staminaShare
       draft.shifts=preset.shifts
     }
     else if(op==='add'||op==='copy'){
       at=op==='add'?rows.length:i+1
       rows.splice(at,0,newStage(rows,op==='copy'?rows[i]:null))
       focusName=true
     }else if(op==='remove'){
       if(rows.length>1)rows.splice(i,1)
       at=Math.min(i,rows.length-1)
     }else if(op==='up'||op==='down'){
       at=i+(op==='up'?-1:1)
       if(rows[at])[rows[at],rows[i]]=[rows[i],rows[at]]
     }
   }
   replace(draft)
   const target=all('.stg')[at]
   if(target){
     target.scrollIntoView({block:'nearest'})
     if(focusName){const field=target.querySelector('.stageName');field.focus({preventScroll:true});field.select()}
   }
   return true
 }
 return {build,render,setup,edit,sync,totals,openLn,groupsChanged,clear(){undo.length=0},capacity}
}
