import {Job} from './storage.js?v=250'
import {readChart} from './chart.js?v=250'
import {header} from './replay.js?v=250'
import {cachedText} from './lanes.js?v=250'
import {reviewLink} from './reviewLink.js'
import {playback,isWatching,sameViewing,matchReview} from './replayTrack.js'

export async function loadTrack(trainer,file){
 if(file.size<80||file.size>10e6)throw Error('请选择有效的 .osr 回放。')
 const bytes=await file.arrayBuffer(),info=header(bytes),chart=trainer.catalog.get(info.md)
 if(!chart)throw Error('当前曲库没有这张谱面。')
 const raw=cachedText(info.md)||await readChart(chart,trainer.chartSource(chart))
 const job=new Job('decode.js?v=250')
 try{
   const track=await job.run({bytes,raw,view:true},14000,[bytes])
   if(track.columns!==(chart.columns??4))throw Error('回放与谱面键数不同')
   return {chart,meta:{...info,columns:track.columns},...playback(track)}
 }finally{job.cancel()}
}
export function installPlayback(trainer){
 let attempt
 const feed=trainer.feed
 const valid=s=>attempt===s&&s.owner===trainer.identity&&isWatching(feed.song)&&sameViewing(feed.song,s.frame)
 async function resolve(s){
   const d=s.frame
   if(!d.mode||!d.user||!trainer.catalog.has(d.md))return
   if(!await trainer.linkLocalReplays()||!valid(s))return
   const list=await trainer.readCandidates(0,Date.now()+86400000,new Set([d.md]),120,{user:d.user,name:d.replayName,current:()=>valid(s)})
   if(!valid(s))return
   s.list=list.map(r=>({...r,columns:d.columns})).filter(r=>sameViewing(r,d)&&
     (!d.replayName||r.file.name.toLowerCase()===d.replayName)&&(!d.replayHash||r.replayHash===d.replayHash))
   if(list.truncated&&!d.replayName&&!d.replayHash)s.list=[]
   s.hits=null
   narrow(s,feed.song)
 }
 function lookup(s){
   if(s.loading||s.list?.length||s.retryAt>Date.now())return
   if(!s.frame.mode||!s.frame.user||!trainer.catalog.has(s.frame.md))return
   s.loading=true
   s.retryAt=Date.now()+[1200,3500,8000,18000,30000][Math.min(4,s.tries++)]
   resolve(s).catch(()=>{}).finally(()=>{s.loading=false})
 }
 function narrow(s,d){
   if(!s.list)return
   const signature=d.hits.join('/')
   if(s.hits===signature&&s.position<=d.pos&&!s.failed)return
   if(s.failed&&s.failed>Date.now())return
   s.hits=signature;s.position=d.pos
   const possible=s.list.filter(r=>matchReview(r,d))
   const single=possible.length===1?possible[0]:null
   if(s.source===single)return
   s.item=null;s.source=single
   if(!single)return
   if(s.cached?.source===single){s.item=s.cached.track;return}
   s.failed=0
   loadTrack(trainer,single.file).then(track=>{
     if(!valid(s)||s.source!==single)return
     if(!matchReview(track.meta,feed.song)){s.source=null;s.list=null;return}
     s.cached={source:single,track};s.item=track;feed.draw()
   }).catch(()=>{
     if(valid(s)&&s.source===single){s.source=null;s.failed=Date.now()+5000;s.list=null}
   })
 }
 reviewLink(feed,(d,c)=>{
   if(!attempt||attempt.owner!==trainer.identity||!sameViewing(d,attempt.frame)||
       d.replayName!==attempt.frame.replayName||d.replayHash!==attempt.frame.replayHash||
       attempt.files!==trainer.files||attempt.catalog!==trainer.catalog){
     attempt={frame:d,owner:trainer.identity,files:trainer.files,catalog:trainer.catalog,tries:0,retryAt:0}
   }
   lookup(attempt)
   narrow(attempt,d)
   if(attempt.item&&matchReview(attempt.item.meta,d))return attempt.item.read(d.pos,c.accWindow,c.average)
 })
 const close=feed.endReview
 feed.endReview=()=>{attempt=null;close()}
 return ()=>{attempt=null}
}
