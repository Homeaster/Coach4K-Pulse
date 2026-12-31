import {bridgeBase} from './bridge.js'
import {signature} from './chart.js?v=250'
import {isWatching} from './replayTrack.js'

const local=()=>typeof location!=='undefined'&&['http://localhost:24050','http://127.0.0.1:24050'].includes(location.origin)
const relay=bridgeBase+'review'
const labels=['MISS','50','100','200','300','MAX']
const id=d=>signature([d.md,d.flags,d.columns,(d.user||'').trim().toLowerCase(),d.replayHash||d.replayName||''].join('/')).split('-').map(t=>parseInt(t,36))
const value=n=>Number.isFinite(n)?Math.round(n*100):-99999
const decode=n=>n===-99999?null:n/100
export function packReview(d,v){
 const {timing,keyData:q}=v
 return [1,Date.now(),...id(d),Math.round(d.pos),q.mask,value(timing?.mean),timing?.samples||0,
   ...q.lanes.map((r,i)=>[q.k[i],value(r.mean),r.n,r.max,r.miss,r.acc<100&&value(r.acc)===10000?9999:value(r.acc),labels.indexOf(r.last)])]
}
export function readReview(d,p){
 if(!isWatching(d)||!Array.isArray(p)||p.length!==8+d.columns||p[0]!==1||!p.slice(1,8).every(Number.isSafeInteger))return
 const [x,y]=id(d)
 if(x!==p[2]||y!==p[3]||Math.abs(p[1]-Date.now())>450||Math.abs(p[4]-d.pos)>300*(d.rate||1)||p[5]<0||p[5]>=1<<d.columns)return
 const k=[],lanes=[]
 for(const row of p.slice(8)){
   if(!Array.isArray(row)||row.length!==7||!row.every(Number.isSafeInteger))return
   const [v,mean,n,max,miss,a,g]=row
   if(v<0||v>500||n<0||n>1e7||max<0||miss<0||max+miss>n||a!==-99999&&(a>10000||a<0)||g< -1||g>5)return
   k.push(v)
   lanes.push({mean:decode(mean),n,max,miss,acc:decode(a),last:labels[g]||null})
 }
 return {review:true,columns:d.columns,timing:p[7]?{mean:decode(p[6]),samples:p[7]}:null,
   keyData:{mask:p[5],k,kps:k.reduce((s,n)=>s+n,0),lanes}}
}
export function reviewLink(feed,lookup){
 let socket,bc,last,key='',at=0,busy=false,retry=0
 const name='Coach4K.Pulse.watch.'+(typeof location!=='undefined'?location.pathname.split('/').slice(0,-1).join('/'):'')
 feed.endReview=()=>{
   socket?.close();socket=null;bc?.close();bc=null;last=null;key='';at=0
 }
 feed.viewReplay=(d,c)=>{
   if(!bc&&typeof BroadcastChannel==='function'){
     bc=new BroadcastChannel(name)
     if(!lookup)bc.onmessage=e=>receive(e.data)
   }
   if(lookup){
     const value=lookup(d,c)
     if(!value)return
     const stamp=[d.md,d.pos,d.flags].join('/')
     if(key!==stamp||Date.now()-at>220){
       key=stamp;at=Date.now()
       const packet=packReview(d,value)
       bc?.postMessage(packet)
       if(local()&&!busy&&at>=retry){
         busy=true
         fetch(relay,{method:'POST',credentials:'omit',cache:'no-store',body:JSON.stringify(packet),signal:AbortSignal.timeout(400)})
           .then(r=>{if(!r.ok)retry=Date.now()+5000}).catch(()=>{retry=Date.now()+5000}).finally(()=>{busy=false})
       }
     }
     return value
   }
   if(!socket&&local()&&typeof EventSource==='function'){
     socket=new EventSource(relay)
     socket.onmessage=e=>{try{receive(JSON.parse(e.data))}catch{}}
   }
   return readReview(d,last)
 }
 function receive(packet){
   if(!isWatching(feed.song)||!readReview(feed.song,packet)||last?.[1]===packet[1])return
   last=packet;feed.draw()
 }
}
