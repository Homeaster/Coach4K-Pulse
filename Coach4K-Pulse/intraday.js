import {prepareDay,dayMetrics,dayGroups,dayScale,dayValue,dayPath} from './daySeries.js'
import {skills} from './insights.js'
import {kindMarkup,hasKind} from './kind.js'
import {tr} from './i18n.js'

const colors={Jack:'#8ec7fc',Stream:'#70dbc0',Speed:'#ffd279',Tech:'#bd9dfa',Stamina:'#f993a0',LN:'#69d8f4',All:'var(--acid)',Other:'var(--sub)'}
const sizes=[1,2,3,5,8,12,20,30,50,75,100,150,200,300,500,750,1000]
const serial=(a,b)=>a===b?'#'+a:'#'+a+'–'+b
const pos=n=>+n.toFixed(3)
const tone=tag=>'--day-tone:'+colors[tag]
const tagName=tag=>tag==='Other'?tr('其他'):tag
const scaleText=scale=>scale==='all'?'':scale
const minSize=n=>sizes.filter(step=>step===1||step<n)
function linesFor(track,slots,metric,columns,joined,nodes,esc){
 const {y,ticks,low,high}=dayScale(track,metric,columns)
 const format=v=>dayValue(v,metric,columns,track.scale,true)
 const axis=ticks.map((n,i)=>'<span style="bottom:'+(i*25)+'%">'+esc(format(n))+'</span>').join('')
 const zero=metric==='bias'&&low<0&&high>0?'<i class="dayZero" style="top:'+pos(y(0))+'%"></i>':''
 const dots=track.points.map(p=>{
   const a=p.members[0],b=p.members.at(-1),i=nodes.push(p)-1
   p.x=pos((p.slot+.5)*100/slots);p.y=pos(y(p.value))
   const title=joined?serial(a.num,b.num):'#'+a.num+' '+a.r.title
   const aria=title+' '+tagName(p.tag)+' '+dayValue(p.value,metric,columns,track.scale)
   const review=!joined?' data-review="'+a.index+'"':''
   const cls=p.value==null?' void':p.partial&&!joined?' partial':''
   return '<button type="button" data-dot="'+i+'" class="dayDot'+cls+'" aria-label="'+esc(aria)+'"'+review+
     ' style="'+tone(p.tag)+';left:'+p.x+'%;top:'+(p.value==null?100:p.y)+'%"><i></i></button>'
 }).join('')
 const curves=[...track.lines].map(([tag,list])=>'<path style="'+tone(tag)+'" d="'+dayPath(list,joined)+'"/>').join('')
 const grid=ticks.map((n,i)=>'<i class="dayRule" style="bottom:'+(i*25)+'%"></i>').join('')
 return '<div class="dayTrack" data-scale="'+track.scale+'">'+
  '<div class="dayAxis"><b>'+scaleText(track.scale)+'</b>'+axis+'</div>'+
  '<div class="dayTrace">'+grid+zero+'<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'+curves+'</svg>'+dots+'</div></div>'
}
function axisFor(playable,size,slots){
 const ticks=[],stride=Math.ceil(slots/10)
 for(let i=0;i<slots;i+=stride){
   const n=playable[i*size].num,end=playable[Math.min((i+1)*size,playable.length)-1].num
   ticks.push('<span style="left:'+pos((i+.5)*100/slots)+'%">'+serial(n,end)+'</span>')
 }
 return '<div class="dayTicks">'+ticks.join('')+'</div>'
}
export function intraday(root,esc){
 let rows=[],metric='level',filter='',size=1,nodes=[],columns=4,pinned=-1
 const find=q=>root.querySelector(q)
 const labels=()=>Object.entries(dayMetrics).filter(([key])=>rows.some(r=>r[key]!=null))
 function detail(i,focus=false){
   const p=nodes[i]
   if(!p)return
   const element=find('[data-dot="'+i+'"]')
   const current=find('.dayDot.chosen')
   if(current!==element){
     current?.classList.remove('chosen')
     element.classList.add('chosen')
   }
   if(focus){element.focus({preventScroll:true});element.scrollIntoView({block:'nearest',inline:'center'})}
   const a=p.members[0],r=a.r,last=p.members.at(-1),unit=dayValue(p.value,metric,columns,p.scale)
   const indicator='<b style="'+tone(p.tag)+'">'+(size>1?scaleText(p.scale)||tr('整体'):r.tag?kindMarkup(r,esc):esc(tagName(p.tag)))+'</b>'
   const num='<span class="daySerial">'+serial(a.num,last.num)+'</span>'
   let meta,highlight
   if(size===1){
     const name=esc(r.title||'—'),diff=esc(r.diff||'')
     const fields=[dayValue(a.level,'level',columns,a.scale),r.mode,dayValue(a.acc,'acc',columns,a.scale)]
     if(metric!=='level'&&metric!=='acc')fields.push(unit)
     if(r.complete===false)fields.push(tr('未完成'))
     highlight=fields.filter(Boolean).map(n=>'<span>'+esc(n)+'</span>').join('')
     meta='<span>'+esc(r.time||'')+'</span><strong translate="no" title="'+name+' / '+diff+'">'+name+' <small>'+diff+'</small></strong>'
   }else{
     const times=[a.r.time,last.r.time].filter(Boolean)
     meta='<strong>'+esc([...new Set(times)].join(' – '))+'</strong>'
     highlight='<span>'+tr(p.count+' 局')+'</span><span>'+tr(dayMetrics[metric])+'　'+esc(unit)+'</span>'
   }
   const action=size===1?'data-review="'+a.index+'"':'data-unfold="'+i+'"'
   find('.dayRead').innerHTML=num+indicator+meta+'<div>'+highlight+'</div><button type="button" class="link" '+action+'>'+(size===1?tr('详情'):tr('展开'))+' ↗</button>'
 }
 function show(){
   root.hidden=!rows.length
   if(!rows.length){root.replaceChildren();nodes=[];return}
   const metrics=labels()
   if(!metrics.some(([k])=>metric===k))metric=metrics[0]?.[0]||'level'
   const tags=[...skills,'Other'].map(k=>[k,rows.filter(a=>k==='Other'?a.tag===k:hasKind(a.r,k)).length]).filter(([,n])=>n)
   if(!tags.some(([k])=>k===filter))filter=''
   const n=filter?tags.find(([k])=>k===filter)[1]:rows.length
   const steps=minSize(n)
   if(!steps.includes(size))size=steps.at(-1)
   const {slots,joined,tracks,playable}=dayGroups(rows,metric,size,filter)
   const overall=steps.find(v=>v>=Math.max(2,n/10))||steps.at(-1)
   nodes=[]
   const paths=tracks.map(track=>linesFor(track,slots,metric,columns,joined,nodes,esc)).join('')
   const choices=metrics.map(([k,v])=>'<option value="'+k+'"'+(k===metric?' selected':'')+'>'+tr(v)+'</option>').join('')
   const legend=[['',rows.length],...tags].map(([k,count])=>'<button type="button" data-day-kind="'+k+'" style="'+tone(k||'All')+'" aria-pressed="'+(filter===k)+'">'+(k?'<i></i>'+tagName(k):tr('全部'))+' <span>'+count+'</span></button>').join('')
   const changer=(val,label,active,disabled=false)=>'<button type="button" data-group-size="'+val+'"'+(active==null?'':' aria-pressed="'+active+'"')+(disabled?' disabled':'')+'>'+label+'</button>'
   const zoom=steps.indexOf(size)
   const controls=changer(1,tr('逐曲'),!joined)+changer(overall,tr('整体'),joined,steps.length===1)+
     '<div class="dayZoom">'+changer(steps[zoom+1]||size,'−',null,zoom>=steps.length-1)+'<span>'+tr(size+' 局')+'</span>'+changer(steps[zoom-1]||1,'+',null,!zoom)+'</div>'
   root.innerHTML='<div class="dayHead"><h3>'+tr('日内曲线')+'</h3><select id="dayMetric" aria-label="'+tr('曲线指标')+'">'+(choices||'<option value="level">'+tr(dayMetrics.level)+'</option>')+'</select>'+
     '<div class="dayModes">'+controls+'</div></div><div class="dayLegend">'+legend+'</div>'+
     '<div class="dayScroll"><div class="dayCanvas" style="min-width:'+(slots*16+128)+'px">'+paths+axisFor(playable,size,slots)+'</div></div><div class="dayRead"></div>'
   const buttons=root.querySelectorAll('.dayZoom button')
   buttons[0].setAttribute('aria-label',tr('缩小'));buttons[1].setAttribute('aria-label',tr('放大'))
   pinned=nodes.reduce((latest,p,i)=>p.slot>nodes[latest].slot?i:latest,0)
   detail(pinned)
 }
 function unfold(i){
   const anchor=nodes[i]?.members[0]?.index
   size=1;show()
   pinned=nodes.findIndex(p=>p.members[0].index===anchor)
   detail(pinned,true)
 }
 root.addEventListener('change',e=>{
   if(e.target.id!=='dayMetric')return
   metric=e.target.value;show();find('#dayMetric').focus({preventScroll:true})
 })
 root.addEventListener('click',e=>{
   const b=e.target.closest('button')
   if(!b||b.hasAttribute('data-review'))return
   e.stopPropagation()
   const d=b.dataset
   if(d.dayKind!=null){filter=filter===d.dayKind?'':d.dayKind;show()}
   else if(d.groupSize!=null){size=Number(d.groupSize);show()}
   else if(d.unfold!=null||d.dot!=null)unfold(Number(d.unfold??d.dot))
 })
 const preview=e=>{
   const b=e.target.closest('[data-dot]')
   if(!b||e.relatedTarget instanceof Node&&b.contains(e.relatedTarget))return
   pinned=Number(b.dataset.dot);detail(pinned)
 }
 root.addEventListener('mouseover',preview)
 root.addEventListener('focusin',preview)
 root.addEventListener('keydown',e=>{
   if(!e.target.closest('[data-dot]')||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return
   e.preventDefault();e.stopPropagation()
   const order=nodes.map((p,i)=>i).sort((a,b)=>nodes[a].slot-nodes[b].slot)
   const pos=order.indexOf(pinned)+(e.key==='ArrowRight'?1:-1)
   pinned=e.key==='Home'?order[0]:e.key==='End'?order.at(-1):order[Math.max(0,Math.min(order.length-1,pos))]
   detail(pinned,true)
 })
 return (records,k=4)=>{
   rows=prepareDay(records)
   if(k!==columns){metric='level';size=1;filter=''}
   columns=k;show()
 }
}
