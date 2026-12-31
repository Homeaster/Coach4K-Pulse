import {cleanPalette} from './libraryColors.js'
import {workload,dailyPlan,drillPriority,similarityCost,adjustmentFor} from './coach.js'
import {lnPercent,enabledFocus,rcKinds,mainKind,hasKind,hasStamina,paidKind} from './kind.js'
import {scaleFor} from './levels.js'
import {validColumns,laneOrderFor,visibleLayouts,defaultCps,validCps} from './keymode.js'
import {defaultPatterns,upgradePatterns,validPatterns,acceptsPattern,focusPattern,preferred} from './patterns.js'
export const kinds=[...rcKinds,'LN']
export const lnBands=[
 {label:'偏米 HB',min:20,max:40,weight:20,difficulty:0},
 {label:'Hybrid',min:40,max:60,weight:20,difficulty:0},
 {label:'偏面 HB',min:60,max:80,weight:20,difficulty:0},
 {label:'LN Heavy',min:80,max:98,weight:20,difficulty:0},
 {label:'FLN',min:98,max:100,weight:20,difficulty:0}
]
export function lnBand(ratio,c){
 if(!Number.isFinite(ratio)||ratio<=0||ratio>1)return
 const groups=c?.lnGroups||lnBands
 return groups.find(b=>ratio>=b.min/100&&(ratio<b.max/100||ratio===1&&b.max===100&&
   (b.min===100||!groups.some(other=>other.min===100))))
}
export function balanceGroups(groups){
 const total=groups.reduce((n,b)=>n+b.weight,0)
 if(!total)return
 const parts=groups.map(b=>{
   const share=100*b.weight/total
   b.weight=Math.floor(share)
   return {b,fraction:share-b.weight}
 }).sort((a,b)=>b.fraction-a.fraction)
 const left=100-groups.reduce((n,b)=>n+b.weight,0)
 for(let i=0;i<left;i++)parts[i].b.weight++
}
export function defaultGroups(c={}){
 const split=c.lnSplit??20,keys=['b30','b50','b70','b90','fln']
 const groups=lnBands.map((b,i)=>({...b,min:i===0?split:Math.max(split,b.min),
    weight:c.lnWeights?.[keys[i]]??b.weight,difficulty:c.lnShifts?.[keys[i]]??c.shifts?.LN??0}))
    .filter(b=>b.min<b.max||b.min===100&&b.max===100)
 balanceGroups(groups)
 return groups
}
export function validateGroups(groups,c){
 if(!Array.isArray(groups)||!groups.length)throw Error('请保留一个 LN 分组。')
 const names=new Set()
 for(const [i,b] of groups.entries()){
   if(typeof b?.label!=='string'||!b.label.trim()||b.label.trim().length>12)throw Error('第 '+(i+1)+' 组需要 1 至 12 个字的组名。')
   b.label=b.label.trim()
   if(names.has(b.label))throw Error('请区分同名分组「'+b.label+'」。')
   names.add(b.label)
   if(![b.min,b.max].every(x=>Number.isFinite(x)&&x>=0&&x<=100)||b.max<b.min||b.max===b.min&&b.max!==100)throw Error('请检查「'+b.label+'」的LN 占比。')
   if(!Number.isInteger(b.weight)||b.weight<0||b.weight>100)throw Error('请检查「'+b.label+'」的抽取比例。')
   if(!Number.isInteger(b.difficulty)||Math.abs(b.difficulty)>20&&!gradeScale(c?.columns,true).steps.includes(b.difficulty))throw Error('请选择「'+b.label+'」的难度。')
 }
 const order=[...groups].sort((a,b)=>a.min-b.min)
 for(let i=1;i<order.length;i++)if(order[i-1].max>order[i].min||order[i-1].min===order[i].min)
   throw Error('「'+order[i-1].label+'」与「'+order[i].label+'」的LN 占比重叠。')
 const sum=groups.reduce((n,b)=>n+b.weight,0)
 if(sum!==100)throw Error('LN 抽取比例合计 '+sum+'%，请调至 100%。')
 if(c&&lnPercent(c)>0&&!groups.some(b=>{
   const min=Math.max(b.min,c.lnMin??0,Number.EPSILON)
   return b.weight&&min<=(c.ln??100)&&lnBand(min/100,{lnGroups:groups})===b
 }))throw Error('训练计划包含 LN，请扩大长条占比范围或在计划里将 LN 抽取比例设为 0%。')
}
export function lnDifficulty(b,columns=4){
 const v=b.difficulty
 return v>=25?gradeScale(columns,true).label(v):v?gradeDelta(v,columns,true):'跟随阶段'
}
export function groupStage(t,b){
 const d=b?.difficulty
 if(!d)return t
 if(d>=25)return {...t,lnLow:d,lnHigh:d}
 const levels=gradeScale(t.columns,true).steps
 const shift=n=>n?clamp(n+d,levels[0],levels.at(-1)):0
 return {...t,lnLow:shift(t.lnLow),lnHigh:shift(t.lnHigh),bias:(t.bias||0)+d}
}
export const quickStyles=[...rcKinds,'Stamina','LN']
export const actionNames={copy:'复制谱面 ID',title:'复制歌名',skip:'换一首',back:'撤销换歌',harder:'升档',easier:'降档',free:'切换自由练习',block:'拉黑或恢复歌曲',focus:'切换 RC / LN',help:'快捷键提示',quit:'结束训练',panel:'打开训练面板',favorite:'收藏或取消',practice:'生成倍速谱',drill:'练上局同类'}
export const defaultKeys={copy:'C',title:'T',skip:'N',back:'B',free:'F',block:'L',focus:'R',help:'H',quit:'X',panel:'P',favorite:'D',practice:'G',drill:'J'}
export const focusNames={both:'RC 和 LN',rc:'只练 RC',ln:'只练 LN'}
const legacyNames=['热手','起步','冲极限','收尾']
export const curves={warm:'原速优先',rise:'逐步升档',steady:'保持平稳',fall:'逐步降档'}
export const stageId=(t,i)=>t?.id??i
export const stageIndex=(c,id)=>c.stages.findIndex((t,i)=>stageId(t,i)===id)
export const stageName=(t,i)=>t?.name||legacyNames[stageId(t,i)]||('阶段 '+(i+1))
export const playStageName=r=>r.stageName||legacyNames[r.stage]||'练习'
const curveOf=(t,i)=>t.curve||(t.warm||i===0?'warm':i===3?'fall':'rise')
export function savedPlan(saved){
 const c={...defaults(saved.columns??4),...saved,staminaShare:saved.staminaShare,lnShare:saved.lnShare,lnGroups:saved.lnGroups,hot:normalizeKeys(saved.hot)}
 if(!['basic','skills','full'].includes(saved.analysisMode))c.analysisMode='skills'
 const legacy=!saved.distributionVersion
 const oldOrder=['Speed','Tech','Stream','Jack','Stamina']
 const oldPreset=legacy&&oldOrder.every((k,i)=>c.weights?.[k]===[26,23,17,18,16][i])
 const oldShifts=legacy&&oldOrder.every((k,i)=>c.shifts?.[k]===[-1,1,-1,4,0][i])
 normalizeStages(c)
 if(legacy){
   const preset=focusPlan(defaultPreset,c.columns)
   if(oldPreset)c.weights={...preset.weights}
   if(oldShifts)c.shifts={...preset.shifts,LN:c.shifts.LN??0}
   if(c.lnGroups.length===lnBands.length&&c.lnGroups.every((b,i)=>
     b.weight===[25,25,25,15,10][i]&&['label','min','max','difficulty'].every(k=>b[k]===lnBands[i][k])))c.lnGroups=preset.lnGroups
 }
 return c
}
export function normalizeStages(c){
 c.columns??=4
 if(!validColumns(c.columns))throw Error('请选择 1K 至 10K。')
 c.multiKey??=c.columns!==4
 c.maxCps??=defaultCps(c.columns)
 c.palette=cleanPalette(c.palette)
 c.patternRules=upgradePatterns(c.patternRules)
 c.laneOrder=laneOrderFor(c.columns,c.laneOrder)
 if(!Array.isArray(c.stages)||!c.stages.length)throw Error('请保留一个训练阶段。')
 if(c.lnShare==null){
   const total=quickStyles.reduce((n,k)=>n+Number(c.weights?.[k]||0),0)
   c.lnShare=total?Math.round(100*(c.weights.LN||0)/total):20
 }
 if(c.weights?.Stamina!=null||c.shifts?.Stamina!=null){
   const {Stamina:legacy,...weights}=c.weights||{}
   const {Stamina:unused,...shifts}=c.shifts||{}
   const only=legacy>0&&!rcKinds.some(k=>weights[k]>0)
   c.staminaShare??=only?100:Math.round(clamp(legacy??20,0,100))
   c.weights=Object.fromEntries(rcKinds.map(k=>[k,only?25:weights[k]??0]))
   c.shifts=shifts
 }
 c.distributionVersion=2
 c.staminaShare??=20
 c.lnGroups??=defaultGroups(c)
 delete c.lnWeights;delete c.lnShifts
 const seen=new Set()
 for(const [i,t] of c.stages.entries()){
   if(!t||typeof t!=='object')throw Error('训练阶段格式有误。')
   t.columns=c.columns
   t.id??=i<4?i:i+1
   if(!Number.isSafeInteger(t.id)||t.id<0||t.id===4||seen.has(t.id))throw Error('阶段编号有误，请重新添加。')
   seen.add(t.id)
   t.name??=stageName(t,i)
   if(typeof t.name!=='string'||!t.name.trim()||t.name.trim().length>16)throw Error('第 '+(i+1)+' 个阶段的名称应为 1 至 16 个字。')
   t.name=t.name.trim()
   t.curve=curveOf(t,i)
   if(!Object.hasOwn(curves,t.curve))throw Error(t.name+'的难度走向有误。')
   t.keyGoal??=0
   delete t.warm
 }
 return c
}
export function newStage(stages,source){
 const base=source||stages.findLast(t=>t.on)||stages.at(-1)
 let id=Date.now()*1000+Math.floor(Math.random()*1000)
 while(stages.some(t=>t.id===id))id++
 const stage={...base,id,on:true}
 if(!source)Object.assign(stage,{amount:5,unit:'局',keyGoal:0,curve:'steady',bias:0})
 const stem=source?source.name.slice(0,12)+' 副本':'阶段 '
 let n=source?1:stages.length+1
 do{stage.name=stem+(source&&n===1?'':n);n++}while(stages.some(t=>t.name===stage.name))
 return stage
}
export const rates={NM:1,DT:1.5,HT:.75}
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export function day(t=Date.now()){
  const d=new Date(t)
  return new Date(t-d.getTimezoneOffset()*60000).toISOString().slice(0,10)
}
export const med=a=>{const b=a.slice().sort((x,y)=>x-y),h=b.length>>1;return b.length?(b[h]+b[(b.length-1)>>1])/2:0}
export function mark(n){
  if(n<-15)return '< Intro'
  if(n<0)return 'Intro '+(1+Math.floor((n+15)/5))+['--','-','','+','++'][(n+15)%5]
  if(n<3)return '<1'
  const k=Math.min(20,Math.floor((n+2)/5))
  return String(k<=10?k:'αβγδεζηθικ'[k-11])+['--','-','','+','++'][clamp(n-k*5+2,0,4)]
}
export function scoreTier(value,tag){
  if(!Number.isFinite(value)||value<=0)return ''
  const p=Math.round(value*100),whole=Math.floor(p/100),unit=Math.floor((p%100)/20)
  if(tag==='LN')return whole<5?'LN <5':lnLabel(whole*5+unit-2)
  return whole<1?'<1':mark(whole*5+unit-2)
}
export function minor(label,rank){
 if(!label)return 0
 if(label.startsWith('<'))return -16
 const base=label.startsWith('Intro ')?-13+(+label[6]-1)*5:Math.round(5*rank)
 return clamp(base+(label.match(/\+/g)||[]).length-(label.match(/-/g)||[]).length,-16,102)
}
export function mod(flags=0){
 if(!Number.isInteger(flags))return null
 const key=flags&~((1<<30)|(1<<29)|(1<<20)|16384|1024|32|16|8|2|1)
 return [64,576,512].includes(key)?'DT':key===256?'HT':key===0?'NM':null
}
export function matchesRetest(chart,drill){
 if(!chart||!drill||chart.md!==drill.md||!rates[chart.mode])return false
 const mode=mod(drill.flags)
 return chart.mode===mode&&Math.abs(rates[mode]-(drill.rate??rates[mode]))<.005
}
export function playedVariant(pick,d,actual){
 if(!pick||!d.md||!d.mode||d.watching||!rates[d.mode])return
 if(actual)return actual
 if(d.md!==pick.md||pick.columns!==(d.columns??4))return
 const sec=Number.isFinite(d.span)&&d.span>0?Math.round(d.span):
    Math.round(pick.sec*rates[pick.mode]/rates[d.mode])
 const {md,columns,artist,title,diff,bid,sid,status,family,folder,file,count,holds,ln,layout}=pick
 return {md,columns,artist,title,diff,bid,sid,status,family,folder,file,count,holds,ln,layout,
    mode:d.mode,sec,id:md+':'+d.mode,tag:pick.tag==='LN'?'LN':undefined,needsGrade:true}
}
export function speedKey(a){
 if(a.layout&&a.count&&a.family)return [a.columns??4,a.family,a.layout,a.count].join(':')
 return a.md
}
export function lastSpeeds(plays,lookup){
 const remembered=new Map()
 for(const r of plays){
   if(!r.complete||r.watching||!r.md||!Number.isFinite(r.at))continue
   const mode=mod(r.flags)
   if(!mode)continue
   const cached=lookup?.get(r.md)
   const pref={id:r.md+':'+mode,mode,at:r.at}
   for(const key of new Set([r.md,cached?speedKey(cached):r.md])){
     if(!(remembered.get(key)?.at>=r.at))remembered.set(key,pref)
   }
 }
 return remembered
}
function preferLastSpeed(rows){
 const ids=new Set(rows.map(a=>a.id))
 return rows.filter(a=>!a.lastSpeed||a.lastSpeed===a.id||!ids.has(a.lastSpeed))
}
export function judgementCount(chart,flags=0){
 if(!(flags&(1<<29)))return chart.count
 const holds=chart.holds??Math.round((chart.ln||0)*chart.count)
 return chart.count+holds
}
export {acc} from './accuracy.js'
export function playMode(mode,flags=0){
 const suffix=[[1<<29,'V2'],[1<<30,'MR'],[16,'HR'],[2,'EZ'],[8,'HD'],[1024,'FL'],[1<<20,'FI'],[1,'NF'],[16384,'PF'],[32,'SD']]
 return [flags&512?'NC':mode,...suffix.filter(([bit])=>flags&bit&&!(bit===32&&flags&16384)).map(a=>a[1])].join(' + ')
}
export const presets=[
 {id:0,name:'入门',rc:[-15,15],ln:[25,32],warm:[-15,-1,25,27],long:240,goal:0},
 {id:1,name:'均衡',rc:[20,35],ln:[30,35],warm:[20,25,25,27],long:270,goal:0},
 {id:2,name:'进阶',rc:[40,60],ln:[35,40],warm:[40,45,30,35],long:360,goal:0},
 {id:4,name:'极限',rc:[65,70],ln:[45,50],warm:[55,60,35,40],long:420,goal:200000}
]
export const defaultPreset=4
export function focusPlan(id=defaultPreset,columns=4){
 const p=presets.find(t=>t.id===id)||presets.find(t=>t.id===defaultPreset)
 const [low,high,lnLow,lnHigh]=p.warm
 const stages=[
   {id:0,name:'热手',on:true,curve:'warm',unit:'局',amount:3,low,high,lnLow,lnHigh,short:35,long:180,keyGoal:0},
   {id:2,name:p.id===4?'冲极限':'主练',on:true,curve:'rise',unit:'局',amount:57,low:p.rc[0],high:p.rc[1],lnLow:p.ln[0],lnHigh:p.ln[1],short:35,long:p.long,keyGoal:p.goal}
 ]
 for(const t of stages)t.columns=columns
 if(columns!==4){
   // Each mode starts relative to its own catalog. Use the sliders for fixed limits.
   const shift=[-10,-4,2,0,6][p.id]
   for(const t of stages)Object.assign(t,{columns,low:0,high:0,lnLow:0,lnHigh:0,bias:t.id===0?Math.min(0,shift):shift,keyGoal:0})
 }
 return {stages,shifts:{Jack:0,Tech:0,Stream:0,Speed:0,LN:0},
   weights:{Jack:25,Stream:25,Speed:25,Tech:25},staminaShare:20,lnShare:20,lnGroups:defaultGroups(),
   lowAcc:92,highAcc:97,miss:2.5,step:1,auto:true}
}
export function defaults(columns=4){
 return {...focusPlan(defaultPreset,columns),columns,distributionVersion:2,focus:'both',cooldown:7,ln:100,lnMin:0,lnSplit:20,scope:'all',mods:['NM','DT'],
 rcCap:0,lnCap:0,onlineOnly:false,starMin:0,starMax:20,status:[0,1,2,3,5,6,7],limit:0,ranked:false,repeat:false,countFree:true,
 practiceRate:1.1,practicePitch:false,follow:true,includeLight:false,skipSV:true,autoCopyNext:false,hotkeys:true,hot:{...defaultKeys},slow:false,threads:0,analysisMode:'basic',recordFailures:true,
 layouts:{},palette:cleanPalette(),patternRules:defaultPatterns(),multiKey:columns!==4,maxCps:defaultCps(columns),laneOrder:laneOrderFor(columns),showDuring:true,showResults:true,playStyle:'total',accWindow:'song',resultStyle:'summary',player:'',localKeys:true,liveOffsets:true,average:4}
}
export function normalizeKeys(saved={}){
 const keys={},used=new Set()
 for(const op of Object.keys(defaultKeys)){
   const k=String(saved[op]||'').toUpperCase()
   if(/^[A-Z0-9]$/.test(k)&&!used.has(k)){keys[op]=k;used.add(k)}
 }
 for(const [op,primary] of Object.entries(defaultKeys))if(!keys[op]){
    const k=[primary,...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0789'].find(x=>!used.has(x))
    keys[op]=k;used.add(k)
 }
 return keys
}
export function gradeCapacity(n=globalThis.navigator?.hardwareConcurrency){
 return Math.min(32,Math.max(1,Math.floor(Number(n)||1)))
}
export function gradeThreads(c,n){
 const max=gradeCapacity(n),manual=Number(c.threads)
 if(Number.isInteger(manual)&&manual>0)return Math.min(manual,max)
 return c.slow?Math.max(1,Math.floor(max/2)):max
}
export function validate(c){
 const bad=m=>{throw Error(m)}
 if(c.analysisMode!=null&&!['basic','skills','full'].includes(c.analysisMode))bad('请选择计算内容。')
 if(!['song','seconds','keys'].includes(c.accWindow||'song'))bad('请选择分轨 ACC 统计范围。')
 if(!['total','lanes','accuracy'].includes(c.playStyle||'total')||!['summary','compare','judges','fingerKps','fingerAcc','all'].includes(c.resultStyle||'summary'))bad('请选择叠加层样式。')
 const threads=Number(c.threads??0)
 if(!Number.isInteger(threads)||threads<0||threads>32)bad('请选择有效的并行数量。')
 if(!c.mods.length||!c.status.length&&!c.ranked)bad('请至少选择一种速度和一种谱面状态。')
 if(!['both','rc','ln'].includes(c.focus||'both'))bad('请选择训练类型。')
 normalizeStages(c)
 for(const [key,ln] of [['rcCap',false],['lnCap',true]]){
   c[key]??=0
   if(c[key]!==0&&!gradeScale(c.columns,ln).steps.includes(c[key]))bad('请选择有效的难度上限。')
 }
 for(const k of kinds)if(k!=='LN'&&c.shifts?.[k]!=null&&(!Number.isInteger(c.shifts[k])||Math.abs(c.shifts[k])>20))bad(k+' 调整档数应为 -20 至 20 的整数。')
 c.onlineOnly??=false
 if(typeof c.onlineOnly!=='boolean')bad('请检查谱面 ID 筛选。')
 if(typeof c.multiKey!=='boolean')bad('请检查多键数训练设置。')
 if(!validPatterns(c.patternRules,c.columns))bad('请检查细分键型和最低覆盖率。')
 if(!validCps(c.maxCps))bad('单键发光阈值可填 1 至 500 CPS，保留一位小数。')
 if(!Number.isInteger(c.staminaShare)||c.staminaShare<0||c.staminaShare>100)bad('Stamina 占比应为 0 至 100 的整数。')
 if(!Number.isInteger(c.lnShare)||c.lnShare<0||c.lnShare>100)bad('LN 抽取比例应在 0% 至 100% 之间。')
 if(!c.stages.some(t=>t.on))bad('请启用至少一个训练阶段。')
 validateGroups(c.lnGroups,c)
 if(lnPercent(c)<100&&!rcKinds.some(k=>c.weights[k]>0))bad('请给至少一种 RC 键型设置权重。')
 if(c.lowAcc>=c.highAcc||c.lnMin>c.ln||c.starMin>c.starMax)bad('请检查准确率、星级和LN 占比的上下限。')
 if(!Number.isFinite(c.practiceRate)||c.practiceRate<.5||c.practiceRate>2||c.practiceRate===1||Math.abs(c.practiceRate*1000-Math.round(c.practiceRate*1000))>1e-6)bad('快捷倍速请选 0.50–2.00 之间的非原速。')
 if(c.hotkeys){
    const keys=Object.values(c.hot).map(x=>String(x).toUpperCase())
    if(new Set(keys).size!==keys.length||keys.some(x=>!/^[A-Z0-9]$/.test(x)))bad('快捷键请使用不重复的字母或数字。')
    for(const k in c.hot)c.hot[k]=c.hot[k].toUpperCase()
 }
 for(const t of c.stages){
   if(typeof t.on!=='boolean'||!['局','键','分钟'].includes(t.unit)||!Number.isSafeInteger(t.amount)||t.amount<1||t.amount>5000000||!Number.isSafeInteger(t.keyGoal)||t.keyGoal<0||t.keyGoal>5000000)bad(t.name+'的目标有误。')
   if(![t.short,t.long].every(Number.isInteger)||t.short<0||t.long<1||t.long>7200||t.long<t.short)bad(t.name+'的单曲时长有误。')
   for(const [lo,hi,steps,tag] of [[t.low,t.high,gradeScale(c.columns).steps,'RC'],[t.lnLow,t.lnHigh,gradeScale(c.columns,true).steps,'LN']]){
     if(lo!==0&&!steps.includes(lo)||hi!==0&&!steps.includes(hi)||lo&&hi&&lo>hi)bad(t.name+'的 '+tag+' 难度范围有误。')
   }
 }
 c.player=c.player.trim()
}
export const fresh=(date=day())=>({date,plays:[],skip:[],done:[],queue:[],current:'',free:false,paused:false,active:false,serial:0})
export function playedFamilies(s){return new Set([...(s.carried?.seen||[]),...s.plays.map(r=>r.family)])}
export function progress(s,c){
 c=dailyPlan(s,c)
 const {counts,keys,extraDone}=workload(s,c)
 const phase=c.stages.findIndex((t,i)=>t.on&&!s.done.includes(stageId(t,i))&&counts[i]<t.amount)
 const extraGoal=Number.isSafeInteger(s.extraGoal)&&s.extraGoal>0?s.extraGoal:0
 const extraIndex=c.stages.findLastIndex((t,i)=>t.on&&!s.done.includes(stageId(t,i)))
 const extra=phase<0&&extraDone<extraGoal&&extraIndex>=0
 return {phase:phase>=0?phase:extra?extraIndex:c.stages.length,finished:phase<0&&!extra,counts,keys,extra,extraIndex,extraGoal,extraDone}
}
export function extendSession(s,c){
 const p=progress(s,c)
 if(!p.finished||p.extraIndex<0||!s.plays.some(r=>r.complete))return false
 s.extraGoal=p.extraDone+3
 s.active=true;s.free=false;s.paused=false;s.current='';s.serial++
 return true
}
function allowedGrade(a,c){
 if(c.onlineOnly&&!(a.bid>0))return false
 const ln=a.tag==='LN',cap=ln?c.lnCap:c.rcCap,value=ln?a.lnGrade:a.grade
 return !cap||Number.isFinite(value)&&value!==0&&value<=cap
}
export function boundedStage(t,c){
 if(!t||!c.rcCap&&!c.lnCap)return t
 let copy=t
 for(const [cap,low,high] of [[c.rcCap,'low','high'],[c.lnCap,'lnLow','lnHigh']]){
   if(!cap||t[high]&&t[high]<=cap)continue
   if(copy===t)copy={...t}
   copy[high]=cap
   if(t[low]&&t[low]>cap){
     const steps=gradeScale(c.columns,low==='lnLow').steps
     const width=t[high]?steps.indexOf(t[high])-steps.indexOf(t[low]):0
     copy[low]=steps[Math.max(0,steps.indexOf(cap)-Math.max(0,width))]
   }
 }
 return copy
}
function adjustment(c,k){
 const n=Number(c.shifts?.[k])
 return rcKinds.includes(k)&&Number.isInteger(n)?clamp(n,-20,20):0
}
export function kindStage(t,c,k){
 if(!t)return t
 const d=adjustment(c,k)
 if(!d)return boundedStage(t,c)
 const columns=c.columns??t.columns??4
 const {steps}=gradeScale(columns)
 const lo=steps.indexOf(t.low),hi=steps.indexOf(t.high)
 const first=lo>=0?lo:hi,last=hi>=0?hi:lo
 if(first<0)return boundedStage({...t,columns,bias:(t.bias||0)+d},c)
 const offset=clamp(d,-first,steps.length-1-last)
 return boundedStage({...t,columns,low:lo<0?0:steps[lo+offset],high:hi<0?0:steps[hi+offset]},c)
}
export function pickRange(t,c,a){
 if(!a)return planRange(t,c)
 if(a.tag==='LN')return stageLabel(boundedStage(groupStage(t,lnBand(a.ln,c)),c),'ln')
 return stageLabel(kindStage(t,c,a.tag),'rc')
}
function checkStage(t,c){
 const bands=new Map()
 return (a,k)=>fits(a,t,c,k,bands)
}
function withinGrade(grade,t){
 return (!t.low||grade>=t.low)&&(!t.high||grade<=t.high)
}
export function fits(a,t,c={},quota,bands){
 if(quota&&!hasKind(a,quota))return false
 if(!t||!allowedGrade(a,c))return false
 if((a.columns??4)!==(c.columns??t.columns??4))return false
 if(a.sec<t.short||a.sec>t.long)return false
 if(a.tag==='LN'){
   if((a.columns??4)!==4&&!a.lnGrade)return false
   const b=lnBand(a.ln,c)
   if(c.lnGroups&&a.ln!=null&&!b?.weight)return false
   t=boundedStage(groupStage(t,b),c)
   if(!(c.columns&&c.columns!==4||focusFor(c)==='ln'||t.lnLow||t.lnHigh))return withinGrade(a.grade,t)
   if(!t.lnLow&&!t.lnHigh)return true
   return !!a.lnGrade&&(!t.lnLow||a.lnGrade>=t.lnLow)&&(!t.lnHigh||a.lnGrade<=t.lnHigh)
 }
 if(!staminaAllowed(a,c))return false
 let band=bands?.get(a.tag)
 if(!band){band=kindStage(t,c,a.tag);bands?.set(a.tag,band)}
 return withinGrade(a.grade,band)
}
function goalPerSong(t,keys,completed){
 if(t.unit!=='局'||!(t.keyGoal>0))return 0
 return Math.max(1,(t.keyGoal-keys)/Math.max(1,t.amount-completed))
}
function lengthCost(a,aim){
 return aim?Math.min(6,Math.abs(a.count-aim)/650):0
}
export function remaining(s,c,pool){
 c=dailyPlan(s,c)
 const {phase,counts,keys,finished,extra,extraGoal,extraDone,extraIndex}=progress(s,c)
 const r={phase,finished,label:finished?'已完成':stageName(c.stages[phase],phase),remaining:0,approxTotal:false,left:0,approx:false,stageKeys:keys}
 if(extra)return {...r,label:'加练',extra,extraGoal,extraDone,left:extraGoal-extraDone,remaining:extraGoal-extraDone}
 if(finished&&extraIndex>=0){
   r.songs=s.plays.filter(a=>a.complete).length
   r.totalKeys=s.plays.reduce((n,x)=>n+(x.keys||0),0)
   r.celebrate=r.songs>0
 }
 for(let i=phase;i<c.stages.length;i++){
    const t=c.stages[i]
    if(!t.on||s.done.includes(stageId(t,i))||counts[i]>=t.amount)continue
    const estimate=t.unit!=='局'
    const matches=checkStage(t,c)
    const divisor=estimate?med(pool.filter(a=>matches(a)).map(a=>t.unit==='分钟'?a.sec/60:a.count)):1
    const left=divisor?Math.ceil((t.amount-counts[i])/divisor):null
    if(i===phase){r.left=left;r.approx=estimate}
    r.remaining=r.remaining==null||left==null?null:r.remaining+left
    r.approxTotal||=estimate
 }
 return r
}
export function belowMinimum(a,c,v){
 if(c.includeLight)return false
 const n=a.count??v?.count
 if(Number.isFinite(n)&&n>=0&&n<100)return true
 if(!v||(a.columns??4)!==4||v.lnRank>=5||v.lnGrade>=23)return false
 return v.grade<-15||/^<\s*Intro\b/i.test(v.mark||v.label||'')
}
export function included(a,c,chosen){
 return (a.columns??4)===(c.columns??4)&&(a.status===4?c.ranked:c.status.includes(a.status))&&(c.scope==='all'||(c.scope==='only')===chosen.has(a.md))
}
const speedFlags={NM:0,DT:64,HT:256}
// Apply the same catalogue limits before opening a file and when building the training pool.
export function inRange(a,c,mode,grade){
 if(c.onlineOnly&&!(a.bid>0))return false
 const sr=a.stars?.[speedFlags[mode]]??(a.mode===mode?a.sr:null)
 if(sr==null?c.starMin>0||c.starMax<20:sr<c.starMin||sr>c.starMax)return false
 const ratio=grade?.ln??a.ln??(Number.isFinite(a.holds)&&a.count>0?a.holds/a.count:null)
 return ratio==null||ratio*100+.0001>=c.lnMin&&ratio*100-.0001<=c.ln
}
export function entry(a,v,c){
 const tag=mainKind(v,v.ln>=c.lnSplit/100||lnBand(v.ln,c))
 const sr=a.stars?.[speedFlags[v.mode]]??null
 return {...a,...v,columns:a.columns??4,id:a.md+':'+v.mode,sr,tag,pattern:focusPattern(v,c.patternRules),grade:v.grade??minor(v.mark,v.rank),lnGrade:v.lnGrade??minor(v.lnMark,v.lnRank)}
}
function staminaAllowed(a,c){
 return rcKinds.includes(a.tag)&&(hasStamina(a)?c.staminaShare!==0:c.staminaShare!==100)
}
function wanted(a,c){
 return (a.tag==='LN'||staminaAllowed(a,c))&&trackWeight(c,a.tag)>0
}
export function enabled(a,c){
 if(belowMinimum(a,c,a)||!allowedGrade(a,c)||!acceptsPattern(a,c.patternRules))return false
 if(a.tag==='LN'&&!lnBand(a.ln,c)?.weight)return false
 return wanted(a,c)&&inRange(a,c,a.mode,a)
}
export function reference(pool,history,columns=pool[0]?.columns??4){
 const own={}
 for(const r of history){
   if(!r.complete||r.free||!(r.acc>75)||(r.columns??columns)!==columns)continue
   const value=r.tag==='LN'&&(columns!==4||r.lnGrade)?r.lnGrade:r.grade
   if(!Number.isFinite(value)||!value)continue
   const adjusted=value+clamp((r.acc-95)*.65,-5,4)
   const primary=paidKind(r)
   if(kinds.includes(primary))(own[primary]??=[]).push(adjusted)
 }
 const base=Object.fromEntries(Object.entries(own).map(([k,v])=>[k,Math.round(med(v.slice(-20)))]))
 if(columns!==4){
   const fallback=ln=>{
     const field=ln?'lnGrade':'grade'
     const rows=pool.filter(a=>a.columns===columns&&(a.tag==='LN')===ln&&a[field]>0)
     const nm=rows.filter(a=>a.mode==='NM')
     const dist=(nm.length?nm:rows).map(a=>a[field]).sort((a,b)=>a-b)
     return dist[Math.round(.38*(dist.length-1))]??gradeScale(columns,ln).steps[0]
   }
   const seen=kinds.filter(k=>k!=='LN'&&base[k]!=null).map(k=>base[k])
   const rc=seen.length?Math.round(med(seen)):fallback(false)
   return Object.fromEntries(kinds.map(k=>[k,base[k]??(k==='LN'?fallback(true):rc)]))
 }
 const nm=pool.filter(a=>a.mode==='NM')
 const dist=(nm.length?nm:pool).map(a=>a.grade).sort((x,y)=>x-y)
 const def=Object.keys(base).length?Math.round(med(Object.values(base))):dist[Math.round(.38*(dist.length-1))]??35
 return Object.fromEntries(kinds.map(k=>[k,base[k]??def]))
}
export const rcSteps=Array.from({length:119},(_,i)=>i-16).filter(n=>n!==0&&n!==2)
export const lnSteps=Array.from({length:63},(_,i)=>25+i)
export const lnLabel=n=>'LN '+Math.floor((n+2)/5)+['--','-','','+','++'][(n+2)%5]
export function gradeScale(columns=4,ln=false){
 return columns===4?{steps:ln?lnSteps:rcSteps,label:ln?lnLabel:mark,stars:false}:scaleFor(columns,ln)
}
function gradeDelta(value,columns,ln){
 const sign=value>0?'+':''
 return gradeScale(columns,ln).stars?sign+(value/5).toFixed(1)+' ★':sign+value+' 小段'
}
export function adjustStage(t,d,focus='both'){
 const ln=focus==='ln'||focus==='both'&&!t.low&&!t.high&&!!(t.lnLow||t.lnHigh)
 const steps=gradeScale(t.columns,ln).steps,keys=ln?['lnLow','lnHigh']:['low','high']
 const shifted={...t},fixed=keys.filter(k=>t[k])
 if(!fixed.length){
   const delta=(t.bias||0)+d
   if(Math.abs(delta)>steps.length-1)return null
   shifted.bias=delta
 }
 for(const k of fixed){
   const i=steps.indexOf(t[k])
   if(i<0||steps[i+d]==null)return null
   shifted[k]=steps[i+d]
 }
 return shifted
}
export function stageLabel(t,focus='both'){
 if(!t)return ''
 const ln=focus==='ln'||focus==='both'&&!t.low&&!t.high&&!!(t.lnLow||t.lnHigh)
 const label=gradeScale(t.columns,ln).label,a=ln?t.lnLow:t.low,b=ln?t.lnHigh:t.high
 if(!a&&!b)return '自适应'+(t.bias?' '+gradeDelta(t.bias,t.columns,ln):'')
 return a===b?label(a):[a?label(a):'不限',b?label(b):'不限'].join(' 至 ')
}
export {lnPercent,enabledFocus}
export function targetInPlan(c,tag,n){
 if(!enabledFocus(c,tag))return false
 if(!n)return true
 const cap=tag==='LN'?c.lnCap:c.rcCap
 if(cap&&n>cap)return false
 return c.stages.some(t=>{
   if(!t.on)return false
   if(tag!=='LN')return withinGrade(n,kindStage(t,c,tag))
   return (c.lnGroups||lnBands).some(b=>{
     if(!b.weight)return false
     const {lnLow,lnHigh}=boundedStage(groupStage(t,b),c)
     return (!lnLow||n>=lnLow)&&(!lnHigh||n<=lnHigh)
   })
 })
}
export const focusFor=c=>lnPercent(c)===100?'ln':lnPercent(c)===0?'rc':'both'
export function planRange(t,c){
 if(!t)return ''
 t=boundedStage(t,c)
 const focus=focusFor(c)
 if(focus==='ln')return stageLabel(t,'ln')
 const rc=stageLabel(t,'rc')
 return focus==='both'&&(t.lnLow||t.lnHigh)?'RC '+rc+'　'+stageLabel(t,'ln').replace(' 至 LN ',' 至 '):rc
}
function trackWeight(c,k){
 const share=lnPercent(c)
 if(k==='LN')return share
 if(share===100)return 0
 const total=rcKinds.reduce((n,v)=>n+(c.weights[v]||0),0)
 return total?(c.weights[k]||0)*(100-share)/total:0
}
export function splitCounts(s,c){
 const active=new Set(c.stages.filter(t=>t.on).map(t=>t.id))
 let {rc=0,ln=0,stamina=0}=s.carried?.split||{}
 for(const r of s.plays){
   if(!active.has(r.stage)||!r.complete||r.free&&!c.countFree)continue
   if(r.tag==='LN')ln++
   else if(rcKinds.includes(r.tag)||r.tag==='Stamina'){
     rc++
     if(hasStamina(r))stamina++
   }
 }
 return {rc,ln,stamina}
}
function selectGroup(rest,s,c){
 const share=lnPercent(c),{rc,ln,stamina}=splitCounts(s,c)
 const wantLN=share===100||share>0&&Math.round((rc+ln+1)*share/100)>ln
 const group=rest.filter(a=>(a.tag==='LN')===wantLN)
 if(group.length)rest=group
 if(rest[0].tag==='LN'||c.staminaShare===0||c.staminaShare===100)return rest
 const aim=Math.round((rc+1)*(c.staminaShare??20)/100)>stamina
 const matched=rest.filter(a=>hasStamina(a)===aim)
 return matched.length?matched:rest
}
function rotateSongs(rest,s,played){
 if(rest.length<2)return rest
 const fresh=rest.filter(a=>!played.has(a.family))
 if(fresh.length){
   const ready=fresh.filter(a=>!(a.cool>0))
   if(ready.length)return ready
   const oldest=fresh.reduce((n,a)=>Math.min(n,a.cool),Infinity)
   return fresh.filter(a=>a.cool===oldest)
 }
 const times=new Map((s.carried?.seen||[]).map(k=>[k,[1,-1]]))
 s.plays.forEach((r,i)=>times.set(r.family,[(times.get(r.family)?.[0]||0)+1,i]))
 const least=rest.reduce((n,a)=>Math.min(n,times.get(a.family)?.[0]||0),Infinity)
 const options=rest.filter(a=>(times.get(a.family)?.[0]||0)===least)
 const oldest=options.reduce((n,a)=>Math.min(n,times.get(a.family)?.[1]??-1),Infinity)
 return options.filter(a=>(times.get(a.family)?.[1]??-1)===oldest)
}
function selectBand(rest,s,c,rand){
 const groups=new Map()
 for(const a of rest){
   const b=lnBand(a.ln,c)
   if(!b?.weight)continue
   if(!groups.has(b))groups.set(b,[])
   groups.get(b).push(a)
 }
 if(!groups.size)return rest
 const ids=new Set(c.stages.filter(t=>t.on).map(t=>t.id)),counts=new Map()
 let total=0
 for(const r of s.plays){
   if(r.tag!=='LN'||!r.complete||r.free&&!c.countFree||!ids.has(r.stage))continue
   const b=lnBand(r.ln,c)
   if(!groups.has(b))continue
   total++;counts.set(b,(counts.get(b)||0)+1)
 }
 const sum=[...groups.keys()].reduce((a,b)=>a+b.weight,0)
 let best=-Infinity,chosen
 for(const [b,list] of groups){
   const need=(total+1)*b.weight/sum-(counts.get(b)||0)+rand()*.0001
   if(need>best){chosen=list;best=need}
 }
 return chosen
}
function laneBasis(t,c,k){
 t=kindStage(t,c,k)
 const ln=k==='LN'&&(c.columns&&c.columns!==4||focusFor(c)==='ln'||t.lnLow||t.lnHigh)
 return {ln,steps:gradeScale(c.columns,ln).steps,lo:ln?t.lnLow:t.low,hi:ln?t.lnHigh:t.high}
}
function section(t,i,f,c,k){
 const {ln,steps,lo,hi}=laneBasis(t,c,k),first=steps.indexOf(lo),last=steps.indexOf(hi)
 const curve=curveOf(t,i),pos=curve==='fall'?1-f:curve==='steady'?.5:f
 if(first<0||last<0||last<=first)return {ln,lo,hi,range:null,pos}
 const range=steps.slice(first,last+1)
 const edge=Math.ceil(range.length/2)
 return {ln,lo,hi,range,pos,edge}
}
function goalPlan(s,c){
 c=dailyPlan(s,c)
 const track=s.coach?.track
 const intent=s.intent?.type==='weak'?null:s.intent
 const g=track?{gain:{...intent?.gain,[track]:(intent?.gain?.[track]||1)*2}}:intent
 if(!g?.gain)return c
 const weights={...c.weights}
 for(const k of Object.keys(weights))weights[k]*=g.gain[k]||1
 const share=lnPercent(c),ln=share*(g.gain.LN||1),rc=(100-share)*(rcKinds.includes(track)?1.5:1)
 return {...c,weights,lnShare:ln&&rc?Math.min(99,Math.max(1,Math.round(ln*100/(ln+rc)))):share}
}
export function goalMix(s,c){
 const active=goalPlan(s,c)
 return kinds.map(tag=>({tag,weight:trackWeight(active,tag),base:trackWeight(c,tag)})).filter(o=>o.base>0)
}
export function target(t,i,f,k,ref,s,c){
 const want=naturalTarget(t,i,f,k,ref,s,c)
 if(!s?.coach||curveOf(t,i)==='warm')return want
 const {lo,hi,steps}=laneBasis(t,c,k)
 return adjustmentFor(s,k,steps,want,lo,hi)
}
function naturalTarget(t,i,f,k,ref,s,c){
 const {ln,lo,hi,range,pos}=section(t,i,f,c,k)
 const shift=adjustment(c,k)
 const extra=(s?.intent?.type==='weak'?0:s?.intent?.bias?.[k]||0)*(curveOf(t,i)==='warm'?.3:1)
 if(range){
   const span=range.length-1
   const center=span*(.12+.76*pos)
   return range[clamp(Math.round(center+extra),0,span)]
 }
 const steps=gradeScale(c.columns,ln).steps,a=steps[0],b=steps.at(-1)
 const bias={warm:-10+5*f,rise:1+5*f,steady:0,fall:-1-5*f}[curveOf(t,i)]
 if(lo&&hi)return lo
 const center=clamp(Math.round(ref[k]??35),a,b)
 const idx=steps.findIndex(v=>v>=center)
 const move=Math.round(bias+extra+shift+(!(k==='LN'?t.lnLow||t.lnHigh:t.low||t.high)?t.bias||0:0))
 return clamp(steps[clamp(idx+move,0,steps.length-1)],lo||a,hi||b)
}
function firstBand(s,t,i,completed,pos){
 if(pos>=.2&&pos<=.8)return null
 const early=pos<.2
 const turn=t.unit==='局'?Math.floor(completed):s.plays.filter(r=>r.stage===stageId(t,i)).length
 const offset=Math.floor(random([s.date,stageId(t,i),early,'edge'].join('/'))()*10)
 return (turn+offset)%10===9?!early:early
}
function stagePool(rest,t,i,completed,s,c,k){
 const f=t.unit==='局'?(t.amount===1?.5:completed/(t.amount-1)):completed/t.amount
 const pos=clamp(f,0,1)
 const b=section(t,i,pos,c,k)
 if(!b.range)return {rest,pos}
 const low=completed===0&&['warm','rise'].includes(curveOf(t,i))?true:firstBand(s,t,i,completed,b.pos)
 if(low==null)return {rest,pos}
 const group=rest.filter(a=>{
   const n=b.ln?a.lnGrade:a.grade
   return low?n<=b.range[b.edge-1]:n>=b.range.at(-b.edge)
 })
 return {rest:group.length?group:rest,pos}
}
function pickGrade(rows,desired,range,ln,rand){
 const byGrade=new Map()
 for(const a of rows){
   const x=ln?a.lnGrade:a.grade
   if(!x)continue
   if(!byGrade.has(x))byGrade.set(x,[])
   byGrade.get(x).push(a)
 }
 if(!byGrade.size)return rows
 const levels=[...byGrade.keys()].sort((a,b)=>a-b)
 const sigma=range?clamp((range.length-1)*.21,.8,3):1.4
 const mass=levels.map(x=>-.5*((x-desired)/sigma)**2)
 const max=Math.max(...mass),p=mass.map(x=>Math.exp(x-max))
 let pick=rand()*p.reduce((a,b)=>a+b,0)
 for(let j=0;j<levels.length;j++){
   pick-=p[j]
   if(pick<0)return byGrade.get(levels[j])
 }
 return byGrade.get(levels.at(-1))
}
export function nearestStage(s,c,pool,i){
 const t=c.stages[i]
 if(!t||s.free)return
 const used=new Set(s.skip),matches=checkStage(t,c)
 if(!c.repeat)for(const id of playedFamilies(s))used.add(id)
 const choices=new Map()
 for(const a of pool){
   if(!allowedGrade(a,c)||!wanted(a,c)||a.sec<t.short||a.sec>t.long||used.has(a.family))continue
   if(matches(a))return
   const ln=a.tag==='LN',b=ln?lnBand(a.ln,c):null
   if(ln&&(!b?.weight||b.difficulty>=25))continue
   const value=ln?a.lnGrade:a.grade
   if(value)choices.set([a.tag,hasStamina(a),b?.difficulty,value].join('/'),a)
 }
 for(let dist=1;dist<Math.max(gradeScale(c.columns).steps.length,gradeScale(c.columns,true).steps.length)&&choices.size;dist++){
   for(const d of [-dist,dist])for(const focus of ['rc','ln']){
     const ln=focus==='ln'
     if(!(ln?t.lnLow||t.lnHigh:t.low||t.high))continue
     const stage=adjustStage(t,d,focus)
     if(!stage)continue
     const fitsHere=checkStage(stage,c)
     for(const a of choices.values()){
       if((a.tag==='LN')!==ln||!fitsHere(a))continue
       const label=(ln?'':'RC ')+stageLabel(stage,focus)
       return {stage,phase:i,amount:d,label,message:'已切换到 '+label}
     }
   }
 }
}
export function tune(c,i,delta,focus=focusFor(c)){
 const previous=c.stages[i]
 if(!previous||!delta)return null
 const direction=Math.sign(delta)
 let stage=previous,amount=0
 for(let j=0;j<Math.min(10,Math.abs(delta));j++){
   let next=adjustStage(stage,direction,focus)
   if(focus==='both'&&lnPercent(c)>0&&(stage.lnLow||stage.lnHigh)&&(stage.low||stage.high)){
     next=adjustStage(next||stage,direction,'ln')||next
   }
   if(!next)break
   if(direction>0){
     if(c.rcCap&&next.high>c.rcCap&&next.high!==stage.high){next.low=stage.low;next.high=stage.high}
     if(c.lnCap&&next.lnHigh>c.lnCap&&next.lnHigh!==stage.lnHigh){next.lnLow=stage.lnLow;next.lnHigh=stage.lnHigh}
     if(['low','high','lnLow','lnHigh','bias'].every(k=>next[k]===stage[k]))break
   }
   stage=next;amount+=direction
 }
 if(!amount)return null
 c.stages[i]=stage
 return {phase:i,stage,amount,message:stageName(stage,i)+(amount>0?'升':'降')+Math.abs(amount)+' 档　'+(focus==='both'?planRange(stage,c):stageLabel(boundedStage(stage,c),focus))}
}
export function change(r,c){
 if(!c.auto||r.free)return 0
 if(!r.complete||r.misspct>c.miss)return -c.step
 if(!Number.isFinite(r.acc)||r.acc<0||r.acc>100)return 0
 if(r.acc<c.lowAcc)return -c.step
 return r.acc>=c.highAcc?c.step:0
}
function random(seed){
 let a=0x811c9dc5
 for(const x of seed)a=Math.imul(a^x.charCodeAt(0),16777619)
 return ()=>{a=(Math.imul(a,1664525)+1013904223)>>>0;return a/4294967296}
}

export function choose(s,c,pool,ref,keep=true,force){
 c=goalPlan(s,c)
 const {phase:i,counts,keys,finished,extra,extraDone}=progress(s,c)
 if(s.free||finished)return {}
 const t=extra?{...c.stages[i],amount:3,unit:'局',curve:'steady',keyGoal:0}:c.stages[i],played=playedFamilies(s),skip=new Set(s.skip)
 const matches=checkStage(t,c)
 const possible=pool.filter(a=>matches(a,force)&&wanted(a,c))
 if(!possible.length){
   if(!pool.length)return {why:'收录条件下没有可练谱面',recovery:'range'}
   if(!pool.some(a=>!(a.sec<t.short||a.sec>t.long)))return {why:'没有符合阶段时长的谱面'}
   return {why:c.staminaShare===100&&lnPercent(c)===0?'当前范围没有 Stamina 谱':'当前阶段没有匹配的谱面'}
 }
 let rest=possible.filter(a=>!skip.has(a.family)&&(c.repeat||!played.has(a.family)))
 if(!rest.length){
   const canReset=possible.some(a=>skip.has(a.family)&&(c.repeat||!played.has(a.family)))
   return canReset?{why:'剩余曲目都已跳过',recovery:'clear'}:{why:'本阶段曲目都已打过'}
 }
 for(const id of [...s.queue,...(keep?[s.current]:[])]){
   const found=rest.find(a=>a.id===id)
   if(found)return {next:found,quota:found.tag}
 }
 const id=stageId(t,i),warm=curveOf(t,i)==='warm'
 const exercise=s.coach?.drill
 if(!warm&&exercise?.stage==='retest'){
   const a=rest.find(x=>matchesRetest(x,exercise)&&!(x.cool>0))
   if(a)return {next:a,quota:a.tag}
 }
 if(!warm&&exercise?.stage==='similar')rest=drillPriority(s,rest)
 rest=selectGroup(rest,s,c)
 const isLn=rest[0].tag==='LN'
 const rows=s.plays.filter(r=>r.stage===id&&(!r.free||c.countFree)&&paidKind(r)&&(r.tag==='LN')===isLn)
 const rand=random([s.date,id,s.plays.length,s.serial].join('/'))
 rest=rotateSongs(rest,s,played)
 if(rest[0]?.tag==='LN')rest=selectBand(rest,s,c,rand)
 if(warm){
   const nm=rest.filter(a=>a.mode==='NM')
   if(nm.length)rest=nm
 }
 if(c.follow)rest=preferLastSpeed(rest)
 const scoped=rest[0]?.tag==='LN'?groupStage(t,lnBand(rest[0].ln,c)):t
 const aim=goalPerSong(t,keys[i],counts[i])
 const types=(isLn?['LN']:rcKinds).filter(k=>rest.some(a=>a.tag===k))
 const total=types.reduce((n,k)=>n+trackWeight(c,k),0)
 const budget=rows.reduce((n,r)=>n+(r.keys||0),aim||2400)
 let tag,best=-Infinity
 for(const k of types){
   const paid=rows.reduce((n,r)=>paidKind(r)===k?n+(r.keys||0):n,0)
   const value=budget*trackWeight(c,k)/total-paid-(rows.length&&paidKind(rows.at(-1))===k?650:0)+rand()
   if(value>best){best=value;tag=k}
 }
 if(!tag)return {why:'当前训练类型没有可用的键型。'}
 const byTag=rest.filter(a=>matches(a,tag))
 const batch=stagePool(byTag,scoped,i,extra?extraDone%3:counts[i],s,c,tag)
 const drill=!warm&&s.coach?.drill?.stage==='similar'&&s.coach.drill.tag===tag?s.coach.drill:null
 if(drill||!warm&&s.coach?.track===tag&&s.coach.desired)batch.rest=byTag
 const want=target(scoped,i,batch.pos,tag,ref,s,c)
 const {ln,range}=section(scoped,i,batch.pos,c,tag)
 const byType=batch.rest
 let options=byType
 const purpose=s.intent?.type
 if(purpose==='discover'){
   const novel=byType.filter(a=>!a.seen&&!a.attempts&&!played.has(a.family))
   if(novel.length)options=novel
 }
 let candidates=pickGrade(options,want,range,ln,rand)
 const rules=c.patternRules
 if(rules?.prefer?.length){
   const matches=candidates.filter(a=>preferred(a,rules))
   if(matches.length&&matches.length<candidates.length&&rand()<(rules.priority??50)/100)candidates=matches
 }
 let next;best=Infinity
 for(const a of candidates){
   const distance=Math.abs((ln?a.lnGrade:a.grade)-want)
   const value=distance+lengthCost(a,aim)+similarityCost(a,drill)+(a.mode==='NM'?0:warm?2.25:.25)+(a.cool||0)
     +(played.has(a.family)?10:0)+(a.bid>0?0:.1)+.2*(1-(a.share||0))+rand()*1.6
     +(purpose==='stamina'?-Math.min(4,a.sec/72):purpose==='relax'?Math.min(4,a.sec/48):0)
     +(c.follow&&a.attempts?Math.min(1.5,a.attempts*.18):0)
   if(value<best){best=value;next=a}
 }
 return {next,quota:tag}
}
export function same(a,b){
 if(a.md!==b.md||a.score!==b.score||a.flags!==b.flags||a.hits?.join('/')!==b.hits?.join('/'))return false
 const left=a.replayStamp??(a.recovered?a.at:null),right=b.replayStamp??(b.recovered?b.at:null)
 return left!=null&&right!=null?left===right:Math.abs(a.at-b.at)<14000
}
export function add(s,r,c){
 if(c&&(r.columns??4)!==(c.columns??4)||s.plays.some(x=>same(x,r)))return false
 const i=c?stageIndex(c,r.stage):-1,t=c?.stages[i]
 if(t)r.stageName||=stageName(t,i)
 if(c?.auto&&!r.free&&!r.extra&&r.step&&t?.on){
   const focus=focusFor(c)==='both'?(r.tag==='LN'&&(t.lnLow||t.lnHigh)?'ln':'rc'):focusFor(c)
   const moved=tune(c,i,r.step,focus)
   r.step=moved?.amount||0
   r.level=moved?.message||'已到难度边界'
 }
 s.plays.push(r)
 if(!r.free){
   s.queue=s.queue.filter(id=>!id.startsWith(r.md+':'))
   s.current=''
 }
 return true
}
// Keep the overlay quota fixed. A rare preference may replace a comparable spare slot.
function takeForOverlay(rows,limit,ln,c){
 if(!c.patternRules?.prefer?.length||rows.length<=limit)return rows.slice(0,limit)
 const selected=rows.slice(0,limit),slots=new Map()
 const bucket=a=>ln?a.lnGrade+':'+lnBand(a.ln,c)?.min:a.grade
 for(let i=0;i<selected.length;i++){
   const a=selected[i],key=bucket(a)
   if(preferred(a,c.patternRules))slots.set(key,-1)
   else if(slots.get(key)!==-1)slots.set(key,i)
 }
 for(let i=limit;i<rows.length;i++){
   const a=rows[i]
   if(!preferred(a,c.patternRules))continue
   const key=bucket(a),slot=slots.get(key)
   if(slot>=0&&!(a.cool>0&&!(selected[slot].cool>0))){
     selected[slot]=a
     slots.set(key,-1)
   }
 }
 return selected
}
export function shortPlan(s,c,pool,ref,last){
 const base=c
 c=goalPlan(s,c)
 const take=new Map(),used=playedFamilies(s),skip=new Set(s.skip),{counts,keys,extra,phase}=progress(s,c)
 const append=a=>{if(a&&!take.has(a.id))take.set(a.id,[a.md,a.mode,a.title.slice(0,110),a.diff.slice(0,105),a.bid,a.tag,a.mark,a.grade,a.lnMark,a.lnGrade,a.sec,a.count,a.family,a.cool||0,a.status,a.artist?.slice(0,64)||'',a.sr??null,a.attempts||0,a.ln,a.pattern,!!a.seen,hasStamina(a),a.sid||0,a.lastSpeed||null])}
 for(const id of [s.current,...s.queue.slice(0,60)])append(pool.find(a=>a.id===id&&wanted(a,c)&&c.stages.some(t=>t.on&&fits(a,t,c))))
 for(let i=0;i<c.stages.length;i++)if(c.stages[i].on&&!s.done.includes(stageId(c.stages[i],i))&&(counts[i]<c.stages[i].amount||extra&&i===phase)){
   const t=c.stages[i],warm=curveOf(t,i)==='warm',matches=checkStage(t,c),match=pool.filter(a=>matches(a)&&wanted(a,c)&&!skip.has(a.family)&&(c.repeat||!used.has(a.family)))
   const aim=goalPerSong(t,keys[i],counts[i])
   const preferred=c.follow&&!warm?preferLastSpeed(match):match
   const tags=new Set(preferred.map(a=>a.tag))
   const weight=kinds.reduce((n,k)=>n+(tags.has(k)?trackWeight(c,k):0),0)||1
   for(const k of kinds){
     if(!tags.has(k)||!trackWeight(c,k))continue
     const quota=t.unit==='局'?clamp(Math.ceil(2*(t.amount-counts[i])*trackWeight(c,k)/weight)+4,14,96):14
     const want=target(t,i,.5,k,ref,s,c)
     const byLN=laneBasis(t,c,k).ln
     const cost=a=>(warm&&a.mode!=='NM'?3:0)+Math.abs((byLN?a.lnGrade:a.grade)-want)+lengthCost(a,aim)+(a.cool||0)
     const ranked=preferred.filter(a=>matches(a,k)).sort((a,b)=>+used.has(a.family)- +used.has(b.family)||(a.cool||0)-(b.cool||0)||cost(a)-cost(b))
     if(k==='LN'){
       for(const b of c.lnGroups)if(b.weight){
         const goal=target(groupStage(t,b),i,.5,k,ref,s,c)
         const options=ranked.filter(a=>lnBand(a.ln,c)===b).sort((a,z)=>Math.abs(a.lnGrade-goal)-Math.abs(z.lnGrade-goal))
         const limit=Math.min(Math.max(6,Math.ceil(quota*b.weight/100)),options.length)
         for(const a of takeForOverlay(options,limit,true,c))append(a)
       }
     }
     if(!warm){
       const {ln,range}=section(t,i,.5,c,k)
       if(range){
         const groups=new Map(),usedFamily=new Set()
         for(const a of ranked){
           const key=ln?a.lnGrade:a.grade
           if(usedFamily.has(a.family))continue
           usedFamily.add(a.family)
           if(!groups.has(key))groups.set(key,[])
           groups.get(key).push(a)
         }
         const ordered=[...groups.entries()].sort((a,b)=>a[0]-b[0]).map(v=>v[1]),spread=[]
         if(ordered.length>quota){
           for(let j=0;j<quota;j++)spread.push(ordered[Math.round(j*(ordered.length-1)/(quota-1))][0])
         }else{
           for(let j=0;j<quota&&spread.length<quota;j++){
             for(const group of ordered)if(group[j])spread.push(group[j])
           }
         }
         ranked.unshift(...spread)
       }
     }
     if(k!=='LN'&&c.staminaShare>0&&c.staminaShare<100){
       const byAttr=[new Map(),new Map()]
       for(const a of ranked){
         const bucket=byAttr[Number(hasStamina(a))]
         if(!bucket.has(a.family))bucket.set(a.family,a)
       }
       const targetN=clamp(Math.round(quota*c.staminaShare/100),1,quota-1)
       const longN=Math.min(byAttr[1].size,Math.max(targetN,quota-byAttr[0].size))
       const first=takeForOverlay([...byAttr[1].values()],longN,false,c)
       const families=new Set(first.map(a=>a.family))
       const ordinary=[...byAttr[0].values()].filter(a=>!families.has(a.family))
       const second=takeForOverlay(ordinary,quota-first.length,false,c)
       for(const a of [...first,...second])append(a)
       continue
     }
     const unique=new Map()
     for(const a of ranked){
       if(unique.has(a.family))continue
       unique.set(a.family,a)
       if(unique.size>=quota&&!c.patternRules?.prefer?.length)break
     }
     for(const a of takeForOverlay([...unique.values()],quota,byLN,c))append(a)
   }
 }
 const {player,hot,alternateLayouts,...cfg}=base
 cfg.layouts=visibleLayouts(c)
 const rows=s.plays.map(r=>({columns:r.columns??4,md:r.md,score:r.score,flags:r.flags,at:r.at,hits:r.hits,stage:r.stage,extra:r.extra,complete:r.complete,free:r.free,
    tag:r.tag,sustain:hasStamina(r),quota:paidKind(r),mode:r.mode,rate:r.rate,ln:r.ln,family:r.family,keys:r.keys,seconds:r.seconds,step:r.step}))
 const {resumeRestore,structure,...published}=s
 return {v:2,cfg,ref,state:{...published,plays:rows,queue:s.queue.slice(0,60)},songs:[...take.values()],last:last?resultCard(last):null}
}
export function restorePlan(v,history){
 if(v?.v!==2||!Array.isArray(v.songs)||!v.state||v.state.date!==day())return null
 const pool=v.songs.map(([md,mode,title,diff,bid,tag,mark,grade,lnMark,lnGrade,sec,count,family,cool,status,artist,sr,attempts,ln,pattern,seen,sustain=false,sid=0,lastSpeed=null])=>({
    columns:v.cfg.columns??4,md,mode,title,diff,bid,tag,mark,grade,lnMark,lnGrade,sec,count,family,cool,status,artist,sr,attempts,ln,pattern,seen,sustain,sid,lastSpeed,id:md+':'+mode}))
 const s=structuredClone(v.state),c=normalizeStages(structuredClone(v.cfg))
 if(history?.date===s.date&&(!v.owner||history.owner===v.owner))for(const r of history.rows||[])if(!r.watching&&(r.columns??4)===c.columns&&r.at>=(s.startedAt||0)&&!s.plays.some(x=>same(x,r)))add(s,{...r},c)
 if(c.follow&&s.plays.length){
   const latest=lastSpeeds(s.plays)
   for(const a of pool)if(latest.has(a.md))a.lastSpeed=latest.get(a.md).id
 }
 return {s,c,pool,ref:v.ref}
}
export function resultCard(r){
 const {md,score,at,hits,flags,rate,requestedMode,acc,reliable,estimated,n,mean,sd,source,lanes,title,level,dan,ett,previous,complete,kps,tag,pattern,byLane,seconds,keys,mode,mark,lnMark,diff,misspct,early,focus}=r
 return {columns:r.columns??4,sustain:hasStamina(r),md,score,at,hits,flags,rate,requestedMode,acc,reliable,estimated,n,mean,sd,source,lanes,title,level,dan,ett,previous,complete,kps,tag,pattern,byLane,seconds,keys,mode,mark,lnMark,diff,misspct,early,focus}
}
