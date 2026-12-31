import {growth,bindGrowth} from './growth.js'
import {scoreNames,availableScores} from './progressScores.js'
import {courseView} from './challenge.js'
import {courseFamily,localCourses} from './course.js'
import {holdCounts,holdView} from './holdTiming.js'
import {songView} from './songHistory.js'
import {chartKey} from './insights.js'
import {reportView} from './report.js'
import {formView} from './form.js'
import {trainingNeeds,needText} from './weak.js'
import {locale} from './i18n.js'
import {radar} from './radar.js'
import {historyRows,splitRange,profiles,rankLabel} from './insights.js'
const $=id=>document.getElementById(id)
export const text=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
export const fmt=(n,p=2,s='')=>Number.isFinite(n)?n.toFixed(p)+s:'—'
import {accText} from './accuracy.js'
export const pct=accText
export const sign=(v,p=2,s='')=>Number.isFinite(v)?(v>0?'+':'')+fmt(v,p,s):'—'
export const num=n=>Number.isFinite(n)?n.toLocaleString('en-US'):'—'
export const deltaInk=v=>v>=.005?'green':v<=-.005?'red':''
export const tile=(name,value,desc='',diff=null)=>`<div class="jTile"><small>${text(name)}</small><strong>${text(value)}</strong><span class="${deltaInk(diff)}">${text(desc)}</span></div>`
export const empty=label=>`<p class="jBlank">${text(label)}</p>`
export function lineChart(points,label,print,aria='',bounds){
 const data=points.filter(p=>Number.isFinite(p.v))
 if(!data.length)return empty('暂无可对比的记录')
 const min=bounds?.[0]??Math.min(...data.map(p=>p.v)),max=bounds?.[1]??Math.max(...data.map(p=>p.v))
 const y=v=>min===max?71:124-(Math.max(min,Math.min(max,v))-min)*106/(max-min)
 const levels=bounds?[19,15,10,5,0]:null
 const l=12,r=988,gap=(r-l)/Math.max(1,data.length-1)
 const coords=data.map((p,i)=>[data.length===1?500:l+i*gap,y(p.v)])
 const step=Math.max(1,Math.ceil(data.length/8))
 const dots=data.map((p,i)=>{
    const [x,y]=coords[i],title=label(p)+'　'+print(p.v)
    return `<button type="button" style="left:${x/10}%;top:${100*y/142}%" class="jPoint" aria-label="${text(title)}" data-index="${i}" title="${text(title)}"><i></i></button>`
 }).join('')
 const marks=data.map((p,i)=>i===data.length-1||!(i%step)&&i<data.length-step?`<small style="left:${coords[i][0]/10}%">${text(p.label||p.date?.slice(5))}</small>`:'').join('')
 return `<div class="jChart"><div class="jAxis${levels?' fixedDan':''}">${levels?levels.map(n=>`<span style="top:${y(n)/142*100}%">${n}</span>`).join(''):`<span>${text(print(max))}</span><span>${min===max?'':text(print(min))}</span>`}</div>
 <div class="jPlot" role="group" aria-label="${text(aria)}"><svg viewBox="0 0 1000 142" preserveAspectRatio="none" aria-hidden="true"><path d="${levels?levels.map(n=>'M0 '+y(n)+'H1000').join(' '):'M0 18H1000 M0 71H1000 M0 124H1000'}" stroke="var(--border)" stroke-dasharray="5 4"/><polyline points="${coords.map(p=>p.join(',')).join(' ')}" fill="none" stroke="var(--blue)" stroke-width="2.4" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>${dots}${marks}</div></div><p class="jReadout" aria-live="polite">${text(label(data.at(-1))+'　'+print(data.at(-1).v))}</p>`
}
export function journal(trainer,notify,command,favButton,openPlay){
 const root=$('journal'),tabs=$('analysisTabs'),range=$('analysisDays')
 let challenge={}
 function extras(context,key,label,expanded,render,onToggle){
   const node=document.createElement('details')
   node.id=key;node.className='journalExtra'
   node.innerHTML=`<summary>${text(label)}</summary><div></div>`
   context.root.append(node)
   const sub={...context,root:node.lastElementChild,click:null}
   const fill=()=>{if(!sub.root.hasChildNodes())render(sub)}
   node.ontoggle=()=>{if(!node.isConnected)return;onToggle(node.open);if(node.open)fill()}
   node.open=expanded
   if(expanded)fill()
   node.addEventListener('click',e=>{
     const b=e.target.closest('button')
     if(b&&!b.disabled&&sub.click){e.stopPropagation();sub.click(b)}
   })
   return node
 }
 function courses(context,r){
   if(!localCourses(context.trainer).length)return
   const entry=context.trainer.catalog.get(r?.md)
   if(challenge.play!==r?.md){
     challenge.play=r?.md
     if(courseFamily(entry)){
       challenge={play:r.md,md:r.md,chart:r.md,flags:r.flags,open:true}
     }else challenge.open=false
   }
   context.root.querySelector('#courseAnalysis')?.remove()
   const block=extras(context,'courseAnalysis','段位分曲',!!challenge.open,
     sub=>courseView(sub,challenge),open=>{challenge.open=open})
   const track=context.root.querySelector('#songTrack')
   if(track)track.before(block)
 }
 const song={id:'',search:'',key:''}
 const reportSettings={metric:'',goal:95}
 const growthState={id:'',min:5,metric:'',plays:null,zoom:false}
 let page='daily',skill='Jack',date,owner,items=[],ctx
 let checkedHolds='',holdTask
 function restoreHolds(rows){
   const label=root.querySelector('#holdStatus')
   const dates=[...new Set(rows.map(r=>r.date))].reverse()
   const key=trainer.identity+'|'+dates.join(',')+'|'+rows.length+'|'+rows.at(-1).at
   const current=()=>page==='holds'&&label.isConnected&&root.closest('[data-view]')?.hidden!==true
   const pending=()=>{if(current())label.textContent=rows.length+' 局待补齐头尾时机'}
   if(checkedHolds===key||trainer.playing||trainer.sleeping||trainer.closed){pending();return}
   if(holdTask){holdTask.finally(()=>{if(current())restoreHolds(rows)});return}
   label.textContent='正在匹配本机回放'
   holdTask=(async()=>{
     let changed=0
     try{
       if(!await trainer.linkLocalReplays())return
       for(const d of dates){
         if(!current()||trainer.playing||trainer.closed||trainer.sleeping||trainer.repairing)return
         changed+=await trainer.recheck(true,d,true,current)
       }
       checkedHolds=key
     }catch{}finally{
       holdTask=null
       if(current()){if(changed)draw();else pending()}
     }
   })()
 }
 let exportRows
 function output(rows,zh,en){
   exportRows=rows
   const action=$('csv')
   if(!action)return
   action.textContent=locale()==='en'?en:zh
   action.disabled=!rows?.length
 }
 const draw=()=>{
   const cols=trainer.config.columns
   if(!date)return
   for(const b of tabs.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.sheet===page))
   const daily=page==='daily',replays=page==='replays'
   $('replayTools').hidden=!replays
   $('dayPanel').hidden=!daily
   root.hidden=range.hidden=daily||replays
   $('playsPanel').hidden=!daily||!trainer.days[date]?.plays?.length
   if(daily||replays||page==='form')output(trainer.days[date]?.plays?.filter(r=>(r.columns??4)===cols).reverse()||[],'导出当日','Export day')
   if(daily||replays){root.replaceChildren();return}
   const all=historyRows(trainer.days,date,cols),n=+range.value
   const part=splitRange(all,date,n),stats=profiles(part.now,part.prior)
   ctx={...part,all,n,cols,date,stats,trainer,notify,command,draw,root,text,fmt,pct,num,sign,tile,deltaInk,empty,lineChart,openSong,favButton,openPlay}
   range.hidden=page==='form'
   if(page==='holds'){
     output(part.now.filter(r=>r.complete&&holdCounts(r,trainer.catalog.get(r.md)).holds>0),'导出长条成绩','Export LN plays')
     ctx.restoreHolds=restoreHolds;return holdView(ctx)
   }
   if(page==='skills'||page==='report')output(part.now,'导出本期','Export period')
   if(page==='song'){
     output([],'导出单曲成绩','Export song')
     ctx.trackChanged=(r,rows)=>{output(rows||[],'导出单曲成绩','Export song');courses(ctx,r)}
     songView(ctx,song)
     if(!root.querySelector('#songTrack'))courses(ctx)
     return
   }
   if(page==='report')return reportView(ctx,reportSettings)
   if(page==='form')return formView(ctx)
   if(!stats.find(s=>s.tag===skill)?.rows.length)skill=stats.find(s=>s.rows.length)?.tag||skill
   items=stats
   const selected=items.find(s=>s.tag===skill)
   const scoring=availableScores(cols)
   const section=`<div class="jTitle"><h2>个人能力</h2><small>${cols}K　${part.start} 至 ${date}</small></div>`
   if(!part.now.length){root.innerHTML=section+empty('这段时间还没有训练记录');return}
   const en=locale()==='en',needs=trainingNeeds(part.now,part.prior)
   const name=v=>v.type==='gap'?(en?'Relative gap':'相对弱项'):(en?'Recent dip':'近期回落')
   const insights=needs.length?'<div class="practiceInsight" translate="no">'+needs.map(v=>
     '<button type="button" data-skill="'+v.tag+'"><b>'+v.tag+'</b>'+text(needText(v,en))+'<small>'+v.count+(en?' charts per period':' 张/期')+'</small></button>').join('')+'</div>':''
   const body=items.map(s=>{
     const cue=needs.find(v=>v.tag===s.tag)
     const hint=s.level.count===0?'暂无档位':s.level.count<3?'样本较少':s.level.count+' 个谱面版本'
       return `<tr ${s.rows.length?`data-skill-row="${s.tag}"`:''} class="${s===selected?'jSelected':''}"><td><button class="link" data-skill="${s.tag}" aria-pressed="${s===selected}" ${!s.rows.length?'disabled':''}>${s.tag}</button>${cue?'<span class="trendNote" translate="no">'+name(cue)+'</span>':''}</td><td title="${text(hint)}">${text(rankLabel(cols,s.tag,s.level.pos))}${s.level.count&&s.level.count<3?' <small>样本少</small>':''}</td>${scoring.map(k=>`<td>${fmt(s.scores[k]?.now)} <small class="${deltaInk(s.scores[k]?.change)}">${s.scores[k]?.change==null?'':sign(s.scores[k].change)}</small></td>`).join('')}<td>${s.complete}</td><td>${pct(s.summary.acc)}</td><td title="${s.matched.groups} 组">${sign(s.matched.change)}</td></tr>`
   }).join('')
   root.innerHTML=section+`<div class="jProfile">${radar(items,cols,skill,text)}<div class="tablewrap"><table><thead><tr><th>键型</th><th>参考档位</th>${scoring.map(k=>`<th>${scoreNames[k]}</th>`).join('')}<th>完整局</th><th>ACC</th><th>同档 Δ</th></tr></thead><tbody>${body}</tbody></table></div></div>
   `+insights+growth(ctx,selected,growthState)+
     `<details class="jInfo"><summary>计算方法</summary>雷达图按每个键型对应的档位表归一化，缺少成绩的轴留空。4K 优先按段位分换算档位。其他情况参考谱面难度与 ACC。段位分和 Etterna 各自取不同谱面的最好成绩，选最高 5 张的中位数。每期至少 3 张时按两期相同数量比较。同档 Δ 对比前一等长时段中相同键型、档位、Mod 的平均 ACC，单位为百分点。全部历史只展示趋势。</details>`
   bindGrowth(ctx,growthState)
 }
 const point=e=>{
   const b=e.target.closest('.jPoint')
   if(b)b.closest('.jChart').nextElementSibling.textContent=b.title
 }
 root.addEventListener('mouseover',point);root.addEventListener('focusin',point)
 tabs.onclick=e=>{const b=e.target.closest('[data-sheet]');if(b){if(b.dataset.sheet==='holds')checkedHolds='';page=b.dataset.sheet;draw()}}
 root.onclick=e=>{
   const b=e.target.closest('button')||e.target.closest('[data-skill-row]')?.querySelector('button[data-skill]')
   if(!b||b.disabled)return
   if(b.id==='danZoom'){growthState.zoom=!growthState.zoom;draw();return}
   if(ctx?.click)return ctx.click(b)
   if(b.dataset.skill||b.dataset.radarSkill){
     const keyboard=e.detail===0
     skill=b.dataset.skill||b.dataset.radarSkill;growthState.id='';draw()
     if(keyboard)root.querySelector('button[data-skill][aria-pressed=true]')?.focus({preventScroll:true})
   }
   if(b.dataset.measure){growthState.metric=b.dataset.measure;draw()}
   if(b.dataset.skillView){growthState.plays=b.dataset.skillView==='plays';draw()}
 }
 range.onchange=draw
 function openSong(r){
   page='song';song.id=chartKey(r);song.search='';song.key='';range.value='0';draw()
   tabs.scrollIntoView({block:'center'})
 }
 return {load(d){if(owner!==trainer.identity){owner=trainer.identity;challenge={};skill='Jack';page='daily';Object.assign(growthState,{id:'',min:5,metric:'',plays:null,zoom:false});reportSettings.metric=reportSettings.breakthrough='';song.key=song.search=song.id=''}date=d;draw()},
   recovery(){page='replays';draw();tabs.scrollIntoView({block:'center'})},
   song:openSong,exportSelection:()=>({rows:exportRows,start:exportRows?.[0]?.date||date})}
}
