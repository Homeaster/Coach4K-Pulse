export const kinds=['Speed','Tech','Stream','Jack','Stamina','LN']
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
   if(![b.min,b.max].every(x=>Number.isFinite(x)&&x>=0&&x<=100)||b.max<b.min||b.max===b.min&&b.max!==100)throw Error('请检查「'+b.label+'」的长条占比。')
   if(!Number.isInteger(b.weight)||b.weight<0||b.weight>100)throw Error('请检查「'+b.label+'」的抽取比例。')
   if(!Number.isInteger(b.difficulty)||Math.abs(b.difficulty)>20&&!lnSteps.includes(b.difficulty))throw Error('请选择「'+b.label+'」的难度。')
 }
 const order=[...groups].sort((a,b)=>a.min-b.min)
 for(let i=1;i<order.length;i++)if(order[i-1].max>order[i].min||order[i-1].min===order[i].min)
   throw Error('「'+order[i-1].label+'」与「'+order[i].label+'」的长条占比重叠。')
 const sum=groups.reduce((n,b)=>n+b.weight,0)
 if(sum!==100)throw Error('LN 抽取比例合计 '+sum+'%，请调至 100%。')
 if(c&&lnPercent(c)>0&&!groups.some(b=>{
   const min=Math.max(b.min,c.lnMin??0,Number.EPSILON)
   return b.weight&&min<=(c.ln??100)&&lnBand(min/100,{lnGroups:groups})===b
 }))throw Error('请在曲库收录范围内启用一个 LN 分组。')
}
export function lnDifficulty(b){
 const v=b.difficulty
 return v>=25?lnLabel(v):v?(v>0?'+':'')+v+' 小段':'跟随阶段'
}
export function groupStage(t,b){
 const d=b?.difficulty
 if(!d)return t
 if(d>=25)return {...t,lnLow:d,lnHigh:d}
 const shift=n=>n?clamp(n+d,25,87):0
 return {...t,lnLow:shift(t.lnLow),lnHigh:shift(t.lnHigh),bias:(t.bias||0)+d}
}
export const quickStyles=['Jack','Stream','Speed','Tech','Stamina','LN']
export const actionNames={copy:'复制谱面 ID',title:'复制歌名',skip:'换一首',back:'撤销换歌',harder:'升档',easier:'降档',free:'切换自由练习',block:'拉黑或恢复歌曲',focus:'切换 RC / LN',help:'快捷键提示',quit:'结束训练'}
export const defaultKeys={copy:'C',title:'T',skip:'N',back:'B',free:'F',block:'L',focus:'R',help:'H',quit:'X'}
export const focusNames={both:'RC 和 LN',rc:'只练 RC',ln:'只练 LN'}
const legacyNames=['热手','起步','冲极限','收尾']
export const curves={warm:'原速优先',rise:'逐步升档',steady:'保持平稳',fall:'逐步降档'}
export const stageId=(t,i)=>t?.id??i
export const stageIndex=(c,id)=>c.stages.findIndex((t,i)=>stageId(t,i)===id)
export const stageName=(t,i)=>t?.name||legacyNames[stageId(t,i)]||('阶段 '+(i+1))
export const playStageName=r=>r.stageName||legacyNames[r.stage]||'练习'
const curveOf=(t,i)=>t.curve||(t.warm||i===0?'warm':i===3?'fall':'rise')
export function savedPlan(saved){
 const c={...defaults(),...saved,lnShare:saved.lnShare,lnGroups:saved.lnGroups,hot:normalizeKeys(saved.hot)}
 normalizeStages(c)
 if(!saved.distributionVersion){
   const rc=kinds.filter(k=>k!=='LN')
   const preset=focusPlan()
   if(rc.every((k,i)=>c.weights[k]===[26,23,17,18,16][i]))c.weights={...c.weights,...preset.weights}
   if(rc.every((k,i)=>c.shifts[k]===[-1,1,-1,4,0][i]))c.shifts={...preset.shifts,LN:c.shifts.LN??0}
   if(c.lnGroups.length===lnBands.length&&c.lnGroups.every((b,i)=>
     b.weight===[25,25,25,15,10][i]&&['label','min','max','difficulty'].every(k=>b[k]===lnBands[i][k])))c.lnGroups=preset.lnGroups
   c.distributionVersion=1
 }
 return c
}
export function normalizeStages(c){
 if(!Array.isArray(c.stages)||!c.stages.length)throw Error('请保留一个训练阶段。')
 if(c.lnShare==null){
   const total=kinds.reduce((n,k)=>n+Number(c.weights?.[k]||0),0)
   c.lnShare=total?Math.round(100*(c.weights.LN||0)/total):20
 }
 c.lnGroups??=defaultGroups(c)
 delete c.lnWeights;delete c.lnShifts
 const seen=new Set()
 for(const [i,t] of c.stages.entries()){
   if(!t||typeof t!=='object')throw Error('训练阶段格式有误。')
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
export function judgementCount(chart,flags=0){
 if(!(flags&(1<<29)))return chart.count
 const holds=chart.holds??Math.round((chart.ln||0)*chart.count)
 return chart.count+holds
}
export function acc(hits,flags=0){
 const max=flags&(1<<29)?305:300
 return 100*hits.reduce((s,n,i)=>s+n*[0,50,100,200,300,max][i],0)/(max*Math.max(1,hits.reduce((a,b)=>a+b,0)))
}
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
export function focusPlan(id=defaultPreset){
 const p=presets.find(t=>t.id===id)||presets.find(t=>t.id===defaultPreset)
 const [low,high,lnLow,lnHigh]=p.warm
 const stages=[
   {id:0,name:'热手',on:true,curve:'warm',unit:'局',amount:3,low,high,lnLow,lnHigh,short:35,long:180,keyGoal:0},
   {id:2,name:p.id===4?'冲极限':'主练',on:true,curve:'rise',unit:'局',amount:57,low:p.rc[0],high:p.rc[1],lnLow:p.ln[0],lnHigh:p.ln[1],short:35,long:p.long,keyGoal:p.goal}
 ]
 return {stages,shifts:{Jack:0,Tech:0,Stream:0,Speed:0,Stamina:0,LN:0},
   weights:{Speed:20,Tech:20,Stream:20,Jack:20,Stamina:20},lnShare:20,lnGroups:defaultGroups(),
   lowAcc:92,highAcc:97,miss:2.5,step:1,auto:true}
}
export function defaults(){
 return {...focusPlan(),distributionVersion:1,focus:'both',cooldown:7,ln:100,lnMin:0,lnSplit:20,scope:'all',mods:['NM','DT'],
 starMin:0,starMax:20,status:[0,1,2,3,5,6,7],limit:0,ranked:false,repeat:false,countFree:true,
 follow:true,hotkeys:true,hot:{...defaultKeys},slow:false,threads:0,recordFailures:true,
 layouts:{},showDuring:true,showResults:true,playStyle:'total',accWindow:'song',resultStyle:'summary',player:'',localKeys:true,liveOffsets:true,average:4}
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
 if(!['song','seconds','keys'].includes(c.accWindow||'song'))bad('请选择分轨 ACC 统计范围。')
 if(!['total','lanes','accuracy'].includes(c.playStyle||'total')||!['summary','compare','judges','fingerKps','fingerAcc','all'].includes(c.resultStyle||'summary'))bad('请选择叠加层样式。')
 const threads=Number(c.threads??0)
 if(!Number.isInteger(threads)||threads<0||threads>32)bad('请选择有效的并行数量。')
 if(!c.mods.length||!c.status.length&&!c.ranked)bad('请至少选择一种速度和一种谱面状态。')
 if(!['both','rc','ln'].includes(c.focus||'both'))bad('请选择训练类型。')
 normalizeStages(c)
 if(!Number.isInteger(c.lnShare)||c.lnShare<0||c.lnShare>100)bad('LN 抽取比例应在 0% 至 100% 之间。')
 if(!c.stages.some(t=>t.on))bad('请启用至少一个训练阶段。')
 validateGroups(c.lnGroups,c)
 if(lnPercent(c)<100&&!kinds.some(k=>k!=='LN'&&c.weights[k]>0))bad('请给至少一种 RC 键型设置权重。')
 if(c.lowAcc>=c.highAcc||c.lnMin>c.ln||c.starMin>c.starMax)bad('请检查准确率、星级和长条占比的上下限。')
 if(c.hotkeys){
    const keys=Object.values(c.hot).map(x=>String(x).toUpperCase())
    if(new Set(keys).size!==keys.length||keys.some(x=>!/^[A-Z0-9]$/.test(x)))bad('快捷键请使用不重复的字母或数字。')
    for(const k in c.hot)c.hot[k]=c.hot[k].toUpperCase()
 }
 for(const t of c.stages){
   if(typeof t.on!=='boolean'||!['局','键','分钟'].includes(t.unit)||!Number.isSafeInteger(t.amount)||t.amount<1||t.amount>5000000||!Number.isSafeInteger(t.keyGoal)||t.keyGoal<0||t.keyGoal>5000000)bad(t.name+'的目标有误。')
   if(![t.short,t.long].every(Number.isInteger)||t.short<0||t.long<1||t.long>7200||t.long<t.short)bad(t.name+'的单曲时长有误。')
   for(const [lo,hi,steps,tag] of [[t.low,t.high,rcSteps,'RC'],[t.lnLow,t.lnHigh,lnSteps,'LN']]){
     if(lo!==0&&!steps.includes(lo)||hi!==0&&!steps.includes(hi)||lo&&hi&&lo>hi)bad(t.name+'的 '+tag+' 段位范围有误。')
   }
 }
 c.player=c.player.trim()
}
export const fresh=(date=day())=>({date,plays:[],skip:[],done:[],queue:[],current:'',free:false,paused:false,active:false,serial:0})
export function progress(s,c){
 const index=new Map(c.stages.map((t,i)=>[stageId(t,i),i])),counts=c.stages.map(()=>0),keys=counts.slice()
 for(const r of s.plays){
   const i=index.get(r.stage)
   if(i==null||r.free&&!c.countFree)continue
   const t=c.stages[i]
   keys[i]+=r.keys||0
   counts[i]+=t.unit==='局'?Number(!!r.complete):t.unit==='分钟'?r.seconds||0:r.keys||0
 }
 for(const [i,t] of c.stages.entries())if(t.unit==='分钟')counts[i]/=60
 const phase=c.stages.findIndex((t,i)=>t.on&&!s.done.includes(stageId(t,i))&&counts[i]<t.amount)
 return {phase:phase<0?c.stages.length:phase,finished:phase<0,counts,keys}
}
export function fits(a,t,c={}){
 if(!t)return false
 if(a.sec<t.short||a.sec>t.long)return false
 if(a.tag==='LN'){
   const b=lnBand(a.ln,c)
   if(c.lnGroups&&a.ln!=null&&!b?.weight)return false
   t=groupStage(t,b)
 }
 if(a.tag==='LN'&&(focusFor(c)==='ln'||t.lnLow||t.lnHigh)){
   if(!t.lnLow&&!t.lnHigh)return true
   return !!a.lnGrade&&a.lnGrade>=(t.lnLow||25)&&a.lnGrade<=(t.lnHigh||87)
 }
 return (!t.low||a.grade>=t.low)&&(!t.high||a.grade<=t.high)
}
function goalPerSong(t,keys,completed){
 if(t.unit!=='局'||!(t.keyGoal>0))return 0
 return Math.max(1,(t.keyGoal-keys)/Math.max(1,t.amount-completed))
}
function lengthCost(a,aim){
 return aim?Math.min(6,Math.abs(a.count-aim)/650):0
}
export function remaining(s,c,pool){
 const {phase,counts,keys,finished}=progress(s,c)
 const r={phase,finished,label:finished?'已完成':stageName(c.stages[phase],phase),remaining:0,approxTotal:false,left:0,approx:false,stageKeys:keys}
 for(let i=phase;i<c.stages.length;i++){
    const t=c.stages[i]
    if(!t.on||s.done.includes(stageId(t,i))||counts[i]>=t.amount)continue
    const estimate=t.unit!=='局'
    const divisor=estimate?med(pool.filter(a=>fits(a,t,c)).map(a=>t.unit==='分钟'?a.sec/60:a.count)):1
    const left=divisor?Math.ceil((t.amount-counts[i])/divisor):null
    if(i===phase){r.left=left;r.approx=estimate}
    r.remaining=r.remaining==null||left==null?null:r.remaining+left
    r.approxTotal||=estimate
 }
 return r
}
export function included(a,c,chosen){
 return (a.status===4?c.ranked:c.status.includes(a.status))&&(c.scope==='all'||(c.scope==='only')===chosen.has(a.md))
}
export function entry(a,v,c){
 let tag=(v.ln>=c.lnSplit/100||lnBand(v.ln,c))?'LN':v.sustain&&c.weights.Stamina&&(!c.weights[v.style]||v.run>=63||v.sec>=180)?'Stamina':v.style
 const sr=a.stars[{NM:0,DT:64,HT:256}[v.mode]]??null
 return {...a,...v,id:a.md+':'+v.mode,sr,tag,grade:minor(v.mark,v.rank),lnGrade:minor(v.lnMark,v.lnRank)}
}
export function enabled(a,c){
 if(a.tag==='LN'&&!lnBand(a.ln,c)?.weight)return false
 return trackWeight(c,a.tag)>0&&a.ln*100+.0001>=c.lnMin&&a.ln*100-.0001<=c.ln&&(a.sr==null?!c.starMin&&c.starMax>=20:a.sr>=c.starMin&&a.sr<=c.starMax)
}
export function reference(pool,history){
 const own={}
 for(const r of history)if(r.complete&&!r.free&&r.grade!=null&&r.acc>75)(own[r.tag]??=[]).push((r.tag==='LN'&&r.lnGrade?r.lnGrade:r.grade)+clamp((r.acc-95)*.65,-5,4))
 const base=Object.fromEntries(Object.entries(own).map(([k,v])=>[k,Math.round(med(v.slice(-20)))]))
 const nm=pool.filter(a=>a.mode==='NM')
 const dist=(nm.length?nm:pool).map(a=>a.grade).sort((x,y)=>x-y)
 const def=Object.keys(base).length?Math.round(med(Object.values(base))):dist[Math.round(.38*(dist.length-1))]??35
 return Object.fromEntries(kinds.map(k=>[k,base[k]??def]))
}
export const rcSteps=Array.from({length:119},(_,i)=>i-16).filter(n=>n!==0&&n!==2)
export const lnSteps=Array.from({length:63},(_,i)=>25+i)
export const lnLabel=n=>'LN '+Math.floor((n+2)/5)+['--','-','','+','++'][(n+2)%5]
export function adjustStage(t,d,focus='both'){
 const ln=focus==='ln'||focus==='both'&&!t.low&&!t.high&&!!(t.lnLow||t.lnHigh)
 const steps=ln?lnSteps:rcSteps,keys=ln?['lnLow','lnHigh']:['low','high']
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
 const label=ln?lnLabel:mark,a=ln?t.lnLow:t.low,b=ln?t.lnHigh:t.high
 if(!a&&!b)return '自适应'+(t.bias?' '+(t.bias>0?'+':'')+t.bias+' 小段':'')
 return a===b?label(a):[a?label(a):'不限',b?label(b):'不限'].join(' 至 ')
}
export function lnPercent(c){
 if(c.focus==='ln')return 100
 if(c.focus==='rc')return 0
 return c.lnShare??20
}
export const focusFor=c=>lnPercent(c)===100?'ln':lnPercent(c)===0?'rc':'both'
export function planRange(t,c){
 if(!t)return ''
 const focus=focusFor(c)
 if(focus==='ln')return stageLabel(t,'ln')
 const rc=stageLabel(t,'rc')
 return focus==='both'&&(t.lnLow||t.lnHigh)?'RC '+rc+'　'+stageLabel(t,'ln').replace(' 至 LN ',' 至 '):rc
}
function trackWeight(c,k){
 const share=lnPercent(c)
 if(k==='LN')return share
 if(share===100)return 0
 const total=kinds.reduce((n,v)=>v==='LN'?n:n+(c.weights[v]||0),0)
 return total?(c.weights[k]||0)*(100-share)/total:0
}
function selectGroup(rest,s,c){
 const share=lnPercent(c)
 if(share===0||share===100)return rest.filter(a=>(a.tag==='LN')===(share===100))
 const enabled=new Set(c.stages.filter(t=>t.on).map(t=>t.id))
 let played=0,ln=0
 for(const r of s.plays){
   if(!enabled.has(r.stage)||!r.complete||r.free&&!c.countFree)continue
   played++
   if(r.tag==='LN')ln++
 }
 const wantLN=Math.round((played+1)*share/100)>ln
 const group=rest.filter(a=>(a.tag==='LN')===wantLN)
 return group.length?group:rest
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
 const ln=k==='LN'&&(focusFor(c)==='ln'||t.lnLow||t.lnHigh)
 return {ln,steps:ln?lnSteps:rcSteps,lo:ln?t.lnLow:t.low,hi:ln?t.lnHigh:t.high}
}
function section(t,i,f,c,k){
 const {ln,steps,lo,hi}=laneBasis(t,c,k),first=steps.indexOf(lo),last=steps.indexOf(hi)
 const curve=curveOf(t,i),pos=curve==='fall'?1-f:curve==='steady'?.5:f
 if(first<0||last<0||last<=first)return {ln,lo,hi,range:null,pos}
 const range=steps.slice(first,last+1)
 const edge=Math.ceil(range.length/2)
 return {ln,lo,hi,range,pos,edge}
}
export function target(t,i,f,k,ref,s,c){
 const {ln,lo,hi,range,pos}=section(t,i,f,c,k)
 const shift=k==='LN'?0:Number(c.shifts[k]||0)
 if(range){
   const span=range.length-1
   const center=span*(.12+.76*pos)
   const spread=Math.min(1.65,span*.20)
   return range[clamp(Math.round(center+spread*Math.tanh(shift/Math.max(1,spread*2))),0,span)]
 }
 const a=ln?25:-16,b=ln?87:102
 const bias={warm:-10+5*f,rise:1+5*f,steady:0,fall:-1-5*f}[curveOf(t,i)]
 const center=lo&&hi?lo+(hi-lo)*(.15+.5*pos):(ref[k]??35)+bias
 return clamp(Math.round(center+shift+(!lo&&!hi?t.bias||0:0)),lo||a,hi||b)
}
function firstBand(s,t,i,completed,pos){
 if(pos>=.2&&pos<=.8)return null
 const early=pos<.2
 const turn=t.unit==='局'?Math.floor(completed):s.plays.filter(r=>r.stage===stageId(t,i)).length
 const offset=Math.floor(random([s.date,stageId(t,i),early,'edge'].join('/'))()*10)
 return (turn+offset)%10===9?!early:early
}
function stagePool(rest,t,i,completed,s,c){
 const f=t.unit==='局'?(t.amount===1?.5:completed/(t.amount-1)):completed/t.amount
 const pos=clamp(f,0,1)
 const rc=section(t,i,pos,c,'RC'),ln=section(t,i,pos,c,'LN')
 if(!rc.range&&!ln.range)return {rest,pos}
 const low=firstBand(s,t,i,completed,rc.pos)
 if(low==null)return {rest,pos}
 const group=rest.filter(a=>{
   const b=a.tag==='LN'?ln:rc
   const n=b.ln?a.lnGrade:a.grade
   return !b.range||(low?n<=b.range[b.edge-1]:n>=b.range.at(-b.edge))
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
 const used=new Set(s.skip)
 if(!c.repeat)for(const r of s.plays)used.add(r.family)
 const levels={rc:new Set(),ln:new Set()}
 for(const a of pool){
   if(a.sec<t.short||a.sec>t.long||used.has(a.family))continue
   if(fits(a,t,c))return
   const b=a.tag==='LN'?lnBand(a.ln,c):null
   if(a.tag==='LN'&&(!b?.weight||b.difficulty>=25))continue
   const {ln}=laneBasis(t,c,a.tag)
   const v=ln?a.lnGrade:a.grade
   if(v)levels[ln?'ln':'rc'].add(ln?clamp(v-(b?.difficulty||0),25,87):v)
 }
 let best
 for(const focus of ['rc','ln']){
   const ln=focus==='ln',steps=ln?lnSteps:rcSteps
   const lo=t[ln?'lnLow':'low'],hi=t[ln?'lnHigh':'high']
   if(!lo&&!hi)continue
   for(const value of levels[focus]){
     const pos=steps.indexOf(value)
     if(pos<0)continue
     const d=lo&&value<lo?pos-steps.indexOf(lo):hi&&value>hi?pos-steps.indexOf(hi):0
     if(!d)return
     if(best&&(Math.abs(d)>Math.abs(best.amount)||Math.abs(d)===Math.abs(best.amount)&&d>=best.amount))continue
     const stage=adjustStage(t,d,focus)
     if(!stage)continue
     const label=(ln?'':'RC ')+stageLabel(stage,focus)
     best={stage,phase:i,amount:d,label,message:'已切换到 '+label}
   }
 }
 return best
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
   stage=next;amount+=direction
 }
 if(!amount)return null
 c.stages[i]=stage
 return {phase:i,stage,amount,message:stageName(stage,i)+(amount>0?'升':'降')+Math.abs(amount)+' 小段　'+(focus==='both'?planRange(stage,c):stageLabel(stage,focus))}
}
export function change(r,c){
 if(!c.auto||r.free)return 0
 if(!r.complete||r.misspct>c.miss||r.acc<c.lowAcc)return -c.step
 return r.acc>=c.highAcc?c.step:0
}
function random(seed){
 let a=0x811c9dc5
 for(const x of seed)a=Math.imul(a^x.charCodeAt(0),16777619)
 return ()=>{a=(Math.imul(a,1664525)+1013904223)>>>0;return a/4294967296}
}

export function choose(s,c,pool,ref,keep=true){
 const {phase:i,counts,keys,finished}=progress(s,c)
 if(s.free||finished)return {}
 const t=c.stages[i],played=new Set(s.plays.map(r=>r.family)),skip=new Set(s.skip)
 const possible=pool.filter(a=>fits(a,t,c)&&trackWeight(c,a.tag)>0)
 if(!possible.length)return {why:'本阶段暂无可选谱，请调整段位、时长或键型。'}
 let rest=possible.filter(a=>!skip.has(a.family)&&(c.repeat||!played.has(a.family)))
 if(!rest.length)return {why:'本阶段曲目已用完。可重置跳过记录或调整范围。'}
 for(const id of [...s.queue,...(keep?[s.current]:[])]){
   const found=rest.find(a=>a.id===id)
   if(found)return {next:found}
 }
 rest=selectGroup(rest,s,c)
 const id=stageId(t,i),warm=curveOf(t,i)==='warm'
 const rows=s.plays.filter(r=>r.stage===id&&!r.free)
 const rand=random([s.date,id,s.plays.length,s.serial].join('/'))
 if(rest[0]?.tag==='LN')rest=selectBand(rest,s,c,rand)
 if(warm){
   const nm=rest.filter(a=>a.mode==='NM')
   if(nm.length)rest=nm
 }
 const scoped=rest[0]?.tag==='LN'?groupStage(t,lnBand(rest[0].ln,c)):t
 const batch=stagePool(rest,scoped,i,counts[i],s,c)
 rest=batch.rest
 const aim=goalPerSong(t,keys[i],counts[i])
 const types=kinds.filter(k=>trackWeight(c,k)>0&&rest.some(a=>a.tag===k))
 const total=types.reduce((n,k)=>n+trackWeight(c,k),0)
 const budget=rows.reduce((n,r)=>n+r.keys,aim||2400)
 let tag,best=-Infinity
 for(const k of types){
   const paid=rows.reduce((n,r)=>r.tag===k?n+r.keys:n,0)
   const value=budget*trackWeight(c,k)/total-paid-(rows.at(-1)?.tag===k?650:0)+rand()
   if(value>best){best=value;tag=k}
 }
 if(!tag)return {why:'当前训练类型没有可用的键型。'}
 const want=target(scoped,i,batch.pos,tag,ref,s,c)
 const {ln,range}=section(scoped,i,batch.pos,c,tag)
 const byType=rest.filter(a=>a.tag===tag)
 const fresh=byType.filter(a=>!played.has(a.family)&&!(a.cool>0))
 const options=fresh.length&&fresh.some(a=>Math.abs((ln?a.lnGrade:a.grade)-want)<=2||warm)?fresh:byType
 const candidates=pickGrade(options,want,range,ln,rand)
 let next;best=Infinity
 for(const a of candidates){
   const distance=Math.abs((ln?a.lnGrade:a.grade)-want)
   const value=distance+lengthCost(a,aim)+(a.mode==='NM'?0:warm?2.25:.25)+(a.cool||0)
     +(played.has(a.family)?10:0)+(a.bid>0?0:.1)+.2*(1-(a.share||0))+rand()*1.6
     +(c.follow&&a.attempts?Math.min(1.5,a.attempts*.18):0)
   if(value<best){best=value;next=a}
 }
 return {next}
}
export function same(a,b){
 if(a.md!==b.md||a.score!==b.score||a.flags!==b.flags||a.hits?.join('/')!==b.hits?.join('/'))return false
 const left=a.replayStamp??(a.recovered?a.at:null),right=b.replayStamp??(b.recovered?b.at:null)
 return left!=null&&right!=null?left===right:Math.abs(a.at-b.at)<14000
}
export function add(s,r,c){
 if(s.plays.some(x=>same(x,r)))return false
 const i=c?stageIndex(c,r.stage):-1,t=c?.stages[i]
 if(t)r.stageName||=stageName(t,i)
 if(c?.auto&&!r.free&&r.step&&t?.on){
   const focus=focusFor(c)==='both'?(r.tag==='LN'&&(t.lnLow||t.lnHigh)?'ln':'rc'):focusFor(c)
   const moved=tune(c,i,r.step,focus)
   r.step=moved?.amount||0
   r.level=moved?.message||'已到段位边界'
 }
 s.plays.push(r)
 if(!r.free){
   s.queue=s.queue.filter(id=>!id.startsWith(r.md+':'))
   s.current=''
 }
 return true
}
export function shortPlan(s,c,pool,ref,last){
 const take=new Map(),used=new Set(s.plays.map(r=>r.family)),skip=new Set(s.skip),{counts,keys}=progress(s,c)
 const append=a=>{if(a&&!take.has(a.id))take.set(a.id,[a.md,a.mode,a.title.slice(0,110),a.diff.slice(0,105),a.bid,a.tag,a.mark,a.grade,a.lnMark,a.lnGrade,a.sec,a.count,a.family,a.cool||0,a.status,a.artist?.slice(0,64)||'',a.sr??null,a.attempts||0,a.ln])}
 for(const id of [s.current,...s.queue.slice(0,60)])append(pool.find(a=>a.id===id&&c.stages.some(t=>t.on&&fits(a,t,c))))
 for(let i=0;i<c.stages.length;i++)if(c.stages[i].on&&!s.done.includes(stageId(c.stages[i],i))&&counts[i]<c.stages[i].amount){
   const t=c.stages[i],warm=curveOf(t,i)==='warm',match=pool.filter(a=>fits(a,t,c)&&!skip.has(a.family)&&(c.repeat||!used.has(a.family)))
   const aim=goalPerSong(t,keys[i],counts[i])
   const tags=new Set(match.map(a=>a.tag))
   const weight=kinds.reduce((n,k)=>n+(tags.has(k)?trackWeight(c,k):0),0)||1
   for(const k of kinds){
     if(!tags.has(k)||!trackWeight(c,k))continue
     const quota=t.unit==='局'?clamp(Math.ceil(2*(t.amount-counts[i])*trackWeight(c,k)/weight)+4,14,96):14
     const want=target(t,i,.5,k,ref,s,c)
     const cost=a=>(warm&&a.mode!=='NM'?3:0)+Math.abs((k==='LN'&&(c.focus==='ln'||t.lnLow||t.lnHigh)?a.lnGrade:a.grade)-want)+lengthCost(a,aim)+(a.cool||0)
     const ranked=match.filter(a=>a.tag===k).sort((a,b)=>cost(a)-cost(b))
     if(k==='LN'){
       for(const b of c.lnGroups)if(b.weight){
         const goal=target(groupStage(t,b),i,.5,k,ref,s,c)
         const options=ranked.filter(a=>lnBand(a.ln,c)===b).sort((a,z)=>Math.abs(a.lnGrade-goal)-Math.abs(z.lnGrade-goal))
         const limit=Math.min(Math.max(6,Math.ceil(quota*b.weight/100)),options.length)
         for(let j=0;j<limit;j++)append(options[j])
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
     const unique=new Set()
     for(const a of ranked){
       if(unique.has(a.family))continue
       unique.add(a.family);append(a)
       if(unique.size>=quota)break
     }
   }
 }
 const {player,hot,...cfg}=c
 const rows=s.plays.map(r=>({md:r.md,score:r.score,flags:r.flags,at:r.at,hits:r.hits,stage:r.stage,complete:r.complete,free:r.free,
    tag:r.tag,ln:r.ln,family:r.family,keys:r.keys,seconds:r.seconds,step:r.step}))
 return {v:2,cfg,ref,state:{...s,plays:rows,queue:s.queue.slice(0,60)},songs:[...take.values()],last:last?resultCard(last):null}
}
export function restorePlan(v,history){
 if(v?.v!==2||!Array.isArray(v.songs)||!v.state||v.state.date!==day())return null
 const pool=v.songs.map(([md,mode,title,diff,bid,tag,mark,grade,lnMark,lnGrade,sec,count,family,cool,status,artist,sr,attempts,ln])=>({
    md,mode,title,diff,bid,tag,mark,grade,lnMark,lnGrade,sec,count,family,cool,status,artist,sr,attempts,ln,id:md+':'+mode}))
 const s=structuredClone(v.state),c=normalizeStages(structuredClone(v.cfg))
 if(history?.date===s.date&&(!v.owner||history.owner===v.owner))for(const r of history.rows||[])if(r.at>=(s.startedAt||0)&&!s.plays.some(x=>same(x,r)))add(s,{...r},c)
 return {s,c,pool,ref:v.ref}
}
export function resultCard(r){
 const {md,score,at,hits,flags,acc,reliable,estimated,n,mean,sd,source,lanes,title,level,dan,ett,previous,complete,kps,tag,byLane,seconds,keys,mode,mark,lnMark,diff,misspct,early}=r
 return {md,score,at,hits,flags,acc,reliable,estimated,n,mean,sd,source,lanes,title,level,dan,ett,previous,complete,kps,tag,byLane,seconds,keys,mode,mark,lnMark,diff,misspct,early}
}
