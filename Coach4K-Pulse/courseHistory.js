import {acc} from './plan.js?v=250'
import {courseResults} from './course.js'

export function courseSeries(course,attempts,part=-1){
 const points=[]
 for(const r of attempts.slice().reverse()){
   const v=part<0?acc(r.hits,r.flags):courseResults(course,r)[part]?.value
   if(!Number.isFinite(v))continue
   points.push({date:r.date,r,v})
 }
 const peak=points.reduce((best,p)=>best&&best.v>p.v?best:p,null)
 const latest=points.at(-1)
 return {points,latest,peak,delta:points.length>1?latest.v-points.at(-2).v:null}
}
export function courseHistory(ctx,course,state,attempts){
 if(!attempts.length)return ''
 const {text,pct,sign,deltaInk,lineChart}=ctx
 const index=Number.isInteger(state.part)&&course.parts[state.part]?state.part:-1
 const {points,latest,peak,delta}=courseSeries(course,attempts,index)
 const list=course.parts.map((p,i)=>`<option value="${i}" ${index===i?'selected':''}>${text(p.name||'第 '+(i+1)+' 首')}　${p.tag}</option>`).join('')
 state.points=points
 const title=index===-1?'整套 ACC':course.parts[index].tag+' ACC'
 const stamp=p=>p.date+'　'+p.r.time
 const curve=lineChart(points,stamp,pct,title)
 return `<section id="courseHistory"><div class="jTitle"><div class="actions"><h3>挑战走势</h3><select id="coursePart" aria-label="分曲走势"><option value="-1">整套 ACC</option>${list}</select></div>
 ${latest?`<div class="actions"><small>最近 ${pct(latest.v)}</small>${delta!=null?`<b class="${deltaInk(delta)}">${sign(delta)}</b>`:''}
 <button class="small" id="courseBest">最高 ${pct(peak.v)}</button></div>`:''}</div>${curve}</section>`
}
export function bindCourseHistory(root,state,draw,selected){
 const panel=root.querySelector('#courseHistory')
 if(!panel)return
 panel.querySelector('#coursePart').onchange=e=>{state.part=Number(e.target.value);draw()}
 const current=state.points.findIndex(p=>p.r===selected)
 if(current>=0){
   const target=panel.querySelector('[data-index="'+current+'"]')
   target?.setAttribute('aria-current','true')
   panel.querySelector('.jReadout').textContent=target.title
 }
 const jump=i=>{
   const p=state.points[i]
   if(!p)return
   state.at=p.r.at
   draw()
 }
 const best=panel.querySelector('#courseBest')
 if(best)best.onclick=()=>jump(state.points.reduce((best,p,i,all)=>all[best].v>p.v?best:i,0))
 for(const btn of panel.querySelectorAll('[data-index]'))btn.onclick=()=>jump(+btn.dataset.index)
}
