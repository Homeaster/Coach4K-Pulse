import {rcKinds,paidKind,enabledFocus} from './kind.js'
import {isWindow} from './bottleneck.js'
import {resultAcc} from './accuracy.js'

export const tracks=[...rcKinds,'LN']
export const spans=[7,14,30]
export const goals=['build','steady','light']
const avg=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:null
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
const stamp=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)?Date.parse(s+'T00:00Z'):NaN
const gap=(a,b)=>(stamp(a)-stamp(b))/86400000
const validDate=s=>Number.isFinite(stamp(s))&&new Date(stamp(s)).toISOString().slice(0,10)===s
const score=r=>resultAcc(r).acc
const value=r=>r.tag==='LN'?r.lnGrade:r.grade
const eligible=(r,k)=>r&&(r.columns??4)===k&&!r.watching&&!r.free&&tracks.includes(paidKind(r))&&Number.isFinite(score(r))
function peers(a,b,chartA=a,chartB=b){
 const x=value(chartA),y=value(chartB)
 return paidKind(chartA)===paidKind(chartB)&&Number.isFinite(x)&&Number.isFinite(y)&&x!==0&&y!==0&&
   Math.abs(x-y)<=2&&!!(a.flags&(1<<29))===!!(b.flags&(1<<29))
}
const miss=r=>Number.isFinite(r.misspct)?r.misspct:r.hits?.length?100*r.hits[0]/Math.max(1,r.hits.reduce((a,b)=>a+b,0)):null
const density=r=>r.seconds>0&&r.keys>0?r.keys/r.seconds:0

export function validCycle(v,levels){
 return v===null||!!v&&typeof v==='object'&&spans.includes(v.days)&&goals.includes(v.goal)&&
   validDate(v.start)&&(v.track==='auto'||tracks.includes(v.track))&&
   (v.target===0||Number.isInteger(v.target)&&v.target>=-16&&v.target<=150&&v.track!=='auto'&&(!levels||levels(v.track).includes(v.target)))
}
export function validDrill(v){
 return v===null||!!v&&validDate(v.date)&&Number.isSafeInteger(v.at)&&v.at>0&&typeof v.md==='string'&&
   v.md.length>0&&v.md.length<=64&&tracks.includes(v.tag)&&
   (v.after===undefined||Number.isSafeInteger(v.after)&&v.after>=v.at)&&(v.sourceDay===undefined||validDate(v.sourceDay))
}

function rowsOf(t,limit){
 const list=[]
 for(const d of Object.values({...t.days,[t.s.date]:t.s})){
   const n=gap(t.s.date,d.date)
   if(n>=0&&n<limit)for(const r of d.plays)if(eligible(r,t.config.columns??4))list.push(r)
 }
 return list.sort((a,b)=>a.at-b.at)
}

export function readiness(recent,c,today=recent){
 const line=today.slice(-3),ok=line.filter(r=>r.complete)
 if(line.length<2)return {state:'observe',shift:0}
 const before=recent.filter(r=>r.complete&&r.at<line[0].at)
 const diffs=[]
 for(const r of ok){
   const similar=before.filter(a=>peers(a,r)).slice(-8)
   if(similar.length>=2)diffs.push(score(r)-avg(similar.map(score)))
 }
 const change=diffs.length>=2?avg(diffs):null
 const low=line.filter(r=>!r.complete||score(r)<c.lowAcc||miss(r)>c.miss).length
 if(low>=2||change!=null&&change<=-1.5)return {state:'ease',shift:-2,change}
 if(line.length===3&&ok.every(r=>score(r)>=c.highAcc&&miss(r)<=c.miss)&&ok.length===3&&
    !(change!=null&&change<-.5))return {state:'push',shift:1,change}
 return {state:'hold',shift:0,change}
}

// Similar charts follow the full chart. The loss window belongs to section practice.
function wholeChart(t,r){
 const chart=t.lookup?.get(r.md+':'+r.mode)
 return chart&&tracks.includes(paidKind(chart))?chart:r
}
export function drillFor(r,t,after,sourceDay){
 if(!r||r.free||r.watching||!Number.isFinite(score(r)))return null
 const tag=paidKind(wholeChart(t,r))
 const d={tag,date:t.s.date,at:r.at,md:r.md}
 if(after!=null)d.after=Math.max(r.at,after)
 if(sourceDay)d.sourceDay=sourceDay
 return validDrill(d)?d:null
}

export function suggestedRate(r,goal=95){
 const rate=Number.isFinite(r.rate)&&r.rate>0?r.rate:1
 const target=isWindow(r.focus)?r.focus.acc:score(r)
 const cut=!r.complete||target<goal-5?.12:target<goal-1?.08:target<goal+.5?.04:0
 return Math.round(clamp(rate*(1-cut),.5,2)*100)/100
}

export function drillAnchor(t,d=t.notebook?.drill){
 if(!validDrill(d)||!d)return
 const k=t.config.columns??4
 const days=d.sourceDay?[t.days[d.sourceDay]||t.s]:[t.s,...Object.values(t.days)]
 for(const day of days){
   const r=day.plays.find(a=>a.at===d.at&&a.md===d.md&&eligible(a,k))
   if(r)return r
 }
}
export function drillStatus(t,rows=rowsOf(t,8)){
 const d=t.notebook?.drill
 if(!d||!validDrill(d)||gap(t.s.date,d.date)<0||gap(t.s.date,d.date)>6)return
 const r=drillAnchor(t,d)
 if(!r)return
 const attempts=rows.filter(a=>a.at>(d.after??d.at)&&a.complete)
 const ref=attempts.find(a=>a.md===r.md&&(a.flags??0)===(r.flags??0)&&Math.abs((a.rate||1)-(r.rate||1))<.005)
 const done=ref&&r.complete&&score(ref)!=null
 const focus=isWindow(r.focus)?r.focus:null
 const chart=wholeChart(t,r),tag=paidKind(chart)
 const practiced=attempts.filter(a=>a.md!==d.md&&(!ref||a.at<ref.at)&&paidKind(wholeChart(t,a))===tag)
 const match=practiced.findLast(a=>peers(r,a,chart,wholeChart(t,a)))
 const stage=ref?'done':practiced.length>=2||t.s.date>d.date?'retest':'similar'
 const w=ref?.practiceResult
 const aligned=focus&&isWindow(w)&&w.start===focus.start&&w.end===focus.end&&w.source===focus.source&&w.count===focus.count
 return {stage,tag,at:d.at,md:d.md,flags:r.flags??0,mode:r.mode,rate:r.rate||1,grade:value(chart)||0,
  shape:chart.pattern,nps:chart.sec>0&&chart.count>0?chart.count/chart.sec:density(r),ln:chart.ln,round:practiced.length,title:r.title,
  suggested:suggestedRate(r),accuracy:score(r),delta:done?score(ref)-score(r):null,after:ref?score(ref):null,
  section:aligned?{acc:w.acc,miss:w.miss,delta:w.acc-focus.acc}:null,peerAcc:match?score(match):null,focus}
}

export function buildCoach(t){
 const {s,config:c,notebook:book={}}=t,cycle=book?.cycle
 const active=cycle&&validCycle(cycle)&&gap(s.date,cycle.start)>=0&&gap(s.date,cycle.start)<cycle.days
 if(!active&&!book?.drill)return null
 const rows=rowsOf(t,30),drill=drillStatus(t,rows)
 if(!active&&!drill)return null
 const today=new Set(s.plays),recent=rows.filter(a=>today.has(a)),form=readiness(rows.slice(-80),c,recent)
 if(!active)return {drill}
 const day=1+gap(s.date,cycle.start),fraction=(day-1)/(cycle.days-1)
 const recovery=day%7===6||day===cycle.days-1
 const stage=day===cycle.days?'retest':day===1?'baseline':recovery?'light':day%7===0?'check':cycle.goal
 const main=cycle.track
 const offTrack=main!=='auto'&&!enabledFocus(c,main)?main:undefined
 const track=main!=='auto'&&!offTrack?main:undefined
 const history=rows.filter(a=>(!track||paidKind(a)===track)&&a.complete&&Number.isFinite(value(a))&&value(a)!==0)
 const during=new Set(Object.values({...t.days,[s.date]:s}).filter(d=>d.date>=cycle.start).flatMap(d=>d.plays))
 const baseline=history.filter(a=>!during.has(a)).slice(-6)
 const base=avg((baseline.length?baseline:history.slice(0,5)).map(value))
 const aim=cycle.target&&base!=null?Math.round(base+(cycle.target-base)*fraction):cycle.target||0
 const desired=aim===0&&cycle.target?(cycle.target<0?-1:1):aim===2?3:aim||0
 const shift=stage==='light'?-2+Math.min(0,form.shift):stage==='retest'||stage==='check'?0:
   form.shift+(stage==='build'&&form.shift===0?1:0)
 // Keep the original ceiling and warm-up. A shortened session can only shrink during the same day.
 let load=stage==='light'?.65:stage==='check'||stage==='retest'?.85:1
 if(cycle.goal==='light')load=Math.min(load,.75)
 const key=[cycle.start,cycle.days,cycle.goal,cycle.target,cycle.track,s.date].join('/')
 if(form.state==='ease'&&recent.length>=2)load=Math.min(load,.75)
 if(key===s.coach?.key&&Number.isFinite(s.coach.load))load=Math.min(load,s.coach.load)
 if(offTrack)return {key,day,days:cycle.days,stage,offTrack,load:key===s.coach?.key?s.coach.load??1:1,shift:0,drill}
 const goalPlays=track&&cycle.target?history.filter(r=>during.has(r)&&value(r)>=cycle.target&&score(r)>=c.highAcc):[]
 return {key,day,days:cycle.days,stage,track,desired,load,shift,form:form.state,change:form.change,cleared:goalPlays.length,drill}
}

export function workload(s,c){
 const index=new Map(c.stages.map((t,i)=>[t.id??i,i])),counts=c.stages.map(()=>0),keys=counts.slice()
 let extraDone=Number.isSafeInteger(s.carried?.extraDone)&&s.carried.extraDone>0?s.carried.extraDone:0
 for(const r of s.plays){
   if(r.extra){
     if(r.complete&&(!r.free||c.countFree))extraDone++
     continue
   }
   const i=index.get(r.stage)
   if(i==null||r.free&&!c.countFree)continue
   const t=c.stages[i]
   keys[i]+=r.keys||0
   counts[i]+=t.unit==='局'?Number(!!r.complete):t.unit==='分钟'?r.seconds||0:r.keys||0
 }
 for(const [i,t] of c.stages.entries())if(t.unit==='分钟')counts[i]/=60
 for(const part of s.carried?.totals||[]){
   const i=index.get(part.id)
   if(i==null||part.unit!==c.stages[i].unit)continue
   counts[i]+=part.count;keys[i]+=part.keys
 }
 return {counts,keys,extraDone}
}
const adjusted=Symbol('daily plan')
export function dailyPlan(s,c){
 const h=s?.coach
 if(c[adjusted]||!h?.key||!(h.load>=.5&&h.load<1))return c
 const {counts,keys}=workload(s,c)
 return {...c,[adjusted]:true,stages:c.stages.map((a,i)=>{
   if(!a.on||a.curve==='warm'||(!a.curve&&(a.warm||i===0)))return a
   const reduce=(goal,paid)=>Math.min(goal,Math.max(1,paid,Math.round(goal*h.load)))
   return {...a,amount:reduce(a.amount,counts[i]),keyGoal:a.keyGoal?reduce(a.keyGoal,keys[i]):0}
 })}
}
export function drillPriority(s,rest){
 const d=s.coach?.drill
 if(!d||d.stage!=='similar')return rest
 const linked=rest.filter(a=>a.tag===d.tag&&a.md!==d.md)
 if(!linked.length)return rest
 return linked
}
export function adjustmentFor(s,k,steps,want,lo,hi){
 const h=s?.coach
 if(!h)return want
 let target=want
 if(h.track===k&&h.desired)target=h.desired
 if(h.drill?.stage==='similar'&&h.drill.tag===k&&h.drill.grade)target=h.drill.grade-(h.drill.round===0?1:0)
 if(!steps.length)return want
 if(!target)return want
 let index=steps.findIndex(n=>n>=target)
 if(index===-1)index=steps.length-1
 return clamp(steps[clamp(index+(h.shift||0),0,steps.length-1)],lo||steps[0],hi||steps.at(-1))
}
export function similarityCost(a,d){
 if(!d||d.stage==='done'||a.tag!==d.tag)return 0
 const speed=a.sec>0?a.count/a.sec:0
 return (speed>0&&d.nps>0?Math.min(3,Math.abs(speed/d.nps-1)*5):0)+
  (a.tag==='LN'&&Number.isFinite(a.ln)&&Number.isFinite(d.ln)?4*Math.abs(a.ln-d.ln):0)-
  (d.shape&&a.pattern===d.shape?2:0)
}
