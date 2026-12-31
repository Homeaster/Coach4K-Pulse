import {parseTimingPoints,convertTimingPoints,cleanedSv} from './dan/js/lib/parser/patternOsuParser.js'
import {isPack} from './chart.js?v=250'

export const svThreshold=1/100

// Use the parser's effective scroll speeds. svTime() discards isolated sections.
export function scrollShare(raw,notes){
 const from=notes[0]?.[0],to=notes.reduce((max,n)=>Math.max(max,n[0],n[2]||n[0]),-Infinity)
 if(!(to>from))return null
 const header=/^\[TimingPoints\][ \t]*\r?$/mi.exec(raw)
 if(!header)return 0
 const begin=header.index+header[0].length,end=raw.indexOf('\n[',begin)
 const lines=raw.slice(begin,end<0?undefined:end).split(/\r?\n/).filter(l=>l.trim()&&!l.trimStart().startsWith('//'))
 const points=parseTimingPoints(lines).filter(p=>Number.isFinite(p.Time)&&p.Time<to&&
   (p.kind==='Uninherited'?p.MsPerBeat>0&&Number.isFinite(p.MsPerBeat):p.Multiplier>0&&Number.isFinite(p.Multiplier)))
 if(points.length<2||!points.some(p=>p.kind==='Uninherited'))return 0
 points.sort((a,b)=>a.Time-b.Time||Number(a.kind==='Inherited')-Number(b.kind==='Inherited'))
 const [,timeline]=convertTimingPoints(points,to)
 const durations=new Map()
 let speed=1,start=from,baseMs=0
 function count(until){
   if(until<=start)return
   const total=(durations.get(speed)||0)+(until-start)
   durations.set(speed,total)
   baseMs=Math.max(baseMs,total)
   start=until
 }
 for(const {Time,Data} of cleanedSv(timeline)){
   count(Time)
   speed=Number(Data.toPrecision(8))
 }
 count(to)
 return (to-from-baseMs)/(to-from)
}

// Index complete local sets before applying key count, rank or difficulty filters.
export class ScrollIndex{
 constructor(rows=[],ranks=new Map()){
   this.byChart=new Map()
   this.pending=new Map()
   const groups=new Map()
   for(const a of rows){
     const key=a.sid>0?'id:'+a.sid:'dir:'+(a.folder?.toLowerCase()||a.md)
     if(!groups.has(key))groups.set(key,[])
     groups.get(key).push(a)
   }
   for(const group of groups.values()){
     const first=group[0]
     if(group.length>1&&(!first.audio||group.some(a=>a.status!==4||a.audio?.toLowerCase()!==first.audio.toLowerCase())))continue
     if(group.some(a=>isPack(a)||/\bcompilation\b/i.test(a.title)))continue
     const set={rows:group,blocked:false}
     for(const a of group){
       this.byChart.set(a.md,set)
       for(const mode of ['NM','DT','HT']){
         const share=ranks.get(a.md+':'+mode)?.svShare
         if(Number.isFinite(share)){a.svShare=share;break}
       }
     }
     set.blocked=group.every(a=>a.svShare>=svThreshold)
   }
 }
 blocked(md){return this.byChart.get(md)?.blocked===true}
 record(chart,share){
   const group=this.byChart.get(chart.md)
   if(!group||!Number.isFinite(share))return
   chart.svShare=share
   group.blocked=group.rows.every(a=>a.svShare>=svThreshold)
 }
 async verify(md,read){
   const group=this.byChart.get(md)
   if(!group||group.blocked||group.rows.some(a=>a.svShare<svThreshold&&Number.isFinite(a.svShare)))return !!group?.blocked
   if(this.pending.has(group))return this.pending.get(group)
   const job=(async()=>{
     for(const chart of group.rows){
       if(Number.isFinite(chart.svShare))continue
       const share=await read(chart)
       if(!Number.isFinite(share))return false
       this.record(chart,share)
       if(share<svThreshold)return false
     }
     return group.blocked
   })()
   this.pending.set(group,job)
   try{return await job}finally{this.pending.delete(group)}
 }
}
