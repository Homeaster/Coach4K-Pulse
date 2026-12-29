import {parseNotes,readChart,safe} from './chart.js?v=240'
import {acc,med} from './plan.js?v=240'
import {laneGrades} from './grades.js?v=240'

const stops=[[0,0,0,0],[60,0,0,0],[70,255,58,69],[80,255,143,40],[90,255,220,80],[94,186,237,79],[96,114,236,118],[99,52,243,194],[99.99,85,239,255],[100,85,239,255]]
const round=n=>Math.round(n*100)/100
const mean=a=>a.length?round(a.reduce((s,v)=>s+v,0)/a.length):null
const four=f=>Array.from({length:4},(_,i)=>f(i))

export function accColor(value){
 if(!Number.isFinite(value))return 'var(--muted)'
 const n=Math.min(100,Math.max(0,value))
 let i=1
 while(n>stops[i][0])i++
 const a=stops[i-1],b=stops[i],q=(n-a[0])/(b[0]-a[0])
 return 'rgb('+[1,2,3].map(j=>Math.round(a[j]+(b[j]-a[j])*q)).join(',')+')'
}

export function accText(n){
 if(!Number.isFinite(n))return '—'
 return n===100?'100%':Math.min(99.99,n).toFixed(2)+'%'
}
export function award(lane){
 if(lane?.acc!==100||!Number.isInteger(lane.n)||lane.n<=0||!Number.isInteger(lane.max)||lane.max<0||lane.max>lane.n)return ''
 return lane.max===lane.n?'rainbow':'gold'
}
export function resultAcc(r){
 const a=r?.hits
 if(!Array.isArray(a)||a.length!==6||!a.every(v=>Number.isInteger(v)&&v>=0))return {acc:r?.acc}
 const n=a.reduce((s,v)=>s+v,0)
 return {acc:n?acc(a,r.flags):null,n,max:a[5]}
}
const spectral=[[93,245,255],[112,158,255],[203,136,255],[255,115,187],[255,207,58],[122,253,134],[83,241,252]]
const gold=[255,207,58]
const ramps=Array.from({length:7},(_,i)=>'linear-gradient(110deg,'+spectral.map(rgb=>'rgb('+rgb.map((v,j)=>Math.round(gold[j]+(v-gold[j])*i/6)).join(',')+')').join(',')+')')
export function kpsInk(n,total=false){
 if(!Number.isFinite(n))return {color:'var(--muted)',fx:'',prism:'none'}
 const v=total?n/3:n,step=Math.min(6,Math.max(0,Math.round((v-16)*3)))
 const color=v<=6?'#ffffff':v<=8?'#7ef596':v<=10?'#54efff':v<=12?'#639eff':v<=14?'#ff5968':'#ffcf3a'
 return {color,fx:v>=20?'glow':step?'spectrum':'',prism:step?ramps[step]:'none'}
}

let recent=null
export function cachedText(md){return recent?.id===md?recent.raw:null}
export async function currentChart(d,signal){
 if(!/^[\da-f]{32}$/.test(d.md)||!d.mode)return null
 if(recent?.id===d.md)return recent.data
 let data,raw
 if(safe(d.folder)&&safe(d.file)&&/\.osu$/i.test(d.file)){
   try{raw=await readChart(d,null,signal);data=parseNotes(raw)}catch{}
 }
 if(!data){
   const response=await fetch('/files/beatmap/file',{cache:'no-store',signal})
   if(!response.ok||Number(response.headers.get('content-length'))>15e6)return null
   raw=await response.text();data=parseNotes(raw)
 }
 if(!signal.aborted)recent={id:d.md,data,raw}
 return data
}

function first(a,at){
 let l=0,r=a.length
 while(l<r){const m=(l+r)>>>1;if(a[m].t<at)l=m+1;else r=m}
 return l
}

export class LaneMatch{
 constructor(average=4){
   this.average=Math.min(64,Math.max(1,Number(average)||4))
   this.stats=four(()=>({n:0,points:0,max:0,delays:[],samples:0,sum:0,sum2:0,recent:[],ten:[],tenSum:0,tenMax:0,timeSum:0,timeMax:0}))
   this.seen=[0,0,0,0];this.contacts=four(()=>[]);this.clockError=[]
   this.clear()
 }
 clear(){
   this.taps=[];this.pending=[];this.grades=[];this.last=null;this.epoch=null
 }
 chart(data,frame){
   if(!data||this.chartLanes)return
   this.od=Math.min(10,Math.max(0,data.od))
   this.v2=!!(frame.flags&(1<<29))
   this.windowScale=(frame.flags&2?1.4:1)/(frame.flags&16?1.4:1)
   this.perfect=(this.v2?19.4-(this.od-5)*(this.od>5?1.1:.6):16)*this.windowScale
   this.chartLanes=four(()=>[])
   const rate=this.rate=frame.rate||1,mirror=frame.flags&(1<<30)
   for(const [t,i,end] of data.notes){
     this.chartLanes[mirror?3-i:i].push({t:t/rate,time:t,end,ln:end>t,taken:false})
   }
   for(const a of this.chartLanes)a.sort((x,y)=>x.t-y.t)
 }
 frame(d,now){
   if(!this.chartLanes||!Number.isFinite(d.pos))return
   const stamp=now-d.pos/d.rate
   if(this.epoch===null||Math.abs(stamp-this.epoch)>135){
     this.clear();this.epoch=stamp
   }else this.epoch+=Math.max(-3,Math.min(3,(stamp-this.epoch)*.15))
   const hits=d.hits
   if(this.last){
     for(let i=0;i<6;i++){
       const delta=hits[i]-this.last[i]
       if(delta>0&&delta<=32)for(let j=0;j<delta;j++)this.grades.push({at:now,points:[0,50,100,200,300,300][i],max:i===5})
     }
   }
   this.last=hits.slice()
   this.flush(now)
 }
 keys(p){
   if(this.epoch===null||!Array.isArray(p.down))return
   for(let i=0;i<4;i++){
     const at=p.down[i],events=this.contacts[i]
     if(Number.isSafeInteger(at)&&at>this.seen[i]&&at<=p.at+5&&at>=p.at-280){
       this.seen[i]=at
       const pos=at-this.epoch,contact={at:pos,up:Infinity}
       this.taps.push({at,lane:i,pos,contact})
       events.push(contact)
     }
     if(!(p.mask&(1<<i))&&events.at(-1)?.up===Infinity)events.at(-1).up=p.at-this.epoch
   }
 }
 offsets(errors,rate,now){
   if(this.epoch===null)return
   for(const e of errors)if(Number.isFinite(e)&&Math.abs(e/rate)<220)this.pending.push({at:now,ms:e/rate})
 }
 weight(ms){
   const x=Math.abs(ms)/(this.windowScale||1)+3*this.od
   return x<=64?300:x<=97?200:x<=127?100:50
 }
 flush(now){
   if(this.epoch===null)return
   const prune=a=>a.filter(x=>!x.done&&now-x.at<=405)
   this.taps=prune(this.taps);this.pending=prune(this.pending);this.grades=prune(this.grades)
   const choices=[]
   if(this.grades.length)for(const tap of this.taps){
     const a=this.chartLanes[tap.lane]
     for(const e of this.pending){
       if(e.at<tap.at-45||e.at>tap.at+235)continue
       const ideal=tap.pos-e.ms
       for(let k=first(a,ideal-48);k<a.length&&a[k].t<=ideal+48;k++){
         const note=a[k]
         if(note.taken)continue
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
     if(tap.contact&&cost<32){
       tap.contact.timed=note.t+e.ms
       this.clockError.push(tap.pos-tap.contact.timed)
     }
     if(note.ln)continue
     const a=this.stats[tap.lane]
     this.score(a,tap.at,g.points,g.max)
     a.samples++;a.sum+=e.ms;a.sum2+=e.ms*e.ms;a.delays.push(e.ms)
     if(a.delays.length>this.average)a.delays.shift()
   }
   for(const g of this.grades){
     if(g.points||g.done||now-g.at<80)continue
     const until=g.at-this.epoch
     const candidates=[]
     for(const [i,notes] of this.chartLanes.entries()){
       for(let k=first(notes,until-320);k<notes.length&&notes[k].t<=until-75;k++){
         const note=notes[k]
         if(!note.taken)candidates.push({i,note})
       }
     }
     if(candidates.length===1&&!candidates[0].note.ln){
       const {i,note}=candidates[0]
       this.score(this.stats[i],g.at,0);note.taken=true
     }
     g.done=true
   }
 }
 score(a,at,points,isMax=false){
   const max=points===300&&isMax?1:0,entry={at,points,max}
   a.n++;a.points+=points;a.max+=max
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
 scored(meta){
   if(!this.chartLanes||!this.contacts.some(a=>a.length)||!meta?.hits)return null
   const shift=this.clockError.length>=4?med(this.clockError):0
   const touches=this.contacts.map(a=>a.map(k=>({
     at:Math.round((k.timed??(k.at-shift))*this.rate),
     up:Math.round((k.up-shift)*this.rate)
   })))
   return laneGrades(this.chartLanes,touches,meta,this.rate,this.od)
 }
 summary(){return this.stats.map(s=>s.samples?{n:s.samples,mean:round(s.sum/s.samples),sd:round(Math.sqrt(Math.max(0,s.sum2/s.samples-(s.sum/s.samples)**2)))}:null)}
 read(now=Date.now(),window='song'){
   return this.stats.map(s=>{
     this.expire(s,now)
     const [pts,n,max]=window==='keys'?[s.tenSum,s.ten.length,s.tenMax]:window==='seconds'?[s.timeSum,s.recent.length,s.timeMax]:[s.points,s.n,s.max]
     return {mean:mean(s.delays),acc:n?100*(pts+(this.v2?5*max:0))/(n*(this.v2?305:300)):null,n,max}
   })
 }
}

export function totalKps(data){
 const k=data?.k
 if(!Array.isArray(k)||k.length!==4||!k.every(n=>Number.isInteger(n)&&n>=0&&n<=500))return null
 return k[0]+k[1]+k[2]+k[3]
}

export class Meter{
 constructor(average=4){
   this.used=0;this.errors=[];this.bias=null;this.peak=null;this.hands=null
   this.match=new LaneMatch(average)
   this.downAt=[0,0,0,0];this.presses=[0,0,0,0]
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
   const total=totalKps(p)
   if(total==null||!Number.isSafeInteger(p.at)||Math.abs(now-p.at)>500){this.idle();return}
   this.peak=Math.max(this.peak||0,total,Number.isSafeInteger(p.peak)&&p.peak<2000?p.peak:0)
   this.hands={at:p.at,k:p.k.slice(),kps:total,mask:p.mask&15,labels:p.labels}
   if(Number.isSafeInteger(p.batch)&&Array.isArray(p.totals)&&p.totals.length===4&&p.totals.every(n=>Number.isSafeInteger(n)&&n>=0&&n<1e7)){
     const sameBatch=this.batch===p.batch
     if(!sameBatch){
       this.batch=p.batch
       this.previous=p.batch<this.started-600?p.totals.slice():[0,0,0,0]
     }
     for(let i=0;i<4;i++){
       this.presses[i]+=Math.max(0,p.totals[i]-this.previous[i])
       this.previous[i]=Math.max(p.totals[i],this.previous[i])
     }
     this.packetSeen=true
   }else if(Array.isArray(p.down)&&p.down.length===4){
     this.packetSeen=true
     for(let i=0;i<4;i++){
       const at=p.down[i]
       if(!Number.isSafeInteger(at)||at<=this.downAt[i]||at<this.started-80||at>p.at+5||at<p.at-280)continue
       this.downAt[i]=at;this.presses[i]++
     }
   }
   this.match.keys(p)
 }
 breakdown(seconds,meta){
   const counted=this.packetSeen&&!this.interrupted&&seconds>0
   const score=counted?this.match.scored(meta):null
   return (score||this.match.read(Date.now(),'song')).map(({n,max,acc},i)=>({
     keys:counted?this.presses[i]:null,kps:counted?this.presses[i]/seconds:null,
     n,max,acc:this.interrupted?null:acc
   }))
 }
 idle(){this.hands=null;this.match.clear()}
 read(now=Date.now(),window='song'){
   if(this.hands&&now-this.hands.at>500){this.interrupted=true;this.idle()}
   if(this.hands)this.match.flush(now)
   const keyData=this.hands?{...this.hands,lanes:this.match.read(now,window)}:{kps:null}
   return {timing:this.bias,keyData}
 }
}
