import {Reader,parseNotes} from './chart.js?v=240'
import {mod,rates,judgementCount} from './plan.js?v=240'
import {laneGrades} from './grades.js?v=240'
export function header(bytes){
 const b=new Reader(bytes)
 if(b.u.length>10000000||b.u8()!==3)throw Error('不是 4K 回放')
 b.skip(4)
 const md=b.text().toLowerCase(),user=b.text()
 b.text(true)
 const [great,ok,meh,perfect,good,miss]=Array.from({length:6},()=>b.u16())
 const score=b.int()
 b.skip(3)
 const flags=b.int()
 b.text(true)
 const at=Math.round(Number((b.d.getBigInt64(b.skip(8),true)-621355968000000000n)/10000n))
 const length=b.int()
 if(length<13||length>8e6||!/^[a-f0-9]{32}$/.test(md)||!mod(flags))throw Error('缺少有效的 4K 回放数据')
 return {md,user,score,flags,at,hits:[miss,meh,ok,good,great,perfect],offset:b.i,length,mode:mod(flags)}
}
export function stats(a){
 if(!a.length)return null
 const mean=a.reduce((v,x)=>v+x,0)/a.length
 const sd=Math.sqrt(a.reduce((v,x)=>v+(x-mean)**2,0)/a.length)
 return {n:a.length,mean:+mean.toFixed(3),sd:+sd.toFixed(3),early:+(a.filter(v=>v<0).length/a.length).toFixed(3)}
}
function replayLanes(cols,presses,meta,rate,od){
 const ends=cols.map(col=>col.at(-1)).filter(Boolean)
 const duration=(Math.max(...ends.map(v=>v.end||v.time))-Math.min(...cols.map(col=>col[0]?.time??Infinity)))/(1000*rate)
 const scores=laneGrades(cols,presses,meta,rate,od)
 return presses.map((p,i)=>({keys:p.length,kps:duration>0?p.length/duration:null,...(scores?.[i]||{n:0,max:null,acc:null})}))
}
export function analyse(text,meta,raw){
 const {notes,od}=parseNotes(raw)
 const rate=rates[meta.mode],scale=(meta.flags&2?1.4:1)/(meta.flags&16?1.4:1)
 const window=Math.floor((64-3*od)*rate*scale)
 const cols=[[],[],[],[]],cur=[0,0,0,0],offsets=[[],[],[],[]],downs=[[],[],[],[]]
 let taps=0,keys=0
 for(const [time,l,end] of notes){
   cols[(meta.flags&(1<<30))?3-l:l].push({time,end,presses:0})
   if(!end)taps++
 }
 if(judgementCount({count:notes.length,holds:notes.length-taps},meta.flags)!==meta.hits.reduce((a,b)=>a+b,0))throw Error('回放与谱面物件数不同')
 let now=0,before=0
 for(const item of text.split(',')){
   if(!item)continue
   const [delta,mask]=item.split('|',2).map(Number)
   if(delta===-12345)break
   if(!Number.isFinite(delta+mask))throw Error('回放按键帧损坏')
   now+=delta
   const down=mask&~before&15,up=before&~mask&15
   before=mask
   for(let i=0;i<4;i++){
     if(up&(1<<i)&&downs[i].length)downs[i].at(-1).up=now
     if(!(down&(1<<i)))continue
     keys++;downs[i].push({at:now,up:Infinity})
     const col=cols[i]
     while(col[cur[i]]?.time<now-window)cur[i]++
     const p=col[cur[i]]
     if(!p||p.end||p.time>now+window||col[cur[i]+1]?.time<=now+window)continue
     p.presses++;p.error=(now-p.time)/rate
   }
 }
 for(let i=0;i<4;i++)for(const p of cols[i])if(p.presses===1)offsets[i].push(p.error)
 const byLane=replayLanes(cols,downs,meta,rate,od)
 const sum=stats(offsets.flat())
 if(!sum)return {keys,byLane,estimated:true,source:'没有可配对的单点'}
 const lanes=offsets.map(stats)
 return {...sum,lanes,keys,byLane,source:'回放单点',estimated:false,reliable:sum.n>=Math.max(150,taps*.90)&&lanes.every(v=>v?.n>22),replayStamp:meta.at}
}
export async function readReplay(bytes,raw){
 const r=header(bytes),payload=new Uint8Array(bytes,r.offset,r.length)
 const size=new DataView(payload.buffer,payload.byteOffset,payload.byteLength)
 if(size.getUint32(1,true)>32*1024*1024||payload[0]>=225)throw Error('回放压缩格式不支持')
 const {LZMA}=await import('./lib/lzma-d.js')
 const frames=LZMA.decompress(payload)
 if(typeof frames!=='string')throw Error('回放内容不完整')
 return analyse(frames,r,raw)
}
export const playerMatches=(name,want)=>!want||!!name&&name.trim().toLowerCase()===want.trim().toLowerCase()
export function matches(r,record){
 const stamp=record.replayStamp??(record.recovered?record.at:null)
 return r.md===record.md&&r.score===record.score&&(stamp!=null?stamp===r.at:Math.abs(record.at-r.at)<240000)&&r.mode===mod(record.flags)&&
   (r.flags&~(64|512))===(record.flags&~(64|512))&&r.hits.every((n,i)=>n===record.hits[i])
}
