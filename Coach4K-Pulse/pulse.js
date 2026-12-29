import {Bridge,Feed,rowFor} from './tosu.js?v=240'
import {defaults,restorePlan,stageLabel,groupStage,focusFor,lnBand,actionNames,choose,remaining,add,same,day,progress,acc,scoreTier} from './plan.js?v=240'
import {accColor,accText,resultAcc,award,kpsInk,totalKps} from './lanes.js?v=240'
import {signature} from './chart.js?v=240'
import {stats} from './replay.js?v=240'
import {layouts,cleanPiece,sceneFor,grades,tones,results as resultStyles,chartLabel} from './layouts.js?v=240.1'

;(()=>{
'use strict'
const $=id=>document.getElementById(id),hud=$('hud')
const cfg={theme:'离子绿',surface:'深色',song:true,meter:true,lanes:true,result:true,motion:true}
const demo=new URLSearchParams(location.search).get('demo')
const valid=Number.isFinite
const ms=x=>valid(x)?(x>0?'+':'')+x.toFixed(2)+' ms':'— ms'
const sign=x=>valid(x)?(x>.049?'+':'')+(Math.abs(x)<.05?0:x).toFixed(1):'—'
const color=x=>!valid(x)?'':x<-.5?'early':x>.5?'late':'ok'
const count=(x,approx)=>x==null?'待估算':(approx?'约 ':'')+x+' 首'
const seconds=x=>valid(x)?Math.floor(x/60)+':'+String(Math.floor(x%60)).padStart(2,'0'):'—'
const numeric=n=>valid(n)?n.toLocaleString('en-US'):'—'
const fixed=(n,d=2)=>valid(n)?n.toFixed(d):'—'
let style='',saved=null,edit=false,transition
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
function enter(name,previous){
 transition?.cancel()
 if(!cfg.motion||reduced.matches||!hud.animate)return
 const page=sceneFor(name),within=previous&&sceneFor(previous)===page
 const from=within?{opacity:.45,translate:'6px 0'}:
   page==='play'?{opacity:.72,translate:'0 3px'}:
   page==='results'?{opacity:.24,translate:'0 7px'}:{opacity:.28,translate:'-6px 0'}
 transition=hud.animate([from,{opacity:1,translate:'0 0'}],
    {duration:edit?120:within?155:page==='play'?115:190,easing:'cubic-bezier(.18,.78,.26,1)'})
}
const nodes=new Map()
function put(key,value){
 const n=nodes.get(key),v=String(value??'')
 if(n&&n.textContent!==v)n.textContent=v
 return n
}
function active(key,yes){
 const n=nodes.get(key)
 if(n&&n.hidden===!!yes)n.hidden=!yes
}
function signal(key,value,m,precise=false){
 const n=put(key,value)
 if(!n)return
 const c=precise&&valid(m)?m<0?'early':m>0?'late':'ok':color(m)
 for(const name of ['early','late','ok'])n.classList.toggle(name,c===name)
}
function resize(){document.documentElement.style.setProperty('--scale',Math.min(innerWidth/480,innerHeight/282))}
resize();addEventListener('resize',resize)
function styles(){
 document.body.dataset.theme=cfg.theme;document.body.dataset.bg=cfg.surface
 document.body.classList.toggle('still',!cfg.motion)
 if(!cfg.motion)transition?.cancel()
}
styles()
function create(spec){
 const n=document.createElement('div')
 n.id=n.dataset.piece=spec.key;n.className=spec.type
 if(spec.width)n.style.width=spec.width+'px'
 if(spec.height)n.style.height=spec.height+'px'
 n.style.setProperty('--anchor',({left:'0%',center:'50%',right:'100%'})[spec.align])
 if(spec.key==='logo')n.innerHTML='<svg viewBox="0 0 46 24" aria-hidden="true"><path d="M0 14h8L15 3l4 18L27 4l4 16 6-10h9" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="bevel"/></svg>'
 if(spec.type==='bar'||spec.type==='fill')n.append(document.createElement('i'))
 if(spec.type==='grade')n.style.color=tones[+spec.key.slice(-1)]
 if(spec.key==='judgeLine')for(const c of tones){const i=document.createElement('i');i.style.background=c;n.append(i)}
 if(demo)n.title=spec.label
 nodes.set(spec.key,n)
 return n
}
function place(spec,raw){
 const n=nodes.get(spec.key),p=cleanPiece(spec,raw),s=(p.s??100)/100
 const x=p.x??spec.x,y=p.y??spec.y
 n.style.left=x+'px';n.style.top=y+'px';n.style.zIndex=p.z??spec.z
 if(spec.key==='panel'){
   n.style.width=(p.width??spec.width)+'px'
   n.style.height=(p.height??spec.height)+'px'
 }
 n.style.setProperty('--size',s);n.style.setProperty('--alpha',(p.a??100)/100)
 n.toggleAttribute('data-removed',!!p.hide)
 n.toggleAttribute('data-tint',!!p.color)
 if(p.color)n.style.setProperty('--tint',p.color)
 else n.style.removeProperty('--tint')
 if(spec.text!==null)put(spec.key,p.text??spec.text)
 if(spec.key==='scan'){
   n.toggleAttribute('data-fixed',!!p.still)
   const dx=(style==='total'?383:454)-x-spec.width*s/2
   n.style.setProperty('--travel',(dx>1?dx:Math.min(0,(style==='total'?97:24)-x+spec.width*s/2))+'px')
 }
}
function mount(name,d){
 const changed=style!==name
 if(changed){
   const previous=style
   style=name;nodes.clear();hud.hidden=false;hud.dataset.page=sceneFor(name);hud.dataset.style=name
   hud.replaceChildren(...layouts[style].map(create))
   enter(name,previous)
 }
 const next=d.layouts?.[style]
 if(changed||next!==saved){
   saved=next
   for(const p of layouts[style])place(p,saved?.[p.key])
   if(saved)fitCaptions()
 }
}
const slots={brand:73,scene:57,ettLabel:43,danLabel:37,sigmaLabel:89,accLabel:86,
  biasUnit:107,fingerHead:49,offsetHead:76,groupLabel:243,groupUnit:148,metric:216}
function fitCaptions(){
  for(const spec of layouts[style]){
    const patch=saved[spec.key]
    if(!patch?.text||spec.text===null||patch.x!=null||patch.y!=null)continue
    let limit=slots[spec.key]
    if(style==='all'&&spec.key.endsWith('Label'))limit=66
    if(spec.type==='finger')limit=style==='all'?39:48
    if(spec.type==='grade')limit=style==='all'?61:56
    if(spec.type==='action')limit=106
    if(spec.type==='quick')limit=66
    if(!limit)continue
    const el=nodes.get(spec.key)
    if(el.offsetWidth>limit)el.style.setProperty('--size',(patch.s??100)/100*limit/el.offsetWidth)
  }
}
function hide(){if(style)transition?.cancel();hud.hidden=true;style='';saved=null}
function select(d){
 const n=d.next,r=d.remaining||{}
 put('tag',d.free?'自由练习':r.finished?'训练完成':r.remaining!=null?'今日还剩 '+count(r.remaining,r.approxTotal):r.label)
 put('step',d.free?'当前模式':r.finished?'今日计划':(r.label||'选歌'))
 const kind=d.pending?'核对中':d.free?'自由':n?.tag||(r.finished?'完成':'待选')
 const display=kind==='LN'&&Number.isFinite(n?.ln)?d.lnGroup||lnBand(n.ln)?.label||kind:kind
 const title=put('kind',display)
 title.classList.toggle('long',display.length>=6)
 if(title.dataset.group!==display){
   title.dataset.group=display
   title.style.removeProperty('font-size')
   if(title.offsetWidth>210)title.style.fontSize=(display.length>=6?39:46)*210/title.offsetWidth+'px'
 }
 const isLn=n?.tag==='LN'&&n.lnMark,label=isLn?n.lnMark.replace(/^LN\s*/,''):n?.mark
 put('rankType',isLn?'LN':'RC')
 put('rank',label||'—').classList.toggle('long',label?.length>6)
 put('ln',isLn?(n.mark?'RC '+n.mark:''):n?.lnMark||'')
 put('mod',n?.mode||'4K')
 put('title',d.pending?'正在读取回放':n?.title||(d.free?'自由选曲':r.finished?'已达到今日目标':'暂无推荐'))
 put('bid',n?.bid>0?'#'+n.bid:'')
 put('diff',n?n.diff:d.free?(d.countFree?'计入目标，暂停调档':'记录成绩，保留进度'):d.why)
 put('duration',n?seconds(n.sec):'');put('noteCount',n?numeric(n.count)+' 键':'')
 const tip=d.feedback&&!d.feedback.brief&&Date.now()-d.feedback.at<3400?d.feedback.message:''
 put('hot',tip||d.band||n?.artist||d.notice||'')
 put('phase',n&&r.left!=null?'本阶段还剩 '+count(r.left,r.approx):'')
}
function paintKps(key,n,total=false,decimal=false){
 const el=put(key,decimal?fixed(n):valid(n)?n:'—')
 if(!el||el._reading===String(n))return
 el._reading=String(n)
 const ink=kpsInk(n,total)
 el.dataset.kps=ink.fx
 el.style.setProperty('--kps-fg',ink.color)
 el.style.setProperty('--kps-ramp',ink.prism)
}
function paintAcc(key,score){
 const el=put(key,accText(score?.acc))
 if(!el)return
 const awardType=award(score)
 if(el.dataset.award!==awardType)el.dataset.award=awardType
 el.style.color=accColor(score?.acc)
 el.classList.toggle('long',el.textContent.length>=7)
}
function progressBar(i,n,top,accuracy){
 const box=nodes.get('tile'+i),fill=nodes.get('fill'+i)
 const tint=accuracy?accColor(n):'var(--hot)'
 box.style.setProperty('--ink',tint);fill.style.setProperty('--ink',tint)
 fill.firstChild.style.transform='scaleX('+(!valid(n)?0:Math.min(1,Math.max(0,n/top)))+')'
}
function play(d){
 const data=d.keyData||{},k=totalKps(data),m=d.timing?.mean,live=valid(k)
 const mask=data.mask||0,accuracy=style==='accuracy'
 if(style==='total'){
   const offset=d.liveOffsets!==false,rate=d.showKps!==false
   active('hit',offset);active('window',offset);active('sectionLine',offset&&rate)
   active('rate',rate);active('kpsUnit',rate)
   put('window','近 '+(d.timing?.samples||d.offsetCount||4)+' 次平均偏移')
   signal('hit',ms(m),m,true)
   nodes.get('hit').classList.toggle('long',ms(m).length>9)
   paintKps('rate',k,true)
   put('kpsUnit',live?(saved?.kpsUnit?.text||'KPS'):d.gamePaused?'已暂停':'等待 PulseKeys').classList.toggle('waiting',!live)
   return
 }
 const range=({seconds:'近 10 秒',keys:'近 10 键'})[d.accWindow]||'本局'
 if(!accuracy)put('metric',saved?.metric?.text||(d.showKps===false?'分轨偏移':'分轨 KPS'))
 put('laneLegend',d.gamePaused?'已暂停':!live?'等待 PulseKeys':accuracy?range:d.liveOffsets!==false?'近 '+(d.offsetCount||4)+' 次偏移':'最近 1 秒')
 const top=Math.max(10,...(data.k||[]))
 for(let i=0;i<4;i++){
   const lane=data.lanes?.[i]||{},n=accuracy?lane.acc:data.k?.[i],v=lane.mean
   const key=put('key'+i,data.labels?.[i]||String(i+1))
   key.classList.toggle('long',key.textContent.length>3)
   key.classList.toggle('pressed',!!(mask&(1<<i)))
   nodes.get('tile'+i).classList.toggle('pressed',!accuracy&&!!(mask&(1<<i)))
   active('delay'+i,d.liveOffsets!==false)
   active('value'+i,accuracy||d.showKps!==false);active('fill'+i,accuracy||d.showKps!==false)
   signal('delay'+i,valid(v)?ms(v):'—',v,true)
   if(accuracy)paintAcc('value'+i,lane)
   else paintKps('value'+i,n)
   progressBar(i,n,accuracy?100:top,accuracy)
 }
}
function gradeRows(counts){
 const total=counts.reduce((s,x)=>s+x,0)
 const line=nodes.get('judgeLine')
 grades.forEach((name,i)=>{
   const v=counts[5-i],segment=line.children[i]
   put('hits'+i,numeric(v));segment.style.flex=total?String(v||0):'0';segment.hidden=!v
 })
}
function result(d){
 const r=d.last||{},m=r.mean,samples=r.lanes||[],lanes=r.byLane||[]
 const tier=scoreTier(r.dan,r.tag)
 put('ett',fixed(r.ett)).classList.toggle('long',fixed(r.ett).length>5);put('dan',fixed(r.dan)).classList.toggle('long',fixed(r.dan).length>5)
 put('tier',tier).classList.toggle('long',tier.length>3)
 const full=style==='all',score=resultAcc(r)
 signal('bias',sign(m),m)
 const bias=nodes.get('bias')
 bias.classList.toggle('long',sign(m).length>=6)
 if(!full){
   const len=sign(m).length
   bias.style.fontSize=(len>5?33:len===5?39:48)+'px'
   if(saved?.biasUnit?.x==null&&saved?.bias?.x==null){
     nodes.get('biasUnit').style.left=(len>5?146:len===5?140:len<4?106:130)+'px'
   }
 }
 const sd=valid(r.sd)?r.sd.toFixed(1)+(full?'':' ms'):'—'
 put('sigma',sd).classList.toggle('long',sd.length>7)
 paintAcc('acc',score)
 if(style==='judges'||full)gradeRows(r.hits||[])
 if(full){
   put('songName',r.title||'—')
   put('songType',chartLabel(r)||'—')
   put('songMod',r.mode||'—')
   put('songTime',seconds(r.seconds));put('songKeys',numeric(r.keys))
   const average=lanes.length===4&&lanes.every(x=>valid(x?.kps))?lanes.reduce((sum,x)=>sum+x.kps,0):null
   paintKps('avg',average,true,true);paintKps('peak',r.kps,true)
   put('rainbow',score.n?accText(100*score.max/score.n):'—')
   put('missPct',score.n?accText(100*r.hits[0]/score.n):'—')
   put('previous',accText(r.previous));put('score',numeric(r.score))
 }
 const max=Math.max(8,...samples.map(l=>Math.abs(l?.mean||0)))
 const peak=Math.max(1,...lanes.map(l=>l?.kps||0))
 if(style==='summary'){
   active('pin',valid(m))
   nodes.get('pin').style.setProperty('--shift',Math.max(-215,Math.min(215,5.425*(m||0)))+'px')
 }
 for(let i=0;i<4;i++){
   const l=samples[i]||{},v=l.mean,lane=lanes[i]||{}
   if(style==='summary'){
     for(const key of ['tile','finger','offset','samples'])active(key+i,cfg.lanes)
     put('samples'+i,l.n?numeric(l.n)+' 次':'');signal('offset'+i,sign(v),v)
   }else if(style==='compare'||full){
     signal('offset'+i,valid(v)?ms(v).slice(0,-3):'—',v)
     if(full){
       put('press'+i,numeric(lane.keys));put('spread'+i,fixed(l.sd,1))
       paintKps('kps'+i,lane.kps,false,true);paintAcc('accuracy'+i,lane)
     }else{
       const len=valid(v)?Math.abs(v)*50/max:0,bar=nodes.get('bar'+i),piece=bar.firstChild
       bar.className='bar '+color(v)
       piece.style.width=len+'%';piece.style.left=(v<0?50-len:50)+'%'
     }
   }else if(style==='fingerKps'||style==='fingerAcc'){
     const k=style==='fingerKps'
     put('samples'+i,numeric(k?lane.keys:lane.n||null))
     if(k)paintKps('value'+i,lane.kps,false,true)
     else paintAcc('value'+i,lane)
     progressBar(i,k?lane.kps:lane.acc,k?peak:100,!k)
   }
 }
}
function render(d){
 if(!d||!d.active||!d.online)return hide()
 if([2,5,7,13].includes(d.scene)&&d.hot&&d.helpUntil>Date.now()){
   mount('keys',d);put('tag',d.paused?'已暂停记录':'快捷键')
   Object.keys(actionNames).forEach((op,i)=>put('bind'+i,d.hot[op]||({harder:'＋',easier:'−'})[op]))
   return
 }
 if([5,7,13].includes(d.scene)&&d.feedback?.brief&&Date.now()-d.feedback.at<2300){
   mount('brief',d);put('brief',d.feedback.message);return
 }
 if(d.paused)return hide()
 if(cfg.song&&([5,13].includes(d.scene)||d.returned)&&d.remaining){mount('select',d);select(d);return}
 if(cfg.meter&&d.scene===2&&d.allowKps&&(d.liveOffsets||d.showKps!==false||d.playStyle==='accuracy')&&d.game4k!==false){
   mount(['lanes','accuracy'].includes(d.playStyle)?d.playStyle:'total',d);play(d);return
 }
 if(cfg.result&&d.showResults!==false&&d.scene===7&&d.result4k!==false){
   const name=resultStyles.includes(d.resultStyle)?d.resultStyle:'summary'
   mount(!cfg.lanes&&['compare','fingerKps','fingerAcc','all'].includes(name)?'summary':name,d);result(d);return
 }
 hide()
}
if(demo){
 document.documentElement.style.colorScheme='dark'
 document.body.classList.toggle('previewMode',demo==='single')
 const apply=msg=>{
   if(msg.style){Object.assign(cfg,msg.style);styles()}
   edit=!!msg.edit
   document.body.classList.toggle('editing',edit)
   if(msg.sample)render(msg.sample)
 }
 addEventListener('message',e=>{
   if(e.origin!==location.origin||e.source!==parent||e.data?.type!=='demo')return
   apply(e.data)
 })
 if(demo==='single')document.addEventListener('click',e=>{
   const target=e.target.closest('[data-piece]')
   parent.postMessage({type:'editOverlay',style,key:target?.dataset.piece||''},location.origin)
 })
 if(demo==='edit'&&parent!==window)window.previewLayout=apply
 parent.postMessage({type:'demoReady',demo},location.origin)
 return
}

const base=defaults()
let plan=null,history=null,local=null,card=null,selection={},retryError='',copyTip=null
function rebuild(){
  const nextPlan=restorePlan(plan,history)
  if(!nextPlan&&local&&local.s.date!==day()&&(feed.active||feed.over))return
  local=nextPlan
  selection={}
  if(!local||!local.s.active)return
  const {s,c,pool,ref}=local
  const {next,why}=choose(s,c,pool,ref)
  if(next)s.current=next.id
  const current=progress(s,c).phase,group=next?.tag==='LN'?lnBand(next.ln,c):null
  const band=stageLabel(groupStage(c.stages[current],group),next?.tag==='LN'?'ln':focusFor(c))
  selection={lnGroup:group?.label,free:s.free,countFree:c.countFree,next,band,remaining:remaining(s,c,pool),why:!next&&why?'在训练面板调整选曲范围。':'',notice:retryError}
}
let helpStamp=0,helpUntil=0,ignoreUntil=0,prevScene=-1,helpTimer
function updateHelp(v){
 const now=Date.now()
 if(plan?.helpAt&&plan.helpAt>=helpStamp&&plan.helpAt>ignoreUntil){
   helpStamp=plan.helpAt;helpUntil=plan.helpUntil||0
 }else if(!helpStamp&&plan?.helpUntil>now&&plan.helpUntil-8000>ignoreUntil)helpUntil=plan.helpUntil
 let messages
 try{messages=JSON.parse(v.styles.keyRelay||'[]')}catch{return}
 if(!Array.isArray(messages))return
 for(const msg of messages){
   if(msg?.op!=='help'||!plan?.hot||msg.owner!==plan.owner||msg.start!==plan.state?.startedAt||
      !Number.isSafeInteger(msg.at)||msg.at<=Math.max(helpStamp,ignoreUntil)||Math.abs(now-msg.at)>8000)continue
   helpStamp=msg.at;helpUntil=helpUntil>msg.at?0:msg.at+12000
 }
}
function present(frame){
 if(frame.scene!==prevScene){
   if([2,7].includes(prevScene)||frame.scene===2){
     ignoreUntil=Date.now();helpUntil=0;copyTip=null
   }
   prevScene=frame.scene
 }
 const s=local?.s
 if(s&&s.date!==day()&&!frame.game4k&&!frame.result4k){local=null;selection={}}
 const active=!!s?.active
 const feedback=copyTip?.at>(plan?.feedback?.at||0)?copyTip:plan?.feedback
 render({...frame,...selection,layouts:local?.c?.layouts,active,paused:s?.paused,last:card,hot:plan?.hot,helpUntil,feedback:feedback?.at>ignoreUntil?feedback:null})
}
const feed=new Feed({settings:()=>local?.c||base,recording:()=>!!local?.s.active&&!local.s.paused,paint:present,enter:()=>{card=null},finish:complete})
const channel=new Bridge(v=>{
  plan=v.plan;history=v.history
  updateHelp(v);clearTimeout(helpTimer)
  if(helpUntil>Date.now())helpTimer=setTimeout(()=>feed.draw(),helpUntil-Date.now()+5)
  try{
    const last=JSON.parse(v.styles.keyRelay||'[]').at(-1)
    if(last?.op==='copy'&&last.start===plan?.state.startedAt&&last.owner===plan.owner&&Math.abs(Date.now()-last.at)<3300){
      copyTip={at:last.at,message:'已复制推荐曲目'}
    }else if(last?.op!=='copy')copyTip=null
  }catch{}
  for(const key of Object.keys(cfg))if(v.styles[key]!=null)cfg[key]=v.styles[key]
  styles();rebuild()
  if(card&&plan?.last&&same(plan.last,card))card=plan.last
  feed.draw()
},()=>{retryError='请在 tosu 里打开训练面板。'})
async function complete(d,meter){
 const at=Date.now(),sample=stats(meter.errors.filter(v=>Number.isFinite(v)&&Math.abs(v)<300).map(x=>x/d.rate))
 card={...sample,lanes:meter.match.summary(),byLane:meter.breakdown(d.span||d.sec,d),kps:meter.peak,mode:d.mode,seconds:d.sec,title:d.title||'本局',flags:d.flags,score:d.score,hits:d.hits,md:d.md,at,estimated:true,
  acc:acc(d.hits,d.flags),source:sample?'整体估算':'等待命中数据'}
 if(plan?.last&&same(plan.last,card))card=plan.last
 if(!local||!local.s.active||local.s.paused||d.watching||!d.mode)return
 const {c,s,pool}=local,identity=(d.user||d.account).trim().toLowerCase()
 if(plan.owner&&identity&&signature(identity)!==plan.owner)return
 const a=pool.find(x=>x.md===d.md&&x.mode===d.mode)
 if(!a||!s.free&&progress(s,c).finished||!c.ranked&&d.ranked)return
 const r=rowFor({...d,at},a,s,c,meter)
 if(!r||!add(s,r,c))return
 for(const key of ['dan','tag','lnMark','mark','mode','seconds','keys','kps','byLane'])if(card[key]==null)card[key]=r[key]
 const rows=history?.date===s.date&&history?.owner===plan.owner?history.rows.slice(-159):[]
 if(!rows.some(x=>same(x,r)))rows.push(r)
 history={date:s.date,owner:plan.owner,rows}
 rebuild()
 try{await channel.post('history',history)}catch{retryError='请刷新训练面板。'}
}
const dashboard=$('openPanel')
if(window.top===window&&innerWidth>660&&!/obs|cef|electron|streamlabs/i.test(navigator.userAgent)&&!location.search.includes('overlay')){
   dashboard.hidden=false
}
channel.onLost=()=>{
  clearTimeout(helpTimer);channel.close();feed.stop();hide()
}
async function startFeed(){
   await channel.start()
   if(!channel.closed)feed.start()
}
startFeed()
addEventListener('storage',e=>{if(e.key==='Coach4K:resume'&&channel.closed)startFeed()})
addEventListener('pagehide',()=>{clearTimeout(helpTimer);feed.stop();channel.close()})
})()
