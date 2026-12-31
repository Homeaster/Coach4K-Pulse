import {toneLabel,setPalette} from './libraryColors.js'
import {startMenu,menuPresent,paintActions,bindActions} from './companion.js'
import {measuredKeys,validLanes,withLaneScores} from './accuracy.js'
import {trophy} from './complete.js'
import {artOn} from './artwork.js'
import {quickMenu,comparePick} from './quick.js'
import {hasStamina} from './kind.js'
import {adviceText} from './coachAdvice.js'
import {tr,layoutText,readLanguage,listenLanguage,locale} from './i18n.js'
import {displaySettings,Bridge,Feed,rowFor} from './tosu.js?v=250'
import {playedVariant,defaults,restorePlan,pickRange,lnBand,actionNames,quickStyles,choose,remaining,add,same,day,progress,acc,scoreTier} from './plan.js?v=250'
import {reviewLink} from './reviewLink.js'
import {accColor,accText,resultAcc,award,kpsInk,totalKps} from './lanes.js?v=250'
import {signature} from './chart.js?v=250'
import {stats} from './replay.js?v=250'
import {patternName} from './patterns.js'
import {profileId,validColumns,laneOrderFor,peakCps,laneCode} from './keymode.js'
import {layoutsFor,cleanPiece,sceneFor,grades,tones,results as resultStyles,chartLabel} from './layouts.js?v=250'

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
let style='',saved=null,edit=false,transition,columns=4,laneOrder='line',layouts=layoutsFor(),maxCps=peakCps(4)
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
let drawnLanguage='',lastPreview
function loadLanguage(lang){
 document.documentElement.lang=lang==='en'?'en':'zh-CN'
 $('openPanel').textContent=tr('打开训练面板 ↗')
}
loadLanguage(readLanguage())
listenLanguage(lang=>{
 loadLanguage(lang)
 if(demo&&lastPreview)render(lastPreview)
})
function put(key,value,raw=false){
 const n=nodes.get(key),v=String((raw||typeof value!=='string'?value:tr(value))??'')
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
 const n=document.createElement(spec.type==='finishButton'?'button':'div')
 if(spec.key==='trophy')n.innerHTML=trophy
 if(spec.type==='finishButton'){
   n.type='button';n.dataset.finish=spec.key
   if(!demo)n.addEventListener('click',async()=>{
     if(n.disabled||style!=='finish')return
     const buttons=[...hud.querySelectorAll('[data-finish]')]
     for(const b of buttons)b.disabled=true
     try{await channel.quick(plan,spec.key)}
     catch(err){put('finishNote',err.message)}
     finally{for(const b of buttons)b.disabled=false}
   })
 }
 n.id=n.dataset.piece=spec.key;n.className=spec.type
 if(spec.width)n.style.width=spec.width+'px'
 if(spec.height)n.style.height=spec.height+'px'
 n.style.setProperty('--anchor',({left:'0%',center:'50%',right:'100%'})[spec.align])
 if(spec.key==='logo')n.innerHTML='<svg viewBox="0 0 46 24" aria-hidden="true"><path d="M0 14h8L15 3l4 18L27 4l4 16 6-10h9" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="bevel"/></svg>'
 if(spec.type==='bar'||spec.type==='fill')n.append(document.createElement('i'))
 if(spec.type==='grade')n.style.color=tones[+spec.key.slice(-1)]
 if(spec.key==='judgeLine')for(const c of tones){const i=document.createElement('i');i.style.background=c;n.append(i)}
 if(demo)n.title=tr(spec.label)
 if(spec.type==='quick')toneLabel(n,quickStyles[Number(spec.key.slice(5))])
 nodes.set(spec.key,n)
 return n
}
function place(spec,raw){
 const n=nodes.get(spec.key),p=cleanPiece(spec,raw),s=(p.s??100)/100
 const x=p.x??spec.x,y=p.y??spec.y
 n.style.left=x+'px';n.style.top=y+'px';n.style.zIndex=p.z??spec.z
 artOn(n,p,spec)
 if(p.font)n.style.setProperty('font-family','"'+p.font+'", "Segoe UI", "Microsoft YaHei UI", sans-serif','important')
 else n.style.removeProperty('font-family')
 if(spec.key==='panel'||p.picture){
   n.style.width=(p.width??spec.width)+'px'
   n.style.height=(p.height??spec.height)+'px'
 }
 n.style.setProperty('--size',s);n.style.setProperty('--alpha',(p.a??100)/100)
 n.toggleAttribute('data-removed',!!p.hide)
 n.toggleAttribute('data-tint',!!p.color)
 if(p.color)n.style.setProperty('--tint',p.color)
 else n.style.removeProperty('--tint')
 if(spec.text!==null)put(spec.key,p.text??layoutText(style,spec),true)
 if(spec.key==='scan'){
   n.toggleAttribute('data-fixed',!!p.still)
   const dx=(style==='total'?383:454)-x-spec.width*s/2
   n.style.setProperty('--travel',(dx>1?dx:Math.min(0,(style==='total'?97:24)-x+spec.width*s/2))+'px')
 }
}
function mount(name,d){
 const mode=d.scene===2?d.columns:d.scene===7?d.last?.columns??d.columns:d.next?.columns??d.columns
 const n=validColumns(mode)?mode:4
 maxCps=peakCps(n,d.maxCps)
 const order=laneOrderFor(n,d.laneOrder)
 const changed=style!==name||columns!==n||order!==laneOrder||drawnLanguage!==locale()||hud.hasAttribute('data-review')!==!!d.review
 hud.toggleAttribute('data-review',!!d.review)
 drawnLanguage=locale()
 if(changed){
   columns=n;laneOrder=order;layouts=layoutsFor(columns,laneOrder)
   hud.dataset.columns=columns
   hud.dataset.order=order
   hud.classList.toggle('slim',order==='line'&&columns>=6)
   hud.classList.toggle('tight',order==='line'&&columns>=8)
   hud.classList.toggle('dense',columns>5)
   hud.classList.toggle('wide',columns>4)
   const previous=style
   style=name;nodes.clear();hud.hidden=false;hud.dataset.page=sceneFor(name);hud.dataset.style=name
   const host=$('finishHud')
   if(host.parentElement===hud){host.hidden=true;host.replaceChildren();hud.after(host)}
   const parts=layouts[style].map(create)
   if(name==='finish'){
     host.hidden=false;host.replaceChildren(...parts);hud.replaceChildren(host)
   }else hud.replaceChildren(...parts)
   enter(name,previous)
 }
 const next=d.layouts?.[style]??(style==='warning'?d.layouts?.select:null)
 if(changed||next!==saved){
   saved=next
   for(const p of layouts[style])place(p,saved?.[p.key])
   if(saved||drawnLanguage==='en')fitCaptions()
 }
}
const slots={brand:73,scene:57,ettLabel:43,danLabel:37,sigmaLabel:89,accLabel:86,
  biasUnit:107,fingerHead:49,offsetHead:76,groupLabel:243,groupUnit:148,metric:216}
function fitCaptions(){
  for(const spec of layouts[style]){
    const patch=saved?.[spec.key]||{}
    if((!patch.text&&drawnLanguage!=='en')||spec.text===null||patch.x!=null||patch.y!=null)continue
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
function hide(){$('finishHud').hidden=true;$('quickHud').hidden=true;if(style)transition?.cancel();hud.hidden=true;style='';saved=null}
function gradeText(key,label,limit){
 const el=put(key,label)
 if(!el||el._label===label)return
 el._label=label
 el.classList.toggle('long',label.length>limit)
 el.style.removeProperty('font-size')
 if(el.scrollWidth>el.clientWidth&&el.clientWidth)
   el.style.fontSize=Math.floor(parseFloat(getComputedStyle(el).fontSize)*el.clientWidth/el.scrollWidth*10)/10+'px'
}
function select(d){
 const n=d.settling?null:d.next,r=d.remaining||{}
 put('tag',d.free?'自由练习':r.finished?'训练完成':r.remaining!=null?'今日还剩 '+count(r.remaining,r.approxTotal):r.label)
 const kind=d.pending?'核对中':d.free?'自由':n?.tag||(r.finished?'完成':'待选')
 const focus=!d.pending&&!d.free&&patternName(n?.pattern,n?.columns??columns)
 const stamina=!d.pending&&!d.free&&hasStamina(n)&&kind!=='Stamina'
 put('step',d.free?'当前模式':r.finished?'今日计划':(r.label||'选歌')+(stamina&&focus?'　'+focus:''))
 const display=tr(stamina?kind:focus||(kind==='LN'&&Number.isFinite(n?.ln)?d.lnGroup||lnBand(n.ln)?.label||kind:kind))
 const title=nodes.get('kind'),key=display+(stamina?'/s':'')
 if(title.dataset.kind!==kind){toneLabel(title,kind);title.dataset.kind=kind}
 if(title.dataset.group!==key){
   title.dataset.group=key
   title.classList.toggle('long',display.length>=6)
   title.textContent=display
   if(stamina){
     const badge=document.createElement('small')
     badge.className='staminaBadge'
     badge.textContent='stamina'
     title.append(badge)
   }
   title.style.removeProperty('font-size')
   const width=title.offsetWidth
   if(width>210)title.style.fontSize=(display.length>=6?39:46)*210/width+'px'
 }
 const isLn=n?.tag==='LN'&&n.lnMark,label=isLn?n.lnMark.replace(/^([<>] )?LN\s*/,'$1'):n?.mark
 put('rankType',isLn?'LN':'RC')
 gradeText('rank',label||'—',6)
 gradeText('ln',isLn?(n.mark?'RC '+n.mark:''):n?.lnMark||'',12)
 const speed=put('mod',n?.mode||columns+'K')
 speed.dataset.speed=n?.mode||''
 put('title',d.settling?'正在结算':d.pending?'正在读取回放':n?.title||(d.free?'自由选曲':r.finished?'已达到今日目标':'暂无推荐'),!!n?.title&&!d.pending)
 put('bid',n?.bid>0?'#'+n.bid:'')
 put('diff',n?n.diff:d.free?(d.countFree?'计入目标，暂停调档':'记录成绩，保留进度'):d.why,!!n)
 put('duration',n?seconds(n.sec):'');put('noteCount',n?numeric(n.count)+' 键':'')
 const tip=d.feedback&&!d.feedback.brief&&Date.now()-d.feedback.at<3400?d.feedback.message:''
 const cue=!d.pending&&!d.free?d.cue:''
 const warning=cue?.startsWith('!')
 speed.toggleAttribute('data-warn',!!warning)
 const hint=!d.free&&!d.pending&&adviceText(d.advice,locale()==='en',true)
 const note=put('hot',(warning&&cue)||tip||hint||cue||d.band||n?.artist||d.notice||'',!!n?.artist&&!tip&&!cue&&!d.band&&!hint)
 note.toggleAttribute('data-warn',!!warning)
 note.toggleAttribute('data-ready',!tip&&!hint&&cue==='已选中推荐难度')
 put('phase',n&&r.left!=null?'本阶段还剩 '+count(r.left,r.approx):'')
}
function paintKps(key,n,total=false,decimal=false){
 const el=put(key,decimal?fixed(n):valid(n)?n:'—')
 if(!el||el._reading===n&&el._maxCps===maxCps)return
 el._reading=n;el._maxCps=maxCps
 const ink=kpsInk(n,total,maxCps)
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
 const warning=!d.free&&!d.pending&&!d.review&&d.cue?.startsWith('!')?d.cue:''
 if(style==='total'){
   const offset=d.liveOffsets!==false,rate=d.showKps!==false
   active('hit',offset);active('window',offset||!!warning);active('sectionLine',offset&&rate)
   active('rate',rate);active('kpsUnit',rate)
   put('window',warning||(d.review?'ACC '+accText(d.reviewAcc):'近 '+(d.timing?.samples||d.offsetCount||4)+' 次平均偏移')).toggleAttribute('data-warn',!!warning)
   signal('hit',ms(m),m,true)
   nodes.get('hit').classList.toggle('long',ms(m).length>9)
   paintKps('rate',k,columns)
   nodes.get('rate').classList.toggle('triple',k>=100)
   put('kpsUnit',live?(saved?.kpsUnit?.text||'KPS'):d.gamePaused?'已暂停':locale()==='en'?'Awaiting bridge':'等待 PulseBridge',live&&!!saved?.kpsUnit?.text).classList.toggle('waiting',!live)
   return
 }
 const range=({seconds:'近 10 秒',keys:'近 10 键'})[d.accWindow]||'本局'
 if(d.review)put('metric',accuracy?'回放 ACC':'回放 KPS')
 else if(!accuracy)put('metric',saved?.metric?.text||(d.showKps===false?'分轨偏移':'分轨 KPS'),!!saved?.metric?.text)
 const numericOffset=columns>=6&&(laneOrder==='line'||columns>=9)&&d.liveOffsets!==false
 const legend=d.review?(accuracy?(live?k+' KPS':'— KPS'):'ACC '+accText(d.reviewAcc)):accuracy?range:d.liveOffsets!==false?'近 '+(d.offsetCount||4)+' 次偏移':'最近 1 秒'
 put('laneLegend',warning||(d.gamePaused?'已暂停':!live?'等待 PulseBridge':accuracy&&data.gap?'按键中断，等待补齐':legend+(numericOffset?(accuracy?'　偏移 ms':' (ms)'):''))).toggleAttribute('data-warn',!!warning)
 for(let i=0;i<columns;i++){
   const lane=data.lanes?.[i]||{},n=accuracy?lane.acc:data.k?.[i],v=lane.mean
   const key=put('key'+i,data.labels?.[i]||laneCode(i+1))
   key.classList.toggle('long',key.textContent.length>3)
   key.classList.toggle('pressed',!!(mask&(1<<i)))
   const grade=['MAX','300','200','100','50','MISS'].indexOf(lane.last)
   if(grade<0)key.style.removeProperty('--judge')
   else key.style.setProperty('--judge',tones[grade])
   key.toggleAttribute('data-judged',grade>=0)
   nodes.get('tile'+i).classList.toggle('pressed',!accuracy&&!!(mask&(1<<i)))
   active('delay'+i,d.liveOffsets!==false)
   active('value'+i,accuracy||d.showKps!==false);active('fill'+i,accuracy||d.showKps!==false)
   signal('delay'+i,valid(v)?numericOffset?ms(v).slice(0,-3):ms(v):'—',v,true)
   if(accuracy)paintAcc('value'+i,lane)
   else paintKps('value'+i,n)
   progressBar(i,n,accuracy?100:maxCps,accuracy)
 }
}
function renderReplay(d){
 mount('replay',d)
 const data=d.keyData,k=totalKps(data,columns),hasLanes=valid(k)&&data.lanes?.length===columns
 const raw=d.reviewHits||d.reviewTotals||d.hits||[0,0,0,0,0,0]
 const score=resultAcc({hits:raw,flags:d.reviewFlags})
 const mean=d.timing?.mean??d.reviewMean
 signal('bias',valid(mean)?ms(mean):'—',mean,true)
 paintAcc('acc',score)
 put('watchRate',d.gamePaused?'已暂停':valid(k)?k+' KPS':'— KPS')
 active('watchState',!hasLanes)
 if(!hasLanes)put('watchState','等待匹配回放')
 for(let i=0;i<columns;i++){
   for(const key of ['tile','finger','delay','accuracy','kps'])active(key+i,hasLanes)
   if(!hasLanes)continue
   const lane=data.lanes[i]||{},v=lane.mean
   const el=nodes.get('tile'+i)
   el.classList.toggle('pressed',!!(data.mask&1<<i))
   el.style.setProperty('--ink',accColor(lane.acc))
   signal('delay'+i,valid(v)?(columns>=6&&laneOrder==='line'?sign(v):ms(v)):'—',v,true)
   paintAcc('accuracy'+i,lane)
   paintKps('kps'+i,data.k[i])
 }
 gradeRows(raw)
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
 put('ett',fixed(r.ett))?.classList.toggle('long',fixed(r.ett).length>5)
 put('dan',fixed(r.dan))?.classList.toggle('long',fixed(r.dan).length>5)
 put('tier',tier)?.classList.toggle('long',tier.length>3)
 const grade=(r.tag==='LN'&&r.lnMark)||r.mark||'—'
 gradeText('chartGrade',grade,7)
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
   put('songName',r.title||'—',true)
   toneLabel(put('songType',chartLabel(r)||'—'),r.tag)
   put('songMod',r.mode||'—')
   put('songTime',seconds(r.seconds));put('songKeys',numeric(r.keys))
   const average=lanes.length===columns&&lanes.every(x=>valid(x?.kps))?lanes.reduce((sum,x)=>sum+x.kps,0):null
   paintKps('avg',average,columns,true);paintKps('peak',r.kps,columns)
   put('rainbow',score.n?accText(100*score.max/score.n):'—')
   put('missPct',score.n?accText(100*r.hits[0]/score.n):'—')
   put('previous',accText(r.previous));put('score',numeric(r.score))
 }
 const max=Math.max(8,...samples.map(l=>Math.abs(l?.mean||0)))
 if(style==='summary'){
   active('pin',valid(m))
   nodes.get('pin').style.setProperty('--shift',Math.max(-215,Math.min(215,5.425*(m||0)))+'px')
 }
 for(let i=0;i<columns;i++){
   const l=samples[i]||{},v=l.mean,lane=lanes[i]||{}
   if(style==='summary'){
     for(const key of ['tile','finger','offset','samples'])active(key+i,cfg.lanes)
     put('samples'+i,l.n?numeric(l.n)+(columns>4?'':' 次'):'');signal('offset'+i,sign(v),v)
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
     progressBar(i,k?lane.kps:lane.acc,k?maxCps:100,!k)
   }
 }
}
function render(d){
 if(!$('finishHud').hidden&&(!d?.remaining?.celebrate||d?.free||d?.paused||![5,13].includes(d?.scene)||d?.helpUntil>Date.now()))$('finishHud').hidden=true
 if(!d||!d.active&&!d.review||!d.online)return hide()
 if([2,5,7,13].includes(d.scene)&&d.hot&&d.helpUntil>Date.now()){
   mount('keys',d);put('tag',d.paused?'已暂停记录':'快捷键')
   Object.keys(actionNames).forEach((op,i)=>{
     if(op==='drill'){
       active('bind'+i,!!d.hot.drill)
       active('op'+i,!!d.hot.drill)
     }
     put('bind'+i,d.hot[op]||({harder:'＋',easier:'−'})[op])
   })
   return
 }
 if([5,7,13].includes(d.scene)&&d.feedback?.brief&&Date.now()-d.feedback.at<2300){
   mount('brief',d);put('brief',d.feedback.message);return
 }
 if(d.paused&&!d.review)return hide()
 if(cfg.song&&!d.free&&[5,13].includes(d.scene)&&d.remaining?.celebrate){
   mount('finish',d)
   $('finishHud').hidden=false
   const r=d.remaining
   put('figures',numeric(r.songs)+' '+tr('局')+'　'+numeric(r.totalKeys)+' '+tr('键'),true)
   for(const [action,binding] of [['more','skip'],['stop','quit']]){
     const key=d.hot?.[binding]
     nodes.get(action).dataset.shortcut=key?'Ctrl + Alt + '+key:''
   }
   put('finishNote',d.feedback&&Date.now()-d.feedback.at<4500?d.feedback.message:'')
   return
 }
 if(cfg.song&&([5,13].includes(d.scene)||d.returned)&&d.remaining){mount(!d.free&&!d.pending&&d.cue?.startsWith('!')?'warning':'select',d);select(d);return}
 if(cfg.meter&&d.scene===2&&d.allowKps&&d.review)return renderReplay(d)
 if(cfg.meter&&d.scene===2&&d.allowKps&&(d.liveOffsets||d.showKps!==false||d.playStyle==='accuracy')&&d.playingMania!==false){
   mount(['lanes','accuracy'].includes(d.playStyle)?d.playStyle:'total',d);play(d);return
 }
 if(cfg.result&&d.showResults!==false&&d.scene===7&&d.resultMania!==false){
   const name=resultStyles.includes(d.resultStyle)?d.resultStyle:'summary'
   mount(!cfg.lanes&&['compare','fingerKps','fingerAcc','all'].includes(name)?'summary':name,d);result(d);return
 }
 hide()
}
if(demo){
 document.documentElement.style.colorScheme='dark'
 document.body.classList.toggle('previewMode',demo==='single')
 const apply=msg=>{
   if(msg.style){const {palette,...look}=msg.style;setPalette(palette);Object.assign(cfg,look);styles()}
   edit=!!msg.edit
   document.body.classList.toggle('editing',edit)
   if(msg.sample){
     if(window.parent!==window)loadLanguage(window.parent.document.documentElement.lang)
     lastPreview=msg.sample
     render(lastPreview)
   }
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

if(new URLSearchParams(location.search).get('menu')==='1'){
  startMenu({hud,mount,hide,put,nodes,appearance:(v,language)=>{
    if(language)loadLanguage(language)
    for(const key of Object.keys(cfg))if(v[key]!=null)cfg[key]=v[key]
    styles()
  }})
  return
}
const hasMenu=menuPresent(()=>feed.draw())
const base=defaults()
let plan=null,history=null,local=null,card=null,selection={},retryError='',copyTip=null
function updateResult(){
  if(!card||!plan?.last||!same(plan.last,card)||(plan.last.columns??4)!==card.columns)return
  const last=plan.last
  card=card.laneSource==='hud'?{...last,laneSource:'hud',byLane:withLaneScores(last.byLane,card.byLane)}:last
}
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
  const band=pickRange(c.stages[current],c,next)
  const advice=plan.advice?.id===next?.id&&plan.advice?.played===s.plays.length?plan.advice:null
  selection={columns:c.columns,advice,lnGroup:group?.label,free:s.free,countFree:c.countFree,next,band,remaining:remaining(s,c,pool),why:!next&&why?'在训练面板调整选曲范围。':'',notice:retryError}
}
const songMenu=quickMenu($('quickHud'),()=>!hasMenu()&&!feed.settling&&!hud.hidden&&['select','warning'].includes(style)&&[5,13].includes(feed.scene)&&local?.s.active?{
  next:selection.next,free:local.s.free,done:selection.remaining?.finished,back:plan?.canUndo,hot:plan?.hot,canDrill:plan?.canDrill,drilling:plan?.drilling
 }:null,async(op,d)=>{
   if(op==='copy'||op==='title'){
     const value=op==='copy'?d.next.bid:d.next.title
     try{await navigator.clipboard.writeText(String(value))}
     catch{throw Error('请在训练面板复制。')}
     copyTip={at:Date.now(),message:op==='copy'?'已复制谱面 ID':'已复制歌名'};feed.draw();return
   }
   await channel.quick(plan,op)
 },e=>{copyTip={at:Date.now(),message:e.message};feed.draw()})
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
 if(s&&s.date!==day()&&!frame.playingMania&&!frame.resultMania){local=null;selection={}}
 const active=!!s?.active
 const feedback=copyTip?.at>(plan?.feedback?.at||0)?copyTip:plan?.feedback
 const columns=frame.scene===2?frame.columns:frame.scene===7?card?.columns:local?.c.columns
 const prefs=columns===local?.c.columns?local?.c:plan?.displays?.[columns]
 if(!local?.c.multiKey&&columns&&columns!==4)return hide()
 render({...frame,...selection,cue:comparePick(selection.next,feed.song),columns,maxCps:prefs?.maxCps,laneOrder:prefs?.laneOrder,layouts:prefs?.layouts,active,paused:s?.paused,last:card,hot:plan?.hot,helpUntil:hasMenu()?0:helpUntil,feedback:feedback?.at>ignoreUntil?feedback:null})
 if(style==='keys'&&local){
   const song={...feed.song,scene:frame.scene},running=!!s?.active&&[5,13].includes(frame.scene)
   const tag=feedback?.at>ignoreUntil&&Date.now()-feedback.at<2500?put('tag',feedback.message):nodes.get('tag')
   paintActions({nodes,put,tag,plan,c:local.c,next:selection.next,local,running,song,done:selection.remaining?.celebrate})
 }
 songMenu.update()
}
const feed=new Feed({settings:()=>displaySettings(local?.c||base,cfg),session:()=>plan?.owner+'/'+plan?.state?.startedAt,recording:()=>!!local?.s.active&&!local.s.paused,paint:present,enter:()=>{card=null},finish:complete})
reviewLink(feed)
bindActions(hud,()=>({plan,local,song:{...feed.song,scene:feed.scene},channel}),()=>{
 helpUntil=0;ignoreUntil=Date.now();clearTimeout(helpTimer);feed.draw()
},message=>{copyTip={at:Date.now(),message};feed.draw()})
const channel=new Bridge(v=>{
  plan=v.plan;history=v.history;setPalette(plan?.cfg?.palette)
  if(plan?.language)loadLanguage(plan.language)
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
  updateResult()
  feed.draw()
},()=>{retryError='请在 tosu 里打开训练面板。'})
async function complete(d,meter){
 const at=d.at||Date.now(),sample=stats(meter.errors.filter(v=>Number.isFinite(v)&&Math.abs(v)<300).map(x=>x/d.rate))
 card={...sample,columns:d.columns,lanes:meter.match.summary(),byLane:meter.breakdown(d.span||d.sec,d),kps:meter.peak,mode:d.mode,seconds:d.sec,title:d.title||'本局',flags:d.flags,score:d.score,hits:d.hits,md:d.md,at,estimated:true,
  acc:acc(d.hits,d.flags),source:sample?'整体估算':'等待命中数据'}
 card.keys=measuredKeys(card.byLane,card.columns)
 const live=validLanes(card)
 if(live)card.laneSource='hud'
 updateResult()
 if(!local||!local.s.active||local.s.paused||d.watching||!d.mode)return
 const {c,s,pool}=local,identity=(d.user||d.account).trim().toLowerCase()
 if(c.columns!==d.columns||plan.owner&&identity&&profileId(signature(identity),c.columns)!==plan.owner)return
 const known=pool.find(x=>x.md===d.md&&x.mode===d.mode)
 const a=known||playedVariant(pool.find(x=>x.id===s.current),d)
 if(!a||!s.free&&progress(s,c).finished||!c.ranked&&d.ranked)return
 const r=rowFor({...d,at},a,s,c,meter)
 if(!r)return
 if(live)r.laneSource='hud'
 if(!add(s,r,c)&&!(live&&s.plays.some(x=>same(x,r))))return
 for(const key of ['dan','tag','sustain','pattern','lnMark','mark','mode','seconds','keys','kps','byLane'])if(card[key]==null)card[key]=r[key]
 const rows=history?.date===s.date&&history?.owner===plan.owner?history.rows.slice(-159):[]
 const index=rows.findIndex(x=>same(x,r))
 if(index<0)rows.push(r)
 else if(live&&rows[index].laneSource!=='hud')rows[index]=r
 else return
 for(let i=0;i<rows.length-3;i++){
    if(!rows[i].holdTiming)continue
    const {holdTiming,holdSource,...summary}=rows[i]
    rows[i]=summary
  }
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
