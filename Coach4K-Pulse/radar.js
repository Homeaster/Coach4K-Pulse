import {gradeScale} from './plan.js?v=250'
import {rankLabel} from './insights.js'
export function axes(stats,columns){
 return stats.map(s=>{
   const last=gradeScale(columns,s.tag==='LN').steps.length-1
   const value=x=>x.pos==null?null:Math.max(0,Math.min(last,x.pos))/last
   return {tag:s.tag,now:value(s.level),before:value(s.old),label:rankLabel(columns,s.tag,s.level.pos),previous:rankLabel(columns,s.tag,s.old.pos)}
 })
}
export function radar(stats,cols,focus,esc){
 const fields=axes(stats,cols),n=fields.length
 const xy=(i,r)=>[187+111*r*Math.sin(i*2*Math.PI/n),177-111*r*Math.cos(i*2*Math.PI/n)].map(x=>+x.toFixed(2))
 const grid=[.25,.5,.75,1].map(r=>`<polygon points="${fields.map((_,i)=>xy(i,r).join(',')).join(' ')}"/>`).join('')
 const spokes=fields.map((_,i)=>`<path d="M187 177 L${xy(i,1).join(' ')}"/>`).join('')
 const prev=fields.some(x=>x.before!=null)
 function area(key){
   const values=fields.map((s,i)=>s[key]==null?null:xy(i,s[key]))
   const closed=values.every(Boolean)
   const path=closed?`<polygon points="${values.map(p=>p.join(',')).join(' ')}"/>`:
     values.map((p,i)=>p&&values[(i+1)%n]?`<path d="M${p.join(' ')} L${values[(i+1)%n].join(' ')}"/>`:'').join('')
   const circles=values.map((p,i)=>p?`<circle cx="${p[0]}" cy="${p[1]}" r="${fields[i].tag===focus?5:3.1}"/>`:'').join('')
   return `<g class="jr-${key}">${path}${circles}</g>`
 }
 const names=fields.map((s,i)=>{
   const [x,y]=xy(i,1.30)
   return `<button class="jrAxis" type="button" data-radar-skill="${s.tag}" aria-pressed="${s.tag===focus}" title="${esc(s.tag+'　'+s.label+(s.before==null?'':'　上期 '+s.previous))}" style="left:${x/374*100}%;top:${y/354*100}%">${s.tag}<b>${esc(s.label)}</b></button>`
 }).join('')
 return `<section class="jrCard" aria-label="能力雷达图"><div class="jrStage"><svg viewBox="0 0 374 354" aria-hidden="true"><g class="jrGrid">${grid}${spokes}</g>${area('before')}${area('now')}</svg>${names}</div><div class="jrLegend"><span>本期</span>${prev?'<span>上期</span>':''}</div></section>`
}
