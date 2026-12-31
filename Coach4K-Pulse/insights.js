import {hasKind} from './kind.js'
import {gradeScale,mod,rates,playMode} from './plan.js?v=250'
import {availableScores,performancePair,scoreRows,scoreLevel} from './progressScores.js'
import {overview} from './review.js?v=250'

export const skills=['Jack','Stream','Speed','Tech','Stamina','LN']
export const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null
export const median=a=>{
 if(!a.length)return null
 const v=a.slice().sort((x,y)=>x-y),i=v.length>>1
 return v.length%2?v[i]:(v[i-1]+v[i])/2
}
export const validAcc=r=>r.complete!==false&&Number.isFinite(r.acc)&&r.acc>=0&&r.acc<=100
export function rateLabel(r){
 const base=r.mode?.split(' ')[0]||'NM'
 const key=mod(r.flags)||'NM'
 const speed=key==='NM'?base:key
 const expected=speed==='NC'?1.5:rates[speed]
 const mode=r.mode?.includes('+')?r.mode:playMode(speed,r.flags)
 const custom=Number.isFinite(r.rate)&&r.rate>0&&(!expected||Math.abs(expected-r.rate)>.0005)
 return mode+(custom?' ×'+Number(r.rate.toFixed(3)):'')
}
export const chartKey=r=>[r.md,r.flags??0,rateLabel(r)].join(':')
export function group(rows,by){
 const map=new Map()
 for(const r of rows){
   const key=by(r)
   if(key==null)continue
   if(!map.has(key))map.set(key,[])
   map.get(key).push(r)
 }
 return map
}
export const daysBefore=(date,n)=>new Date(Date.parse(date+'T00:00:00Z')-n*86400000).toISOString().slice(0,10)
export function historyRows(days,date,cols){
 return Object.values(days).filter(d=>d.date<=date&&d.plays?.length)
 .sort((a,b)=>a.date.localeCompare(b.date))
 .flatMap(d=>d.plays.filter(r=>(r.columns??4)===cols).map(r=>({...r,date:d.date})))
 .sort((a,b)=>a.date.localeCompare(b.date)||a.at-b.at)
}
export function splitRange(rows,date,n){
 if(!n)return {now:rows,prior:[],start:rows[0]?.date||date}
 const start=daysBefore(date,n-1),before=daysBefore(start,n)
 return {now:rows.filter(r=>r.date>=start&&r.date<=date),prior:rows.filter(r=>r.date>=before&&r.date<start),start}
}
export function rankPoint(r){
 const ln=r.tag==='LN',scale=gradeScale(r.columns??4,ln)
 const idx=scale.steps.indexOf(ln?r.lnGrade:r.grade)
 return idx<0?null:idx
}
export function rankLabel(cols,tag,pos){
 const s=gradeScale(cols,tag==='LN')
 return pos==null?'—':s.label(s.steps[Math.max(0,Math.min(s.steps.length-1,Math.round(pos)))])||'—'
}
export function peakTier(rows,goal){
 let peak=null
 for(const r of rows){
   if(!validAcc(r)||r.acc<goal)continue
   const value=rankPoint(r)
   if(value!=null&&(!peak||value>peak.value||value===peak.value&&r.acc>peak.r.acc))peak={r,value}
 }
 return peak
}
export function tierBests(now,older,goal){
 const a=group(now,r=>r.tag),b=group(older,r=>r.tag),out=[]
 for(const [tag,rows] of a){
   const best=peakTier(rows,goal),prior=peakTier(b.get(tag)||[],goal)
   if(best&&prior&&best.value>prior.value)out.push({...best,old:prior.value,diff:best.value-prior.value})
 }
 return out.sort((x,y)=>y.diff-x.diff)
}
export function tierTracks(rows,cols,goal=95){
 const tracks=[]
 for(const family of ['RC','LN']){
   const ln=family==='LN'
   const match=r=>(r.columns??4)===cols&&(r.tag==='LN')===ln&&validAcc(r)&&r.acc>=goal&&rankPoint(r)!=null
   const n=new Set(rows.filter(match).map(r=>r.md)).size
   if(!n)continue
   const format=v=>rankLabel(cols,family,v)
   const day=items=>peakTier(items.filter(match),goal)?.value??null
   tracks.push({key:ln?'tierLN':'tier',score:'tier',family,goal,title:family+' 达标最高档 '+goal+'%',format,match,day,pair:{n}})
 }
 return tracks
}
export function comparable(now,prior){
 // Compare equal-weight grade/Mod strata so changes in playlist difficulty do not dominate.
 const key=r=>{const level=rankPoint(r);return level==null?null:[r.tag,level,r.flags??0,rateLabel(r)].join('/')}
 const a=group(now.filter(validAcc),key),b=group(prior.filter(validAcc),key)
 const deltas=[]
 for(const [id,rows] of a)if(b.has(id))deltas.push(avg(rows.map(r=>r.acc))-avg(b.get(id).map(r=>r.acc)))
 return {change:avg(deltas),groups:deltas.length}
}
export function ability(rows){
 const ranked=rows.filter(r=>validAcc(r)&&rankPoint(r)!=null)
 const groups=group(ranked,chartKey)
 // Each chart version has one vote, even after many retries. Use positions, not raw IDs.
 const pos=median([...groups.values()].map(xs=>median(xs.map(r=>rankPoint(r)+Math.max(-5,Math.min(4,(r.acc-95)*.65))))))
 const dan=(rows[0]?.columns??4)===4?performancePair(rows,[],'dan'):null
 const mapped=scoreLevel(dan?.now,rows[0]?.tag)
 return {pos:mapped??pos,count:mapped==null?groups.size:dan.n,fromDan:mapped!=null}
}
export function profiles(now,prior){
 return skills.map(tag=>{
   const rows=now.filter(r=>hasKind(r,tag)),last=prior.filter(r=>hasKind(r,tag))
   const rated=rows.filter(validAcc),level=ability(rows),old=ability(last)
   const summary=overview(rows)
   const cols=rows[0]?.columns??last[0]?.columns??4
   const scores=scoreRows(rows,last,cols)
   return {tag,rows,previous:last,level,summary,old,scores,matched:comparable(rows,last),complete:rated.length,
     delta:level.count>=3&&old.count>=3?Math.round(level.pos)-Math.round(old.pos):null,
     days:[...group(rows,r=>r.date)].map(([date,v])=>({date,...overview(v),pos:ability(v).pos,
       ...Object.fromEntries(availableScores(cols).map(k=>[k,performancePair(v,[],k).now]))}))}
 })
}
