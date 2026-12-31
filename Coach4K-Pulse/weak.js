import {rcKinds,hasKind} from './kind.js'
import {validAcc,median,profiles,historyRows,splitRange,daysBefore,rankPoint,rateLabel} from './insights.js'
import {suggestions} from './notebook.js'

const training=r=>!!r.md&&validAcc(r)&&!r.watching&&!r.free&&r.replay!==true&&!r.aborted
const limit={dan:.4,ett:1}
function comparableCount(rows,previous){
 const key=r=>[r.tag,rankPoint(r),r.flags??0,rateLabel(r)].join('/')
 const levels=new Set(previous.filter(r=>rankPoint(r)!=null).map(key))
 return new Set(rows.filter(r=>levels.has(key(r))).map(r=>r.md)).size
}
export function trainingNeeds(now,prior){
 const a=now.filter(training),b=prior.filter(training)
 if(a.length<3||b.length<3)return []
 const stats=profiles(a,b)
 const dips=suggestions(stats).flatMap(s=>{
   const change=Object.values(s.scores).map(p=>p.change).filter(Number.isFinite)
   if(change.some(x=>x>0))return []
   const count=s.key?s.scores[s.key].count:Math.min(comparableCount(s.rows,s.previous),comparableCount(s.previous,s.rows))
   if(count<3)return []
   return [{type:'dip',tag:s.tag,key:s.key||'acc',diff:s.diff,count,severity:s.severity}]
 })
 const gaps=[]
 for(const key of Object.keys(limit)){
   const primary=stats.filter(s=>rcKinds.includes(s.tag)&&s.scores[key]?.count>=3)
   if(primary.length<3)continue
   for(const s of primary){
     const peers=primary.filter(p=>p!==s)
     const gap=when=>s.scores[key][when]-median(peers.map(p=>p.scores[key][when]))
     const diff=gap('now'),old=gap('before')
     if(Math.max(diff,old)>-limit[key]+1e-9)continue
     if(dips.some(v=>v.tag===s.tag))continue
     gaps.push({type:'gap',tag:s.tag,key,diff,count:s.scores[key].count,severity:-diff/limit[key]})
   }
   break
 }
 const needs=[...dips,...gaps.sort((x,y)=>y.severity-x.severity)]
 const stamina=stats.find(s=>s.tag==='Stamina')
 return needs.filter(v=>v.tag!=='Stamina'||!needs.some(other=>rcKinds.includes(other.tag)&&
   stamina.rows.every(r=>r.tag===other.tag)&&stamina.previous.every(r=>r.tag===other.tag)))
}

export function needText(v,en=false){
 const score=v.key==='dan'?(en?'Dan':'段位分'):v.key==='ett'?'Etterna':(en?'Matched ACC':'同档 ACC')
 const n=Math.abs(v.diff).toFixed(2)+(v.key==='acc'?(en?' pp':' 个百分点'):'')
 if(v.type==='gap')return en?score+' is '+n+' below the other RC types’ median for the second period in a row':
   '连续两期低于其他 RC 键型的中位数，本期'+score+'低 '+n
 return en?score+' fell by '+n+' from the previous period':score+'较上期下降 '+n
}

const cache=new WeakMap()
export function needForNext(t){
 const {s,config:c,next}=t
 if(!next||s.free||s.paused||!t.notebook?.showAdvice||!t.days||!/^\d{4}-\d\d-\d\d$/.test(s.date))return
 let memo=cache.get(t)
 if(!memo||memo.session!==s||memo.length!==s.plays.length||memo.last!==s.plays.at(-1)||memo.cols!==c.columns||memo.source!==t.days||memo.revision!==t.scan?.revision){
   const from=daysBefore(s.date,27)
   const days=Object.values(t.days).filter(d=>d.date>=from)
   const {now,prior}=splitRange(historyRows(days,s.date,c.columns),s.date,14)
   memo={session:s,length:s.plays.length,last:s.plays.at(-1),cols:c.columns,source:t.days,revision:t.scan?.revision,needs:trainingNeeds(now,prior)}
   cache.set(t,memo)
 }
 const v=memo.needs.find(x=>hasKind(next,x.tag))
 if(v)return {id:next.id,played:s.plays.length,type:'practice',tag:v.tag,reason:v.type}
}
