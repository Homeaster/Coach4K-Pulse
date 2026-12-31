import {patternHits,patternsFor,indexed} from './patterns.js'
import {mod} from './plan.js?v=250'
import {ability,rankLabel,profiles} from './insights.js'
import {scoreOf,primaryScore,scoreNames,availableScores} from './progressScores.js'

export function patternSource(r,ranks){
 const speed=Number.isInteger(r.flags)?mod(r.flags):({NM:'NM',DT:'DT',NC:'DT',HT:'HT'})[r.mode]
 if(!speed)return
 const grade=ranks?.get(r.md+':'+speed)
 if(indexed(grade)&&(grade.columns??4)===(r.columns??4))return grade
 return indexed(r)?r:null
}
export function byPattern(selected,trainer,min=5){
 const options=new Map(patternsFor(trainer.config.columns).map(p=>[p.id,{...p,rows:[],old:[]}]))
 const append=(rows,key)=>{
   for(const r of rows){
     const grade=patternSource(r,trainer.ranks)
     for(const id of patternHits(grade,min))options.get(id)?.[key].push(r)
   }
 }
 append(selected.rows,'rows')
 append(selected.previous||[],'old')
 return [...options.values()].filter(p=>p.rows.length).sort((a,b)=>b.rows.length-a.rows.length)
}
const measures={pos:'能力档位',acc:'ACC',gold:'彩率',bias:'偏移',keys:'按键数'}
export function growth(ctx,selected,state){
 const {cols,text,sign,fmt,num,pct,trainer,lineChart,deltaInk}=ctx,skill=selected.tag
 const options=byPattern(selected,trainer,state.min)
 const detail=options.find(p=>p.id===state.id)
 if(!detail)state.id=''
 const view=detail?profiles(detail.rows,detail.old).find(a=>a.tag===skill):selected
 const score=availableScores(cols),best=primaryScore(cols,view.rows)
 const fields={...Object.fromEntries(score.map(k=>[k,scoreNames[k]])),...measures}
 const metric=Object.hasOwn(fields,state.metric)&&view.days.some(d=>Number.isFinite(d[state.metric]))?state.metric:best||(view.days.some(d=>d.pos!=null)?'pos':'acc')
 const print=metric==='pos'?v=>rankLabel(cols,skill,v):metric==='bias'?v=>sign(v,2,' ms'):metric==='keys'?num:score.includes(metric)?v=>fmt(v):pct
 const pair=view.scores[metric]
 const single=state.plays??(view.days.length<2&&view.rows.length>1)
 const series=single?view.rows.map(r=>{
   const total=r.hits?.reduce((a,b)=>a+b,0)
   const v=score.includes(metric)?scoreOf(r,metric):metric==='pos'?ability([r]).pos:metric==='bias'?(r.n>0?r.mean:null):
    metric==='keys'?r.keys:metric==='gold'?(total?100*r.hits[5]/total:null):r.acc
   return {r,date:r.date,label:view.days.length>1?r.date.slice(5):r.time?.slice(0,5),v}
 }):view.days.map(d=>({...d,v:d[metric]}))
 const hasOptions=options.length||state.min>1&&selected.rows.some(r=>indexed(patternSource(r,trainer.ranks)))
 const choice=hasOptions?`<select id="growthPattern" aria-label="细分键型"><option value="">全部排列</option>${options.map(p=>`<option value="${p.id}" ${detail===p?'selected':''}>${text(p.name)}　${p.rows.length}</option>`).join('')}</select>`:''
 const threshold=hasOptions?`<select id="growthCoverage" aria-label="最低覆盖率">${[1,5,10,20,40].map(n=>`<option value="${n}" ${state.min===n?'selected':''}>覆盖 ≥ ${n}%</option>`).join('')}</select>`:''
 const menu=choice?choice+threshold+'<small>实验性</small>':(trainer.patternIndex?.summary().versions?'<button type="button" id="growthScan" class="link">计算详细键型</button>':'')
 const desc=pair?`<span>${scoreNames[metric]} <b>${fmt(pair.now)}</b></span>${pair.before!=null?`<span>上期 ${fmt(pair.before)}</span>`:''}${pair.change!=null?`<b class="${deltaInk(pair.change)}">${sign(pair.change)}</b>`:''}`:''
 const zoom=metric==='dan'?`<button type="button" class="link" id="danZoom" aria-pressed="${state.zoom}" aria-label="${state.zoom?'恢复纵轴':'放大纵轴'}">${state.zoom?'还原':'放大'}</button>`:''
 const label=p=>p.r?[p.date,p.r.time,p.r.title,p.r.mode,p.r.complete===false?'未完成':''].filter(Boolean).join('　'):p.date+'　'+p.complete+' 局'
 return `<div class="jTitle growthHead"><div class="actions"><h3>${skill} 成长</h3>${menu}${menu?'<button type="button" class="expInfo" aria-label="细分键型说明" data-explain="patterns" aria-haspopup="dialog">!</button>':''}</div>
 <div class="actions"><button class="small" data-skill-view="daily" aria-pressed="${!single}">按天</button><button class="small" data-skill-view="plays" aria-pressed="${single}">逐曲</button></div></div>
 <div class="growthStats"><div>${desc}<span>${view.complete} 局</span><span>${new Set(view.rows.map(r=>r.md)).size} 张谱</span></div>
 <div class="actions">${Object.entries(fields).map(([k,v])=>`<button class="small" data-measure="${k}" aria-pressed="${metric===k}" ${view.days.some(d=>Number.isFinite(d[k]))?'':'disabled'}>${v}</button>`).join('')}${zoom}</div></div>`+
 lineChart(series,label,print,skill+' '+fields[metric],metric==='dan'&&!state.zoom?[0,19]:null)
}
export function bindGrowth(ctx,state){
 const {root,draw}=ctx
 const pattern=root.querySelector('#growthPattern'),min=root.querySelector('#growthCoverage')
 if(pattern)pattern.onchange=()=>{state.id=pattern.value;draw()}
 if(min)min.onchange=()=>{state.min=Number(min.value);draw()}
 const scan=root.querySelector('#growthScan')
 if(scan)scan.onclick=()=>document.querySelector('[data-pattern-scan]')?.click()
}
