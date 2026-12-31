import {laneCode} from './keymode.js'
import {tracks,goals,spans,drillFor,drillAnchor,validCycle} from './coach.js'
import {isWindow} from './bottleneck.js'
import {gradeScale,enabledFocus,targetInPlan,playMode,mod,matchesRetest} from './plan.js?v=250'
import {saveNotes,requestedDrill,drillsEnabled} from './notebook.js'
import {stampMs} from './sectionPractice.js'
import {locale} from './i18n.js'
const txt=(cn,en)=>locale()==='en'?en:cn
const phases={build:['突破','Build'],steady:['巩固','Consolidate'],light:['恢复','Recovery'],check:['回顾','Check-in'],retest:['复测','Retest'],baseline:['摸底','Baseline']}
const label=k=>txt(...(phases[k]||[k,k]))
const option=(v,name)=>new Option(name,String(v))
const el=id=>document.getElementById(id)
const button=(op,text)=>'<button class="small" data-coach="'+op+'">'+text+'</button>'

export function cueFor(r,english=locale()==='en'){
 const t=(cn,en)=>english?en:cn
 const w=r?.focus
 if(!r||r.free||r.watching)return ''
 if(isWindow(w)){
   const lane=w.tag&&tracks.includes(w.tag)?w.tag+'　':''
   return lane+stampMs(w.start)+'–'+stampMs(w.end)+'　'+w.acc.toFixed(2)+'%'+(w.miss?'　'+w.miss+' Miss':'')
 }
 if(!r.complete)return t('换一首同类短谱，先打完整局','Finish a shorter chart in the same style')
 const sides=(r.lanes||[]).map((a,i)=>a?.n>=25&&Number.isFinite(a.mean)?{i:i+1,v:a.mean}:null).filter(Boolean)
 if(sides.length>=2){
   const mean=sides.reduce((s,x)=>s+x.v,0)/sides.length
   const outlier=sides.sort((a,b)=>Math.abs(b.v-mean)-Math.abs(a.v-mean))[0]
   if(Math.abs(outlier.v-mean)>=7)return t(laneCode(outlier.i)+' 相对'+(outlier.v<mean?'偏早':'偏晚')+' '+Math.abs(outlier.v-mean).toFixed(1)+' ms',
    laneCode(outlier.i)+' is '+Math.abs(outlier.v-mean).toFixed(1)+' ms '+(outlier.v<mean?'earlier':'later')+' than average')
 }
 if(r.n>=60&&Math.abs(r.mean)>=8)return r.mean<0?t('整体偏早，下一首稍晚落键','Early hits. Play slightly later'):t('整体偏晚，下一首稍早落键','Late hits. Play slightly earlier')
 return ''
}

export function coachView(t,{esc,refresh,fail,toast,clipboard,editClip,changed=()=>false}){
 const extras=el('coachOptions'),hints=el('coachAdviceOn'),drills=el('coachDrillsOn')
 let ownerKey
 const checkReady=()=>{
   if(t.sleeping||t.playing||!t.ready)throw Error(txt('请在选歌时操作','Available in song select'))
   if(changed())throw Error(txt('请先保存或撤销当前设置','Save or discard your changes first'))
 }
 function switches(){
   const num=Number(!!t.notebook?.showAdvice)+Number(drillsEnabled(t.notebook))+Number(!!t.s.coach?.key)
   if(t.identity!==ownerKey){ownerKey=t.identity;extras.open=panel.open=false}
   el('coachOptionTitle').textContent=txt('教练选项','Coaching options')
   el('coachExp').textContent=txt('实验性','Experimental')
   extras.querySelector('[data-explain]').setAttribute('aria-label',txt('教练选项说明','About coaching options'))
   el('coachOptionState').textContent=num?txt('已开启 '+num+' 项',num+' active'):txt('已关闭','Off')
   el('coachAdviceLabel').textContent=txt('训练建议','Training cues')
   el('coachDrillsLabel').textContent=txt('专项练习','Targeted drills')
   if(!busy){
     hints.checked=!!t.notebook?.showAdvice
     drills.checked=drillsEnabled(t.notebook)
   }
 }
 async function changeOption(node){
   if(busy){node.checked=!node.checked;return}
   const state=node.checked,id=t.identity
   const cancel=node===drills&&!state&&!!t.notebook?.drill
   try{
     checkReady()
     busy=true
     hints.disabled=drills.disabled=true
     await saveNotes(t,()=>node===hints?{showAdvice:state}:state?{showDrills:true}:{showDrills:false,drill:null})
     if(id!==t.identity||t.closed)return
     if(cancel){t.pick(false);await t.persist()}
     await t.sync()
     await refresh()
   }finally{
     busy=false
     hints.disabled=drills.disabled=false
     if(!t.closed)render()
   }
 }
 for(const node of [hints,drills])node.addEventListener('change',()=>changeOption(node).catch(fail))
 const panel=el('coachCycle'),slot=el('coachNext'),last=el('coachReview')
 let model='',review='',cycleCache='',busy=false
 const gradeList=()=>{
   const tag=el('cycleTrack').value
   const g=gradeScale(t.config.columns,tag==='LN')
   const input=el('cycleTarget')
   input.replaceChildren(option(0,txt('跟随阶段','Stage range')),...(tag==='auto'?[]:g.steps.map(n=>option(n,g.label(n)))))
   input.disabled=tag==='auto'
 }
 const filters=()=>tracks.filter(k=>enabledFocus(t.config,k))
 const planLink=()=>'<button class="small" data-go="plan">'+txt('调整计划','Edit plan')+'</button>'
 function setForm(){
   const c=t.notebook?.cycle,k=t.config.columns
   const tags=filters()
   const key=JSON.stringify([t.identity,locale(),k,c,tags,t.s.date])
   if(model===key)return
   model=key
   panel.innerHTML='<summary>'+txt('周期计划','Training cycle')+'</summary><div class="cycleFields">'+
     ['cycleDays','cycleGoal','cycleTrack','cycleTarget'].map((id,i)=>'<label>'+[txt('周期','Length'),txt('目标','Goal'),txt('专项','Focus'),txt('目标难度','Target')][i]+'<select id="'+id+'"></select></label>').join('')+
     button('start',c?txt('重设周期','Restart'):txt('开始周期','Start cycle'))+(c?button('end',txt('结束周期','End cycle')):'')+'</div>'
   el('cycleDays').replaceChildren(...spans.map(n=>option(n,n+txt(' 天',' days'))))
   el('cycleDays').value=c?.days||7
   el('cycleGoal').replaceChildren(...goals.map(k=>option(k,label(k))))
   el('cycleGoal').value=c?.goal||'build'
   el('cycleTrack').replaceChildren(option('auto',txt('跟随计划','Follow plan')),...tags.map(k=>option(k,k)))
   el('cycleTrack').value=tags.includes(c?.track)?c.track:'auto'
   el('cycleTrack').onchange=gradeList
   gradeList()
   if(el('cycleTrack').value===c?.track)el('cycleTarget').value=c.target
 }
 function render(){
   switches()
   setForm()
   const h=t.s.coach,d=h?.drill,r=t.s.plays.at(-1),active=t.notebook?.cycle
   const opt=txt('本局复盘','Last play')
   const cue=t.notebook?.showAdvice?cueFor(r):''
   const anchor=r&&drillFor(r,t)
   const actions=drillsEnabled(t.notebook)&&r&&!r.free&&anchor&&t.catalog.has(r.md)&&!t.excluded?.has(r.family)?
     [isWindow(r.focus)?button('clip',txt('练这段','Practice section')):'',d?.at!==r.at&&(!d||d.stage==='done')&&filters().includes(anchor.tag)?button('similar',txt('练同类','Similar charts')):''].join(''):''
   const nextReview=(cue?'<div><small>'+opt+'</small><strong>'+esc(cue)+'</strong></div>':'')+
      (actions?'<div class="actions">'+actions+'</div>':'')
   if(nextReview!==review){last.innerHTML=review=nextReview;last.hidden=!review}
   const lines=[]
   const dayCount=h?.key?'<strong>'+txt('第 '+h.day+' / '+h.days+' 天','Day '+h.day+' / '+h.days)+'</strong>':''
   if(h?.offTrack){
     lines.push(dayCount+'<span>'+esc(h.offTrack)+txt(' 已停用，按当前计划训练',' disabled. Following your plan.')+'</span>'+planLink())
   }else if(h?.key){
     const f={ease:['放缓','Ease off'],push:['状态良好','In form'],hold:['维持','Hold'],observe:['观察','Observe']}[h.form]
     const target=h.track&&h.desired?gradeScale(t.config.columns,h.track==='LN').label(h.desired):''
     lines.push(dayCount+'<span>'+esc([label(h.stage),h.track,target].filter(Boolean).join(' '))+'</span><span>'+
       txt(...f)+(h.load<1?txt('　主练量 ','　Main load ')+Math.round(h.load*100)+'%':'')+'</span>'+
       (active?.target?'<span>'+txt('达标 ','Target met ')+h.cleared+txt(' 局',' plays')+'</span>':''))
     if(h.track&&active?.target&&!targetInPlan(t.config,h.track,active.target)){
       const aim=gradeScale(t.config.columns,h.track==='LN').label(active.target)
       lines.push('<span>'+txt('目标 '+esc(aim)+' 超出当前训练范围','Target '+esc(aim)+' falls outside your plan')+'</span>'+planLink())
     }
   }else if(active)lines.push('<span>'+txt('周期已结束','Cycle complete')+'</span>')
   if(d){
     const done=d.stage==='done'
     const hint=done?txt('复测完成','Retest complete')+'　'+(d.delta==null?txt('本次 ','Now ')+d.after.toFixed(2)+'%':
       txt('整曲 ','Whole chart ')+d.accuracy.toFixed(2)+'% → '+d.after.toFixed(2)+'%'):d.stage==='similar'?
       txt('专项 ','Drill ')+d.tag+'　'+d.round+'/2':matchesRetest(t.next,d)?txt('回到原谱复测','Retest the original'):txt('待复测','Retest pending')
     const a=t.catalog.get(d.md),restricted=t.excluded?.has(a?.family)
     const mode=playMode(mod(d.flags)||'NM',d.flags)
     lines.push('<strong>'+esc(hint)+'</strong><span translate="no">'+esc(d.title||'')+'</span><span>'+esc(mode)+'　'+esc(d.rate)+'×</span>'+
        (d.stage==='retest'&&a&&!restricted?button('copy',a.bid>0?txt('复制原谱 ID','Copy ID'):txt('复制曲名','Copy title')):'')+
        (isWindow(d.focus)&&a&&!restricted&&!done?button('anchor',txt('练原片段','Repeat section')):'')+
        button('stop',done?txt('完成','Done'):txt('结束专项','End drill')))
     if(done&&d.section)lines.push('<strong>'+esc(stampMs(d.focus.start)+'–'+stampMs(d.focus.end))+'</strong><span>'+
        d.focus.acc.toFixed(2)+'% → '+d.section.acc.toFixed(2)+'%</span><span>Miss '+d.focus.miss+' → '+d.section.miss+'</span>')
     if(!done&&!a)lines.push('<span>'+txt('原谱未收录','Original chart unavailable')+'</span>')
     if(!done&&restricted)lines.push('<span>'+txt('原谱已拉黑','Original chart blocked')+'</span>')
   }else if(t.notebook?.drill)lines.push(button('stop',txt('清除过期专项','Clear expired drill')))
   const body=lines.map(x=>'<div>'+x+'</div>').join('')
   if(body!==cycleCache){slot.innerHTML=cycleCache=body;slot.hidden=!body}
 }
 async function run(op,selected){
   if(busy)return
   checkReady()
   if(['clip','similar','anchor'].includes(op)&&!drillsEnabled(t.notebook))return
   const r=selected||t.s.plays.at(-1),drill=t.s.coach?.drill
   if(op==='clip'||op==='anchor'){
     const row=op==='clip'?r:drillAnchor(t)
     if(!row||!isWindow(row.focus))throw Error(txt('请重新选择片段','Reselect the section'))
     return editClip(row)
   }
   if(op==='copy'){
     const a=t.catalog.get(drill?.md)
     if(a)return clipboard(a.bid>0?a.bid:a.title,txt('已复制','Copied'))
     return
   }
   let patch
   if(op==='similar'){
     const selection=requestedDrill(t,r)
     if(!selection)throw Error(txt('请先在训练计划中启用此键型。','Enable this pattern in your plan first.'))
     patch={drill:selection}
   }else if(op==='stop')patch={drill:null}
   else if(op==='end')patch={cycle:null}
   else if(op==='start'){
     const cycle={days:+el('cycleDays').value,start:t.s.date,goal:el('cycleGoal').value,track:el('cycleTrack').value,target:+el('cycleTarget').value}
     if(!validCycle(cycle,k=>gradeScale(t.config.columns,k==='LN').steps))throw Error(txt('请检查周期设置','Check the cycle settings'))
     patch={cycle}
   }else return
   busy=true
   const owner=t.identity
   try{
     await saveNotes(t,()=>patch)
     if(owner!==t.identity||t.closed)return
     if('cycle' in patch)panel.open=false
     t.pick(false)
     await t.persist();await t.sync();t.schedule(0)
     render()
     await refresh()
     toast(op==='similar'&&t.next?.tag!==patch.drill.tag?txt('按当前范围继续，等待合适的同类谱','Waiting for a chart within your filters'):txt('训练安排已更新','Training updated'))
   }finally{busy=false}
 }
 for(const a of [panel,slot,last])a.addEventListener('click',e=>{
   const op=e.target.closest('[data-coach]')?.dataset.coach
   if(op){e.stopPropagation();run(op).catch(fail)}
 })
 render.actions=r=>{
   if(!drillsEnabled(t.notebook))return ''
   const anchor=drillFor(r,t)
   if(!anchor||t.excluded?.has(r.family))return ''
   const d=t.s.coach?.drill
   const available=(!d||d.stage==='done')&&filters().includes(anchor.tag)&&drillAnchor(t,anchor)
   return (isWindow(r.focus)?button('clip',txt('练这段','Practice section')):'')+
     (available?button('similar',txt('练同类','Similar charts')):'')
 }
 render.run=run
 return render
}
