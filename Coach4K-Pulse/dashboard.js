import {accColor,accText,resultAcc,award,kpsInk,totalKps} from './lanes.js?v=240'
import {points,overview,model,metricsList} from './review.js?v=240'
import {Trainer} from './engine.js?v=240.1'
import {scoreTier,planRange,playStageName,stageIndex,lnBand,actionNames,quickStyles,gradeCapacity,gradeThreads} from './plan.js?v=240'
import {trainingForm} from './training.js?v=240'
import {guide,shortcut,keyNotice} from './guide.js?v=240.1'
import {sceneFor,cleanLayouts,chartLabel} from './layouts.js?v=240.1'
import {createEditor} from './editor.js?v=240.1'
const trainer=new Trainer()
const canPickRoot=typeof window.showDirectoryPicker==='function'
const canPickSongs=canPickRoot||'webkitdirectory' in document.createElement('input')
const $=id=>document.getElementById(id)
const all=(s,n=document)=>Array.from(n.querySelectorAll(s))
const put=(id,v)=>{const e=$(id),t=String(v??'');if(e.textContent!==t)e.textContent=t}
const visible=(id,on)=>{$(id).hidden=!on}
const sethtml=(id,s)=>{const e=$(id);if(e.__html!==s||!e.childNodes.length){e.innerHTML=s;e.__html=s}}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const copy=x=>JSON.parse(JSON.stringify(x))
const num=(v,n=0)=>Number.isFinite(v)?v.toLocaleString('en-US',{maximumFractionDigits:n,minimumFractionDigits:n}):'—'
const duration=s=>Number.isFinite(s)?Math.floor(s/60)+':'+String(s%60).padStart(2,'0'):'—'
const rate=v=>Number.isFinite(v)?v.toFixed(2)+'%':'—'
const shift=(v,n=2)=>Number.isFinite(v)?'<span class="'+(v<0?'blue':v>0?'red':'green')+'">'+(v>0?'+':'')+v.toFixed(n)+'</span>':'—'
const labels=['左外','左内','右内','右外']
const types=['Jack','Stream','Speed','Tech','Stamina','LN']
const aliases=['叠','切换','高速','技术','耐力','长条']
const states=['未知','本地','待审','其他','Ranked','Approved','Qualified','Loved']
const groups=[['Ranked',[4]],['Loved',[7]],['其他',[0,1,2,3,5,6]]]
const pages={desk:'今日训练',plan:'训练计划',songs:'曲库',log:'成绩',prefs:'设置'}
let init,cfg,chosen,view='desk',libTab='list',last={},dirty=false,gone=false,busy=false,paused=false
let ticket=0,toastTimer,debounce,jobStamp='',timer=0
let demo='select',records=[],dayShown='',page=0,dbPage=0,blockPage=0,desc=false,logStamp='',manualOpen=false
const api=(name,payload)=>trainer.call(name,payload)
const walk=guide(trainer,()=>{place();refresh().catch(fail)})
function toast(msg,error=false){
  if(walk.active){walk.hint(msg,error);return}
  clearTimeout(toastTimer);put('toast',msg);$('toast').className=error?'error':''
  visible('toast',true);toastTimer=setTimeout(()=>visible('toast',false),error?5200:2800)
}
function fail(e){if(e.name==="AbortError")return;toast(e.message||String(e),true)}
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
 const a=ln?Array.from({length:63},(_,i)=>[25+i,'LN '+Math.floor((27+i)/5)+['--','-','','+','++'][(27+i)%5]]):init.grades.map(i=>[i.n,i.label])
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
const planEditor=trainingForm({trainer,grades,number,picker,options,readForm,esc,dirty:()=>markDirty(),replace:draft=>{cfg=draft;populate();markDirty()}})
function makeForm(){
  planEditor.build(types,aliases)
  $('firstStatus').innerHTML=groupChecks('setup',groups)
  $('includeStatus').innerHTML=groupChecks('status', [['Ranked',[4]],['Loved',[7]],['Approved',[5]],['Qualified',[6]],['其他',[0,1,2,3]]])
  $('includeModes').innerHTML=groupChecks('mods',[['NM  原速',['NM']],['DT  1.5×',['DT']],['HT  0.75×',['HT']]])
  $('adaption').innerHTML=number('升档 ACC ≥ (%)','highAcc',0,100,.01)+number('降档 ACC ＜ (%)','lowAcc',0,100,.01)+number('降档 Miss ＞ (%)','miss',0,100,.01)+number('每次增减小段','step',1,10)+number('同曲冷却天数','cooldown',0,365)+number('收藏夹上限（0 不限）','limit',0,30000)
  $('rules').innerHTML=toggle('自动升降档','auto')+toggle('参考历史成绩','follow')+toggle('允许当天重复','repeat')+toggle('自由练习计入目标','countFree')+toggle('记录失败局','recordFailures')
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
  $('keyEnable').innerHTML=toggle('启用训练快捷键','hotkeys')
  $('extras').innerHTML='<div class="choices">'+toggle('降低扫描负载','slow')+'</div>'+picker('评级并行数','threads','')
  $('limits').innerHTML=number('长条占比下限 %','lnMin',0,100)+number('长条占比上限 %','ln',0,100)+number('RC 长条占比上限 %','lnSplit',1,100)+number('最低星数','starMin',0,25,.01)+number('最高星数','starMax',0,25,.01)+'<div class="caption">LN 细分优先匹配。星数 0 至 20 包含缺星谱。</div>'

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
  markDirty();updateKeyHint()
}
function updateKeyHint(){
  const used=new Set(all('#shortcuts input').map(x=>x.value))
  const label=quickStyles.map((_,i)=>(used.has(String(i+1))?'小键盘 ':'')+(i+1)+' '+aliases[i])
  put('numberMap','数字键选下一首　'+label.join('　'))
}
function threadOptions(value){
  const picker=document.querySelector('[data-field="threads"]'),slow=document.querySelector('[data-field="slow"]')
  const selected=Number(value??picker.value)||0,max=gradeCapacity()
  const levels=new Set([max,gradeThreads({slow:true})])
  for(let n=1;n<=max;n*=2)levels.add(n)
  if(selected>0)levels.add(selected)
  const auto=gradeThreads({slow:slow.checked})
  picker.innerHTML=options([[0,'自动（'+auto+' 线程）'],...[...levels].sort((a,b)=>a-b).map(n=>[n,n+' 线程'+(n>max?'（本机 '+max+'）':'')])],selected)
  slow.disabled=selected!==0
  slow.parentElement.title='自动档减半，手动档使用指定线程数'
}
function populate(){
  planEditor.render(cfg.stages)
  for(const e of all('[data-field]')){
    const v=e.dataset.field.split('.').reduce((v,k)=>v[k],cfg)??0
    if(e.type==='checkbox')e.checked=v
    else e.value=v
  }
  for(const el of all('#shortcuts input'))el.dataset.previous=el.value
  updateKeyHint()
  threadOptions(cfg.threads??0)
  for(const e of all('[data-group="status"]'))e.checked=e.value==='4'?cfg.ranked:e.value.split(',').every(n=>cfg.status.includes(+n))
  for(const e of all('[data-group="mods"]'))e.checked=cfg.mods.includes(e.value)
  stageStyle();countPicked();demoShow(demo)
}
function readForm(quiet=false){
  const v=copy(cfg)
  for(const e of all('[data-field]')){
    const path=e.dataset.field.split('.'),field=path.pop()
    let x=e.type==='checkbox'?e.checked:e.value
    if(e.disabled&&e.type==='number'&&(!e.value||e.validity.rangeUnderflow||e.validity.rangeOverflow||e.validity.stepMismatch))continue
    if(e.type==='number'&&!e.validity.valid){
      if(quiet)return null
      go(e.closest('[data-view]').dataset.view);if(view==='songs')changeLib('range')
      e.reportValidity();throw Error('请检查输入的数值。')
    }
    if(e.type==='number'||['low','high','lnLow','lnHigh','threads'].includes(field))x=Number(x)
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
  const fields=readForm(true)
  if(!fields||Object.keys(fields).some(k=>JSON.stringify(fields[k])!==JSON.stringify(init.settings[k])))return true
  return chosen.size!==init.included.length||init.included.some(id=>!chosen.has(id))
}
function stageStyle(){
  planEditor.sync()
  for(const name of ['highAcc','lowAcc','miss'])primaryField(name).disabled=!primaryField('auto').checked
}
function countPicked(){
  put('checked','已勾选 '+num(chosen.size)+' 张')
}
function markDirty(flag=hasEdits()){
  dirty=flag;put('editFlag',dirty?'未保存':'')
  $('cancel').disabled=!dirty
  for(const button of all('[data-save]'))button.disabled=!dirty||!init?.attached
  if(view==='plan')planEditor.totals(readForm(true))
  visible('apply',['plan','prefs'].includes(view)||(view==='songs'&&libTab==='range'))
}
function showPaths(v){
  put('attached',trainer.pendingDb?'已选 '+trainer.pendingDb.name+'，点击「'+(last.configurable?'重新连接':'连接曲库')+'」。':v.attached?'已连接 '+num(v.rows)+' 张 4K 谱。':canPickRoot?'选游戏目录可同时读取谱面和回放。':canPickSongs?'选择 osu!.db，离线评级可另选 Songs。':'选择 osu!.db，由 tosu 读取谱面。')
  put('replayTip',canPickRoot?'连接 Data/r 后自动匹配成绩。':'导入 .osr 可补齐四指偏移。')
  visible('restoreData',!v.attached)
  put('songSource',v.songs);put('replaySource',v.replay);walk.source()
  for(const e of all('.folderOnly'))e.hidden=!canPickRoot
  visible('optionalFolder',canPickSongs)
  $('switch').disabled=$('connect').disabled=!trainer.pendingDb||trainer.scan.running
}
function accept(v,reset=false){
  init=v;cfg=copy(v.settings);chosen=new Set(v.included);planEditor.clear()
  showPaths(v)
  put('dataRoot',v.attached&&!trainer.pendingDb?'加歌后重新选择 osu!.db。':'');populate();markDirty(false)
}
async function save(){
  if(!last.configurable)throw Error('请先在今日训练里连接曲库。')
  const settings=readForm()
  if(settings.scope==='only'&&!chosen.size)throw Error('请勾选至少一张谱面。')
  const res=await api('save',{settings,included:[...chosen]})
  accept(res);paused=false;manualOpen=false
  if(view==='songs')changeLib('list')
  await refresh();toast('已保存')
}
async function attach(first){
  const manual=first&&$('firstMode').value==='only'
  let setup
  if(first){
    setup=planEditor.setup(init.defaults)
    const arr=all('[data-group="setup"]:checked').flatMap(e=>e.value.split(',').map(Number))
    if(!arr.length)throw Error('请勾选至少一种谱面状态。')
    setup.status=arr.filter(n=>n!==4);setup.ranked=arr.includes(4)
  }
  const v=await api('attach',{manual,setup})
  manualOpen=manual;paused=false;accept(v,true)
  if(manual){libTab='range';go('songs')}
  else go('desk')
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
 return '<span class="pill">'+esc(n.mode)+'</span><span>'+duration(n.sec)+'</span><span>'+num(n.count)+' 物件</span><span>'+rate(n.ln*100)+' LN</span>'+(n.sr==null?'':'<span>'+num(n.sr,2)+' ★</span>')+(n.bid>0?'<span>#'+n.bid+'</span>':'')
}
function titleCell(n){
 return '<td class="name" title="'+esc([n.artist,n.title,n.diff].filter(Boolean).join(' / '))+'"><b>'+esc(n.title)+'</b><small>'+esc(n.diff)+'</small></td>'
}
function stageProgress(s){
  const current=trainer.config.stages[s.phase]
  visible('levelRow',!!current)
  if(current){
    put('rangeTitle',current.name+'范围')
    put('rangeValue',planRange(current,trainer.config))
  }
  sethtml('timeline',trainer.config.stages.map((t,i)=>{
    if(!t.on)return ''
    const amt=s.counts?.[i]||0,done=amt>=t.amount
    const keyCount=t.unit==='局'&&t.keyGoal>0?'<div class="keyCount">键数　'+num(s.remaining?.stageKeys[i]||0)+' / '+num(t.keyGoal)+'</div>':''
    const skipped=s.manual?.includes(t.id)
    const state=skipped?'off':done?'done':i===s.phase?'active':''
    const note=skipped?'已跳过':num(amt,t.unit==='分钟'?1:0)+' / '+num(t.amount)+' '+t.unit
    return '<div class="phase '+state+'"><div class="split"><b>'+esc(t.name)+'</b><span class="muted">'+note+'</span></div><div class="gauge"><i style="width:'+Math.min(100,100*amt/t.amount)+'%"></i></div>'+keyCount+'</div>'
  }).join(''))
  visible('undo',s.manual?.length>0)
  visible('resetSkip',s.skipped>0)
  all('[data-op="stage"]').forEach(b=>b.hidden=s.finished)
}
function lanes(r){
  return '<div class="laneRow">'+labels.map((l,i)=>{
    const a=r.lanes?.[i],score=r.byLane?.[i]
    const kps=Number.isFinite(score?.kps)?'<small>'+kpsDisplay(score.kps,false,2)+' KPS</small>':''
    const accuracy=Number.isFinite(score?.acc)?'<b class="trackAcc" data-award="'+award(score)+'" style="color:'+accColor(score.acc)+'">'+accText(score.acc)+'</b>':''
    return '<div><small>'+l+(a?.n?' '+num(a.n)+' 次':'')+'</small><strong>'+shift(a?.mean)+'</strong>'+kps+accuracy+'</div>'
  }).join('')+'</div>'
}
function kpsDisplay(n,total=false,decimals=0){
  const {fx,color,prism}=kpsInk(n,total)
  return '<span data-kps="'+fx+'" style="--kps-fg:'+color+';--kps-ramp:'+prism+'">'+num(n,decimals)+'</span>'
}
function metrics(r){
  const hs=r.hits||[],p=hs.reduce((a,b)=>a+b,0),score=resultAcc(r)
  return '<div class="recent"><div data-award="'+award(score)+'"><small>ACC</small><strong style="color:'+accColor(score.acc)+'">'+accText(score.acc)+'</strong></div><div><small>彩率</small><strong>'+rate(p?hs[5]*100/p:null)+'</strong></div><div><small>均值 ms</small><strong>'+shift(r.mean)+'</strong></div><div><small>标准差 ms</small><strong>'+num(r.sd,2)+'</strong></div></div>'
}
function packageScores(r){
 if(!r.complete)return ''
 const dan=points(r)
 if(!Number.isFinite(dan)&&!Number.isFinite(r.ett)&&!Number.isFinite(r.previous))return ''
 const delta=Number.isFinite(r.previous)&&Number.isFinite(r.acc)?r.acc-r.previous:null
 const vs=delta==null?'':'<span>上次 '+rate(r.previous)+'<b class="'+(delta>0?'green':delta<0?'red':'')+'">'+(Math.abs(delta)<.005?'持平':(delta>0?'+':'−')+num(Math.abs(delta),2)+'%')+'</b></span>'
 return '<div class="clearScore"><span>Etterna<b>'+num(r.ett,2)+'</b></span><span>段位分<b>'+num(dan,2)+'</b><strong class="clearTier">'+esc(scoreTier(dan,r.tag))+'</strong></span>'+vs+'</div>'
}
function tally(r){
 if(!Array.isArray(r.hits)||r.hits.length!==6)return ''
 const h=r.hits.slice().reverse(),names=['彩 300','300','200','100','50','Miss'],total=h.reduce((n,x)=>n+x,0)
 if(!total||!h.every(n=>Number.isInteger(n)&&n>=0))return ''
 return '<div class="tally"><div>'+h.map((n,i)=>'<i style="width:'+n*100/total+'%;--tone:var(--t'+i+')"></i>').join('')+'</div>'+h.map((n,i)=>'<span style="--tone:var(--t'+i+')">'+names[i]+'<b>'+num(n)+'</b></span>').join('')+'</div>'
}
function result(r,full=false){
 if(!r)return empty('本日还没有成绩')
 return '<h3>'+esc(r.title)+'</h3><div class="detail">'+esc(r.diff)+'　'+esc(r.mode)+'　'+esc(chartLabel(r))+'</div>'+(r.level?'<div class="moved">'+esc(r.level)+'</div>':'')+packageScores(r)+metrics(r)+
  (full?lanes(r)+tally(r)+'<div class="meta">'+'<span>'+duration(r.seconds)+'</span><span>'+num(r.keys)+' 键</span><span>Miss '+rate(r.misspct)+'</span>'+(Number.isFinite(r.kps)?'<span>峰值 '+kpsDisplay(r.kps,true)+' KPS</span>':'')+'</div>':'')
}
function selectSong(s){
  const n=s.next,r=s.remaining||{}
  const ln=n?.tag==='LN'&&n.lnMark,rank=ln||n?.mark,other=ln?(n.mark?'RC '+n.mark:''):n?.lnMark
  put('pickLabel',s.free?'自由练习':s.finished?'今日目标':(r.label||'训练')+' / 下一首')
  const hasId=n?.bid>0
  put('copy',hasId?'复制谱面 ID':'复制歌名')
  $('blockPick').dataset.id=n?.md||''
  visible('pickActions',!!n&&!s.free&&!s.pending)
  visible('backPick',s.canUndo)
  let out
  if(s.pending)out=empty('正在匹配回放')
  else if(s.free)out=empty('自由选曲',trainer.config.countFree?'计入目标，暂停调档。':'记录成绩，保留阶段进度。')
  else if(n)out='<div class="featureTitle">'+esc(n.tag==='LN'?lnBand(n.ln,trainer.config)?.label||n.tag:n.tag)+'<em>'+esc(ln?String(rank).replace(/^LN\s*/,''):rank)+'</em></div><h3>'+esc(n.title)+'</h3><div class="detail">'+esc(n.artist)+'　'+esc(n.diff)+'</div><div class="meta">'+info(n)+(other?'<span class="chip">'+esc(other)+'</span>':'')+(Number.isFinite(n.previous)?'<span>上次 '+rate(n.previous)+'</span>':'')+'</div>'
  else if(s.finished)out=empty('已完成今日计划','可切换到自由练习。')
  else if(s.scan.waitingGame)out=empty('等待谱面文件',canPickSongs?'打开 osu! 或选择 Songs。':'打开 osu!stable，确认 tosu 已连接。')
  else if(s.scan.running||s.scan.remaining)out=empty('正在整理曲库',s.scan.msg)
  else if(s.suggestion)out=empty('当前范围暂无歌曲')+'<div class="actions below"><button class="primary" data-op="nearest" data-id="'+esc(s.suggestion)+'">切换到 '+esc(s.suggestion)+'</button><button data-go="plan">调整计划</button></div>'
  else out=empty(s.why||'暂无匹配歌曲')+'<div class="actions below"><button data-go="plan">调整计划</button><button data-go="songs">查看曲库</button></div>'
  if(!n&&!s.free&&!s.pending&&s.canUndo)out+='<button class="small" data-op="back">撤销换歌</button>'
  sethtml('featured',out)
  sethtml('metrics',metric('本日键数',num(s.totalKeys),'','green')+metric('完整局',num(s.played),'局')+metric('阶段剩余',count(r.left,r.approx),'首')+metric('今日剩余',count(r.remaining,r.approxTotal),'首','violet'))
  sethtml('queue',s.queue?.length?s.queue.map(a=>'<div class="queued"><div><span class="chip">'+esc(a.tag)+' '+esc(a.tag==='LN'&&a.lnMark?a.lnMark.replace(/^LN /,''):a.mark)+'</span><strong>'+esc(a.title)+'</strong><div class="detail">'+esc(a.diff)+'　'+esc(a.mode)+'</div></div><button class="small" data-op="unqueue" data-id="'+esc(a.id)+'">移除</button></div>').join(''):empty('队列为空'))
  sethtml('last',result(s.last))
  stageProgress(s)
}
function livePanel(s){
  const playing=s.playing
  const prompt=playing&&!s.gamePaused&&s.game4k&&s.allowKps&&(s.showKps||s.playStyle!=='total')&&totalKps(s.keyData)==null
  visible('reopenKeys',prompt)
  if(!playing&&s.scene!==7){
    put('realLabel','PULSE')
    sethtml('liveRead',empty('等待选歌'))
    return
  }
  put('realLabel',playing?'LIVE':'RESULT')
  if(playing){
    const m=s.timing?.mean,k=totalKps(s.keyData)
    if(s.game4k&&s.allowKps&&['lanes','accuracy'].includes(s.playStyle)){
      const isAcc=s.playStyle==='accuracy',d=s.keyData||{}
      const range=({seconds:'近 10 秒',keys:'近 10 键'})[s.accWindow]||'本局'
      const header=s.gamePaused?'已暂停':!Number.isFinite(k)?'等待 PulseKeys':isAcc?range+' ACC':s.showKps?'分轨 KPS':'分轨偏移'
      sethtml('liveRead','<b>'+header+'</b><div class="laneRow meterRow">'+labels.map((label,i)=>{
        const v=d.lanes?.[i],n=isAcc?v?.acc:d.k?.[i],tone=isAcc?accColor(n):'var(--acid)'
        const value=isAcc?accText(n):kpsDisplay(n)
        return '<div data-award="'+(isAcc?award(v):'')+'"><small>'+label+'　'+esc(d.labels?.[i]||'')+'</small>'+(s.liveOffsets?'<span>'+shift(v?.mean)+' ms</span>':'')+((isAcc||s.showKps)?'<strong style="color:'+tone+'">'+value+'</strong>':'')+'</div>'
      }).join('')+'</div>')
    }else sethtml('liveRead',!s.game4k||!s.allowKps?empty('游玩中'):(s.liveOffsets?'<div class="shift">'+shift(m)+' <small>ms</small></div>':'')+(s.showKps?Number.isFinite(k)?'<div class="val">'+kpsDisplay(k,true)+' <small>KPS</small></div>':empty(s.gamePaused?'已暂停':'等待 PulseKeys'):''))
  }else sethtml('liveRead',s.pending?empty('正在读取本局回放'):s.last?result(s.last,true):empty(s.status||'本局未计入'))
}
function place(){
  const connected=!!last.configurable
  const move=(id,container)=>{
    const node=$(id),target=$(container)
    if(node.parentNode!==target)target.append(node)
    node.hidden=false
  }
  if(view==='prefs'||connected){move('pathForm','prefsPath');move('preview','prefsPreview')}
  else {move('pathForm','firstPath');move('preview','firstPreview')}
  visible('first',!connected)
}
function go(name){
  if(!pages[name])return
  view=name;put('heading',pages[name]);put('eyebrow',name==='desk'?last.date:'')
  all('[data-view]').forEach(e=>e.hidden=e.dataset.view!==name)
  all('nav [data-go]').forEach(e=>e.classList.toggle('active',e.dataset.go===name))
  visible('session',view==='desk'&&last.configurable)
  place();markDirty(dirty);if(last.scan)render(last)
  if(view==='plan')planEditor.sync()
  if(view==='songs')changeLib(libTab)
  if(view==='log')loadLog(dayShown).catch(fail)
  window.scrollTo(0,0)
}
function timeLeft(seconds){
  if(!Number.isFinite(seconds)||seconds<=0)return ''
  const min=Math.floor(seconds/60),sec=seconds%60
  return '预计还需 '+(min?min+' 分 ':'')+(sec?sec+' 秒':'')
}
function scanner(s){
  const p=s.scan,step=p.step||{},waiting=!p.running&&p.remaining>0
  const done=!p.running&&p.total>0&&!waiting
  const finished=done&&(p.cached<p.total||!p.eligible)&&p.finishedAt&&Date.now()-p.finishedAt<8000
  const input=p.running||p.inputError
  $('switch').disabled=$('connect').disabled=!trainer.pendingDb||p.running
  put('connect',p.running?'正在读取曲库':'连接曲库')
  visible('scanbar',!!(p.running||p.error||p.empty||waiting||p.failed||finished))
  visible('gradeUpdate',!!p.total&&!input&&!p.empty&&!waiting&&!p.error)
  put('cacheSummary',p.legacy?'已沿用旧评级，建议重新计算':'')
  visible('cacheSummary',!!p.legacy)
  $('regrade').disabled=!!s.playing
  $('regrade').classList.toggle('primary',!!p.legacy)
  $('rescan').disabled=waiting&&!p.error||p.running||!!s.playing
  if($('scanbar').hidden){if(done)put('scanText','评级完成');return}
  visible('scanSongs',canPickSongs&&!!(p.waitingGame||!input&&(p.error||p.failed&&done)))
  visible('pauseScan',waiting&&!p.error&&!p.waitingGame)
  visible('retry',!input&&(!!p.error||done&&p.failed>0))
  put('pauseScan',paused?'继续评级':'暂停评级')
  const pct=Math.min(100,Math.floor(1000*(input?step.done||0:p.done)/Math.max(1,input?step.total||0:p.total))/10)
  let label,detail=''
  if(input)label='读取曲库'
  else if(p.waitingGame){label='等待连接 osu!';detail=canPickSongs?'启动游戏或选择 Songs 文件夹':'请启动 osu!stable'}
  else if(done){
    label=p.failed?'有谱面需要重试':'评级完成'
    if(p.failed)detail='其余谱面已可使用'
    else if(!p.eligible)detail='请调整曲库筛选范围'
  }else if(paused||s.playing)label=paused?'评级已暂停':'打歌时暂停评级'
  else{label='计算段位';detail=timeLeft(p.eta)}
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
    if(init&&view==='plan')planEditor.capacity(readForm(true))
  }
}
function render(s){
  const changed=!!s.configurable!==!!last.configurable
  last=s
  document.body.classList.toggle('noMotion',trainer.styles?.motion===false)
  if(changed)place()
  if(view==='desk')put('eyebrow',s.date)
  put('status',s.paused?'已暂停记录':s.active?s.online?s.free?'自由练习':'训练中':'等待游戏':s.online?'已连接 osu!':'等待游戏')
  $('status').className='dot '+(s.online&&!s.paused?'on':s.active?'wait':'')
  put('overlay',s.synced?'计划已同步':'tosu 插件');$('overlay').className='dot '+(s.synced?'on':'')
  visible('session',view==='desk'&&s.configurable)
  const live=s.active&&s.online&&!s.returned&&(s.scene===2?s.game4k:s.scene===7&&s.result4k)
  const showLive=live&&!s.paused&&(s.scene===2?s.allowKps&&(s.showKps||s.liveOffsets||s.playStyle==='accuracy'):s.scene===7?s.showResults!==false:true)
  visible('live',showLive);visible('course',s.configurable&&!live)
  visible('liveIdle',s.configurable&&live&&!showLive)
  if(live&&!showLive){
    put('idleLabel',s.paused?'已暂停记录':s.scene===7?'本局结束':'训练中')
    sethtml('idleMetrics',metric('今日键数',num(s.totalKeys),'','green')+metric('完整局',num(s.played),'局')+
      metric('训练模式',s.free?'自由练习':esc(trainer.config.stages[s.phase]?.name||'完成'))+metric('当前段位',esc(planRange(trainer.config.stages[s.phase],trainer.config)||'—')))
  }
  put('start',s.active?(s.paused?'恢复记录':'暂停记录'):'开始训练')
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
    put('status',s.paused?'已暂停记录':s.scene===7?'本局结束':'训练进行中')
  }
  const rev=[s.scan.revision,s.catalog,s.phase,s.completed,s.scan.running,s.scene,s.revision].join('/')
  if(view==='songs'&&jobStamp!==rev&&!s.scan.running&&!s.playing)loadLibrary().catch(fail)
  if(view==='log'&&logStamp!==[s.completed,s.last?.source,s.last?.ett,s.date,s.playing].join('/'))loadLog(dayShown&&logStamp.includes(s.date)?dayShown:'').catch(fail)
  scanner(s)
}
let outstanding=0,lastLiveUpdate=0
trainer.onScores=()=>{if(!gone&&init)refresh().catch(fail)}
trainer.onFrame=(frame,was)=>{
  if(!init||gone)return
  if(frame.scene!==was.scene||frame.online!==was.online||frame.returned!==was.returned){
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
function demoData(style){
 const mode=sceneFor(style)
 const enabled=k=>document.querySelector('[data-field="'+k+'"]')?.checked!==false
  const sample={active:true,online:true,allowKps:true,hotkeys:true,hot:{copy:'C',skip:'N'},scene:{select:5,play:2,results:7}[mode]}
  if(mode==='select')Object.assign(sample,{remaining:{phase:2,label:'冲极限',remaining:8,left:8},next:{title:'Afterglow',artist:'Arcade',diff:'Hyperdrive',tag:'Speed',mark:'γ+',bid:7388761,lnMark:"LN 10+",sec:147,count:3486,mode:'NM'},band:'γ 至 δ'})
  if(mode==='play'){
    const accWindow=$('accWindow').value
    const average=Number(document.querySelector('[data-field=average]')?.value)||4
    const values=({keys:[100,100,96.67,93.33],seconds:[100,100,99.21,94.12]})[accWindow]||[100,100,99.99,96.3]
    const n=({keys:10,seconds:51})[accWindow]||3400
    const lanes=[-4.25,2.5,-2.75,-4.5].map((mean,i)=>({mean,acc:values[i],n,max:n-i}))
    Object.assign(sample,{playStyle:style,accWindow,showKps:enabled('localKeys'),keyData:{kps:60,k:[10,13,17,20],mask:4,labels:['D','F','J','K'],lanes},timing:{mean:-2.25,samples:average},offsetCount:average,liveOffsets:enabled('liveOffsets')})
  }
  if(mode==='results')Object.assign(sample,{resultStyle:style,last:{title:'Afterglow',mode:'NM',tag:'Speed',mark:'δ',seconds:115,keys:2278,score:976251,kps:47,previous:96.14,
    byLane:[{keys:572,kps:572/115,n:568,acc:98.36,max:442},{keys:551,kps:551/115,n:551,acc:97.32,max:401},
       {keys:578,kps:578/115,n:572,acc:98.12,max:463},{keys:577,kps:577/115,n:573,acc:97.55,max:377}],ett:28.76,dan:14.21,reliable:true,hits:[5,4,20,82,470,1683],acc:97.84,mean:-2.3,sd:13.62,n:2264,lanes:[{mean:-4.1,n:568,sd:12.7},{mean:-1.4,n:551,sd:13.2},{mean:1.6,n:572,sd:14.1},{mean:-5.3,n:573,sd:13.8}]}})
 if(style==='keys')Object.assign(sample,{scene:5,hot:cfg?.hot||{},helpUntil:Date.now()+5000})
 if(style==='brief')Object.assign(sample,{scene:5,feedback:{at:Date.now(),brief:true,message:'已拉黑 Afterglow'}})
 return sample
}
function currentStyle(){
 return demo==='play'?$('playStyle').value:demo==='results'?$('resultStyle').value:'select'
}
function visualSettings(){
 const settings={}
 for(const key of ['theme','surface','motion'])if(trainer.styles?.[key]!=null)settings[key]=trainer.styles[key]
 return settings
}
const editor=createEditor({sample:demoData,visual:visualSettings,
 async save(layouts,style,appearance){
   const result=await api('layouts',{layouts,style,appearance})
   cfg.layouts=copy(layouts);init.settings.layouts=copy(layouts)
   const scene=sceneFor(style)
   if(['results','play'].includes(scene)){
     const name=scene==='play'?'playStyle':'resultStyle'
     cfg[name]=init.settings[name]=$(name).value=style
   }
   demoShow(['keys','brief'].includes(scene)?demo:scene)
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
  all('[data-demo]').forEach(b=>{const yes=b.dataset.demo===demo;b.classList.toggle('active',yes);b.setAttribute('aria-pressed',yes)})
  all('[data-choices]').forEach(g=>g.hidden=g.dataset.choices!==mode)
  all('[data-style]').forEach(b=>b.setAttribute('aria-pressed',$(b.dataset.style).value===b.dataset.value))
  const enabled=k=>document.querySelector('[data-field="'+k+'"]')?.checked!==false
  const off=mode==='play'?(!enabled('showDuring')?'打歌面板已关闭':!enabled('localKeys')&&!enabled('liveOffsets')&&$('playStyle').value!=='accuracy'?'开启 KPS 或实时偏移后显示':''):
    mode==='results'&&!enabled('showResults')?'结算面板已关闭':''
  visible('sample',!off);visible('demoOff',!!off);put('demoOff',off)
  const sample=demoData(currentStyle())
  sample.layouts=cfg?.layouts
  $('sample').contentWindow?.postMessage({type:'demo',sample,style:visualSettings()},location.origin)
  $('editLayout').disabled=!cfg
}
window.addEventListener('message',e=>{
 if(e.origin!==location.origin||e.source!==$('sample').contentWindow)return
 if(e.data?.type==='demoReady')demoShow(demo)
 if(e.data?.type==='editOverlay'&&cfg&&!editor.opened&&e.data.style===currentStyle())editor.open(currentStyle(),cleanLayouts(cfg.layouts),e.data.key)
})

function table(headers,body){
 return '<table><thead><tr>'+headers.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+body+'</tbody></table>'
}
function changeLib(mode){
  libTab=mode
  all('[data-library]').forEach(e=>e.classList.toggle('active',mode===e.dataset.library))
  visible('listpane',mode==='list');visible('rangepane',mode==='range');visible('blockedpane',mode==='blocked')
  markDirty(dirty);loadLibrary().catch(fail)
}
function pager(id,index,total,size){
  const max=Math.max(1,Math.ceil(total/size))
  sethtml(id,(!total?'':'<span>共 '+num(total)+' 张</span><button class="small" data-page="0" '+(index<=0?'disabled':'')+'>首页</button><button class="small" data-page="'+(index-1)+'" '+(index<=0?'disabled':'')+'>上一页</button><span>'+(index+1)+' / '+max+'</span><button class="small" data-page="'+(index+1)+'" '+(index+1>=max?'disabled':'')+'>下一页</button>'))
}
function query(){
  const v={q:$('find').value,kind:$('kind').value,mode:$('mode').value,state:$('state').value,
    phase:$('fit').checked,unplayed:$('new').checked,by:$('sort').value,desc,page}
  ;['low','high','lnLow','lnHigh'].forEach((k,i)=>v[k]=+$('f'+i).value)
  return v
}
const dbQuery=()=>({q:$('lookup').value,state:$('dbState').value,page:dbPage})
function filterActive(){
  return ['find','kind','mode','state'].some(id=>!!$(id).value)||['f0','f1','f2','f3'].some(id=>+$(id).value)||
    !$('fit').checked||$('new').checked||$('sort').value!=='grade'||desc
}
function clearQuery(){
  for(const id of ['find','kind','mode','state'])$(id).value=''
  for(const id of ['f0','f1','f2','f3'])$(id).value='0'
  $('fit').checked=true;$('new').checked=false;$('sort').value='grade'
  desc=false;put('order','升序 ↑')
  clearTimeout(debounce)
  return loadLibrary(true)
}
async function loadLibrary(reset=false){
  if(view!=='songs')return
  const cur=++ticket
  if(reset)page=dbPage=blockPage=0
  jobStamp=[last.scan?.revision,last.catalog,last.phase,last.completed,last.scan?.running,last.scene,last.revision].join('/')
  if(libTab==='blocked'){
    const j=await api('blocked',{q:$('blockFind').value,page:blockPage})
    if(cur!==ticket)return
    if(blockPage&&!j.rows.length)return loadLibrary(true)
    put('blockTotal',num(j.total)+' 首')
    const rows=j.rows.map(n=>'<tr>'+titleCell(n)+'<td>'+esc(n.artist)+'</td><td>'+(n.bid>0?'#'+n.bid:'—')+'</td><td>'+esc(new Date(n.at).toLocaleDateString())+'</td><td class="ops"><button data-op="block" data-id="'+n.md+'">移出黑名单</button></td></tr>').join('')
    sethtml('blockedRows',rows?table(['歌曲 / 难度','曲师','ID','加入时间','操作'],rows):empty($('blockFind').value?'没有匹配的歌曲':'黑名单为空'))
    pager('blockPages',blockPage,j.total,36)
  }else if(libTab==='range'){
    const j=await api('picker',dbQuery())
    if(cur!==ticket)return
    if(dbPage&&!j.rows.length)return loadLibrary(true)
    const rows=j.rows.map(n=>{
      const selected=chosen.has(n.md)
      return '<tr data-item="'+n.md+'" class="'+(selected?'picked':'')+'"><td><input type="checkbox" value="'+n.md+'" aria-label="选择 '+esc(n.title)+'" '+(selected?'checked':'')+'></td>'+titleCell(n)+'<td class="name">'+esc(n.artist)+'</td><td>'+esc(states[n.status]||'其他')+'</td><td>'+num(n.count)+'</td><td>'+(n.bid>0?'#'+n.bid:'—')+'</td><td class="ops"><button data-op="block" data-id="'+n.md+'">'+(n.blocked?'恢复':'拉黑')+'</button></td></tr>'
    }).join('')
    $('picked').innerHTML=rows?table(['收录','歌名 / 难度','曲师','状态','物件','ID','黑名单'],rows):empty(last.scan?.running?'读取曲库中':'没有匹配的 4K 谱')
    pager('pickPages',dbPage,j.total,48);countPicked()
  }else{
    visible('resetQuery',filterActive())
    const j=await api('search',query())
    if(cur!==ticket)return
    if(page&&!j.rows.length)return loadLibrary(true)
    put('found',num(j.total))
    const canChoose=!last.active||!last.online||[5,13].includes(last.scene)
    const rows=j.rows.map(n=>{
      const dis=!n.fits||n.played&&!init.settings.repeat||!canChoose
      const why=!n.fits?'超出阶段范围':n.played&&!init.settings.repeat?'今日已打过':'请在选歌时操作'
      return '<tr>'+titleCell(n)+'<td><b>'+esc(n.tag)+'</b></td><td><span class="chip">'+esc(n.mark)+'</span></td><td>'+esc(n.lnMark?.replace(/^LN /,'')||'—')+'</td><td>'+num(100*n.ln,1)+'%</td><td>'+esc(n.mode)+'</td><td>'+duration(n.sec)+'</td><td>'+esc(states[n.status]||'其他')+'</td><td class="ops">'+
        (dis?'<small>'+why+'</small>':'<button data-op="next" data-id="'+n.id+'">下一首</button>'+(n.queued?'<button data-op="unqueue" data-id="'+n.id+'">移出队列</button>':'<button data-op="queue" data-id="'+n.id+'">入队</button>'))+'<button data-op="block" data-id="'+n.md+'">拉黑</button></td></tr>'
    }).join('')
    sethtml('tracks',rows?table(['歌曲 / 难度','键型','RC','LN','长条','速度','时长','状态','操作'],rows):empty(last.scan?.remaining||last.scan?.running?'等待评级':'没有匹配的谱面')+($('fit').checked?'<button class="small" id="clearPhase">查看其他阶段</button>':''))
    pager('pages',page,j.total,36)
  }
}
async function selectAll(on){
  const v=await api('picker',{...dbQuery(),all:true})
  if(!v.ids.length)return toast('没有匹配的谱面')
  for(const id of v.ids)on?chosen.add(id):chosen.delete(id)
  if(on&&$('scope').value==='all')$('scope').value='only'
  markDirty();countPicked();await loadLibrary()
}
let trendKey='acc',trendDays=[]
function drawTrend(){
  const active=trendDays.filter(d=>d.rows.length)
  visible('trend',!!active.length)
  if(!active.length)return
  const {data,base,diff,better,zero}=model(trendDays,dayShown,trendKey)
  const dec=trendKey==='keys'?0:2
  const unit=({acc:'%',gold:'%',keys:'',bias:' ms'})[trendKey]||''
  const print=n=>n==null?'—':(trendKey==='bias'&&n>0?'+':'')+num(n,dec)+unit
  const fmt=d=>esc(d.slice(5).replace('-','/'))
  const delta=diff!=null&&Math.abs(diff)>.0049
  const deltaText=diff==null?'':!delta?'持平':(diff>0?'+':'−')+num(Math.abs(diff),dec)+(['acc','gold'].includes(trendKey)?' 个百分点':unit)
  const note=diff==null?'':('较 '+fmt(base)+' <b class="'+(!delta||!better?'':better>0?'green':'red')+'">'+deltaText+'</b>')
  sethtml('vsDay',note)
  sethtml('trendSwitch',Object.entries(metricsList).map(([k,label])=>'<button type="button" class="small" data-trend="'+k+'" aria-pressed="'+(trendKey===k)+'">'+label+'</button>').join(''))
  const hasNumbers=data.some(d=>d.v!=null)
  if(!hasNumbers){sethtml('plot',empty('这段时间还没有'+metricsList[trendKey]+'记录'));return}
  let d=''
  for(let i=0;i<data.length;i++)if(data[i].y!=null)d+=(data[i-1]?.y!=null?'L':'M')+data[i].x+' '+data[i].y+' '
  const axis=zero==null?'':'<path d="M0 '+zero+'H100" class="baseline"/>'
  const path='<svg viewBox="0 0 100 100" aria-hidden="true" preserveAspectRatio="none">'+axis+'<path d="'+d+'"/></svg>'
  const dots=data.map(p=>'<button type="button" class="point" data-day="'+esc(p.date)+'" aria-pressed="'+(p.date===dayShown)+'" aria-label="'+esc(p.date)+' '+print(p.v)+'" style="--y:'+(p.y??52)+'%">'+
     (p.y==null?'':'<i></i>')+'<b>'+print(p.v)+'</b><span>'+fmt(p.date)+'</span></button>').join('')
  sethtml('plot','<div class="curve" style="--days:'+data.length+'">'+path+dots+'</div>')
  requestAnimationFrame(()=>{const box=$('plot').parentElement,active=$('plot').querySelector('[aria-pressed=true]');if(active)box.scrollLeft=active.offsetLeft-(box.clientWidth-active.offsetWidth)/2})
}
async function loadLog(date=''){
  const v=await api('history',{date})
  records=v.rows;dayShown=v.date;trendDays=v.series;drawTrend()
  logStamp=[last.completed,last.last?.source,last.last?.ett,last.date,last.playing].join('/')
  $('dates').innerHTML=options(v.dates,v.date)
  $('restore').disabled=$('repair').disabled=!!last.playing||!!trainer.repairing
  $('csv').disabled=!records.length
  const o=overview(records)
  sethtml('daily',metric('完整局',o.complete,'局')+metric('按键数',num(o.keys),'','green')+metric('加权 ACC',rate(o.acc))+metric('平均偏移',shift(o.bias),'ms'))
  const body=types.map(k=>{
    const t=overview(records.filter(r=>r.tag===k))
    return t.n?'<tr><td><b>'+k+'</b></td><td>'+t.n+'</td><td>'+num(t.keys)+'</td><td>'+rate(t.acc)+'</td><td>'+rate(t.gold)+'</td><td>'+shift(t.bias)+'</td></tr>':''
  }).join('')
  sethtml('mix',body?'<div class="tablewrap">'+table(['键型','局数','键数','ACC','彩率','偏移 ms'],body)+'</div>':empty('当天没有训练记录'))
  const html=records.map((r,i)=>'<tr data-review="'+i+'"><td class="dim">'+esc(r.time)+'</td>'+titleCell(r)+'<td>'+esc(chartLabel(r))+'</td><td>'+esc(r.mode)+'</td><td><b>'+rate(r.acc)+'</b></td><td>'+num(r.ett,2)+'</td><td>'+num(points(r),2)+' <strong class="clearTier">'+esc(scoreTier(points(r),r.tag))+'</strong></td><td>'+shift(r.mean)+'</td><td>'+num(r.sd,2)+'</td>'+labels.map((_,j)=>'<td>'+shift(r.lanes[j]?.mean)+'</td>').join('')+
     '<td><button class="small" data-review="'+i+'">'+(r.complete?'详情':'未完成')+' ↗</button></td></tr>').join('')
  sethtml('records',html?table(['时间','歌曲','键型 / 段位','速度','ACC','Etterna','段位分','平均','标准差',...labels,'详情'],html):'')
  $('records').closest('article').hidden=!html
}
async function exportFile(playlist){
  const file=await api('export',{playlist,date:dayShown},true)
  const a=document.createElement('a');a.href=URL.createObjectURL(file)
  a.download=(playlist?'训练歌单-'+last.date:'训练成绩-'+dayShown)+'.csv'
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
  if(view==='plan')planEditor.sync()
}
let hideKeys
function showKeys(until){
  const keys=init.settings.hot
  clearTimeout(hideKeys)
  visible('quickHelp',until>Date.now())
  if(until<=Date.now())return
  sethtml('quickHelp','<div class="head"><b>Ctrl + Alt</b><button class="link" id="hideHelp">收起</button></div>'+keyNotice().outerHTML+'<div class="keyGrid">'+
    Object.entries(actionNames).map(([op,name])=>'<div><kbd>'+esc(keys[op]||({harder:'＋',easier:'−'})[op])+'</kbd>'+name+'</div>').join('')+'</div>'+
    '<p class="caption">'+quickStyles.map((name,j)=>(j+1)+' '+name).join('　')+'</p>')
  hideKeys=setTimeout(()=>visible('quickHelp',false),until-Date.now())
}
function beforeHot(op){
  if(walk.active||$('modal').open||$('lnDialog').open||editor.opened)return false
  if(['harder','easier','nearest','focus'].includes(op)&&dirty&&view==='plan'){toast('请先保存或撤销训练计划的编辑。',true);return false}
  return true
}
trainer.beforeHot=beforeHot
trainer.onLevel=v=>{if(cfg){moved(v);toast(v.message)}}
trainer.onHot=v=>{moved(v);if(v.message)toast(v.message,v.error);refresh().catch(fail)}
async function command(op,id){
  if(!beforeHot(op))return
  if(op==='collection'&&!await modal('导出今日收藏夹','<p>选择 collection.db。副本保留原收藏夹，追加今日歌单。退出游戏后再替换。</p>','选择文件'))return
  const v=await api('command',{op,id})
  moved(v)
  if(op==='next')go('desk')
  if(v.message)toast(v.message)
  else if(op==='queue')toast('已入队')
  else if(op==='unqueue')toast('已移出队列')
  await refresh()
  if(view==='songs'&&libTab==='list'&&['queue','unqueue'].includes(op))await loadLibrary()
}
async function clipboard(value,m){
  if(!value)return
  try{await navigator.clipboard.writeText(String(value));toast(m)}
  catch{await modal('复制内容','<input readonly aria-label="复制内容" value="'+esc(value)+'">','关闭','')}
}
async function click(b){
  const a=b.dataset
  if(b.id==='showGuide')return walk.open()
  if(b.id==='hideHelp'||b.id==='keysHelp')return showKeys(b.id==='hideHelp'?0:Date.now()+16000)
  if(b.id==='guidePrev'||b.id==='guideNext'||a.practice)return walk.button(b)
  if(a.go)return go(a.go)
  if(b.id==='clearPhase'){$('fit').checked=false;return loadLibrary(true)}
  if(b.id==='editLayout')return editor.open(currentStyle(),cleanLayouts(cfg.layouts))
  if(a.demo)return demoShow(a.demo)
  if(a.style){
    const input=$(a.style)
    if(input.value!==a.value){input.value=a.value;markDirty();demoShow(demo)}
    return
  }
  if(a.library)return changeLib(a.library)
  if(a.day)return loadLog(a.day)
  if(a.trend){trendKey=a.trend;drawTrend();return}
  if(a.review!=null){
    const r=records[+a.review]
    return modal(r.time+'　'+(r.free?'自由练习':playStageName(r))+(r.complete?'':'（未完成）'),result(r,true),'关闭','')
  }
  if(a.page!=null){
    if(libTab==='list')page=+a.page;else if(libTab==='blocked')blockPage=+a.page;else dbPage=+a.page
    await loadLibrary()
    $('libraryMode').scrollIntoView({block:'center'});return
  }
  if(planEditor.edit(b))return
  if(a.source){
    const details=await api('source',{kind:a.source})
    showPaths(details)
    if(a.source==='songs'){
      paused=false;await refresh()
      toast('已选择本机谱面目录。')
    }
    if(['replays','files'].includes(a.source))toast('已连接回放，可在成绩页找回漏记。')
    return
  }
  if(a.save!=null)return save()
  if(a.op)return command(a.op,a.id||'')
  switch(b.id){
   case 'backupData':{
     if(dirty)throw Error('请先保存设置。')
     const data=await (await import('./backup.js?v=240')).backup(trainer)
     toast('已导出 '+num(data.grades)+' 份评级和 '+num(data.days)+' 天记录')
     return
   }
   case 'restoreData':{
     const {readBackup,restore}=await import('./backup.js?v=240')
     const data=await readBackup()
     if(!await modal('恢复训练备份','<p>将导入 '+num(data.catalog.rows.length)+' 张谱面索引、'+num(data.grades.length)+' 份评级、'+num(data.days.length)+' 天记录及设置和黑名单。</p>','恢复并打开'))return
     await restore(trainer,data);location.reload();return
   }
   case 'connect':return attach(true)
   case 'switch':
     if(dirty)throw Error('请先保存设置。')
     return attach(false)
   case 'resetQuery':return clearQuery()
   case 'resetKeys':
     for(const [key,value] of Object.entries(init.defaults.hot)){
       const el=primaryField('hot.'+key)
       el.value=el.dataset.previous=value
     }
     markDirty();updateKeyHint();return
   case 'cancel':accept(init);if(view==='songs')await loadLibrary();return
   case 'search':return loadLibrary(true)
   case 'selectAll':return selectAll(true)
   case 'deselect':return selectAll(false)
   case 'order':desc=!desc;put('order',desc?'降序 ↓':'升序 ↑');return loadLibrary(true)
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
     const html='<div class="detail">勾选的成绩计入自由练习。</div><div class="restores">'+v.rows.map(r=>'<label><input name="recover" type="checkbox" value="'+r.id+'"><div><b>'+esc(r.time)+'　'+esc(r.title)+'</b><small>'+esc(r.diff)+'</small></div><span class="chip">'+r.mode+'</span><b>'+rate(r.acc)+'</b></label>').join('')+'</div>'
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
   case 'regrade':
     if(dirty)throw Error('请先保存设置。')
     paused=false;await api('regrade');await refresh();return
   case 'rescan':
   case 'retry':
     if(dirty)throw Error('请先保存或撤销设置。')
     paused=false
     await api('scan');await refresh();return

  }
}
async function launchStatus(link){
 const out=link.closest('.keyNotice').querySelector('.linkStatus')
 const set=msg=>{out.hidden=false;out.textContent=msg}
 set('正在连接 PulseKeys')
 for(const delay of [250,700,1300,2500]){
   await new Promise(ok=>setTimeout(ok,delay))
   if(!out.isConnected)return
   try{
     const req=await fetch('http://127.0.0.1:24058/ready',{cache:'no-store',signal:AbortSignal.timeout(850)})
     const x=await req.json()
     if(x.service==='PulseKeys'&&x.version>=2){
       set(x.version<3?'请退出托盘旧版，再打开 PulseKeys.exe':({paused:'请从托盘恢复 PulseKeys',unbound:'请保存 osu! 的 4K 键位'})[x.status]||'PulseKeys 已连接')
       return
     }
   }catch{}
 }
 set('请双击插件目录中的 PulseKeys.exe')
}
document.addEventListener('click',async e=>{
  const link=e.target.closest('a.launchKeys')
  if(link)return launchStatus(link)
  const row=e.target.closest('tr[data-item]')
  if(row&&!e.target.closest('button')&&e.target.type!=='checkbox'){row.querySelector('input').click();return}
  if(e.target.closest('#wakeDialog,#layoutEditor,#lnDialog'))return
  const b=e.target.closest('button,[data-review]')
  if(!b||b.closest('#modal')||busy||gone)return
  busy=true
  try{await click(b)}
  catch(err){fail(err)}
  finally{busy=false}
})
document.addEventListener('change',e=>{
  const t=e.target
  if(t.closest('tr[data-item]')&&t.type==='checkbox'){
    t.checked?chosen.add(t.value):chosen.delete(t.value)
    t.closest('tr').classList.toggle('picked',t.checked)
    if(t.checked&&$('scope').value==='all')$('scope').value='only'
    countPicked();markDirty();return
  }
  if(t.closest('#listpane')||t.id==='dbState'){loadLibrary(true).catch(fail);return}
  if(t.id==='dates'){loadLog(t.value).catch(fail);return}
  if(['slow','threads'].includes(t.dataset.field))threadOptions()
  if(t.dataset.field||t.dataset.group){markDirty();stageStyle();if(t.id==='accWindow'||['average','localKeys','liveOffsets','showDuring'].includes(t.dataset.field))demoShow('play');else if(t.dataset.field==='showResults')demoShow('results')}
})
document.addEventListener('input',e=>{
  const t=e.target
  if(t.dataset.field){
    markDirty()
    if(t.id==='lnShare')planEditor.sync()
  }
  if(t.id==='find')visible('resetQuery',filterActive())
  if(t.id==='find'||t.id==='lookup'||t.id==='blockFind'){
    clearTimeout(debounce);debounce=setTimeout(()=>loadLibrary(true).catch(fail),275)
  }
})
document.addEventListener('keydown',async e=>{
  if(editor.opened||$('lnDialog').open||walk.key(e)||$('modal').open||trainer.sleeping||gone)return
  if(e.ctrlKey&&!e.altKey&&!e.metaKey&&e.code==='KeyS'&&init?.attached){
    e.preventDefault()
    if(!dirty||busy||e.repeat)return
    busy=true
    try{await save()}catch(err){fail(err)}finally{busy=false}
    return
  }
  if(['find','lookup','blockFind'].includes(e.target.id)&&e.key==='Enter'&&!e.isComposing){
    e.preventDefault();clearTimeout(debounce);return loadLibrary(true).catch(fail)
  }
  if(trainer.sleeping||!init?.settings?.hotkeys||!last.active||busy||$('modal').open||e.target.isContentEditable||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return
  const op=shortcut(e,init.settings.hot)
  if(!op||last.playing&&op!=='help')return
  e.preventDefault();busy=true
  try{
    if(op==='copy'||op==='title'){
      if(!last.next)toast('当前没有推荐曲目。')
      else if(op==='copy')await click($('copy'))
      else await clipboard(last.next.title,'已复制歌名')
    }
    else if(op==='help'&&view!=='desk')showKeys($('quickHelp').hidden?Date.now()+8000:0)
    else await command(op==='quit'?'stop':op)
  }catch(e){fail(e)}finally{busy=false}
})
trainer.onSleep=()=>{
  clearTimeout(timer);visible('quickHelp',false)
  put('status','已断开');put('wakeText','启动 tosu 后继续训练')
  if(!$('wakeDialog').open)$('wakeDialog').showModal()
}
$('wakeDialog').addEventListener('cancel',e=>e.preventDefault())
$('wake').addEventListener('click',async()=>{
  $('wake').disabled=true
  try{
    await trainer.wake()
    try{localStorage.setItem('Coach4K:resume',String(Date.now()))}catch{}
    $('wakeDialog').close()
    paused=false;clearTimeout(timer);poll()
  }catch{put('wakeText','请先打开 tosu，再点重新连接')}
  finally{$('wake').disabled=false}
})
let releaseTab,standbyTimer
window.addEventListener('beforeunload',e=>{
  if(!gone&&(dirty||editor.modified||planEditor.groupsChanged())){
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
async function start(){
 init=await api('init');makeForm();accept(init,true);await refresh();go('desk');demoShow('select');await walk.first()
 previewFromHash()
 poll()
}
async function openPanel(){
 if(!navigator.locks)return start()
 $('standby').addEventListener('cancel',e=>e.preventDefault())
 standbyTimer=setTimeout(()=>{
   if(!gone){$('standby').showModal();put('status','等待接续')}
 },350)
 await navigator.locks.request('Coach4K.Pulse.2.control',async()=>{
   clearTimeout(standbyTimer)
   if(gone)return
   if($('standby').open)$('standby').close()
   const closed=new Promise(resolve=>{releaseTab=resolve})
   await start()
   await closed
 })
}
openPanel().catch(e=>{
 clearTimeout(standbyTimer)
 if(gone)return
 if($('standby').open)$('standby').close()
 visible('notice',true);put('notice',e.message);put('status','连接失败')
})
