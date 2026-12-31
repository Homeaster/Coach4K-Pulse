import {ensureSkills} from './skillCache.js'
import {hasSkills,supportsSkills} from './skillData.js'
import {skillsHTML,miniMix} from './skillView.js'
import {tr} from './i18n.js'
import {kindMarkup} from './kind.js'
import {patternsFor,patternHint,needsPatternUpdate,patternReady,patternHits,patternName,defaultPatterns,upgradePatterns,usesPatterns,acceptsPattern,indexed,preferredPattern,patternActions,patternActionName,preferred} from './patterns.js'
import {enabled} from './plan.js?v=250'

const $=id=>document.getElementById(id)
const fmt=n=>n.toLocaleString('zh-CN')
const stamp=t=>Math.floor(t/60000)+':'+String(Math.floor(t/1000)%60).padStart(2,'0')+'.'+Math.floor(t%1000/100)
const threshold={include:'min',exclude:'excludeMin',prefer:'preferMin'}
const explain={
  prefer:'同档有偏好谱时，按所选概率优先抽取，其余机会正常选歌。',
  include:'保留匹配任一所选键型的谱面。「不打」优先。',
  exclude:'排除命中的谱面，同时移出训练队列。覆盖率设为 0% 时识别到就排除。'
}

function coverageCounts(pool){
 const counts=new Map(),best=new Map()
 // One histogram entry per chart and label, even when multiple speeds qualify.
 for(const row of pool){
   if(!indexed(row))continue
   for(const id of Object.keys(row.patterns)){
     const v=row.patterns[id]?.[0]
     if(!patternReady(row,id)||!(v>0&&v<=100))continue
     if(!best.has(id))best.set(id,new Map())
     const values=best.get(id)
     if(v>(values.get(row.md)||0))values.set(row.md,v)
   }
 }
 for(const [id,values] of best){
   const bins=new Uint32Array(101)
   for(const v of values.values())bins[Math.floor(v)]++
   for(let i=99;i>=0;i--)bins[i]+=bins[i+1]
   counts.set(id,bins)
 }
 return counts
}

export function patternPanel({trainer,settings,form,modal,notify,changed,refresh,esc}){
 const index=trainer.patternIndex,dialog=$('patternDialog'),pick=$('patternPick'),min=$('patternMin')
 const buttons=[...document.querySelectorAll('[data-pattern-scan]')]
 const actionButtons=[...dialog.querySelectorAll('[data-action-pattern]')]
 const sort=$('sort'),byCoverage=sort.querySelector('[value="coverage"]')
 let cols=0,action='prefer',draft,entries=[],pool=[],counts,allCounts,rcOnly,lastRevision=-1,stats={ready:0,versions:0}
 function labels(){
   const p=settings()?.patternRules
   const describe=(ids,verb)=>ids?.length?verb+' '+ids.slice(0,2).map(id=>patternName(id,cols)).join('、')+(ids.length>2?' 等 '+ids.length+' 项':''):''
   const note=usesPatterns(p)?patternActions.map(key=>describe(p[key],patternActionName[key])).filter(Boolean).join('　'):'全部'
   $('patternSummary').textContent=note
   $('patternSummary').title=note
 }
 function sortMode(){
   byCoverage.hidden=!pick.value
   if(!pick.value&&sort.value==='coverage')sort.value='grade'
 }
 function field(){
   const next=settings().columns
   if(cols!==next){
     cols=next
     if(dialog.open)dialog.close()
     entries=patternsFor(cols)
     pick.replaceChildren(new Option('全部细分',''))
     let group
     for(const p of entries){
       if(group?.label!==p.group){
         group=document.createElement('optgroup');group.label=p.group;pick.append(group)
       }
       const option=new Option(p.name,p.id);option.title=patternHint(p.id,cols)
       group.append(option)
     }
     sortMode()
   }
   labels()
   redraw(true)
 }
 function redraw(force=false){
   if(!trainer.ready)return
   const scan=trainer.scan
   if(force||lastRevision!==scan.revision){
     lastRevision=scan.revision
     stats=index.summary()
   }
   const s=index.state,more=stats.ready<stats.versions||stats.updates>0
   const waiting=!!(scan.running||scan.remaining||trainer.switching||trainer.dbWorker)
   const label=index.busy?(s.stopped?'正在停止':(s.paused?'已暂缓':'停止计算')+'　'+fmt(s.done)+' / '+fmt(s.total)):stats.updates?'更新详细键型':'计算详细键型'
   for(const b of buttons){
     b.hidden=!index.busy&&!more
     b.textContent=b.id==='libraryPatternScan'&&!stats.ready&&!index.busy?label+'（实验性）':label
     b.disabled=index.busy?!!s.stopped:waiting||trainer.playing
     b.title=index.busy?'点击停止，保留已完成的结果':waiting?'先完成普通评级':'查看计算范围'
   }
   pick.hidden=!stats.ready
   if(pick.hidden){pick.value='';sortMode()}
 }
 async function request(){
   if(index.busy){index.stop();return}
   const prompt=index.prepare()
   const line=prompt.columns+'K　'+fmt(prompt.charts)+' 张谱面　'+prompt.modes.join(' / ')
   const skipped=prompt.skipped?'，跳过已完成的 '+fmt(prompt.skipped)+' 项':''
   const update=prompt.updates?'更新 '+fmt(prompt.updates)+' 项旧键型。':''
   const yes=await modal((prompt.updates?'更新':'计算')+'详细键型（实验性功能）','<p class="patternScope">'+esc(line)+'</p><p>键型识别可能误判或漏判。确认后再次读谱，计算 '+fmt(prompt.versions)+' 项'+skipped+'。'+update+'保留原评级，打歌时暂停。</p>','开始计算','取消')
   if(!yes){index.decline();return}
   const state=await index.start(prompt)
   if(state!==index.state)return
   const note=state.error||((state.stopped?'已停止，保留 ':'已计算 ')+fmt(state.done-state.failed)+' 张谱面'+(state.failed?'，'+fmt(state.failed)+' 张读取失败':''))
   if(dialog.open)$('patternTip').textContent=note
   else notify(note,!!state.error||!!state.failed)
   await refresh()
 }
 function annotate(e){
   const id=e.target.closest('[data-pattern-id]')?.dataset.patternId
   if(id){
     const note=id==='inverse'&&rcOnly?tr('当前计划只练 RC。'):''
     $('patternTip').textContent=[tr(patternHint(id,cols)),note].filter(Boolean).join('　')
   }
 }
 function populate(){
   const current={...(form()||settings()),patternRules:defaultPatterns()}
   pool=[...trainer.lookup.values()].filter(a=>!trainer.excluded.has(a.family)&&enabled(a,current))
   rcOnly=Number(current.lnShare)===0
   function* library(){
     for(const row of trainer.ranks.values()){
       if((row.columns??4)===cols&&trainer.catalog.has(row.md))yield row
     }
   }
   allCounts=coverageCounts(library())
   counts=coverageCounts(pool)
   $('patternLegend').hidden=!stats.ready&&!allCounts.size
   const group=$('patternGroups')
   let html='',name
   for(const item of entries){
     if(item.group!==name){
       if(name)html+='</div>'
       name=item.group
       html+='<h3>'+name+'</h3><div class="patternList">'
     }
     html+='<button type="button" data-pattern-id="'+item.id+'" aria-describedby="patternTip"><span>'+item.name+'</span><small></small></button>'
   }
   group.innerHTML=html+'</div>'
   update()
 }
 function update(){
   for(const b of actionButtons){
     const key=b.dataset.actionPattern
     b.classList.toggle('active',key===action)
     b.setAttribute('aria-pressed',String(key===action))
     b.textContent=patternActionName[key]+(draft[key].length?' '+draft[key].length:'')
   }
   const matches=new Set(),fav=new Set(),selected=new Map()
   for(const key of patternActions)for(const id of draft[key])selected.set(id,key)
   const allowed=draft.include.length||draft.exclude.length?[]:null
   for(const row of pool){
     if(acceptsPattern(row,draft)){
       if(allowed)allowed.push(row)
       matches.add(row.md)
       if(preferredPattern(row,draft))fav.add(row.md)
     }
   }
   const eligible=allowed?coverageCounts(allowed):counts
   for(const el of dialog.querySelectorAll('[data-pattern-id]')){
     const id=el.dataset.patternId
     const state=selected.get(id)||''
     el.dataset.selection=state
     el.setAttribute('aria-pressed',String(!!state))
     const pct=draft[threshold[state||action]]
     const n=allCounts.get(id)?.[pct]||0,m=eligible.get(id)?.[pct]||0
     const label=stats.ready||allCounts.size?fmt(n)+' / '+fmt(m):'—'
     el.setAttribute('aria-label',patternName(id,cols)+(state?'，'+patternActionName[state]:'')+'　'+tr('已识别 / 可抽取')+' '+label)
     el.classList.toggle('outsidePlan',n>0&&!m)
     el.querySelector('small').textContent=label
   }
   $('patternCount').textContent=stats.ready?'匹配 '+fmt(matches.size)+' 张谱面'+(draft.prefer.length?'　偏好 '+fmt(fav.size)+' 张':''):'计算后可按细分键型选歌'
   if(stats.updates)$('patternCount').textContent+='　'+fmt(stats.updates)+' 项待更新'
   $('applyPatterns').disabled=usesPatterns(draft)&&!stats.ready
 }
 function selectAction(key){
   action=key
   min.value=draft[threshold[key]]
   $('priorityField').hidden=key!=='prefer'
   $('patternPriority').value=draft.priority
   $('patternTip').textContent=explain[key]
 }
 function open(){
   draft=upgradePatterns(structuredClone(settings().patternRules))
   selectAction(patternActions.find(k=>draft[k].length)||'prefer')
   $('patternTitle').textContent=cols+'K 细分键型'
   redraw(true);populate();dialog.showModal()
   $('patternGroups').scrollTop=0
 }
 function details(a){
   if(!indexed(a))return ''
   const ids=patternHits(a)
   const rows=ids.map(id=>{
     const [v,from,to]=a.patterns[id]
     const time=stamp(from)+(from===to?'':' – '+stamp(to))
     return '<div class="patternRow"><span title="'+patternHint(id,cols)+'">'+patternName(id,cols)+'</span><span class="patternMeter"><i style="width:'+Math.min(100,Number(v))+'%"></i></span><b>'+esc(v)+'%</b><span>'+esc(time)+'</span></div>'
   }).join('')
   const update=needsPatternUpdate(a)?'<p>旧键型仅显示规则未变的项目。点击「更新详细键型」补算。</p>':''
   return update+(rows?
     '<div class="patternRow patternHead"><span>键型</span><span>覆盖率</span><b></b><span>代表段（原速）</span></div><div class="patternScroll">'+rows+'</div><p class="caption">覆盖率按音符起始时刻统计。同一时刻可含多种键型。</p>':update?'':'<p>该谱的细分排列分散。</p>')
 }
 async function detail(a){
   const caption='<p translate="no">'+esc(a.title)+'　'+esc(a.mode)+'</p>'
   if(!supportsSkills(a))return modal('键型明细（实验性）',caption+details(a),'关闭','')
   const more=details(a)
   const closed=modal('整谱键型与六维','<div id="skillDetail" aria-live="polite"></div>'+
     (more?'<details class="skillDetailMore"><summary>'+tr('键型明细（实验性）')+'</summary>'+more+'</details>':''),'关闭','')
   const pane=$('skillDetail')
   const draw=v=>{pane.innerHTML=skillsHTML(v,esc)}
   if(hasSkills(a))draw(a)
   else{
     pane.innerHTML=caption+'<p role="status">'+tr('正在计算整谱键型与六维')+'</p>'
     ensureSkills(trainer,a).then(v=>{
       if($('modal').open&&pane.isConnected){
         if(v&&hasSkills(v))draw(v)
         else pane.textContent=tr('请重新选择谱面')
       }
     }).catch(e=>{
       if(pane.isConnected&&$('modal').open)pane.innerHTML=caption+'<p>'+esc(tr(e.message))+'</p>'
     })
   }
   return closed
 }
 function cell(a){
   const skills=supportsSkills(a)
   if(!skills&&!indexed(a))return '<b>'+kindMarkup(a,esc)+'</b>'
   const id=indexed(a)&&(pick.value||a.pattern||patternHits(a)[0])
   const small=!indexed(a)?'':needsPatternUpdate(a)?'待更新':id&&a.patterns[id]?patternName(id,cols)+' '+esc(a.patterns[id][0])+'%':'查看明细'
   const title=skills?tr('整谱键型与六维'):tr('键型明细')
   return '<button class="patternCell" data-pattern-detail="'+esc(a.id)+'" title="'+esc(title)+'"><b>'+kindMarkup(a,esc)+'</b>'+miniMix(a,esc)+(small?'<small>'+small+'</small>':'')+'</button>'
 }
 function badge(a){
   const v=a.pattern&&patternReady(a,a.pattern)&&a.patterns?.[a.pattern]?.[0]
   return v?'<span class="chip">'+(preferred(a,trainer.config.patternRules)?'偏好 ':'')+patternName(a.pattern,cols)+' '+esc(v)+'%</span>':''
 }
 for(const b of buttons)b.addEventListener('click',()=>request().catch(e=>{
   if(dialog.open)$('patternTip').textContent=e.message
   else notify(e.message,true)
 }))
 index.notify=ended=>{
   redraw(ended)
   if(ended&&dialog.open)populate()
 }
 $('editPatterns').onclick=open
 dialog.onclose=()=>{if(!dialog.open){pool=[];counts=allCounts=null}}
 $('dismissPatterns').onclick=()=>dialog.close()
 $('clearPatterns').onclick=()=>{draft=defaultPatterns();selectAction(action);update()}
 $('applyPatterns').onclick=()=>{
   if(!min.reportValidity())return
   settings().patternRules=draft
   labels();dialog.close();changed()
 }
 min.oninput=()=>{if(min.validity.valid){draft[threshold[action]]=min.valueAsNumber;update()}}
 $('patternPriority').onchange=e=>{draft.priority=Number(e.target.value)}
 for(const b of actionButtons)b.onclick=()=>{if(min.reportValidity()){selectAction(b.dataset.actionPattern);update()}}
 const grid=$('patternGroups')
 grid.addEventListener('focusin',annotate)
 grid.onpointermove=annotate
 grid.onmouseleave=()=>{
   const id=grid.querySelector('[data-pattern-id]:focus-visible')?.dataset.patternId
   $('patternTip').textContent=id?patternHint(id,cols):explain[action]
 }
 grid.onclick=e=>{
   const id=e.target.closest('[data-pattern-id]')?.dataset.patternId
   if(!id)return
   const selected=draft[action].includes(id)
   for(const dir of patternActions)draft[dir]=draft[dir].filter(x=>x!==id)
   if(!selected)draft[action].push(id)
   update()
 }
 return {cell,detail,badge,field,sortMode,redraw}
}
