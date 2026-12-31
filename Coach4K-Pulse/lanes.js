import {holdTiming} from './holdTiming.js'
import {activePalette,accPoints} from './libraryColors.js'
import {parseNotes,readChart,safe} from './chart.js?v=250'
import {acc,med} from './plan.js?v=250'
import {laneGrades,judgementWindows,holdCost,severity} from './grades.js?v=250'
import {perLane,validColumns,laneBits,peakCps,totalFactor} from './keymode.js'

let accScale
const round=n=>Math.round(n*100)/100
const mean=a=>a.length?round(a.reduce((s,v)=>s+v,0)/a.length):null

export function accColor(value){
 if(!Number.isFinite(value))return 'var(--muted)'
 if(accScale?.palette!==activePalette)accScale={palette:activePalette,channels:accPoints.map((_,i)=>rgb(activePalette['a'+i]))}
 const n=Math.min(accPoints.at(-1),Math.max(accPoints[0],value))
 let i=1
 while(n>accPoints[i])i++
 const lo=accPoints[i-1],hi=accPoints[i]
 return tint(accScale.channels[i-1],accScale.channels[i],(n-lo)/(hi-lo))
}

import {weightedAccuracy,validJudgements} from './accuracy.js'
export {accText,resultAcc} from './accuracy.js'
export function award(lane){
 if(lane?.acc!==100||!Number.isInteger(lane.n)||lane.n<=0||!Number.isInteger(lane.max)||lane.max<0||lane.max>lane.n)return ''
 return lane.max===lane.n?'rainbow':'gold'
}
const rgb=color=>color.slice(1).match(/../g).map(hex=>parseInt(hex,16))
const tint=(a,b,t)=>'rgb('+a.map((v,j)=>Math.round(v+(b[j]-v)*t)).join(',')+')'
let inkCache
function kpsScale(p){
 if(inkCache?.palette===p)return inkCache
 const colors=Array.from({length:6},(_,i)=>p['k'+i])
 const channels=colors.map(rgb),spectral=Array.from({length:7},(_,i)=>rgb(p['r'+i]))
 const shades=channels.slice(1).map((b,i)=>Array.from({length:101},(_,j)=>tint(channels[i],b,j/100)))
 const ramps=Array.from({length:101},(_,i)=>'linear-gradient(110deg,'+spectral.map(c=>tint(channels.at(-1),c,i/100)).join(',')+')')
 return inkCache={palette:p,colors,shades,ramps}
}
export function kpsInk(n,total=false,custom){
 if(!Number.isFinite(n))return {color:'var(--muted)',fx:'',prism:'none'}
 const {colors,shades,ramps}=kpsScale(activePalette)
 const columns=validColumns(total)?total:4
 const limit=peakCps(columns,custom)*(total?totalFactor(columns):1)
 const v=Math.round(2000*Math.max(0,n)/limit)
 const i=Math.min(5,Math.max(0,Math.floor((v-500)/200)))
 const blend=v-600-i*200
 const color=i<5&&blend>0?shades[i][blend]:colors[i]
 const step=Math.min(100,Math.max(0,Math.round((v-1600)/2)))
 return {color,fx:n>=limit-1e-9?'glow':step?'spectrum':'',prism:step?ramps[step]:'none'}
}

let recent=null
export function cachedText(md){return recent?.id===md?recent.raw:null}
export async function currentChart(d,signal){
 if(!/^[\da-f]{32}$/.test(d.md)||!d.mode)return null
 if(recent?.id===d.md)return !d.columns||recent.data.columns===d.columns?recent.data:null
 let data,raw
 if(safe(d.folder)&&safe(d.file)&&/\.osu$/i.test(d.file)){
   try{raw=await readChart(d,null,signal);data=parseNotes(raw)}catch{}
 }
 if(!data){
   const response=await fetch('/files/beatmap/file',{cache:'no-store',signal})
   if(!response.ok||Number(response.headers.get('content-length'))>15e6)return null
   raw=await response.text();data=parseNotes(raw)
 }
 if(d.columns&&data.columns!==d.columns)return null
 if(!signal.aborted)recent={id:d.md,data,raw}
 return data
}

function first(a,at){
 let l=0,r=a.length
 while(l<r){const m=(l+r)>>>1;if(a[m].t<at)l=m+1;else r=m}
 return l
}

export class LaneMatch{
 constructor(average=4,columns=4){
   this.columns=columns
   this.average=Math.min(64,Math.max(1,Number(average)||4))
   this.stats=perLane(columns,()=>({n:0,points:0,max:0,miss:0,hits:[0,0,0,0,0,0],delays:[],samples:0,sum:0,sum2:0,recent:[],ten:[],tenSum:0,tenMax:0,timeSum:0,timeMax:0}))
   this.seen=Array(columns).fill(0);this.contacts=perLane(columns,()=>[]);this.clockError=[]
   this.clear()
 }
 clear(){
   this.taps=[];this.pending=[];this.grades=[];this.last=null;this.epoch=null
 }
 chart(data,frame){
   if(!data||this.chartLanes||(data.columns??4)!==this.columns)return
   this.od=Math.min(10,Math.max(0,Number.isFinite(data.od)?data.od:5))
   this.flags=frame.flags||0
   this.v2=!!(this.flags&(1<<29))
   this.windows=judgementWindows(this.od,frame.rate||1,frame.flags).map(t=>t/(frame.rate||1))
   this.perfect=this.windows[0]
   this.chartLanes=perLane(this.columns,()=>[])
   this.targets=[]
   const rate=this.rate=frame.rate||1,mirror=frame.flags&(1<<30)
   for(const [t,i,end] of data.notes){
     const lane=mirror?this.columns-1-i:i
     const head={t:t/rate,time:t,end,ln:end>t,taken:false,lane}
     this.chartLanes[lane].push(head)
     if(!head.ln||this.v2)this.targets.push(head)
     if(head.ln)this.targets.push({t:end/rate,lane,tail:true,head,taken:false})
   }
   for(const a of this.chartLanes)a.sort((x,y)=>x.t-y.t)
   this.targets.sort((x,y)=>x.t-y.t||x.lane-y.lane)
 }
 frame(d,now){
   if(!this.chartLanes||!Number.isFinite(d.pos))return
   const stamp=now-d.pos/(d.rate||this.rate)
   if(this.epoch===null||Math.abs(stamp-this.epoch)>135){
     this.clear();this.epoch=stamp
   }else this.epoch+=Math.max(-3,Math.min(3,(stamp-this.epoch)*.15))
   const hits=d.hits
   if(!Array.isArray(hits)||hits.length!==6)return
   if(!this.begun&&hits.reduce((s,v)=>s+v,0)<=64)this.last=[0,0,0,0,0,0]
   this.begun=true
   if(this.last){
     for(let i=0;i<6;i++){
       const delta=hits[i]-this.last[i]
       if(delta>0&&delta<=256)for(let j=0;j<delta;j++)this.grades.push({at:now,pos:now-this.epoch,grade:i,points:[0,50,100,200,300,300][i],max:i===5})
     }
   }
   this.last=hits.slice()
   this.flush(now)
 }
 keys(p){
   if(this.epoch===null||!Array.isArray(p.down)||p.down.length!==this.columns)return
   for(let i=0;i<this.columns;i++){
     const at=p.down[i],events=this.contacts[i],up=p.up?.[i]
     const previous=events.at(-1)
     if(previous?.up===Infinity&&Number.isSafeInteger(up)&&up>=this.seen[i]&&up<=p.at+5)previous.up=up-this.epoch
     if(Number.isSafeInteger(at)&&at>this.seen[i]&&at<=p.at+5&&at>=p.at-280){
       this.seen[i]=at
       const pos=at-this.epoch,contact={at:pos,up:Infinity}
       const a=this.chartLanes[i],w=this.windows
       let hint
       for(let k=first(a,pos-w[3]-18);k<a.length&&a[k].t<=pos+w[5];k++){
         const x=a[k]
         if(!x.taken&&(!hint||Math.abs(x.t-pos)<Math.abs(hint.t-pos)))hint=x
       }
       if(hint?.ln){
         hint.firstDown??=contact
         contact.head=hint
       }
       if(!hint?.ln||this.v2)this.taps.push({at,lane:i,pos,contact})
       events.push(contact)
     }
     if(!(p.mask&(1<<i))&&events.at(-1)?.up===Infinity){
       const end=Number.isSafeInteger(up)&&up>=this.seen[i]&&up<=p.at+5?up:p.at
       events.at(-1).up=end-this.epoch
     }
   }
 }
 offsets(errors,rate,now){
   if(this.epoch===null)return
   for(const e of errors)if(Number.isFinite(e)&&Math.abs(e/rate)<220)this.pending.push({at:now,ms:e/rate})
 }
 weight(ms){
   const x=Math.abs(ms),w=this.windows
   return x<=w[1]?300:x<=w[2]?200:x<=w[3]?100:50
 }
 flush(now){
   if(this.epoch===null)return
   const prune=a=>a.filter(x=>!x.done&&now-x.at<=680)
   this.taps=prune(this.taps);this.pending=prune(this.pending);this.grades=prune(this.grades)
   const choices=[]
   if(this.grades.length)for(const tap of this.taps){
     const a=this.chartLanes[tap.lane]
     for(const e of this.pending){
       if(e.at<tap.at-45||e.at>tap.at+235)continue
       const ideal=tap.pos-e.ms
       for(let k=first(a,ideal-48);k<a.length&&a[k].t<=ideal+48;k++){
         const note=a[k]
         if(note.taken||note.ln&&!this.v2)continue
         const cost=Math.abs(note.t-ideal)+Math.abs(e.at-tap.at)*.04
         choices.push({tap,note,e,cost})
       }
     }
   }
   choices.sort((a,b)=>a.cost-b.cost)
   for(const {tap,note,e,cost} of choices){
     if(tap.done||note.taken||e.done)continue
     const expected=this.weight(e.ms)
     const available=this.grades.filter(g=>!g.done&&g.points&&Math.abs(g.at-e.at)<=192)
     const g=available.find(x=>x.points===expected&&(expected!==300||x.max===(Math.abs(e.ms)<=(this.perfect||16))))
       ||available.find(x=>x.points===expected)
       ||(available.length&&available.every(x=>x.points===available[0].points)&&now-e.at>=36?available[0]:null)
     if(!g)continue
     e.done=tap.done=g.done=note.taken=true
     if(tap.contact)tap.contact.hit=note
     if(tap.contact&&cost<32){
       tap.contact.timed=note.t+e.ms
       this.clockError.push(tap.pos-tap.contact.timed)
     }
     const a=this.stats[tap.lane]
     this.score(a,tap.at,g.points,g.max)
     if(note.ln)continue
     a.samples++;a.sum+=e.ms;a.sum2+=e.ms*e.ms;a.delays.push(e.ms)
     if(a.delays.length>this.average)a.delays.shift()
   }
   // Reserve observed presses and releases before assigning delayed Miss counters.
   for(const g of this.grades)if(!g.done&&g.points&&now-g.at>=65)this.reconcile(g,now)
   for(const g of this.grades)if(!g.done&&!g.points&&now-g.at>=75)this.reconcile(g,now)
 }
 reconcile(g,now){
   const miss=g.points===0,targets=this.targets,lag=g.pos
   const w=this.windows,late=w[3],limit=w[4]
   let best=Infinity,slot,press,release
   for(let j=first(targets,lag-Math.max(490,late*2));j<targets.length;j++){
     const note=targets[j],age=lag-note.t
     if(age< -limit*(this.v2?1.5:1)-20)break
     if(note.taken)continue
     let tap,up,nearest=Infinity,expected
     if(note.tail){
       const list=this.contacts[note.lane]
       const stretch=this.v2?1.5:1
       for(let k=list.length-1;k>=0;k--){
         const event=list[k]
         if(event.up<note.t-limit*stretch-20||event.at<note.head.t-w[5]-20)break
         if(event.at>note.t+late*stretch||event.released||event.hit&&event.hit!==note.head)continue
         const distance=Math.abs(event.up-note.t)
         if(distance<nearest){nearest=distance;up=event}
       }
       if(up){
         const head=note.head.firstDown
         const error=Math.abs((head?.timed??head?.at??Infinity)-note.head.t)
         expected=5-Math.floor(holdCost(w,this.v2,error,up.up-note.t,up!==head))
       }
     }else{
       for(const item of this.taps){
         if(item.done||item.lane!==note.lane)continue
         const distance=Math.abs(item.pos-note.t)
         if(distance<nearest){nearest=distance;tap=item}
       }
     }
     let cost
     if(miss){
       if(age<35&&now-g.at<175)continue
       const due=late*(note.tail&&this.v2?1.5:1)
       const pressed=note.tail?expected>0:nearest<Math.min(limit,70)
       // Miss counters arrive in batches. Resolve overdue notes in chart order.
       const overdue=age-due
       cost=(overdue>230?overdue:-overdue)+(age<due*.48?130:0)+(pressed?480:0)
     }else{
       if(nearest>limit*(note.tail&&this.v2?1.5:1))continue
       const delta=lag-(note.tail?up.up:tap.pos)
       if(delta< -80||delta>300)continue
       if(!note.tail)expected=5-Math.floor(severity(nearest,w))
       const mismatch=expected!==g.grade
       if(mismatch&&now-g.at<115)continue
       cost=nearest*.28+Math.abs(delta-32)*.25+(mismatch?120+Math.abs(expected-g.grade)*18:0)
     }
     if(cost<best){slot=note;press=tap;release=up;best=cost}
   }
   if(!slot)return
   slot.taken=g.done=true
   if(slot.tail)slot.head.tailTaken=true
   if(!miss&&press){press.done=true;press.contact.hit=slot}
   if(!miss&&release)release.released=true
   this.score(this.stats[slot.lane],g.at,g.points,g.max)
 }
 score(a,at,points,isMax=false){
   const max=points===300&&isMax?1:0,entry={at,points,max}
   a.hits[max?5:points===300?4:points===200?3:points===100?2:points===50?1:0]++
   a.n++;a.points+=points;a.max+=max
   if(!points)a.miss++
   if(!a.last||at>=a.last.at)a.last=entry
   for(const queue of [a.ten,a.recent]){
     let i=queue.length
     while(i&&queue[i-1].at>at)i--
     queue.splice(i,0,entry)
   }
   a.tenSum+=points;a.tenMax+=max
   if(a.ten.length>10){
     const old=a.ten.shift()
     a.tenSum-=old.points;a.tenMax-=old.max
   }
   a.timeSum+=points;a.timeMax+=max
   this.expire(a,at)
 }
 expire(a,now){
   while(a.recent.length&&now-a.recent[0].at>=10000){
     const old=a.recent.shift()
     a.timeSum-=old.points;a.timeMax-=old.max
   }
 }
 chartPresses(){
   const shift=this.clockError.length>=4?med(this.clockError):0
   return this.contacts.map(a=>a.map(k=>({
     at:Math.round((k.timed??(k.at-shift))*this.rate),
     up:Math.round((k.up-shift)*this.rate)
   })))
 }
 holdSummary(){
   if(!this.chartLanes||!this.targets.some(t=>t.tail)||!this.contacts.some(a=>a.length))return null
   return holdTiming(this.chartLanes,this.chartPresses(),this.rate)
 }
 scored(meta,locked){
   if(!this.chartLanes||!meta?.hits||!this.contacts.some(a=>a.length)&&meta.hits[0]!==this.targets.length)return null
   return laneGrades(this.chartLanes,this.chartPresses(),meta,this.rate,this.od,null,locked)
 }
 finalScores(hits){
   if(!this.targets||!validJudgements(hits)||hits.reduce((a,b)=>a+b,0)!==this.targets.length)return null
   if(this.final&&hits.every((v,j)=>v===this.final.hits[j]))return this.final.rows
   const locked=this.stats.map(a=>a.hits)
   const exact=hits.every((v,j)=>v===locked.reduce((sum,h)=>sum+h[j],0))
   const rows=exact?this.stats.map(s=>({n:s.n,acc:acc(s.hits,this.flags),miss:s.miss,max:s.max})):this.scored({hits,flags:this.flags},locked)
   if(rows)this.final={hits:hits.slice(),rows}
   return rows
 }
 summary(){return this.stats.map(s=>s.samples?{n:s.samples,mean:round(s.sum/s.samples),sd:round(Math.sqrt(Math.max(0,s.sum2/s.samples-(s.sum/s.samples)**2)))}:null)}
 read(now=Date.now(),window='song',hits=this.last){
   const final=window==='song'&&this.finalScores(hits)
   return this.stats.map((s,i)=>{
     this.expire(s,now)
     const [pts,n,max]=window==='keys'?[s.tenSum,s.ten.length,s.tenMax]:window==='seconds'?[s.timeSum,s.recent.length,s.timeMax]:[s.points,s.n,s.max]
     const miss=window==='song'?s.miss:(window==='keys'?s.ten:s.recent).reduce((a,x)=>a+Number(!x.points),0)
     const values=final?final[i]:{miss,acc:weightedAccuracy(pts,n,max,this.v2),n,max}
     return {mean:mean(s.delays),last:s.last&&now-s.last.at<175?s.last.max?'MAX':s.last.points?String(s.last.points):'MISS':null,...values}
   })
 }
}

export function totalKps(data,columns){
 const k=data?.k
 if(!Array.isArray(k)||!validColumns(k.length)||columns!=null&&columns!==k.length||!k.every(n=>Number.isInteger(n)&&n>=0&&n<=500))return null
 return k.reduce((sum,n)=>sum+n,0)
}

export class Meter{
 constructor(average=4,columns=4){
   this.columns=columns
   this.used=0;this.errors=[];this.bias=null;this.peak=null;this.hands=null
   this.match=new LaneMatch(average,columns)
   this.downAt=Array(columns).fill(0);this.presses=Array(columns).fill(0);this.peaks=Array(columns).fill(0)
   this.started=Date.now();this.packetSeen=false;this.interrupted=false
 }
 observe(errors,keys,rate=1,window=4,now=Date.now()){
   if(!Array.isArray(errors)||errors.length<this.used||!errors.length)return
   const n=errors.length
   if(n===this.used&&this.errors[n-1]===errors[n-1]&&this.errors[n-2]===errors[n-2])return
   let added=n-this.used
   if(!added)for(let k=1;k<=Math.min(n,32);k++){
      if(errors[n-1-k]===this.errors[n-1]&&errors[n-2-k]===this.errors[n-2]){added=k;break}
   }
   if(added&&added<=32)this.match.offsets(errors.slice(-added),rate,now)
   this.used=n;this.errors=errors
   const a=errors.slice(-window).filter(Number.isFinite).map(x=>x/rate)
   if(a.length)this.bias={mean:mean(a),samples:a.length}
 }
 receive(p,now=Date.now()){
   const total=totalKps(p,this.columns)
   if(total==null||!Number.isSafeInteger(p.at)||Math.abs(now-p.at)>500){
     if(this.hands)this.gap()
     return
   }
   if(this.lastPacket>p.at||Number.isSafeInteger(p.batch)&&p.batch<this.batch)return
   this.lastPacket=p.at
   if(this.interrupted&&this.resumeAt===null){
     this.resumeAt=now
     this.resumeCounts=this.match.stats.map(x=>x.n)
   }
   const freshBatch=!Number.isSafeInteger(p.batch)||p.batch>=this.started-600
   this.peak=Math.max(this.peak||0,total,freshBatch&&Number.isSafeInteger(p.peak)&&p.peak<=500*this.columns?p.peak:0)
   const peaks=freshBatch&&Array.isArray(p.peaks)&&p.peaks.length===this.columns?p.peaks:null
   for(let i=0;i<this.columns;i++){
     const high=peaks?.[i]
     this.peaks[i]=Math.max(this.peaks[i],p.k[i],Number.isInteger(high)&&high>=0&&high<=500?high:0)
   }
   this.hands={at:p.at,k:p.k.slice(),kps:total,mask:p.mask&laneBits(this.columns),labels:p.labels}
   if(Number.isSafeInteger(p.batch)&&Array.isArray(p.totals)&&p.totals.length===this.columns&&p.totals.every(n=>Number.isSafeInteger(n)&&n>=0&&n<1e7)){
     const sameBatch=this.batch===p.batch
     if(!sameBatch){
       this.batch=p.batch
       this.previous=p.batch<this.started-600?p.totals.slice():Array(this.columns).fill(0)
     }
     for(let i=0;i<this.columns;i++){
       this.presses[i]+=Math.max(0,p.totals[i]-this.previous[i])
       this.previous[i]=Math.max(p.totals[i],this.previous[i])
     }
     this.packetSeen=true
   }else if(Array.isArray(p.down)&&p.down.length===this.columns){
     this.packetSeen=true
     for(let i=0;i<this.columns;i++){
       const at=p.down[i]
       if(!Number.isSafeInteger(at)||at<=this.downAt[i]||at<this.started-80||at>p.at+5||at<p.at-280)continue
       this.downAt[i]=at;this.presses[i]++
     }
   }
   this.match.keys(p)
 }
 sealed(hits){
   return !!this.beforeGap&&validJudgements(hits)&&hits.every((n,i)=>n===this.beforeGap.hits[i])
 }
 breakdown(seconds,meta){
   const hits=meta?.hits
   const sealed=this.sealed(hits)
   const counted=this.packetSeen&&(!this.interrupted||sealed)&&seconds>0
   let rows=sealed?this.beforeGap.rows:this.match.read(Date.now(),'song',counted?hits:null)
   if(validJudgements(hits)){
     const total=hits.reduce((s,n)=>s+n,0)
     const exact=rows.reduce((s,r)=>s+r.n,0)===total&&rows.reduce((s,r)=>s+r.miss,0)===hits[0]&&
       rows.reduce((s,r)=>s+r.max,0)===hits[5]&&Math.abs(rows.reduce((s,r)=>s+r.n*(r.acc||0),0)-total*acc(hits,meta.flags))<.0001
     if(!exact)rows=rows.map(()=>({n:0,max:null,miss:null,acc:null}))
   }
   if(this.interrupted&&!sealed)rows=rows.map(()=>({n:0,max:null,miss:null,acc:null}))
   return rows.map(({n,max,miss,acc},i)=>({
     keys:counted?(sealed?this.beforeGap.presses:this.presses)[i]:null,
     kps:counted?(sealed?this.beforeGap.presses:this.presses)[i]/seconds:null,
     peakCps:counted?(sealed?this.beforeGap.peaks:this.peaks)[i]:null,
     n,max,miss,acc
   }))
 }
 idle(){this.hands=null;this.match.clear()}
 gap(){
   if(!this.interrupted&&this.match.final)this.beforeGap={...this.match.final,presses:this.presses.slice(),peaks:this.peaks.slice(),holds:this.packetSeen?this.match.holdSummary():null}
   this.interrupted=true;this.resumeAt=null
   this.idle()
 }
 read(now=Date.now(),window='song'){
   if(this.hands&&now-this.hands.at>500)this.gap()
   if(this.hands)this.match.flush(now)
   const keyData=this.hands?{...this.hands,lanes:this.match.read(now,window)}:{kps:null}
   if(this.interrupted&&keyData.lanes){
     for(const [i,lane] of keyData.lanes.entries()){
       const ready=window==='seconds'?now-this.resumeAt>=10000:window==='keys'&&this.match.stats[i].n-this.resumeCounts[i]>=10
       if(!ready){lane.acc=null;lane.n=0;lane.max=null;lane.miss=null;keyData.gap=true}
     }
   }
   return {timing:this.bias,keyData}
 }
}
