import {pageControls,rowUnit} from './pageJump.js'
import {typeColors,kpsColors,accColors,accPoints,cleanPalette,setPalette,colorLabel,typeInk,toneLabel} from './libraryColors.js'
import {bridgeStatus} from './bridge.js'
import {cornerTips} from './cornerTips.js'
import './experiments.js'
import {libraryView} from './libraryView.js'
import {orderMaps} from './libraryQuery.js'
import {startup,saveLauncher} from './startup.js'
import {examplePlay,exampleResult,exampleReview} from './examples.js'
import {installPlayback} from './replayPanel.js'
import {celebration} from './complete.js'
import {quickMenu,comparePick} from './quick.js'
import {rcKinds,kindMarkup,hasKind,hasStamina} from './kind.js'
import {accColor,accText,resultAcc,award,kpsInk,totalKps} from './lanes.js?v=250'
import {scoreTracks,trackDefault,performancePair} from './progressScores.js'
import {points,overview,model,metricsList} from './review.js?v=250'
import {Trainer} from './engine.js?v=250'
import {keyModes,keyModeLabel,experimentalMode,laneNames,perLane,laneCell,laneOrderFor,visibleLayouts,layoutChanges,defaultCps,peakCps,totalGlow} from './keymode.js'
import {gradeScale,scoreTier,pickRange,playStageName,stageIndex,lnBand,actionNames,quickStyles,gradeCapacity,gradeThreads} from './plan.js?v=250'
import {dailyPlan,suggestedRate} from './coach.js'
import {updateControl} from './updates.js'
import {coachView,cueFor} from './coachView.js'
import {availableKeys} from './notebook.js'
import {adviceText} from './coachAdvice.js'
import {exportRoutine,readRoutine} from './routine.js'
import {trainingForm} from './training.js?v=250'
import {guide,shortcut,keyNotice} from './guide.js?v=250'
import {sceneFor,cleanLayouts,chartLabel} from './layouts.js?v=250'
import {mirrorPictures,releaseUnused} from './artwork.js'
import {createEditor} from './editor.js?v=250'
import {patternPanel} from './patternPanel.js'
import {combineLanes} from './holdTiming.js'
import {toggleFavorite,favoriteRows} from './favorites.js'
import {mergedCollection,download,openFile} from './storage.js?v=250'
import {monitor,startupMessage} from './health.js'
import {renderResume} from './resume.js'
import {rateTool,generatePractice} from './rateTool.js'
import {packControl} from './packs.js'
import {goalControl} from './intention.js'
import {intraday} from './intraday.js'
import {journal} from './journal.js'
import {tierTracks} from './insights.js'
import {advancedPrefs} from './advancedPrefs.js'
import {localizePanel,getName,setName,tr} from './i18n.js'
const trainer=new Trainer()
new ResizeObserver(([entry])=>document.documentElement.style.setProperty('--top-height',entry.contentRect.height+'px')).observe(document.querySelector('.bar'))
const canPickRoot=typeof window.showDirectoryPicker==='function'
const usesBridge=['127.0.0.1','localhost'].includes(location.hostname)&&location.port==='24050'
const $=id=>document.getElementById(id)
const all=(s,n=document)=>Array.from(n.querySelectorAll(s))
const put=(id,v)=>{const e=$(id),t=String(v??'');if(e.textContent!==t)e.textContent=t}
const visible=(id,on)=>{$(id).hidden=!on}
const sethtml=(id,s)=>{const e=$(id);if(e.__html!==s||!e.childNodes.length){e.innerHTML=s;e.__html=s}}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const copy=x=>JSON.parse(JSON.stringify(x))
const num=(v,n=0)=>Number.isFinite(v)?v.toLocaleString('en-US',{maximumFractionDigits:n,minimumFractionDigits:n}):'—'
const duration=s=>Number.isFinite(s)?Math.floor(s/60)+':'+String(s%60).padStart(2,'0'):'—'
const rate=accText
const shift=(v,n=2)=>Number.isFinite(v)?'<span class="'+(v<0?'blue':v>0?'red':'green')+'">'+(v>0?'+':'')+v.toFixed(n)+'</span>':'—'
let labels=laneNames(4)
const rowOrder=n=>laneOrderFor(n,displayFor(n)?.laneOrder)
const laneGrid=n=>'style="--tracks:'+laneCell(n,rowOrder(n),0).tracks+'"'+(n>=5?' data-many'+(rowOrder(n)==='stagger'?' data-stagger':''):'')
function lanePosition(n,i){
 const {col,row,span}=laneCell(n,rowOrder(n),i)
 return ' style="grid-column:'+(col+1)+' / span '+span+';grid-row:'+(row+1)+'"'
}
const previewOrder=()=>laneOrderFor(cfg?.columns??4,$('laneOrder').value||cfg?.laneOrder)
const previewPeak=()=>peakCps(cfg?.columns,$('maxCps').valueAsNumber)
const displayFor=n=>n===init.settings.columns?init.settings:trainer.profiles[n]?.config
const previewLayouts=()=>cleanLayouts(visibleLayouts(cfg,previewOrder()),cfg.columns,previewOrder())
const types=quickStyles
const states=['未知','本地','待审','其他','Ranked','Approved','Qualified','Loved']
const groups=[['Ranked',[4]],['Loved',[7]],['其他',[0,1,2,3,5,6]]]
const pages={desk:'今日训练',plan:'训练计划',songs:'曲库',log:'成绩',prefs:'设置'}
let init,cfg,chosen,view='desk',libTab='list',last={},dirty=false,gone=false,busy=false,paused=false
let ticket=0,debounce,jobStamp='',timer=0
let extraScene='finish'
let demo='select',records=[],dayShown='',page=0,dbPage=0,blockPage=0,desc=false,logStamp='',manualOpen=false
const api=(name,payload)=>trainer.call(name,payload)
const walk=guide(trainer,()=>{place();refresh().catch(fail)})
const tips=cornerTips(trainer,{
  startBridge:()=>$('keyState').querySelector('a.launchKeys').click(),
  images:()=>library.retry(),
  db:()=>fillMetadata().catch(fail),
  range:()=>{libTab='range';go('songs')},
  check:()=>{go('prefs');$('healthCheck').click();$('health').scrollIntoView({block:'center'})},
  keys:()=>{go('prefs');$('keyState').scrollIntoView({block:'center'})}
})
function toast(msg,error=false,code){
  if(walk.active){walk.hint(msg,error);return}
  tips.notify(msg,error,code)
}
const health=monitor(trainer,toast,key=>{tips.keys(key);showBridgeSource()})
function fail(e){if(e?.name==="AbortError")return;if(e instanceof TypeError||e?.name==='QuotaExceededError')return health.report(e,true);toast(e.message||String(e),true)}
function modal(title,body,ok='确定',cancel='取消'){
  put('mTitle',title);$('mContent').innerHTML=body;put('mAccept',ok)
  put('mCancel',cancel);visible('mCancel',!!cancel)
  return new Promise(resolve=>{
    $('modal').returnValue=''
    $('modal').onclose=()=>resolve($('modal').returnValue==='yes')
    $('modal').showModal()
  })
}
function option(v,n,selected){return '<option value="'+esc(v)+'"'+(String(v)===String(selected)?' selected':'')+'>'+esc(n)+'</option>'}
function options(items,v){return items.map(x=>option(...(Array.isArray(x)?x:[x,x]),v)).join('')}
function grades(v,ln=false){
 const {steps,label}=gradeScale(cfg?.columns??init.settings.columns,ln)
 const a=steps.map(n=>[n,label(n)])
 return options([[0,'不限'],...a],v)
}
function stateOptions(){return options([['','全部状态'],...states.map((v,i)=>[i,v])],'')}
const text=(label,key,hold='',n=80)=>'<label>'+label+'<input autocomplete="off" type="text" maxlength="'+n+'" data-field="'+key+'" placeholder="'+esc(hold)+'"></label>'
function number(label,key,min,max,step=1){
 const field='<input type="number" aria-label="'+esc(label||key)+'" data-field="'+key+'" min="'+min+'" max="'+max+'" step="'+step+'" required>'
 return label?'<label>'+label+field+'</label>':field
}
const toggle=(title,k)=>'<label><input type="checkbox" data-field="'+k+'">'+title+'</label>'
const picker=(title,k,values)=>'<label>'+title+'<select data-field="'+k+'">'+values+'</select></label>'
const primaryField=k=>document.querySelector('[data-field="'+k+'"]')
const groupChecks=(id,group)=>group.map(([label,nums])=>'<label><input type="checkbox" data-group="'+id+'" value="'+nums.join(',')+'" '+(!nums.includes(4)?'checked':'')+'>'+label+'</label>').join('')
const patternUI=patternPanel({trainer,settings:()=>cfg,form:()=>readForm(true),modal,notify:toast,changed:()=>markDirty(),refresh,esc})
const planEditor=trainingForm({trainer,grades,number,picker,options,readForm,esc,dirty:()=>markDirty(),replace:draft=>{cfg=draft;populate();markDirty()}})
function makeForm(){
  const swatch=(k,label)=>'<label><input type="color" id="tone-'+k+'" data-field="palette.'+k+'"><span>'+label+'</span></label>'
  $('typeColors').innerHTML=Object.keys(typeColors).map(k=>swatch(k,k)).join('')
  $('typeDots').innerHTML=Object.keys(typeColors).map(k=>'<i style="background:'+typeInk(k)+'"></i>').join('')
  $('kpsColors').innerHTML=Array.from({length:6},(_,i)=>swatch('k'+i,'')).join('')
  $('spectrumColors').innerHTML=Array.from({length:7},(_,i)=>swatch('r'+i,i+1)).join('')
  $('accColors').innerHTML=accPoints.map((v,i)=>swatch('a'+i,v+'%')).join('')
  $('perfectColors').innerHTML=Array.from({length:7},(_,i)=>swatch('p'+i,'MAX '+(i+1))).join('')
  $('firstColumns').innerHTML=options(keyModes.map(k=>[k,keyModeLabel(k)]),4)
  firstKeyFields()
  threadOptions(0,true)
  planEditor.build()
  $('firstStatus').innerHTML=groupChecks('setup',groups)
  $('includeStatus').innerHTML=groupChecks('status', [['Ranked',[4]],['Loved',[7]],['Approved',[5]],['Qualified',[6]],['其他',[0,1,2,3]]])
  $('onlineOnly').innerHTML=toggle('只选有谱面 ID 的难度','onlineOnly')
  $('includeModes').innerHTML=groupChecks('mods',[['NM  原速',['NM']],['DT  1.5×',['DT']],['HT  0.75×',['HT']]])
  $('adaption').innerHTML=number('升档 ACC ≥ (%)','highAcc',0,100,.01)+number('降档 ACC ＜ (%)','lowAcc',0,100,.01)+number('降档 Miss ＞ (%)','miss',0,100,.01)+number('每次调整档数','step',1,10)
  $('repeatRules').innerHTML=number('同曲冷却天数','cooldown',0,365)+'<div class="choices">'+toggle('允许当天重复','repeat')+'</div>'
  $('rules').innerHTML=toggle('自动升降档','auto')+toggle('参考历史成绩','follow')+toggle('自由练习计入目标','countFree')+toggle('记录失败局','recordFailures')
  $('gameConn').innerHTML=text('玩家名','player','默认使用 osu! 玩家名')
  $('shortcuts').innerHTML=Object.entries(actionNames).filter(([k])=>!['harder','easier'].includes(k)).map(([k,v])=>text(v,'hot.'+k,'',1)).join('')
  for(const el of all('#shortcuts input')){
    el.spellcheck=false
    el.addEventListener('focus',()=>el.select())
    el.addEventListener('click',()=>el.select())
    el.addEventListener('keydown',e=>{
      if(e.ctrlKey||e.altKey||e.metaKey||e.isComposing||e.repeat)return
      if(['Backspace','Delete'].includes(e.key)){e.preventDefault();el.select();return}
      const letter=/^(?:Key|Digit|Numpad)([A-Z0-9])$/.exec(e.code)?.[1]
      if(!letter)return
      e.preventDefault()
      assignKey(el,letter);el.select()
    })
    el.addEventListener('beforeinput',e=>{
      if(!e.inputType?.startsWith('insert')||e.isComposing)return
      e.preventDefault()
      if(/^[A-Za-z0-9]$/.test(e.data||''))assignKey(el,e.data.toUpperCase())
    })
    el.addEventListener('blur',()=>{
      if(!el.value){el.value=el.dataset.previous||init.settings.hot[el.dataset.field.slice(4)];markDirty()}
    })
  }
  $('inputCfg').innerHTML=number('偏移取样次数','average',1,64)+'<label>分轨 ACC 统计范围<select id="accWindow" data-field="accWindow"><option value="song">本局</option><option value="seconds">近 10 秒</option><option value="keys">近 10 键</option></select></label>'
  $('switches').innerHTML=toggle('打歌时显示面板','showDuring')+toggle('实时 KPS','localKeys')+toggle('实时平均偏移','liveOffsets')+toggle('曲后总结','showResults')
  $('keyEnable').innerHTML=toggle('启用训练快捷键','hotkeys')+toggle('完曲后自动复制下一首 ID','autoCopyNext')
  $('extras').innerHTML='<div class="choices">'+toggle('降低扫描负载','slow')+'</div>'+picker('评级并行数','threads','')
  $('limits').innerHTML=number('LN 占比下限 %','lnMin',0,100)+number('LN 占比上限 %','ln',0,100)+number('RC LN 占比上限 %','lnSplit',1,100)+number('osu! 最低星数','starMin',0,25,.01)+number('osu! 最高星数','starMax',0,25,.01)+number('导出歌单上限（0 不限）','limit',0,30000)

  $('kind').innerHTML=options([['','全部键型'],...types],'')
  $('mode').innerHTML=options([['','全部速度'],'NM','DT','HT'],'')
  $('state').innerHTML=$('dbState').innerHTML=stateOptions()
  $('filters').innerHTML=['RC 下限','RC 上限','LN 下限','LN 上限'].map((k,i)=>'<label>'+k+'<select id="f'+i+'">'+grades(0,i>1)+'</select></label>').join('')
}
function assignKey(el,letter){
  const old=el.value||el.dataset.previous||init.settings.hot[el.dataset.field.slice(4)]
  if(el.value===letter)return
  const other=all('#shortcuts input').find(x=>x!==el&&x.value===letter)
  if(other&&old!==letter){
    other.value=other.dataset.previous=old
    toast('已互换 '+letter+' 和 '+old)
  }else if(/^[1-6]$/.test(letter))toast(quickStyles[+letter-1]+' 改用小键盘 '+letter)
  el.value=el.dataset.previous=letter
  markDirty();updateKeyHint();refreshShortcutPreview()
}
function updateKeyHint(){
  const used=new Set(all('#shortcuts input').filter(x=>!x.parentElement.hidden).map(x=>x.value))
  const label=quickStyles.map((name,i)=>(used.has(String(i+1))?'小键盘 ':'')+(i+1)+' '+name)
  put('numberMap','数字键选下一首　'+label.join('　'))
}
function threadOptions(value,first=false){
  const picker=first?$('firstThreads'):document.querySelector('[data-field="threads"]')
  const slow=first?$('firstSlow'):document.querySelector('[data-field="slow"]')
  const selected=Number(value??picker.value)||0,max=gradeCapacity()
  const levels=new Set([max,gradeThreads({slow:true})])
  for(let n=1;n<=max;n*=2)levels.add(n)
  if(selected>0)levels.add(selected)
  const auto=gradeThreads({slow:slow.checked})
  picker.innerHTML=options([[0,'自动（'+auto+' 线程）'],...[...levels].sort((a,b)=>a-b).map(n=>[n,n+' 线程'+(n>max?'（本机 '+max+'）':'')])],selected)
  slow.disabled=selected!==0
  slow.parentElement.title='自动档减半，手动档使用指定线程数'
}
function firstKeyFields(){
  const on=$('firstMultiKey').checked
  visible('firstColumnsField',on)
  const label=on?$('firstColumns').value+'K':'4K'
  analysisLabels($('firstAnalysis'),label==='4K')
  put('firstKeyLabel',label)
  if(!trainer.ready)put('walkMode',label)
}
function multiHint(){
  const on=$('multiKey').checked
  put('multiHint',on?cfg.multiKey?'左上角切换键数':'保存后可在左上角切换':cfg.columns===4?'默认 4K':'保存后切回 4K')
}
function paletteValues(){
  return cleanPalette(Object.fromEntries(all('[data-field^="palette."]').map(f=>[f.dataset.field.slice(8),f.value])))
}
function accFields(){
  $('accScale').style.background='linear-gradient(90deg,'+accPoints.map((_,i)=>$('tone-a'+i).value).join(',')+')'
}
function updatePalette(group){
  setPalette(paletteValues())
  if(group==='kps')cpsFields()
  if(group==='acc')accFields()
  demoShow(group==='kind'?'select':demo==='select'?'play':demo)
}
function cpsFields(){
  const peak=previewPeak(),columns=cfg.columns
  put('cpsFieldLabel',columns+'K 单键发光阈值')
  put('cpsLabel','单键 '+peak+' CPS　合计 '+totalGlow(columns,peak)+' KPS')
  all('#kpsColors label span').forEach((el,i)=>{
    el.textContent=Number((peak*[6,8,10,12,14,16][i]/20).toFixed(2))+' CPS'
  })
  $('defaultCps').disabled=$('maxCps').valueAsNumber===defaultCps(columns)
  sethtml('cpsLevels',[6,8,10,12,14,16,18,20].map(v=>{
    const value=peak*v/20
    const ink=kpsInk(value,false,peak)
    const color=ink.fx?'#c593ff':ink.color
    return '<span data-kps="'+ink.fx+'" style="--cps:'+color+';--kps-fg:'+ink.color+';--kps-ramp:'+ink.prism+'">'+Number(value.toFixed(2))+'</span>'
  }).join(''))
}
function analysisLabels(field,four){
  field.querySelector('[value=full]').textContent=tr(four?'全部计算（含六维和详细键型）':'全部计算（含详细键型）')
  const skills=field.querySelector('[value=skills]')
  if(!four&&skills){
    if(field.value==='skills')field.value='basic'
    skills.remove()
  }else if(four&&!skills){
    field.add(new Option(tr('段位、主键型和六维'),'skills'),1)
  }
}
function populate(){
  $('gradeCaps').innerHTML=picker('RC 难度上限','rcCap',grades(cfg.rcCap))+picker('LN 难度上限','lnCap',grades(cfg.lnCap,true))
  cfg.palette=cleanPalette(cfg.palette)
  planEditor.render(cfg.stages)
  analysisLabels($('futureAnalysis'),cfg.columns===4)
  for(const e of all('[data-field]')){
    const v=e.dataset.field.split('.').reduce((v,k)=>v[k],cfg)??0
    if(e.type==='checkbox')e.checked=v
    else if(e.classList.contains('stageName'))setName(e,v)
    else e.value=v
  }
  for(const el of all('#shortcuts input'))el.dataset.previous=el.value
  updateKeyHint()
  threadOptions(cfg.threads??0)
  for(const e of all('[data-group="status"]'))e.checked=e.value==='4'?cfg.ranked:e.value.split(',').every(n=>cfg.status.includes(+n))
  for(const e of all('[data-group="mods"]'))e.checked=cfg.mods.includes(e.value)
  setPalette(cfg.palette);multiHint();cpsFields();accFields();patternUI.field();stageStyle();demoShow(demo)
}
function readForm(quiet=false){
  const v=copy(cfg)
  for(const e of all('[data-field]')){
    const path=e.dataset.field.split('.'),field=path.pop()
    let x=e.type==='checkbox'?e.checked:getName(e)
    if(e.disabled&&e.type==='number'&&(!e.value||e.validity.rangeUnderflow||e.validity.rangeOverflow||e.validity.stepMismatch))continue
    if(e.type==='number'&&!e.validity.valid){
      if(quiet)return null
      detailPrefs.reveal(e)
      go(e.closest('[data-view]').dataset.view);if(view==='songs')changeLib(e.closest('#ratepane')?'rate':'range')
      const group=e.closest('details')
      if(group)group.open=true
      e.reportValidity();throw Error('请检查输入的数值。')
    }
    if(e.type==='number'||['low','high','lnLow','lnHigh','rcCap','lnCap','threads'].includes(field))x=Number(x)
    path.reduce((obj,k)=>obj[k],v)[field]=x
  }
  v.mods=all('[data-group="mods"]:checked').map(e=>e.value)
  v.ranked=!!document.querySelector('[data-group="status"][value="4"]:checked')
  v.status=all('[data-group="status"]:checked').flatMap(e=>e.value.split(',').map(Number)).filter(n=>n!==4)
  for(const key of ['mods','status']){
    const original=init.settings[key]
    if(v[key].length===original.length&&original.every(x=>v[key].includes(x)))v[key]=original.slice()
  }
  return v
}
function hasEdits(){
  if(!init?.attached||!cfg)return false
  if(planGoal.read())return true
  const fields=readForm(true)
  if(!fields||Object.keys(fields).some(k=>JSON.stringify(fields[k])!==JSON.stringify(init.settings[k])))return true
  return chosen.size!==init.included.length||init.included.some(id=>!chosen.has(id))
}
function stageStyle(){
  planEditor.sync()
  for(const name of ['highAcc','lowAcc','miss'])primaryField(name).disabled=!primaryField('auto').checked
}
let scopeTimer,displayedMatches
function inRangePane(){return view==='songs'&&libTab==='range'||detailPrefs.at('library')}
function countPicked(){
 const draft=readForm(true)
 if(!draft||!init?.attached){
   for(const id of ['matchedMaps','matchedVersions','pendingVersions'])put(id,'—')
   return null
 }
 const scope=trainer.selectionPreview(draft,chosen)
 put('matchedMaps',num(scope.charts))
 put('matchedVersions',num(scope.versions))
 put('pendingVersions',num(scope.pending))
 $('scopeSummary').classList.toggle('noMatch',scope.charts===0)
 const manual=draft.scope!=='all'
 visible('checked',manual)
 if(manual)put('checked',tr('筛选内勾选')+' '+num(scope.picked)+(scope.picked!==chosen.size?' / '+num(chosen.size):''))
 return scope
}
function updateScope(){
 clearTimeout(scopeTimer)
 if(!inRangePane()||!init?.attached)return
 const scope=countPicked()
 if(scope&&view==='songs'&&!$('dbShowAll').checked&&displayedMatches!==scope.matches)loadLibrary().catch(fail)
}
function previewFilters(t){
 if(t.closest('.libManage')||['scope','skipSV','includeLight'].includes(t.dataset.field)){
   clearTimeout(scopeTimer)
   scopeTimer=setTimeout(updateScope,125)
 }
}
function markDirty(flag=hasEdits()){
  visible('filterError',false)
  dirty=flag;put('editFlag',dirty?'未保存':'')
  $('pageBar').classList.toggle('editing',dirty)
  $('cancel').disabled=!dirty
  for(const button of all('[data-save]'))button.disabled=!dirty||!init?.attached
  if(editingPlan())planEditor.totals(readForm(true))
  visible('apply',['plan','prefs'].includes(view)||(view==='songs'&&['range','rate'].includes(libTab)))
}
async function showBridgeSource(refresh=false){
  const caps=await bridgeStatus(refresh),usable=caps?.db===true
  if(gone)return
  visible('directDb',usable)
  visible('libraryBridge',!usable&&usesBridge)
  const dir=trainer.replayDir,local=dir&&!dir.nativeReplays,automatic=caps?.replays===true&&!local
  const manual=trainer.files?.length||0
  const source=local?(dir.name==='r'?'Data/r':dir.name):automatic?'PulseBridge':''
  put('replaySource',[source,manual?tr(manual+' 份回放'):''].filter(Boolean).join(' / ')||tr('未选择回放'))
  for(const e of all('.folderOnly'))e.hidden=!canPickRoot||automatic
  visible('replayTip',!manual&&!source)
  put('replayTip',tr(usesBridge?'打开 PulseBridge 自动读取，或导入 .osr。':'导入 .osr 可补齐分轨偏移。'))
}
function showPaths(v){
  showBridgeSource()
  visible('switch',!!trainer.pendingDb&&!!v.attached)
  const selected=trainer.pendingDb
  put('attached',selected?tr('已选')+' '+selected.name+'　→　'+tr(v.attached?'读取新曲库':'下一步'):v.attached?tr('曲库总数')+'　'+num(v.rows)+'　'+v.settings.columns+'K':tr('启动 PulseBridge，或选择游戏目录里的 osu!.db。'))
  visible('restoreData',!v.attached)
  put('songSource',v.songs?tr('谱面来源')+'　'+v.songs:'');refreshReplay();walk.source()
  visible('songSource',v.attached&&!selected)
    $('switch').disabled=$('connect').disabled=!trainer.pendingDb||trainer.scan.running
}
function accept(v,reset=false){
  put('gradeBytes','');$('gradeBytes').removeAttribute('title')
  const changed=cfg?.columns!==v.settings.columns
  init=v;cfg=copy(v.settings);chosen=new Set(v.included);planEditor.clear()
  labels=laneNames(cfg.columns)
  modeChoices(v)
  if(changed){
    $('sort').querySelector('[value="grade"]').textContent=gradeScale(cfg.columns).stars?'RC 星级':'RC 段位'
    for(let i=0;i<4;i++)$('f'+i).innerHTML=grades(0,i>1)
    ticket++;jobStamp='';logStamp='';dayShown='';records=[];page=dbPage=blockPage=favPage=ratePage=0;library.reset()
    for(const id of ['find','lookup','rateFind','favoriteFind','blockFind','kind','mode','state','dbState'])$(id).value=''
  }
  showPaths(v)
  visible('dataRoot',v.attached&&!trainer.pendingDb&&cfg.multiKey&&!v.allKeys)
  put('dataRoot','重新读取 osu!.db 可补齐其他键数。')
  populate();planGoal.sync(true);detailPrefs.sync();markDirty(false)
}
function modeChoices(v){
  const mode=$('keyMode')
  mode.replaceChildren(...keyModes.map(k=>{
    const n=v.keyCounts[k],o=new Option(keyModeLabel(k),k,false,k===cfg.columns)
    o.disabled=!n&&v.allKeys
    if(!n)o.textContent+='　'+(v.allKeys?'暂无谱面':'读取 osu!.db')
    o.title=n?num(n)+' 张':v.allKeys?'曲库中暂无该键数':'重新选择 osu!.db 后解锁'
    return o
  }))
  visible('keyMode',v.attached)
  visible('keyModeInfo',v.attached&&experimentalMode(cfg.columns))
}
async function fillMetadata(){
  const n=await library.fill()
  const snapshot=trainer.setup()
  init.keyCounts=snapshot.keyCounts;init.allKeys=snapshot.allKeys
  modeChoices(snapshot)
  visible('dataRoot',false)
  if(view==='songs')await loadLibrary(true)
  toast('已更新 '+num(n)+' 张谱面')
}
async function changeColumns(columns){
  const el=$('keyMode')
  if(busy||gone||trainer.playing||trainer.switching||trainer.dbWorker||columns===cfg.columns){el.value=cfg.columns;return}
  busy=true;el.disabled=true
  try{
    if(dirty){
      if(!await modal('保存更改后切换键数','<p>'+tr('当前修改保存在原键数的训练计划中。')+'</p>','保存并切换','继续编辑'))return
      await save()
      if(dirty)return
    }
    const enableMulti=columns!==4&&!cfg.multiKey
    if(enableMulti&&!await modal('开启多键数训练','<p>'+tr('切换到 ')+columns+'K</p><p class="patternFlag">'+tr('其他键数为实验性功能，评级精度因键数而异。')+'</p>','开启并切换'))return
    if(!trainer.libraries.has(columns)&&!trainer.allKeys){
      await fillMetadata()
      if(!trainer.libraries.has(columns)){toast(columns+'K　'+tr('暂无谱面'));return}
    }
    const data=await api('columns',{columns,enableMulti})
    paused=false;manualOpen=false;accept(data,true)
    await refresh();go(view)
    toast(columns+'K　'+num(data.rows)+' 张谱面')
  }finally{busy=false;el.disabled=trainer.playing;el.value=cfg.columns}
}
async function save(){
  if(!last.configurable)throw Error('请先在今日训练里连接曲库。')
  const settings=readForm()
  if(settings.scope==='only'&&!chosen.size)throw Error('请勾选至少一张谱面。')
  if(settings.analysisMode==='full'&&init.settings.analysisMode!=='full'&&!await confirmDetails(settings.columns))return
  const anchor={view,libTab,y:window.scrollY}
  const res=await api('save',{settings,included:[...chosen],intent:planGoal.read()})
  accept(res);paused=false;manualOpen=false
  if(view==='songs'&&['range','rate'].includes(libTab))await loadLibrary()
  await refresh()
  if(inRangePane())updateScope()
  if(anchor.view===view&&anchor.libTab===libTab&&Math.abs(window.scrollY-anchor.y)>1)window.scrollTo({top:anchor.y,behavior:'instant'})
  toast(res.settings.columns!==settings.columns?'已切回 4K':'已保存')
}
function confirmDetails(k){
  const mode=tr(k===4?'段位、主键型、六维和详细键型':'段位、主键型和详细键型')
  return modal('全部计算','<p>'+k+'K　'+mode+'</p><p class="patternFlag">'+tr('详细键型为实验性功能，混合排列可能误判。')+'</p>','开始计算')
}
async function bulkAnalysis(){
  if(dirty)throw Error('请先保存设置。')
  const k=trainer.config.columns,scope=trainer.gradeScope()
  const totals=trainer.analysisSummary()
  const ranges=[['included',k+'K　'+tr('按筛选条件')],['library',k+'K　'+tr('全部谱面')]]
  if(totals.allKeys)ranges.push(['allKeys',tr('全部键数')])
  const html='<div class="bulkAnalysis"><label>'+tr('计算范围')+
    '<select id="bulkScope">'+options(ranges.map(([id,label])=>[id,label+' ('+num(totals[id].charts)+')']),'included')+'</select></label>'+
    '<div><label for="bulkPart">'+tr('计算内容')+'</label><div class="bulkDetail"><select id="bulkPart"></select>'+
    '<button type="button" class="expInfo" id="bulkExplain" data-explain="patterns" aria-label="'+tr('细分键型说明')+'" aria-haspopup="dialog">!</button></div></div>'+
    '<output id="bulkCount" aria-live="polite"></output><label class="bulkForce"><input type="checkbox" id="bulkForce">'+tr('强制重算所选范围')+'</label>'+
    '<div id="bulkWarning" class="patternFlag">'+tr('详细键型为实验性功能，混合排列可能误判。')+'</div></div>'
  const answer=modal('全库计算',html,'开始计算')
  const range=$('bulkScope'),part=$('bulkPart'),force=$('bulkForce')
  const countFor=()=>{
    const group=totals[range.value]
    return force.checked?group[part.value==='skills'?'four':'charts']:group[part.value]
  }
  const paint=()=>{
    const count=countFor()
    const experimental=['patterns','full'].includes(part.value)
  visible('bulkExplain',experimental)
    visible('bulkWarning',experimental)
    put('bulkCount',count?tr(force.checked?'强制重算':'待计算')+'　'+num(count)+'　'+tr('张谱面')+'　'+trainer.config.mods.join(' / '):tr(totals[range.value].charts?'已全部计算':'当前范围没有谱面'))
    put('mAccept',force.checked?'强制重算':'开始计算')
    $('mAccept').disabled=!count
  }
  const setParts=()=>{
    const mixed=range.value==='allKeys'
    const four=mixed?trainer.libraries.has(4):k===4
    const parts=four?[
      ['full',tr(mixed?'全部计算（4K 含六维）':'全部计算（含六维和详细键型）')],
      ['skills',(mixed?'4K　':'')+tr('六维')],['patterns',tr('详细键型')]
    ]:[['full',tr('全部计算（含详细键型）')],['patterns',tr('详细键型')]]
  parts.splice(1,0,['basic',tr('段位和主键型')])
    part.innerHTML=options(parts,part.options.length>1&&parts.some(([id])=>id===part.value)?part.value:parts[0][0])
    paint()
  }
  range.onchange=()=>{force.checked=false;setParts()}
  part.onchange=()=>{force.checked=false;paint()}
  force.onchange=paint
  setParts()
  let yes
  try{yes=await answer}finally{$('mAccept').disabled=false}
  if(!yes||!countFor())return
  if(scope!==trainer.gradeScope())throw Error('曲库已变化，请重新确认计算范围。')
  paused=false
  await api('regrade',{bulk:part.value,library:range.value!=='included',allKeys:range.value==='allKeys',force:force.checked})
  await refresh()
}
async function attach(first){
  const manual=first&&$('firstMode').value==='only'
  let setup
  if(first){
    setup=planEditor.setup(init.defaults)
    const arr=all('[data-group="setup"]:checked').flatMap(e=>e.value.split(',').map(Number))
    if(!arr.length)throw Error('请勾选至少一种谱面状态。')
    setup.status=arr.filter(n=>n!==4);setup.ranked=arr.includes(4)
    setup.analysisMode=$('firstAnalysis').value
    setup.threads=Number($('firstThreads').value)
    setup.slow=$('firstSlow').checked
    if(setup.analysisMode==='full'&&!await confirmDetails(setup.columns))return
  }
  let v
  try{v=await api('attach',{manual,setup})}
  catch(e){
    const cached=trainer.waitingCatalog
    if(first&&cached&&cached.file===trainer.pendingDb){
      $('firstColumns').innerHTML=options(cached.available.map(k=>[k,keyModeLabel(k)]),cached.available[0])
      $('firstKeySettings').open=true
      firstKeyFields()
    }
    throw e
  }
  manualOpen=manual;paused=false;accept(v,true)
  if(manual){libTab='range';go('songs')}
  else if(first)go('desk')
  else if(view==='songs')await loadLibrary()
  else if(detailPrefs.at('library'))updateScope()
  await refresh()
  if(first)await walk.attached(manual)
}

function metric(label,v,unit='',cl=''){
  return '<div class="metric"><span>'+label+'</span><strong class="'+cl+'">'+v+(unit?'<small>'+unit+'</small>':'')+'</strong></div>'
}
function empty(a,b=''){
  return '<div class="empty"><b>'+esc(a)+'</b>'+esc(b)+'</div>'
}
function count(x,guess=false){return Number.isFinite(x)?(guess?'约 ':'')+num(x):'—'}
function info(n){
 return '<span class="pill" data-speed="'+esc(n.mode)+'">'+esc(n.mode)+'</span><span>'+duration(n.sec)+'</span><span>'+num(n.count)+' 物件</span><span>'+rate(n.ln*100)+' LN</span>'+(n.sr==null?'':'<span>osu! '+num(n.sr,2)+' ★</span>')+(n.bid>0?'<span>#'+n.bid+'</span>':'')
}
let favPage=0,favSet=new Set(),favSnapshot
function favButton(md){
 const items=trainer.notebook?.favorites
 if(items!==favSnapshot){favSnapshot=items;favSet=new Set((items||[]).map(x=>x.md))}
 const on=favSet.has(md)
 return (on||trainer.catalog.has(md))?'<button class="favStar" data-fav="'+esc(md)+'" title="'+(on?'取消收藏':'收藏谱面')+'" aria-label="'+(on?'取消收藏':'收藏谱面')+'" aria-pressed="'+on+'">'+(on?'★':'☆')+'</button>':''
}
function chartMarkup(r,paint=true){
 if(hasStamina(r)&&rcKinds.includes(r.tag))return kindMarkup(r,esc,paint)+' '+esc(r.mark||'')
 const label=chartLabel(r)
 return paint&&r.tag&&label.startsWith(r.tag)?colorLabel(r.tag,esc(r.tag))+esc(label.slice(r.tag.length)):esc(label)
}
const library=libraryView(trainer,{esc,favButton,onProblem:tips.images})
const libraryRow=library.row
function resultTitle(n){
 return '<td class="name" title="'+esc([n.artist,n.title,n.diff].filter(Boolean).join(' / '))+'">'+favButton(n.md)+'<b translate="no">'+esc(n.title)+'</b><small translate="no">'+esc(n.diff)+'</small></td>'
}
function setOrder(reverse){
  desc=reverse;$('order').dataset.down=reverse?'yes':'no'
  $('order').disabled=$('sort').value==='original'
  put('order',desc?'降序 ↓':'升序 ↑')
}
function stageProgress(s){
  const current=trainer.config.stages[s.phase]
  visible('levelRow',!!current)
  if(current){
    const kind=s.next?.tag
    put('rangeTitle',(kind||current.name)+'范围');toneLabel($('rangeTitle'),kind)
    put('rangeValue',pickRange(current,trainer.config,s.next))
  }
  sethtml('timeline',dailyPlan(trainer.s,trainer.config).stages.map((t,i)=>{
    if(!t.on)return ''
    const amt=s.counts?.[i]||0,done=amt>=t.amount
    const keyCount=t.unit==='局'&&t.keyGoal>0?'<div class="keyCount">键数　'+num(s.remaining?.stageKeys[i]||0)+' / '+num(t.keyGoal)+'</div>':''
    const skipped=s.manual?.includes(t.id)
    const state=skipped?'off':done?'done':i===s.phase?'active':''
    const digits=t.unit==='分钟'?1:0
    const more=+(amt-t.amount).toFixed(digits)
    const extra=more>0?'<span class="extraTotal" title="'+esc(num(amt,digits)+' '+tr(t.unit))+'">+'+num(more,digits)+'</span>':''
    const note=skipped?'已跳过':num(Math.min(amt,t.amount),digits)+' / '+num(t.amount,digits&&!Number.isInteger(t.amount)?1:0)+' '+t.unit+extra
    return '<div class="phase '+state+'"><div class="split"><b>'+esc(t.name)+'</b><span class="muted">'+note+'</span></div><div class="gauge"><i style="width:'+Math.min(100,100*amt/t.amount)+'%"></i></div>'+keyCount+'</div>'
  }).join(''))
  visible('undo',s.manual?.length>0)
  visible('resetSkip',s.skipped>0&&(s.recovery!=='clear'||!!s.pending||s.free))
  all('[data-op="stage"]').forEach(b=>b.hidden=s.finished||s.remaining?.extra)
  $('timeline').querySelector('[data-extra-phase]')?.remove()
  if(s.remaining?.extra){
    const n=3-s.remaining.left
    $('timeline').insertAdjacentHTML('beforeend','<div class="phase active" data-extra-phase><div class="split"><b>'+tr('加练')+'</b><span class="muted">'+n+' / 3 '+tr('局')+'</span></div><div class="gauge"><i style="width:'+100*n/3+'%"></i></div></div>')
  }
}
function lanes(r){
  const timing=r.lanes?.some(l=>Number.isFinite(l?.mean))
  if(!timing&&!r.byLane?.some(l=>[l?.kps,l?.peakCps,l?.acc].some(Number.isFinite)))
    return r.complete&&trainer.catalog.has(r.md)?'<button class="link" type="button" id="playRepair">'+tr('补录分轨数据')+' ↗</button>':''
  const names=laneNames(r.columns??4)
  return '<div class="laneRow" '+laneGrid(names.length)+'>'+names.map((l,i)=>{
    const a=r.lanes?.[i],score=r.byLane?.[i]
    const kps=Number.isFinite(score?.kps)?'<small>'+kpsDisplay(score.kps,false,2,names.length)+' KPS</small>':''
    const peak=names.length!==4&&Number.isFinite(score?.peakCps)?'<small class="lanePeak" title="连续一秒内最多按键次数">峰值 '+kpsDisplay(score.peakCps,false,0,names.length)+' CPS</small>':''
    const accuracy=Number.isFinite(score?.acc)?'<b class="trackAcc" data-award="'+award(score)+'" style="color:'+accColor(score.acc)+'">'+accText(score.acc)+'</b>':''
    return '<div'+lanePosition(names.length,i)+'><small>'+l+(a?.n?' '+num(a.n)+' 次':'')+'</small>'+(timing?'<strong>'+shift(a?.mean)+'</strong>':'')+kps+peak+accuracy+'</div>'
  }).join('')+'</div>'
}
function kpsDisplay(n,total=false,decimals=0,columns=total||cfg.columns){
  const {fx,color,prism}=kpsInk(n,total,peakCps(columns,displayFor(columns)?.maxCps))
  return '<span data-kps="'+fx+'" style="--kps-fg:'+color+';--kps-ramp:'+prism+'">'+num(n,decimals)+'</span>'
}
function metrics(r){
  const hs=r.hits||[],p=hs.reduce((a,b)=>a+b,0),score=resultAcc(r)
  return '<div class="recent"><div><small>ACC</small><strong data-award="'+award(score)+'" style="color:'+accColor(score.acc)+'">'+accText(score.acc)+'</strong></div><div><small>彩率</small><strong>'+rate(p?hs[5]*100/p:null)+'</strong></div><div><small>均值 ms</small><strong>'+shift(r.mean)+'</strong></div><div><small>标准差 ms</small><strong>'+num(r.sd,2)+'</strong></div></div>'
}
function packageScores(r){
 if(!r.complete)return ''
 const dan=points(r)
 if(!Number.isFinite(dan)&&!Number.isFinite(r.ett)&&!Number.isFinite(r.previous))return ''
 const delta=Number.isFinite(r.previous)&&Number.isFinite(r.acc)?r.acc-r.previous:null
 const vs=delta==null?'':'<span>上次 '+rate(r.previous)+'<b class="'+(delta>0?'green':delta<0?'red':'')+'">'+(Math.abs(delta)<.005?'持平':(delta>0?'+':'−')+num(Math.abs(delta),2)+'%')+'</b></span>'
 const ett=Number.isFinite(r.ett)?'<span>Etterna<b>'+num(r.ett,2)+'</b></span>':''
 const tier=Number.isFinite(dan)?'<span>段位分<b>'+num(dan,2)+'</b><strong class="clearTier">'+esc(scoreTier(dan,r.tag))+'</strong></span>':''
 return '<div class="clearScore">'+ett+tier+vs+'</div>'
}
function tally(r){
 if(!Array.isArray(r.hits)||r.hits.length!==6)return ''
 const h=r.hits.slice().reverse(),names=['彩 300','300','200','100','50','Miss'],total=h.reduce((n,x)=>n+x,0)
 if(!total||!h.every(n=>Number.isInteger(n)&&n>=0))return ''
 return '<div class="tally"><div>'+h.map((n,i)=>'<i style="width:'+n*100/total+'%;--tone:var(--t'+i+')"></i>').join('')+'</div>'+h.map((n,i)=>'<span style="--tone:var(--t'+i+')">'+names[i]+'<b>'+num(n)+'</b></span>').join('')+'</div>'
}
function holdDetail(r){
  if(!r.holdTiming?.length)return ''
  const v=combineLanes(r.holdTiming)
  return '<div class="clearScore"><span>长条头 '+v.head.n+' 次<b>'+shift(v.head.mean)+' ms</b></span><span>长条尾 '+v.tail.n+' 次<b>'+shift(v.tail.mean)+' ms</b></span><span>中途重按<b>'+v.breaks+'</b></span></div>'
}
function result(r,full=false){
 if(!r)return empty('本日还没有成绩')
 return '<h3 translate="no">'+esc(r.title)+'</h3><div class="detail"><span translate="no">'+esc(r.diff)+'</span>'+'　'+esc(r.mode)+'　'+chartMarkup(r)+'</div>'+(r.level?'<div class="moved">'+esc(r.level)+'</div>':'')+packageScores(r)+metrics(r)+
  (full?lanes(r)+holdDetail(r)+tally(r)+'<div class="meta">'+'<span>'+duration(r.seconds)+'</span><span>'+num(r.keys)+' 键</span><span>Miss '+rate(r.misspct)+'</span>'+(Number.isFinite(r.kps)?'<span>峰值 '+kpsDisplay(r.kps,r.columns??4)+' KPS</span>':'')+'</div>':'')
}
const updateCoach=coachView(trainer,{esc,fail,refresh,toast,clipboard,changed:()=>dirty,editClip:r=>openRate(r.md,suggestedRate(r),r.focus)})
const planGoal=goalControl(trainer,()=>markDirty(),()=>cfg&&readForm(true))
const finishCard=celebration($('finishDesk'),op=>command(op))
const songMenu=quickMenu($('quickDesk'),()=>last.configurable&&!last.playing&&!last.pending?{
   next:last.next,free:last.free,done:last.finished,active:last.active,back:last.canUndo,canDrill:last.canDrill,drilling:last.drilling,
   hot:trainer.config.hotkeys?trainer.config.hot:null
 }:null,(op,d)=>{
   if(op==='copy'||op==='title')return clipboard(op==='copy'?d.next.bid:d.next.title,op==='copy'?'已复制谱面 ID':'已复制歌名')
   return command(op,['block','practice','favorite'].includes(op)?d.next.md:'')
 },fail)
function showSpeed(s){
  const cue=s.active&&s.online&&!s.playing&&!s.free&&!s.pending?comparePick(s.next,trainer.feed.song):''
  const el=$('speedCue')
  if(el.hidden!==!cue)el.hidden=!cue
  if(!cue)return
  el.classList.toggle('alert',cue.startsWith('!'))
  put('speedCue',cue)
}
function selectSong(s){
  songMenu.update();showSpeed(s)
  planGoal.sync();updateCoach()
  renderResume(trainer,$('resumePrevious'))
  const n=s.next,r=s.remaining||{}
  const celebrate=s.active&&!s.free&&!s.paused&&!s.pending&&r.celebrate
  finishCard(celebrate?r:null)
  visible('featured',!celebrate)
  const ln=n?.tag==='LN'&&n.lnMark,rank=ln||n?.mark,other=ln?(n.mark?'RC '+n.mark:''):n?.lnMark
  put('pickLabel',s.free?'自由练习':s.finished?'今日目标':(r.label||'训练')+' / 下一首')
  const hasId=n?.bid>0
  put('copy',hasId?'复制谱面 ID':'复制歌名')
  $('blockPick').dataset.id=n?.md||''
  visible('pickActions',!!n&&!s.free&&!s.pending)
  visible('backPick',s.canUndo)
  let out
  if(s.pending)out=empty(s.settling?'正在结算':'正在匹配回放')
  else if(s.free)out=empty('自由选曲',trainer.config.countFree?'计入目标，暂停调档。':'记录成绩，保留阶段进度。')
  else if(n)out='<div class="featureTitle">'+(n.tag==='LN'?colorLabel('LN',esc(lnBand(n.ln,trainer.config)?.label||n.tag)):kindMarkup(n,esc,true))+'<em>'+esc(ln?String(rank).replace(/^LN\s*/,''):rank)+'</em></div><h3>'+favButton(n.md)+'<span translate="no">'+esc(n.title)+'</span></h3><div class="detail" translate="no">'+esc(n.artist)+'　'+esc(n.diff)+'</div><div class="meta">'+patternUI.badge(n)+info(n)+(n.lastSpeed&&n.lastSpeed.startsWith(n.md+':')?'<span>'+tr('上次实打')+' '+esc(n.lastSpeed.split(':')[1])+'</span>':'')+(other?'<span class="chip">'+esc(other)+'</span>':'')+(Number.isFinite(n.previous)?'<span>上次 '+rate(n.previous)+'</span>':'')+'</div>'
  else if(celebrate)out=''
  else if(s.finished)out=empty('已完成今日计划','可切换到自由练习。')
  else if(s.scan.waitingGame)out=empty('等待谱面文件',usesBridge?'打开 osu! 或连接 PulseBridge。':'打开 osu!stable，确认 tosu 已连接。')
  else if(s.scan.running||s.scan.remaining)out=empty('正在整理曲库',s.scan.msg)
  else if(s.recovery==='range')out=empty(s.why)+'<div class="actions below"><button data-go="songs" data-library-target="range">查看收录条件</button><button data-go="plan">调整计划</button></div>'
  else if(s.recovery==='clear')out=empty(s.why)+'<div class="actions below"><button class="primary" data-op="clear">重置跳过歌曲</button><button data-go="plan">调整计划</button></div>'
  else if(s.suggestion)out=empty(s.why||'当前范围暂无歌曲')+'<div class="actions below"><button class="primary" data-op="nearest" data-id="'+esc(s.suggestion)+'">切换到 '+esc(s.suggestion)+'</button><button data-go="plan">调整计划</button></div>'
  else out=empty(s.why||'暂无匹配歌曲')+'<div class="actions below"><button data-go="plan">调整计划</button><button data-go="songs" data-library-target="list" data-show-pool>查看其他阶段</button></div>'
  if(!n&&!s.free&&!s.pending&&s.canUndo)out+='<button class="small" data-op="back">撤销换歌</button>'
  sethtml('featured',out)
  const tip=n&&!s.pending&&!s.free&&!['retest','similar'].includes(s.advice?.type)?adviceText(s.advice,document.documentElement.lang==='en'):''
  visible('coachHint',!!tip)
  $('coachHint').textContent=tip
  sethtml('metrics',metric('本日键数',num(s.totalKeys),'','green')+metric('完整局',num(s.played),'局')+metric('阶段剩余',count(r.left,r.approx),'首')+metric('今日剩余',count(r.remaining,r.approxTotal),'首','violet'))
  sethtml('queue',s.queue?.length?s.queue.map(a=>'<div class="queued"><div><span class="chip">'+kindMarkup(a,esc,true)+' '+esc(a.tag==='LN'&&a.lnMark?a.lnMark.replace(/^LN /,''):a.mark)+'</span><strong translate="no">'+esc(a.title)+'</strong><div class="detail" translate="no">'+esc(a.diff)+'　'+esc(a.mode)+'</div></div><button class="small" data-op="unqueue" data-id="'+esc(a.id)+'">移除</button></div>').join(''):empty('队列为空'))
  sethtml('last',result(s.last))
  stageProgress(s)
}
function livePanel(s){
  const playing=s.playing
  const prompt=playing&&!s.gamePaused&&s.playingMania&&s.allowKps&&(s.showKps||s.playStyle!=='total')&&totalKps(s.keyData)==null
  visible('reopenKeys',prompt)
  if(!playing&&s.scene!==7){
    put('realLabel','PULSE')
    sethtml('liveRead',empty('等待选歌'))
    return
  }
  put('realLabel',s.watching?'REPLAY':playing?'LIVE':'RESULT')
  if(s.review){
    visible('reopenKeys',false)
    const h=s.reviewHits||s.reviewTotals||s.hits,k=totalKps(s.keyData)??s.reviewKps
    const counts=h?['MAX','300','200','100','50','MISS'].map((label,i)=>label+' '+h[5-i]).join('　'):''
    const rate=Number.isFinite(k)?kpsDisplay(k,s.columns??cfg.columns):'—'
    sethtml('liveRead','<div class="val">'+rate+' <small>KPS</small>　'+accText(s.reviewAcc)+'</div><div class="shift">'+shift(s.timing?.mean)+' <small>ms</small></div><div class="caption">'+counts+'</div>')
    return
  }
  if(playing){
    const m=s.timing?.mean,k=totalKps(s.keyData)
    if(s.playingMania&&s.allowKps&&['lanes','accuracy'].includes(s.playStyle)){
      const isAcc=s.playStyle==='accuracy',d=s.keyData||{}
      const range=({seconds:'近 10 秒',keys:'近 10 键'})[s.accWindow]||'本局'
      const header=s.gamePaused?'已暂停':!Number.isFinite(k)?'等待 PulseBridge':isAcc?range+' ACC':s.showKps?'分轨 KPS':'分轨偏移'
      const names=laneNames(s.columns??cfg.columns)
      sethtml('liveRead','<b>'+header+'</b><div class="laneRow meterRow" '+laneGrid(names.length)+'>'+names.map((label,i)=>{
        const v=d.lanes?.[i],n=isAcc?v?.acc:d.k?.[i],tone=isAcc?accColor(n):'var(--acid)'
        const value=isAcc?accText(n):kpsDisplay(n,false,0,names.length)
        return '<div'+lanePosition(names.length,i)+'><small>'+label+'　'+esc(d.labels?.[i]||'')+'</small>'+(s.liveOffsets?'<span>'+shift(v?.mean)+' ms</span>':'')+((isAcc||s.showKps)?'<strong data-award="'+(isAcc?award(v):'')+'" style="color:'+tone+'">'+value+'</strong>':'')+'</div>'
      }).join('')+'</div>')
    }else sethtml('liveRead',!s.playingMania||!s.allowKps?empty('游玩中'):(s.liveOffsets?'<div class="shift">'+shift(m)+' <small>ms</small></div>':'')+(s.showKps?Number.isFinite(k)?'<div class="val">'+kpsDisplay(k,s.columns??cfg.columns)+' <small>KPS</small></div>':empty(s.gamePaused?'已暂停':'等待 PulseBridge'):''))
  }else sethtml('liveRead',s.pending?empty('正在读取本局回放'):s.last?result(s.last,true):empty(s.status||'本局未计入'))
}
function place(){
  const connected=!!last.configurable
  const move=(id,container)=>{
    const node=$(id),target=$(container)
    if(node.parentNode!==target)target.append(node)
    node.hidden=false
  }
  move('pathForm',connected||view==='songs'?'libraryPath':'firstPath')
  move('preview',view==='prefs'||connected?'prefsPreview':'firstPreview')
  visible('first',!connected)
}
const detailPrefs=advancedPrefs({
  page:()=>view,ready:()=>!!init?.attached,showCounts:countPicked,
  showPlan:()=>{planEditor.sync();planGoal.sync();if(last.configurable)updateCoach()},
  showLibrary:()=>{libTab='range';go('songs');$('scope').scrollIntoView({block:'center'})}
})
function editingPlan(){return view==='plan'||detailPrefs.at('plan')}
function go(name){
  if(!pages[name])return
  if(view==='songs'&&name!=='songs'){clearTimeout(debounce);ticket++;drawPacks.leave();library.stop()}
  view=name;visible('prefsLanguage',view==='prefs');detailPrefs.sync();tips.page(view,libTab);put('heading',pages[name]);put('eyebrow',name==='desk'?last.date:'')
  all('[data-view]').forEach(e=>e.hidden=e.dataset.view!==name)
  all('nav [data-go]').forEach(e=>e.classList.toggle('active',e.dataset.go===name))
  visible('session',view==='desk'&&last.configurable)
  place();markDirty(dirty);if(last.scan)render(last)
  if(view==='plan'){planEditor.sync();planGoal.sync();if(last.configurable)updateCoach()}
  if(view==='songs'){drawPacks.startCovers();changeLib(libTab)}
  if(view==='prefs')health.paint()
  if(view==='log'){showBridgeSource(true);loadLog(dayShown).catch(fail)}
  window.scrollTo(0,0)
}
function timeLeft(seconds){
  if(!Number.isFinite(seconds)||seconds<=0)return ''
  const min=Math.floor(seconds/60),sec=seconds%60
  return '预计还需 '+(min?min+' 分 ':'')+(sec?sec+' 秒':'')
}
function showRatingErrors(){
  const items=[...trainer.failedRatings.values()]
  if(!items.length)return
  const groups=new Map()
  for(const r of items){
    const key=r.md+'/'+r.error
    if(!groups.has(key))groups.set(key,{...r,modes:[]})
    groups.get(key).modes.push(r.mode)
  }
  const rows=Array.from(groups.values()),size=25
  const answer=modal('未完成的评级','<div class="ratingProblems"></div><div class="pager" id="errorPages"></div>','关闭','')
  const list=$('mContent').querySelector('.ratingProblems'),nav=$('errorPages')
  const draw=page=>{
    list.innerHTML=rows.slice(page*size,(page+1)*size).map(r=>{
      const reason=r.code==='NO_CHART'?'未找到谱面文件':r.code==='TIMEOUT'?'计算超时':r.error
      return '<div><b translate="no">'+esc(r.title+' ['+r.diff+']')+'</b><small>'+r.columns+'K　'+esc(r.modes.join(' / '))+'</small><span>'+esc(tr(reason))+'</span></div>'
    }).join('')
    list.scrollTop=0
    pageControls(nav,page,rows.length,size)
  }
  nav.onclick=e=>{
    const b=e.target.closest('[data-page]')
    if(b){e.stopPropagation();draw(+b.dataset.page)}
  }
  draw(0)
  return answer
}
let measuringGrades=false
function gradeSizeState(scan){
  const writing=scan.running||scan.remaining>0&&!scan.error&&!scan.waitingGame&&!paused&&!trainer.playing
  if(writing&&$('gradeBytes').textContent){
    put('gradeBytes','');$('gradeBytes').removeAttribute('title')
  }
  $('measureGrades').disabled=!init||measuringGrades||!!writing
}
function scanner(s){
  const p=s.scan,step=p.step||{},waiting=!p.running&&p.remaining>0
  const done=!p.running&&p.total>0&&!waiting
  const finished=done&&(p.cached<p.total||!p.eligible)&&p.finishedAt&&Date.now()-p.finishedAt<8000
  const input=p.running||p.inputError
  $('switch').disabled=$('connect').disabled=!trainer.pendingDb||p.running
  put('connect',p.running?'正在读取曲库':'连接曲库')
  visible('scanbar',!!(p.running||p.error||p.empty||waiting||p.failed||finished))
  gradeSizeState(p)
  visible('gradeUpdate',trainer.ready&&!input&&!waiting&&!p.error)
  const k=p.kinds
  visible('kindUpdate',!!k&&k.done<k.total)
  if(k&&k.done<k.total){
    const retry=k.waiting||k.done+k.failed===k.total
    const state=k.paused?'键型更新已暂停':k.waiting?'等待谱面文件':retry?'部分键型未更新':s.playing?'打歌时暂停更新':'更新键型与 Stamina'
    put('kindProgress',tr(state)+'　'+k.done.toLocaleString()+' / '+k.total.toLocaleString())
    put('toggleKinds',tr(retry?'重试':k.paused?'继续更新':'暂停'))
  }
  put('cacheSummary',p.legacy?tr('待更新评级')+'　'+num(p.legacy):'')
  visible('cacheSummary',!!p.legacy)
  visible('regrade',!!p.legacy)
  $('addSkills').disabled=!!s.playing||trainer.patternIndex.busy
  $('regrade').disabled=!!s.playing||trainer.patternIndex.busy||!p.total||!!p.empty
  $('regrade').classList.toggle('primary',!!p.legacy)
  $('rescan').disabled=waiting&&!p.error||p.running||!!s.playing
  if($('scanbar').hidden){if(done)put('scanText','评级完成');return}
  visible('scanSongs',usesBridge&&!!(p.waitingGame||!input&&(p.error||p.sourceIssue&&done)))
  visible('scanErrors',!!(p.failed&&trainer.failedRatings?.size))
  visible('pauseScan',waiting&&!p.error&&!p.waitingGame)
  visible('retry',!input&&(!!p.error||done&&p.failed>0))
  put('retry',p.error?'重试':'重试失败项')
  put('pauseScan',paused?'继续评级':'暂停评级')
  const pct=Math.min(100,Math.floor(1000*(input?step.done||0:Math.max(0,p.done-p.failed))/Math.max(1,input?step.total||0:p.total))/10)
  let label,detail=''
  if(input)label='读取曲库'
  else if(p.waitingGame){label='等待连接 osu!';detail=usesBridge?'打开 osu! 或连接 PulseBridge。':'请启动 osu!stable'}
  else if(done){
    label=p.failed?tr('未完成的评级')+'　'+num(p.failed):'评级完成'
    if(p.failed)detail=tr(p.sourceIssue?'请检查 Songs 中的谱面文件':'查看原因后可单独重试')
    else if(!p.eligible)detail='请调整曲库筛选范围'
  }else if(paused||s.playing)label=paused?'评级已暂停':'打歌时暂停评级'
  else{label=p.bulk?'全库计算':'计算难度';detail=[p.threads>0?p.threads+' '+tr('线程'):'',timeLeft(p.eta)].filter(Boolean).join('　')}
  put('scanText',p.empty?'曲库已读取':p.error?(input?'曲库读取失败':'评级中断'):label)
  put('scanInfo',p.empty||p.error||detail)
  visible('scanInfo',!!(p.empty||p.error||detail))
  put('scanPct',p.empty||p.error?'':pct+'%')
  visible('scanGauge',!p.error&&!p.empty)
  $('scanGauge').setAttribute('aria-valuenow',pct)
  $('scanFill').style.width=pct+'%'
}
let lastScanEnd=0
trainer.onScan=scan=>{
  if(gone)return
  last.scan={...scan}
  scanner({scan,playing:trainer.playing})
  if(scan.finishedAt&&scan.finishedAt!==lastScanEnd){
    lastScanEnd=scan.finishedAt
    if(init)queueMicrotask(()=>refresh().catch(fail))
    if(init&&editingPlan())planEditor.capacity(readForm(true))
  }
}
function matchableMode(){
  const d=trainer.feed.song
  if(!trainer.config.multiKey||!trainer.frame.online||!d?.nativeMania||![5,13].includes(d.scene)||d.columns===trainer.config.columns)return
  if(trainer.libraries.get(d.columns)?.has(d.md))return d.columns
}
function refreshMatch(){
  const n=matchableMode()
  visible('matchKey',!!n)
  visible('matchKeyInfo',experimentalMode(n))
  if(n){
    put('matchKey','切到 '+n+'K')
    $('matchKey').dataset.mode=String(n)
  }
}
function render(s){
  const changed=!!s.configurable!==!!last.configurable
  tips.state(s)
  last=s
  if(view==='songs'&&libTab!=='packs')library.suspend(!!s.playing,!!s.online)
  if(view==='songs'&&libTab==='rate')rateTargets()
  $('keyMode').disabled=s.playing||!!trainer.dbWorker||!!trainer.switching
  refreshMatch()
  patternUI.redraw()
  document.body.classList.toggle('noMotion',trainer.styles?.motion===false)
  if(changed)place()
  if(view==='desk')put('eyebrow',s.date)
  put('status',trainer.sleeping?'已断开':s.paused?'已暂停记录':s.active?s.online?s.free?'自由练习':'训练中':'等待游戏':s.online?'已连接 osu!':'等待游戏')
  $('status').className='dot '+(s.online&&!s.paused?'on':s.active?'wait':'')
  put('overlay',s.synced?'计划已同步':'tosu 插件');$('overlay').className='dot '+(s.synced?'on':'')
  visible('session',view==='desk'&&s.configurable)
  const live=s.active&&s.online&&!s.returned&&(s.scene===2?s.playingMania:s.scene===7&&s.resultMania)
  const showLive=live&&!s.paused&&(s.scene===2?s.allowKps&&(s.showKps||s.liveOffsets||s.playStyle==='accuracy'):s.scene===7?s.showResults!==false:true)
  visible('live',showLive);visible('course',s.configurable&&!live)
  visible('coachOptions',s.configurable&&!live)
  const practiceKey=document.querySelector('#shortcuts [data-field="hot.drill"]')?.parentElement
  if(practiceKey&&practiceKey.hidden===!!s.drillsEnabled){
    practiceKey.hidden=!s.drillsEnabled
    updateKeyHint();refreshShortcutPreview()
    if(!$('quickHelp').hidden)showKeys(0)
  }
  visible('liveIdle',s.configurable&&live&&!showLive)
  if(live&&!showLive){
    put('idleLabel',s.paused?'已暂停记录':s.scene===7?'本局结束':'训练中')
    sethtml('idleMetrics',metric('今日键数',num(s.totalKeys),'','green')+metric('完整局',num(s.played),'局')+
      metric('训练模式',s.free?'自由练习':esc(trainer.config.stages[s.phase]?.name||'完成'))+metric('当前难度',esc(pickRange(trainer.config.stages[s.phase],trainer.config,s.next)||'—')))
  }
  put('start',s.active?(s.paused?'恢复记录':'暂停记录'):s.completed||trainer.s.carried?'继续今日训练':'开始训练')
  $('start').dataset.op=s.active?'pause':'start'
  $('start').disabled=!s.active&&(!s.configurable||s.scan.running||!s.next&&!s.free)
  put('free',s.paused?'自由练习':s.free?'返回计划':'自由练习');visible('stop',s.active)
  let note=s.status||''
  if(!note&&!s.configurable&&view!=='desk'&&view!=='prefs')note='在「今日训练」连接曲库。'
  if(!note&&s.active&&!s.online&&!s.paused)note='启动 osu!stable 后自动连接。'
  visible('notice',!!note);put('notice',note)
  if(showLive)livePanel(s)
  else if(!live&&s.configurable)selectSong(s)
  else if(live){
    visible('reopenKeys',false)
    put('status',trainer.sleeping?'已断开':s.paused?'已暂停记录':s.scene===7?'本局结束':'训练进行中')
  }
  const rev=[s.scan.revision,s.catalog,s.phase,s.completed,s.scan.running,s.scene,s.revision].join('/')
  if(detailPrefs.at('library')&&trainer.previewCache==null&&!s.scan.running)countPicked()
  if(view==='songs'&&jobStamp!==rev&&!s.scan.running&&!s.playing)loadLibrary().catch(fail)
  if(view==='log')recoveryControls(s)
  if(view==='log'&&logStamp!==[s.completed,s.last?.source,s.last?.ett,s.last?.dan,s.date,s.playing].join('/'))loadLog(dayShown&&logStamp.includes(s.date)?dayShown:'').catch(fail)
  scanner(s)
  if(view==='prefs')health.paint()
}
let outstanding=0,lastLiveUpdate=0
trainer.onScores=()=>{
 if(gone||!init)return
 if(view==='log')loadLog(dayShown).catch(fail)
 else refresh().catch(fail)
}
trainer.onFrame=(frame,was)=>{
  if(!init||gone)return
  if(view==='desk')showSpeed({...last,online:frame.online,playing:frame.scene===2})
  if(trainer.config.multiKey&&[5,13].includes(frame.scene)&&view==='desk')refreshMatch()
  if(frame.scene!==was.scene||frame.online!==was.online||frame.returned!==was.returned||frame.settling!==was.settling){
    if(frame.scene!==2&&was.scene===2)visible('quickHelp',false)
    refresh().catch(fail)
  }else if(frame.scene===2&&last.playing&&view==='desk'&&!document.hidden&&!$('live').hidden&&performance.now()-lastLiveUpdate>=30){
    lastLiveUpdate=performance.now()
    livePanel({...frame,playing:true})
  }
}
async function refresh(){
  if(gone)return
  const k=++outstanding
  const s=await api('status')
  if(k===outstanding)render(s)
}
async function poll(){
  try{await refresh()}
  catch(e){put('status','数据读取失败');visible('notice',true);put('notice',e.message)}
  if(!gone&&!trainer.sleeping)timer=setTimeout(poll,document.hidden?3100:last.playing&&view==='desk'?180:last.scan?.remaining?850:1450)
}
function sampleBindings(columns){
 if(columns===10)return ['A','S','D','F','V','N','J','K','L',';']
 const side=Math.floor(columns/2)
 return [...'ASDF'.slice(4-side),...(columns%2?['SP']:[]),...'JKL;'.slice(0,side)]
}
function refreshShortcutPreview(){
  if(demo==='extras'&&['finish','keys'].includes(extraScene))demoShow(demo)
}
function demoData(style,editing=false){
 const mode=sceneFor(style)
 const enabled=k=>document.querySelector('[data-field="'+k+'"]')?.checked!==false
  const columns=cfg?.columns??4
  const hotkeys=enabled('hotkeys')
  const assigned={...cfg?.hot}
  for(const input of all('#shortcuts input'))if(input.value)assigned[input.dataset.field.slice(4)]=input.value
  const hot=editing&&mode==='keys'?assigned:hotkeys?availableKeys(assigned,trainer.notebook):null
  const sample={columns,maxCps:previewPeak(),laneOrder:previewOrder(),active:true,online:true,allowKps:true,hotkeys,hot,scene:{select:5,play:2,results:7}[mode]}
  if(mode==='select'||mode==='warning')Object.assign(sample,{remaining:{phase:2,label:'冲极限',remaining:8,left:8},next:{title:'Afterglow',artist:'Arcade',diff:'Hyperdrive',tag:'Speed',sustain:true,mark:'γ+',bid:7388761,lnMark:"LN 10+",sec:147,count:3486,mode:'NM'},band:'γ 至 δ'})
  if(mode==='warning')Object.assign(sample,{scene:5,cue:'! 未开启 DT',next:{...sample.next,mode:'DT'}})
  if(mode==='finish')Object.assign(sample,{scene:5,remaining:{celebrate:true,songs:60,totalKeys:207368},feedback:null})
  if(mode==='replay')Object.assign(sample,exampleReview(columns))
  if(mode==='play'){
    const accWindow=$('accWindow').value
    const average=Number(document.querySelector('[data-field=average]')?.value)||4
    const lanes=examplePlay(columns,accWindow)
    const k=perLane(columns,i=>Math.round([.50,.65,.85,1][i%4]*defaultCps(columns)))
    Object.assign(sample,{playStyle:style,accWindow,showKps:enabled('localKeys'),keyData:{kps:k.reduce((a,b)=>a+b,0),k,mask:1<<Math.floor(columns/2),labels:sampleBindings(columns),lanes},timing:{mean:-2.25,samples:average},offsetCount:average,liveOffsets:enabled('liveOffsets')})
  }
  if(mode==='results')Object.assign(sample,{resultStyle:style,last:exampleResult(columns)})
 if(columns!==4){
   const scale=gradeScale(columns),ln=gradeScale(columns,true)
   const mark=scale.label(scale.steps[Math.floor(scale.steps.length*.38)])
   if(sample.next){
     sample.band='自适应'
     Object.assign(sample.next,{columns,mark,lnMark:ln.label(ln.steps[Math.floor(ln.steps.length*.38)])})
   }
   if(sample.last){
     const r=sample.last
     r.mark=mark;r.dan=null
     if(![6,7].includes(columns))r.ett=null
   }
 }
 if(style==='keys')Object.assign(sample,{scene:5,helpUntil:Date.now()+5000})
 if(style==='brief')Object.assign(sample,{scene:5,feedback:{at:Date.now(),brief:true,message:'已拉黑 Afterglow'}})
 return sample
}
function currentStyle(){
 return demo==='extras'?extraScene:demo==='play'?$('playStyle').value:demo==='results'?$('resultStyle').value:'select'
}
function visualSettings(){
 const settings={palette:cfg?paletteValues():cleanPalette()}
 for(const key of ['theme','surface','motion'])if(trainer.styles?.[key]!=null)settings[key]=trainer.styles[key]
 return settings
}
const refreshReplay=installPlayback(trainer)
const editor=createEditor({sample:style=>demoData(style,true),visual:visualSettings,
 async save(layouts,style,appearance,laneOrder){
   const result=await api('layouts',{layouts,style,appearance,laneOrder})
   mirrorPictures(layouts,true)
   if(!trainer.storageError)releaseUnused(trainer).catch(()=>{})
   for(const c of [cfg,init.settings])Object.assign(c,layoutChanges(c,layouts,laneOrder))
   const scene=sceneFor(style)
   if(['results','play'].includes(scene)){
     const name=scene==='play'?'playStyle':'resultStyle'
     cfg[name]=init.settings[name]=$(name).value=style
   }
   if(['keys','brief','finish','warning','replay'].includes(scene)){extraScene=scene;demoShow('extras')}
   else demoShow(scene)
   if(dirty)markDirty()
   toast(result.synced?'已保存布局':'布局已保存，等待同步到 tosu',!result.synced)
 }
})
trainer.onAppearance=()=>{
  if(!init||gone)return
  demoShow(demo);editor.refreshLook()
}
function demoShow(mode){
  demo=mode
  all('[data-extra]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.extra===extraScene)))
  all('[data-demo]').forEach(b=>{const yes=b.dataset.demo===demo;b.classList.toggle('active',yes);b.setAttribute('aria-pressed',yes)})
  all('[data-choices]').forEach(g=>g.hidden=g.dataset.choices!==mode)
  all('[data-style]').forEach(b=>b.setAttribute('aria-pressed',$(b.dataset.style).value===b.dataset.value))
  const enabled=k=>document.querySelector('[data-field="'+k+'"]')?.checked!==false
  const off=mode==='play'?(!enabled('showDuring')?'打歌面板已关闭':!enabled('localKeys')&&!enabled('liveOffsets')&&$('playStyle').value!=='accuracy'?'开启 KPS 或实时偏移后显示':''):
    mode==='results'&&!enabled('showResults')?'结算面板已关闭':
    mode==='extras'&&extraScene==='keys'&&!enabled('hotkeys')?'快捷键已关闭':''
  visible('sample',!off);visible('demoOff',!!off);put('demoOff',off)
  const sample=demoData(currentStyle())
  visible('laneOrderField',sample.columns>=5&&['lanes','accuracy','summary','fingerKps','fingerAcc'].includes(currentStyle()))
  sample.layouts=cfg?visibleLayouts(cfg,sample.laneOrder):null
  $('sample').contentWindow?.postMessage({type:'demo',sample,style:visualSettings()},location.origin)
  $('editLayout').disabled=!cfg
}
window.addEventListener('message',e=>{
 if(e.origin!==location.origin||e.source!==$('sample').contentWindow)return
 if(e.data?.type==='demoReady')demoShow(demo)
 if(e.data?.type==='editOverlay'&&cfg&&!editor.opened&&e.data.style===currentStyle())editor.open(currentStyle(),previewLayouts(),e.data.key)
})

function table(headers,body){
 return '<table><thead><tr>'+headers.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+body+'</tbody></table>'
}
const openRate=rateTool(trainer)
trainer.onPractice=(a,options)=>generatePractice(trainer,a,options)
let ratePage=0
let quickMap={}
function rateTargets(){
 const hot=trainer.config.hotkeys&&trainer.config.hot?.practice
 visible('rateHot',!!hot)
 if(hot)put('rateHot','Ctrl + Alt + '+hot)
 const song=trainer.feed?.song
 const catalog=trainer.catalog
 if(quickMap.catalog!==catalog||quickMap.md!==song?.md||quickMap.bid!==song?.bid||quickMap.size!==catalog.size){
   let row=song&&catalog.get(song.md)
   if(!row&&song?.bid>0)for(const a of catalog.values()){if(a.bid===song.bid){row=a;break}}
   quickMap={catalog,size:catalog.size,md:song?.md,bid:song?.bid,row}
 }
 const current=quickMap.row
 const seen=new Set()
 const shortcut=(label,a)=>{
   if(!a||seen.has(a.md))return ''
   seen.add(a.md)
   const title=esc(a.title+' ['+a.diff+']')
   return '<button type="button" data-rate-md="'+esc(a.md)+'"><small>'+label+'</small><span translate="no" title="'+title+'">'+title+'</span></button>'
 }
 sethtml('rateShortcuts',shortcut('游戏选曲',current)+shortcut('下一首',trainer.catalog.get(last.next?.md))+shortcut('上一首',trainer.catalog.get(trainer.s?.plays.at(-1)?.md)))
}
async function rateLibrary(cur){
 rateTargets()
 const j=await api('picker',{q:$('rateFind').value,state:'',page:ratePage,...library.choices(desc)})
 if(cur!==ticket||view!=='songs'||libTab!=='rate')return
 if(ratePage&&!j.rows.length){ratePage=0;return loadLibrary()}
 const rows=j.rows.map(n=>libraryRow(n)+'<td>'+(n.bid>0?'#'+n.bid:'—')+'</td><td><button class="small" type="button" data-rate-md="'+esc(n.md)+'">生成练习谱</button></td></tr>').join('')
 sethtml('rateRows',rows?table(['歌曲 / 难度','ID','操作'],rows):empty('没有匹配的谱面'))
 pager('ratePages',ratePage,j.total,library.limit);library.show()
}
const drawPacks=packControl(trainer,{esc,fail,clipboard,tips,modal,openLocal:url=>{
  $('lookup').value=url;$('dbState').value='';dbPage=0;changeLib('range')
}})
function changeLib(mode){
  clearTimeout(debounce)
  if(libTab==='packs'&&mode!=='packs')drawPacks.leave()
  const restored=library.select(mode)
  if(restored!==undefined)setOrder(restored)
  libTab=mode
  if(view==='songs')tips.page(view,libTab)
  all('[data-library]').forEach(e=>e.classList.toggle('active',mode===e.dataset.library))
  visible('ratepane',mode==='rate');visible('packPane',mode==='packs');visible('favoritepane',mode==='favorites');visible('listpane',mode==='list');visible('rangepane',mode==='range');visible('blockedpane',mode==='blocked')
  markDirty(dirty);loadLibrary().catch(fail)
}
function pager(id,index,total,size,unit){
  const footer=$(id).parentElement
  if(footer&&!footer.contains($('librarySize')))footer.prepend($('librarySize'))
  pageControls($(id),index,total,size,false,'page',unit)
}
function query(){
  const v={q:$('find').value,kind:$('kind').value,pattern:$('patternPick').value,mode:$('mode').value,state:$('state').value,
    phase:$('fit').checked,unplayed:$('new').checked,browseAll:library.all,...library.choices(desc),page}
  ;['low','high','lnLow','lnHigh'].forEach((k,i)=>v[k]=+$('f'+i).value)
  return v
}
function dbQuery(){
 const scope=countPicked()
 const showAll=$('dbShowAll').checked
 return {q:$('lookup').value,state:$('dbState').value,page:dbPage,showAll,matchSet:showAll?null:scope?.matches??new Map(),...library.choices(desc)}
}
function filterActive(){
  return ['find','kind','patternPick','mode','state'].some(id=>!!$(id).value)||['f0','f1','f2','f3'].some(id=>+$(id).value)||
    !$('fit').checked||$('new').checked||$('sort').value!=='grade'||desc
}
function clearQuery(phase=true){
  for(const id of ['find','kind','patternPick','mode','state'])$(id).value=''
  for(const id of ['f0','f1','f2','f3'])$(id).value='0'
  $('fit').checked=phase;$('new').checked=false;$('sort').value='grade'
  library.reset();setOrder(false);patternUI.sortMode()
  clearTimeout(debounce)
  return loadLibrary(true)
}
function setLibraryPage(index){
  if(libTab==='rate')ratePage=index
  else if(libTab==='favorites')favPage=index
  else if(libTab==='list')page=index
  else if(libTab==='blocked')blockPage=index
  else if(libTab==='range')dbPage=index
}
async function loadLibrary(reset=false){
  if(view!=='songs')return
  const cur=++ticket
  if(reset){clearTimeout(debounce);setLibraryPage(0)}
  jobStamp=[last.scan?.revision,last.catalog,last.phase,last.completed,last.scan?.running,last.scene,last.revision].join('/')
  if(libTab==='rate')return rateLibrary(cur)
  if(libTab==='packs')return drawPacks()
  if(libTab==='favorites'){
    const list=orderMaps(favoriteRows(trainer,$('favoriteFind').value),library.choices(desc))
    if(favPage*library.limit>=list.length)favPage=0
    put('favoriteCount',num(list.length))
    $('favoriteExport').disabled=!list.some(a=>trainer.catalog.has(a.md)&&!trainer.excluded.has(a.family))
    const can=!last.active||!last.online||[5,13].includes(last.scene)
    const rows=list.slice(favPage*library.limit,(favPage+1)*library.limit).map(n=>{
      const ops=n.why||(!can?'请在选歌时操作':n.versions.map(a=>{
        const queued=trainer.s.queue.includes(a.id)
        return '<span class="favMode"><button data-op="next" data-id="'+a.id+'">'+esc(a.mode)+' 下一首</button><button data-op="'+(queued?'unqueue':'queue')+'" data-id="'+a.id+'">'+(queued?'移出队列':'入队')+'</button></span>'
      }).join(''))
      return libraryRow(n)+'<td>'+(n.bid>0?'#'+n.bid:'—')+'</td><td class="ops">'+ops +'</td></tr>'
    }).join('')
    sethtml('favoriteRows',rows?table(['歌曲 / 难度','ID','操作'],rows):empty($('favoriteFind').value?'没有匹配的歌曲':'点击曲名旁的星标收藏谱面'))
    pager('favoritePages',favPage,list.length,library.limit)
  }else if(libTab==='blocked'){
    const j=await api('blocked',{q:$('blockFind').value,page:blockPage,...library.choices(desc)})
    if(cur!==ticket)return
    if(blockPage&&!j.rows.length)return loadLibrary(true)
    put('blockTotal',num(j.total)+' 首')
    const rows=j.rows.map(n=>libraryRow(n)+'<td>'+(n.bid>0?'#'+n.bid:'—')+'</td><td>'+esc(new Date(n.at).toLocaleDateString())+'</td><td class="ops"><button data-op="block" data-id="'+n.md+'">移出黑名单</button></td></tr>').join('')
    sethtml('blockedRows',rows?table(['歌曲 / 难度','ID','加入时间','操作'],rows):empty($('blockFind').value?'没有匹配的歌曲':'黑名单为空'))
    pager('blockPages',blockPage,j.total,library.limit)
  }else if(libTab==='range'){
    const query=dbQuery()
    displayedMatches=query.matchSet
    const j=await api('picker',query)
    if(cur!==ticket)return
    if(dbPage&&!j.rows.length){dbPage=Math.max(0,Math.ceil(j.total/library.limit)-1);return loadLibrary()}
    put('pickedCount',num(j.total))
    const rows=j.rows.map(n=>{
      const selected=chosen.has(n.md)
      return libraryRow(n,selected)+'<td>'+esc(states[n.status]||'其他')+'</td><td>'+num(n.count)+'</td><td>'+(n.bid>0?'#'+n.bid:'—')+'</td><td class="ops">'+'<button data-op="block" data-id="'+n.md+'">'+(n.blocked?'恢复':'拉黑')+'</button></td></tr>'
    }).join('')
    $('picked').innerHTML=rows?table(['收录','歌名 / 难度','状态','物件','ID','操作'],rows):empty(last.scan?.running?'读取曲库中':'没有匹配的 '+cfg.columns+'K 谱')
    pager('pickPages',dbPage,j.total,library.limit)
  }else{
    visible('resetQuery',filterActive())
    const j=await api('search',query())
    if(cur!==ticket)return
    if(page&&!j.rows.length)return loadLibrary(true)
    const split=j.charts<j.total,unit=split?(j.total===j.versions?'个版本':'条结果'):'张谱面'
    put('songsHeading',library.all?'搜索结果':'可选谱面')
    put('foundCharts',split?num(j.charts)+' '+rowUnit(j.charts,'张谱面')+'　':'')
    put('found',num(j.total))
    put('foundUnit',' '+rowUnit(j.total,unit))
    const canChoose=!last.active||!last.online||[5,13].includes(last.scene)
    const rows=j.rows.map(n=>{
      const dis=!n.fits||n.played&&!init.settings.repeat||!canChoose
      const why=n.outside?n.reason:!n.fits?'超出阶段范围':n.played&&!init.settings.repeat?'本次已打过':'请在选歌时操作'
      return libraryRow(n)+'<td>'+(n.outside?'':patternUI.cell(n))+'</td><td>'+(n.mark?'<span class="chip chartRC">'+esc(n.mark)+'</span>':'')+'</td><td class="chartLN">'+(n.lnMark?'<span>'+esc(n.lnMark.replace(/^LN /,''))+'</span>':'')+'</td><td>'+num(100*(n.ln??(n.holds/n.count)),1)+'%</td><td>'+esc(n.mode||'')+'</td><td>'+duration(n.sec??(n.totalMs?Math.round(n.totalMs/1000):null))+'</td><td>'+esc(states[n.status]||'其他')+'</td><td class="ops">'+
        (dis?'<small>'+why+'</small>':'<button data-op="next" data-id="'+n.id+'">下一首</button>'+(n.queued?'<button data-op="unqueue" data-id="'+n.id+'">移出队列</button>':'<button data-op="queue" data-id="'+n.id+'">入队</button>'))+'<button data-op="block" data-id="'+n.md+'">'+(n.blocked?'恢复':'拉黑')+'</button></td></tr>'
    }).join('')
    sethtml('tracks',rows?table(['歌曲 / 难度','键型','RC','LN','长条','速度','时长','状态','操作'],rows):empty(last.scan?.remaining||last.scan?.running?'等待评级':'没有匹配的谱面')+($('fit').checked?'<button class="small" id="clearPhase">查看其他阶段</button>':''))
    pager('pages',page,j.total,library.limit,unit)
  }
  library.show()
}
async function selectAll(on){
  const v=await api('picker',{...dbQuery(),all:true})
  if(!v.ids.length)return toast('没有匹配的谱面')
  for(const id of v.ids)on?chosen.add(id):chosen.delete(id)
  if(on&&$('scope').value==='all')$('scope').value='only'
  markDirty();countPicked();await loadLibrary()
}
async function openPlay(r){
 const date=r.date&&r.date!==dayShown?r.date+' ':'',owner=trainer.identity
 const note=trainer.notebook?.showAdvice?cueFor(r):''
 const extras=trainer.catalog.has(r.md)?updateCoach.actions(r):''
 const actions=extras?'<div class="actions">'+extras+'</div>':''
 const close=modal(date+r.time+'　'+(r.free?'自由练习':playStageName(r))+(r.complete===false?'（未完成）':''),result(r,true)+(note?'<p translate="no">'+esc(note)+'</p>':'')+actions,'关闭','')
 let op=''
 const choose=e=>{
   const b=e.target.closest('button[data-coach],#playRepair')
   if(!b)return
   e.preventDefault();e.stopPropagation()
   op=b.id==='playRepair'?'recovery':b.dataset.coach
   $('modal').close()
 }
 $('mContent').addEventListener('click',choose)
 try{await close}finally{$('mContent').removeEventListener('click',choose)}
 if(!op||gone||owner!==trainer.identity)return
 try{
   if(op==='recovery'){
     await loadLog(r.date||dayShown)
     analysis.recovery();showBridgeSource(true);$('repair').focus({preventScroll:true})
     return
   }
   await updateCoach.run(op,r)
   if(op==='similar')go('desk')
 }catch(e){fail(e)}
}
const analysis=journal(trainer,toast,command,favButton,openPlay)
const drawIntraday=intraday($('intraday'),esc)
let trendChoice='',trendDays=[]
const showScore=k=>k==='dan'?cfg.columns===4:k!=='ett'||[4,6,7].includes(cfg.columns)
function drawTrend(){
  const recent=trendDays.flatMap(d=>d.rows),scores=scoreTracks(recent,cfg.columns)
  const tracks=scores.length?scores:tierTracks(recent,cfg.columns)
  const labels={...Object.fromEntries(tracks.map(t=>[t.key,t.title])),acc:'ACC',gold:'彩率',bias:'偏移',keys:'键数'}
  const trendKey=Object.hasOwn(labels,trendChoice)?trendChoice:trackDefault(tracks)?.key||'acc'
  const source=tracks.find(t=>t.key===trendKey)
  const active=trendDays.filter(d=>d.rows.length)
  visible('trend',!!active.length)
  if(!active.length)return
  const {data,base,diff,better,zero}=model(trendDays,dayShown,trendKey,source?.day)
  const dec=trendKey==='keys'||source?.format?0:2
  const unit=({acc:'%',gold:'%',keys:'',bias:' ms'})[trendKey]||''
  const print=n=>n==null?'—':unit==='%'?accText(n):source?.format?esc(source.format(n)):(trendKey==='bias'&&n>0?'+':'')+num(n,dec)+unit
  const fmt=d=>esc(d.slice(5).replace('-','/'))
  const delta=diff!=null&&Math.abs(diff)>.0049
  const deltaText=diff==null?'':!delta?'持平':(diff>0?'+':'−')+num(Math.abs(diff),dec)+(source?.format?' 档':['acc','gold'].includes(trendKey)?' 个百分点':unit)
  const note=diff==null?'':('较 '+fmt(base)+' <b class="'+(!delta||!better?'':better>0?'green':'red')+'">'+deltaText+'</b>')
  sethtml('vsDay',note)
  sethtml('trendSwitch',Object.entries(labels).map(([k,label])=>'<button type="button" class="small" data-trend="'+k+'" aria-pressed="'+(trendKey===k)+'">'+label+'</button>').join(''))
  const hasNumbers=data.some(d=>d.v!=null)
  if(!hasNumbers){sethtml('plot',empty('这段时间还没有'+labels[trendKey]+'记录'));return}
  let d=''
  for(let i=0;i<data.length;i++)if(data[i].y!=null)d+=(data[i-1]?.y!=null?'L':'M')+data[i].x+' '+data[i].y+' '
  const axis=zero==null?'':'<path d="M0 '+zero+'H100" class="baseline"/>'
  const path='<svg viewBox="0 0 100 100" aria-hidden="true" preserveAspectRatio="none">'+axis+'<path d="'+d+'"/></svg>'
  const dots=data.map(p=>'<button type="button" class="point" data-day="'+esc(p.date)+'" aria-pressed="'+(p.date===dayShown)+'" aria-label="'+esc(p.date)+' '+print(p.v)+'" style="--y:'+(p.y??52)+'%">'+
     (p.y==null?'':'<i></i>')+'<b>'+print(p.v)+'</b><span>'+fmt(p.date)+'</span></button>').join('')
  sethtml('plot','<div class="curve" style="--days:'+data.length+'">'+path+dots+'</div>')
  requestAnimationFrame(()=>{const box=$('plot').parentElement,active=$('plot').querySelector('[aria-pressed=true]');if(active)box.scrollLeft=active.offsetLeft-(box.clientWidth-active.offsetWidth)/2})
}
function recoveryControls(state){
  $('restore').disabled=$('repair').disabled=!!state.playing||!!trainer.repairing||!!trainer.onRecovery
}
async function loadLog(date=''){
  const v=await api('history',{date})
  records=v.rows;dayShown=v.date;trendDays=v.series;drawTrend()
  drawIntraday(records,cfg.columns)
  logStamp=[last.completed,last.last?.source,last.last?.ett,last.last?.dan,last.date,last.playing].join('/')
  $('dates').innerHTML=options(v.dates,v.date)
  recoveryControls(last)
  $('csv').disabled=!records.length
  const o=overview(records)
  sethtml('daily',metric('完整局',o.complete,'局')+metric('按键数',num(o.keys),'','green')+metric('加权 ACC',rate(o.acc))+metric('平均偏移',shift(o.bias),'ms'))
  const scores=['dan','ett'].filter(key=>showScore(key)&&records.some(r=>Number.isFinite(key==='dan'?points(r):r.ett)))
  const body=types.filter(k=>k!=='Stamina').map(k=>{
    const rows=records.filter(r=>hasKind(r,k)),t=overview(rows)
    const scored=scores.map(key=>'<td>'+num(performancePair(rows,[],key).now,2)+'</td>').join('')
    return t.n?'<tr><td><b>'+k+'</b></td><td>'+t.n+'</td><td>'+num(t.keys)+'</td>'+scored+'<td>'+rate(t.acc)+'</td><td>'+rate(t.gold)+'</td><td>'+shift(t.bias)+'</td></tr>':''
  }).join('')
  sethtml('mix',body?'<div class="tablewrap">'+table(['键型','局数','键数',...scores.map(k=>metricsList[k]),'ACC','彩率','偏移 ms'],body)+'</div>':empty('当天没有训练记录'))
  const headers=['时间','歌曲','键型 / 难度','速度','ACC',...scores.map(k=>metricsList[k]),'平均','标准差','详情']
  const hasOffsets=records.some(r=>r.lanes?.some(a=>Number.isFinite(a?.mean)))
  const cell=(label,value)=>'<td class="playMetric" data-label="'+esc(tr(label))+'">'+value+'</td>'
  const html=records.map((r,i)=>{
    const scored=scores.map(k=>cell(metricsList[k],k==='ett'?num(r.ett,2):num(points(r),2)+' <strong class="clearTier">'+esc(scoreTier(points(r),r.tag))+'</strong>')).join('')
    const offsets=hasOffsets&&r.lanes?.some(a=>Number.isFinite(a?.mean))
    const line=offsets?'<tr class="playOffsets"><td colspan="'+headers.length+'" data-review="'+i+'"><div>'+labels.map((name,j)=>'<span><small>'+esc(name)+'</small> '+shift(r.lanes?.[j]?.mean)+'</span>').join('')+'</div></td></tr>':''
    return '<tr data-review="'+i+'"'+(offsets?' class="hasOffsets"':'')+'><td class="dim">'+esc(r.time)+'</td>'+resultTitle(r)+
      cell('键型 / 难度',chartMarkup(r,false))+cell('速度',esc(r.mode))+cell('ACC','<b>'+rate(r.acc)+'</b>')+scored+cell('平均',shift(r.mean))+cell('标准差',num(r.sd,2))+
      '<td class="ops"><button data-songlog="'+i+'">趋势</button><button class="small" data-review="'+i+'">'+(r.complete?'详情':'未完成')+' ↗</button></td></tr>'+line
  }).join('')
  sethtml('records',html?table(headers,html):'')
  analysis.load(dayShown)
}
async function exportFile(playlist){
  const {rows,start}=playlist?{}:analysis.exportSelection()
  const dates=start&&start!==dayShown?start+'_'+dayShown:dayShown
  const file=await api('export',{playlist,date:dayShown,rows})
  const a=document.createElement('a');a.href=URL.createObjectURL(file)
  a.download=(playlist?tr('训练歌单')+'-'+last.date:tr('训练成绩')+'-'+dates)+'-'+cfg.columns+'K.csv'
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
function moved(v){
  if(v?.focus){
    init.settings.focus=v.focus;cfg.focus=v.focus
    $('focus').value=v.focus;stageStyle()
  }
  if(v?.helpUntil!=null)showKeys(v.helpUntil)
  if(!v?.stage)return
  const j=stageIndex(cfg,v.stage.id)
  if(j<0)return
  const old=init.settings.stages.find(t=>t.id===v.stage.id)
  for(const key of ['low','high','lnLow','lnHigh','bias']){
    if(!(key in v.stage))continue
    const el=primaryField('stages.'+j+'.'+key)
    if(el&&Number(el.value)===Number(cfg.stages[j][key]||0))el.value=v.stage[key]
    cfg.stages[j][key]=v.stage[key]
  }
  if(old)Object.assign(old,v.stage)
  if(editingPlan())planEditor.sync()
}
let hideKeys
function showKeys(until){
  const keys=init.settings.hot
  clearTimeout(hideKeys)
  visible('quickHelp',until>Date.now())
  if(until<=Date.now())return
  const used=new Set(Object.values(keys)),on=last.active&&!last.playing&&!trainer.sleeping&&!last.pending
  const ready=on&&!last.free&&!last.finished,chosen=!!(trainer.feed.song?.md||!last.online&&last.next)
  const button=(op,k,label,allowed)=>'<button type="button" data-key-action="'+op+'"'+(allowed?'':' disabled')+'><kbd>'+esc(k)+'</kbd><span>'+esc(tr(label))+'</span></button>'
  const actions=Object.entries(actionNames).filter(([op])=>op!=='drill'||last.drillsEnabled).map(([op,name])=>{
    const label=op==='help'?'收起菜单':op==='free'?(last.free?'返回计划':'自由练习'):op==='skip'&&last.remaining?.celebrate?'再练三首':op==='drill'&&last.drilling?'结束专项':op==='copy'&&last.next&&!(last.next.bid>0)?'复制推荐歌名':name
    const allowed=['panel','help'].includes(op)||on&&(
      ['quit','free','focus'].includes(op)||op==='skip'&&last.remaining?.celebrate||
      (['favorite','practice','block'].includes(op)?chosen:op==='drill'?last.canDrill||last.drilling:
       ready&&(op==='back'?last.canUndo:['skip','copy','title'].includes(op)?!!last.next:true)))
    return button(op,keys[op]||({harder:'＋',easier:'−'})[op]||'–',label,allowed)
  })
  const styles=quickStyles.map((op,i)=>button(op,(used.has(String(i+1))?tr('小键盘 '):'')+(i+1),op,ready))
  sethtml('quickHelp','<div class="head"><b>Ctrl + Alt</b><button class="link" id="hideHelp">收起</button></div><div class="keyGrid">'+actions.join('')+'</div><div class="keyGrid keyKinds">'+styles.join('')+'</div>'+keyNotice().outerHTML)
  for(const b of all('#quickHelp [data-key-action]'))toneLabel(b,b.dataset.keyAction)
  hideKeys=setTimeout(()=>visible('quickHelp',false),until-Date.now())
}
function beforeHot(op){
  if(walk.active||$('modal').open||$('lnDialog').open||editor.opened)return false
  if(['harder','easier','nearest','focus'].includes(op)&&dirty&&editingPlan()){toast('请先保存或撤销训练计划的编辑。',true);return false}
  return true
}
trainer.beforeHot=op=>!document.querySelector('dialog[open]')&&beforeHot(op)
trainer.onLevel=v=>{if(cfg){moved(v);toast(v.message)}}
trainer.onHot=v=>{moved(v);if(v.message)toast(v.message,v.error);refresh().catch(fail)}
async function command(op,id){
  if(!beforeHot(op))return
  if(op==='intent'&&dirty){go('plan');toast('请先保存或撤销训练计划的编辑。',true);return}
  if(op==='collection'&&!await modal('导出今日收藏夹','<p>选择 collection.db。副本保留原收藏夹，追加今日歌单。退出游戏后再替换。</p>','选择文件'))return
  const v=await api('command',{op,id})
  moved(v)
  if(op==='next')go('desk')
  if(v.message)toast(v.message)
  else if(op==='queue')toast('已入队')
  else if(op==='unqueue')toast('已移出队列')
  await refresh()
  if(view==='songs'&&['list','favorites'].includes(libTab)&&['queue','unqueue'].includes(op))await loadLibrary()
}
async function clipboard(value,m){
  if(!value)return
  try{await navigator.clipboard.writeText(String(value));toast(m)}
  catch{await modal('复制内容','<input readonly aria-label="复制内容" value="'+esc(value)+'">','关闭','')}
}
async function runHot(op){
    if(op==='copy'||op==='title'){
      if(!last.next)toast('当前没有推荐曲目。')
      else if(op==='copy')await click($('copy'))
      else await clipboard(last.next.title,'已复制歌名')
    }
    else if(op==='panel')go('desk')
    else if(op==='help'&&view!=='desk')showKeys($('quickHelp').hidden?Date.now()+8000:0)
    else await command(op==='quit'?'stop':op)
}
async function click(b){
  const a=b.dataset
  if(a.resetTones){
    const colors={kind:typeColors,kps:kpsColors,acc:accColors}[a.resetTones]
    for(const [k,v] of Object.entries(colors))$('tone-'+k).value=v
    markDirty();updatePalette(a.resetTones);return
  }
  if(a.keyAction){
    showKeys(0)
    if(a.keyAction!=='help')await runHot(a.keyAction)
    return
  }
  if(a.rateMd&&b.closest('#ratepane')){
    const rate=primaryField('practiceRate')
    if(!rate.reportValidity())return
    return openRate(a.rateMd,+rate.value,null,primaryField('practicePitch').checked)
  }
  if(a.fav){
    const on=await toggleFavorite(trainer,a.fav)
    toast(on?'已收藏':'已取消收藏')
    if(view==='songs')return loadLibrary()
    if(view==='log')return loadLog(dayShown)
    if(view==='desk')selectSong(last)
    return
  }
  if(b.id==='favoriteExport'){
    const list=orderMaps(favoriteRows(trainer,$('favoriteFind').value),library.choices(desc)).filter(a=>trainer.catalog.has(a.md)&&!trainer.excluded.has(a.family))
    if(!list.length)return
    if(!await modal('导出收藏夹','<p>将 '+list.length+' 张谱面追加到 collection.db 副本。</p>','选择文件'))return
    const file=await openFile('.db')
    if(file.name.toLowerCase()!=='collection.db')throw Error('请选择原有的 collection.db。')
    download(mergedCollection(await file.arrayBuffer(),tr('收藏')+' '+trainer.s.date,list),'collection.db')
    return
  }
  if(a.patternDetail){
    const row=trainer.lookup.get(a.patternDetail)
    if(row){
      const rev=trainer.scan.revision
      await patternUI.detail(row)
      if(view==='songs'&&rev!==trainer.scan.revision)await loadLibrary()
      return
    }
    return loadLibrary(true)
  }
  if(b.id==='showGuide')return walk.open()
  if(b.id==='hideHelp'||b.id==='keysHelp')return showKeys(b.id==='hideHelp'?0:Date.now()+16000)
  if(b.id==='guidePrev'||b.id==='guideNext'||a.practice)return walk.button(b)
  if(a.go){
    if(a.go==='songs'&&a.libraryTarget)libTab=a.libraryTarget
    if(a.showPool!=null){page=0;clearQuery(false)}
    return go(a.go)
  }
  if(b.id==='clearPhase'){$('fit').checked=false;return loadLibrary(true)}
  if(b.id==='editLayout')return editor.open(currentStyle(),previewLayouts())
  if(a.extra){extraScene=a.extra;return demoShow('extras')}
  if(a.demo)return demoShow(a.demo)
  if(a.style){
    const input=$(a.style)
    if(input.value!==a.value){input.value=a.value;markDirty();demoShow(demo)}
    return
  }
  if(a.example!==undefined){
    $('find').value=b.textContent.trim();$('queryHelp').open=false
    $('find').focus();library.adjustQuery();return loadLibrary(true)
  }
  if(a.library)return changeLib(a.library)
  if(b.closest('#libraryLayout'))return library.changeLayout(a.layout)
  if(b.id==='fillBpm'){
    return fillMetadata()
  }
  if(a.day)return loadLog(a.day)
  if(a.trend){trendChoice=a.trend;drawTrend();return}
  if(a.songlog!=null)return analysis.song(records[+a.songlog])
  if(a.review!=null){
    const r=records[+a.review]
    return openPlay(r)
  }
  if(a.page!=null){
    setLibraryPage(+a.page)
    await loadLibrary()
    $('libraryMode').scrollIntoView({block:'center'});return
  }
  if(planEditor.edit(b))return
  if(a.source){
    if(init?.attached&&['db','bridge'].includes(a.source)){
      if(dirty)throw Error('请先保存设置。')
      if(trainer.scan.running)throw Error('请等当前任务结束。')
    }
    const details=await api('source',{kind:a.source,date:dayShown})
    if(!details.attached&&(['db','bridge'].includes(a.source))){
      $('firstColumns').innerHTML=options(keyModes.map(k=>[k,keyModeLabel(k)]),$('firstColumns').value)
      firstKeyFields()
    }
    showPaths(details)
    if(details.attached&&['db','bridge'].includes(a.source))return attach(false)
    if(a.source==='retryBridge'){
      paused=false;await refresh()
      if(view==='songs'&&libTab!=='packs')library.show()
      toast('已连接本机曲库')
    }
    if(['replays','files'].includes(a.source)){
      await loadLog(details.replayDay)
      if(details.repaired)toast('已补齐 '+details.repaired+' 局数据。')
      else toast(a.source==='files'&&!trainer.fileDates?.size?'未找到当前玩家与曲库匹配的成绩。':'已连接回放，点击「找回漏记」补录。')
    }
    return
  }
  if(a.save!=null){
    try{await save()}
    catch(e){
      if(!(view==='songs'&&libTab==='range'||detailPrefs.at('library'))||!e.message||e.name==='AbortError'||e instanceof TypeError)throw e
      put('filterError',tr(e.message));visible('filterError',true)
      $('filterError').scrollIntoView({block:'nearest'})
    }
    return
  }
  if(a.op)return command(a.op,a.id||'')
  switch(b.id){
   case 'exportRoutine':{
     const source=readForm()
     download(new Blob([exportRoutine(source)],{type:'application/json'}),'Coach-'+source.columns+'K.training.json')
     return
   }
   case 'importRoutine':{
     const origin=trainer.identity
     const file=await openFile('.json')
     if(file.size>131072)throw Error('请使用 Coach 导出的训练计划。')
     const content=await file.text()
     if(origin!==trainer.identity||trainer.playing)return
     const next=readRoutine(content,readForm())
     if(dirty&&!await modal('导入计划','<p>'+tr('将替换当前训练草稿。')+'</p>','导入计划'))return
     cfg=next;populate();markDirty();toast('计划已载入，保存后生效')
     return
   }
   case 'openMenu':{
     const url=new URL('index.html?menu=1',location.href).href
     const w=window.open(url,'PulseQuickMenu','popup,width=600,height=380')
     if(w){w.focus();return}
     return clipboard(url,'已复制独立菜单网址')
   }
   case 'menuAddress':return clipboard(new URL('index.html?menu=1',location.href).href,'已复制独立菜单网址')
   case 'makeLauncher':
     if(dirty)await save()
     if(dirty)return
     saveLauncher()
     put('launcherNote','已生成启动文件，双击即可训练。')
     return
   case 'defaultCps':
     $('maxCps').value=defaultCps(cfg.columns)
     $('maxCps').dispatchEvent(new Event('input',{bubbles:true}))
     return
   case 'backupData':{
     if(dirty)throw Error('请先保存设置。')
     const button=$('backupData')
     if(button.disabled)return
     button.disabled=true
     put('backupData','正在导出')
     let data
     try{data=await (await import('./backup.js?v=250')).backup(trainer)}
     finally{button.disabled=false;put('backupData','导出备份')}
     toast('已导出 '+num(data.grades)+' 份评级和 '+num(data.days)+' 天记录')
     return
   }
   case 'importBackup':
   case 'restoreData':{
     if(dirty||planEditor.groupsChanged())throw Error('请先保存设置。')
     const {readBackup,restore}=await import('./backup.js?v=250')
     const data=await readBackup()
     const summary=[['谱面',data.catalog.rows.length],['评级',data.grades.length],['成绩',data.days.reduce((n,d)=>n+d.plays.length,0)]]
     const details=summary.map(([label,n])=>'<div class="split"><span>'+tr(label)+'</span><b>'+num(n)+'</b></div>').join('')
     const merge=trainer.ready||trainer.allDays.length>0
     if(!await modal('从备份还原',details+(merge?'<p>'+tr('使用备份中的设置、曲库和名单，保留本机新增的成绩。')+'</p>':''),'确认还原'))return
     const button=merge?$('importBackup'):$('restoreData')
     if(button.disabled)return
     const label=button.textContent
     button.disabled=true
     put(button.id,'正在还原')
     try{await restore(trainer,data,{merge})}
     catch(err){button.disabled=false;button.textContent=label;throw err}
     gone=true
     location.reload();return
   }
   case 'connect':return attach(true)
   case 'measureGrades':return
   case 'switch':
     if(dirty)throw Error('请先保存设置。')
     return attach(false)
   case 'resetQuery':return clearQuery()
   case 'resetKeys':
     for(const [key,value] of Object.entries(init.defaults.hot)){
       const el=primaryField('hot.'+key)
       el.value=el.dataset.previous=value
     }
     markDirty();updateKeyHint();refreshShortcutPreview();return
   case 'cancel':accept(init);if(view==='songs')await loadLibrary();else if(detailPrefs.at('library'))updateScope();return
   case 'search':return loadLibrary(true)
   case 'selectAll':return selectAll(true)
   case 'deselect':return selectAll(false)
   case 'order':setOrder(!desc);return loadLibrary(true)
   case 'copy':{
     const s=last.next,valid=s?.bid>0
     return clipboard(valid?s.bid:s?.title,valid?'已复制谱面 ID':'已复制歌名')
   }
   case 'copyUrl':return clipboard(new URL('./?overlay=1',location.href).href,'已复制网页源地址')
   case 'playlist':return exportFile(true)
   case 'csv':return exportFile(false)
   case 'restore':{
     const date=dayShown
     const v=await api('recover',{date})
     if(!v.rows.length)return toast(v.message)
     const html='<div class="detail">勾选的成绩计入自由练习。</div><div class="restores">'+v.rows.map(r=>'<label><input name="recover" type="checkbox" value="'+r.id+'"><div translate="no"><b>'+esc(r.time)+'　'+esc(r.title)+'</b><small>'+esc(r.diff)+'</small></div><span class="chip">'+r.mode+'</span><b>'+rate(r.acc)+'</b></label>').join('')+'</div>'
     if(await modal('可找回 '+v.rows.length+' 局',html,'补录勾选')){
        const selected=all('input[name=recover]:checked').map(e=>e.value)
        if(!selected.length)return toast('未选择回放')
        trainer.onRecovery=(n,total)=>put('restore','补录 '+n+' / '+total)
        $('restore').disabled=$('repair').disabled=$('dates').disabled=true
        put('restore','补录 0 / '+selected.length)
        try{
          const r=await api('recover',{selected,date})
          toast(r.message)
        }finally{
          trainer.onRecovery=null
          $('dates').disabled=false;put('restore','找回漏记')
          await loadLog(date);await refresh()
        }
     }
     return
   }
   case 'repair':{
     const v=await api('repair',{date:dayShown});toast(v.message);return loadLog(dayShown)
   }
   case 'pauseScan':paused=!paused
     await api('toggle',{paused})
     return refresh()
   case 'addSkills':return bulkAnalysis()
   case 'toggleKinds':await api('toggleKinds');return refresh()
   case 'regrade':
     if(dirty)throw Error('请先保存设置。')
     paused=false;await api('regrade');await refresh();return
   case 'scanErrors':return showRatingErrors()
   case 'rescan':
     if(dirty)throw Error('请先保存或撤销设置。')
     paused=false
     if(['full','skills'].includes(cfg.analysisMode))await api('regrade',{bulk:cfg.analysisMode,fillGrades:true})
     else await api('regrade')
     await refresh()
     if(!trainer.scan.remaining&&!trainer.scan.failed&&!trainer.scan.error)toast('已全部计算')
     return
   case 'retry':
     if(dirty)throw Error('请先保存或撤销设置。')
     paused=false
     await api('scan',{retry:b.id==='retry'});await refresh();return

  }
}
async function launchStatus(link){
 const out=link.closest('.keyNotice').querySelector('.linkStatus')
 const set=msg=>{out.hidden=false;out.textContent=msg}
 set('正在连接 PulseBridge')
 for(const delay of [250,700,1300,2500]){
   await new Promise(ok=>setTimeout(ok,delay))
   if(!out.isConnected)return
   try{
     const x=await bridgeStatus(true)
     if(x&&x.version>=2){
       showBridgeSource()
       if(x.audio&&$('rateDialog').open&&!$('rateRetry').hidden)$('rateRetry').click()
       set(x.version<(cfg.columns===4?3:4)?'请退出托盘旧版，再打开 PulseBridge.exe':({paused:'请从托盘恢复 PulseBridge',unbound:'请保存 osu! 的 '+cfg.columns+'K 键位'})[x.status]||'PulseBridge 已连接')
       return
     }
   }catch{}
 }
 set('请双击插件目录中的 PulseBridge.exe')
}
document.addEventListener('click',async e=>{
  for(const nav of document.querySelectorAll('.libMenu[open]'))if(!nav.contains(e.target)||e.target.closest('button'))nav.open=false
  const link=e.target.closest('a.launchKeys')
  if(link)return launchStatus(link)
  const row=e.target.closest('tr[data-item]')
  if(row&&!e.target.closest('button')&&e.target.type!=='checkbox'){row.querySelector('input').click();return}
  if(e.target.closest('#experimentInfo,#wakeDialog,#layoutEditor,#lnDialog,#patternDialog,#editPatterns,[data-pattern-scan]'))return
  const b=e.target.closest('button,[data-review]')
  if(!b||b.closest('#modal')||busy||gone)return
  if(b.id==='matchKey'){
    const n=matchableMode()
    if(n===+b.dataset.mode)await changeColumns(n).catch(fail)
    return
  }
  busy=true
  try{await click(b)}
  catch(err){fail(err)}
  finally{busy=false}
})
document.addEventListener('change',e=>{
  const t=e.target
  if(t.id==='firstThreads'||t.id==='firstSlow'){threadOptions(undefined,true);return}
  if(t.id==='keyMode'){changeColumns(+t.value).catch(fail);return}
  if(t.id==='firstMultiKey'||t.id==='firstColumns'){firstKeyFields();return}
  if(t.id==='multiKey')multiHint()
  if(t.closest('tr[data-item]')&&t.type==='checkbox'){
    t.checked?chosen.add(t.value):chosen.delete(t.value)
    t.closest('tr').classList.toggle('picked',t.checked)
    if(t.checked&&$('scope').value==='all')$('scope').value='only'
    countPicked();markDirty();return
  }
  if(t.id==='patternPick'){
    patternUI.sortMode()
    if(t.value){$('sort').value='coverage';setOrder(true)}
    else setOrder(false)
  }
  if(t.id==='fit'||t.id==='state')library.adjustQuery(t.id==='fit')
  if(t.id==='librarySize'){page=dbPage=blockPage=favPage=ratePage=0;library.changeSize();loadLibrary(true).catch(fail);return}
  if(t.id==='sort')setOrder(t.value==='original'?false:desc)
  if(t.matches('#listpane select,#listpane input[type=checkbox],#dbState,#dbShowAll,#sort')){loadLibrary(true).catch(fail);return}
  if(t.id==='dates'){loadLog(t.value).catch(fail);return}
  if(['slow','threads'].includes(t.dataset.field))threadOptions()
  if(t.dataset.field||t.dataset.group){markDirty();previewFilters(t);stageStyle();if(t.dataset.field==='hotkeys')refreshShortcutPreview();else if(t.id==='laneOrder')demoShow(demo);else if(t.id==='accWindow'||['average','localKeys','liveOffsets','showDuring'].includes(t.dataset.field))demoShow('play');else if(t.dataset.field==='showResults')demoShow('results')}
})
document.addEventListener('input',e=>{
  const t=e.target
  if(t.dataset.field){
    markDirty();previewFilters(t)
    if(t.dataset.field.startsWith('palette.')){
      updatePalette(t.closest('#typeColors')?'kind':t.closest('#accSettings')?'acc':'kps')
      return
    }
    if(t.id==='maxCps'){
      cpsFields()
      if(demo==='select')demoShow('play')
      else demoShow(demo)
    }
    if(t.id==='lnShare'||t.id==='staminaShare')planEditor.sync()
    if(editingPlan()&&$('goalChoice').value!=='normal'&&(t.id==='focus'||t.id==='lnShare'||t.dataset.field.startsWith('weights.')))planGoal.preview()
  }
  if(t.id==='find'){library.adjustQuery();visible('resetQuery',filterActive())}
  if(t.id==='find'||t.id==='lookup'||t.id==='rateFind'||t.id==='favoriteFind'||t.id==='blockFind'){
    clearTimeout(debounce);setLibraryPage(0);debounce=setTimeout(()=>loadLibrary().catch(fail),275)
  }
})
document.addEventListener('keydown',async e=>{
  if(e.key==='Escape'){
    if(CSS.supports('selector(select:open)')&&document.querySelector('select:open'))return
    const pop=document.querySelector('.libMenu[open]')
    if(pop){pop.open=false;pop.querySelector('summary').focus();return}
  }
  if(walk.key(e)||document.querySelector('dialog[open]:not(#wakeDialog)')||editor.opened||gone)return
  if(e.ctrlKey&&!e.altKey&&!e.metaKey&&e.code==='KeyS'&&init?.attached){
    e.preventDefault()
    if(!dirty||busy||e.repeat)return
    busy=true
    try{await save()}catch(err){fail(err)}finally{busy=false}
    return
  }
  if(['find','lookup','rateFind','favoriteFind','blockFind'].includes(e.target.id)&&e.key==='Enter'&&!e.isComposing){
    e.preventDefault();clearTimeout(debounce);return loadLibrary(true).catch(fail)
  }
  if(trainer.sleeping||!init?.settings?.hotkeys||!last.active||busy||$('modal').open||e.target.isContentEditable||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return
  const op=shortcut(e,availableKeys(init.settings.hot,trainer.notebook))
  if(!op||last.playing&&op!=='help')return
  e.preventDefault();busy=true
  try{
    await runHot(op)
  }catch(e){fail(e)}finally{busy=false}
})
trainer.onSleep=()=>{
  clearTimeout(timer);visible('quickHelp',false)
  put('status','已断开');put('wakeText','启动 tosu 后继续训练')
  if(!$('wakeDialog').open)$('wakeDialog').show()
  if(view==='log')loadLog(dayShown).catch(fail)
}
let waking
function reconnect(){
 if(waking)return waking
 waking=resumeConnection().finally(()=>{waking=null})
 return waking
}
async function resumeConnection(){
  $('wake').disabled=true
  try{
    await trainer.wake();launch.bind()
    try{localStorage.setItem('Coach4K:resume',String(Date.now()))}catch{}
    $('wakeDialog').close()
    paused=false;clearTimeout(timer);poll()
    return true
  }catch{put('wakeText','请先打开 tosu，再点重新连接');return false}
  finally{$('wake').disabled=false}
}
$('wake').addEventListener('click',reconnect)
let releaseTab,standbyTimer
window.addEventListener('beforeunload',e=>{
  if(!gone&&(dirty||trainer.storageError||editor.modified||planEditor.groupsChanged())){
    e.preventDefault();e.returnValue=true
  }
})
window.addEventListener('pagehide',()=>{
  gone=true;clearTimeout(timer);clearTimeout(standbyTimer)
  trainer.close();releaseTab?.()
})
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
document.addEventListener('visibilitychange',()=>{if(init&&!document.hidden&&!gone)refresh().catch(fail)})
function previewFromHash(){
 if(!init||walk.active||editor.opened)return
 if(location.hash==='#ln'||location.hash==='#plan'){
   go('plan')
   if(location.hash==='#ln'&&!$('lnDialog').open&&!walk.active)planEditor.openLn()
   return
 }
 if(!['#results','#play','#select'].includes(location.hash))return
 go('prefs');demoShow(location.hash.slice(1));$('preview').scrollIntoView({block:'center'})
}
window.addEventListener('hashchange',previewFromHash)
const launch=startup()
$('measureGrades').onclick=async e=>{
  const b=e.currentTarget
  if(b.disabled)return
  b.disabled=measuringGrades=true
  try{
    const source=trainer.ranks,revision=trainer.scan.revision
    let bytes=2,n=0,slice=performance.now()
    const enc=new TextEncoder()
    for(const row of source.values()){
      bytes+=enc.encode(JSON.stringify(row)).length+(n++?1:0)
      if((n&127)===0&&performance.now()-slice>10){
        await new Promise(requestAnimationFrame);slice=performance.now()
      }
    }
    if(source!==trainer.ranks||revision!==trainer.scan.revision||trainer.scan.running)return
    const size=!n?'0 B':bytes<1024?num(bytes)+' B':bytes<1048576?num(bytes/1024,2)+' KiB':num(bytes/1048576,2)+' MiB'
    put('gradeBytes',tr('当前浏览器')+'　'+num(n)+' '+tr('个版本')+'　'+size+' (JSON)')
    $('gradeBytes').title=location.origin+' / IndexedDB / '+trainer.cache.db.name+' / grades'
  }catch(err){fail(err)}finally{
    measuringGrades=false
    gradeSizeState(trainer.scan)
  }
}
const artTimer=setInterval(()=>{if(cfg&&!gone&&trainer.ready&&!trainer.sleeping)mirrorPictures(cfg.layouts,true)},8000)
window.addEventListener('pagehide',()=>clearInterval(artTimer),{once:true})
async function quickStart(){
 if(gone)return false
 if(trainer.sleeping&&!await reconnect())return false
 if(dirty||walk.active||editor.opened||!trainer.ready||trainer.scan.running)return false
 if(!trainer.s.active){
   if(!trainer.next&&!trainer.s.free)return false
   await command('start')
 }
 await trainer.sync()
 return trainer.s.active&&!trainer.s.paused
}
async function start(){
 init=await api('init');makeForm();accept(init,true);await refresh();go('desk');demoShow('select')
  for(const b of all('.bar [data-go],#showGuide'))b.disabled=false
  gradeSizeState(trainer.scan)
  await walk.first();tips.start();tips.state(last)
 previewFromHash()
 if(cfg)mirrorPictures(cfg.layouts,true)
 updateControl(trainer,{
   unsaved:()=>dirty||editor.modified||planEditor.groupsChanged()||trainer.storageError,
   flush:async()=>{
     await Promise.all([trainer.writingNotes,trainer.writingPacks,trainer.flush()])
     if(trainer.ready)await trainer.persist()
   },
   openPrefs:()=>go('prefs'),notify:toast
 })
 poll()
 await launch.start(quickStart)
}
async function openPanel(){
 if(!navigator.locks)return start()
 $('standby').addEventListener('cancel',e=>e.preventDefault())
 const linked=e=>{
    clearTimeout(standbyTimer)
    if($('standby').open)$('standby').close()
    put('status',e?.detail?.active?'已接续训练':'请返回原训练面板')
    if(!gone&&!init)visible('notice',true)
    if(!gone&&!init)put('notice',e?.detail?.active?'训练已在原面板运行。':'请返回原训练面板继续。')
  }
  addEventListener('coach-resumed',linked)
  standbyTimer=setTimeout(()=>{
    if(launch.resumed)return linked()
    if(!gone){launch.retry();$('standby').showModal();put('status','等待接续')}
 },350)
 await navigator.locks.request('Coach4K.Pulse.2.control',async()=>{
   clearTimeout(standbyTimer)
    removeEventListener('coach-resumed',linked)
    if(gone)return
    visible('notice',false)
    if($('standby').open)$('standby').close()
    const closed=new Promise(resolve=>{releaseTab=resolve})
   await start()
   await closed
 })
}
localizePanel(()=>{
 tips.localize()
 if(init)demoShow(demo)
 if(view==='log'&&dayShown&&$('journal').querySelector('.practiceInsight'))analysis.load(dayShown)
 if(trainer.ready)trainer.sync().catch(fail)
})
openPanel().catch(e=>{
 clearTimeout(standbyTimer)
 if(gone)return
 if($('standby').open)$('standby').close()
 put('status','启动中断');put('bootMessage',tr(startupMessage(e)))
  visible('bootError',true);$('retryBoot').onclick=()=>location.reload()
})
