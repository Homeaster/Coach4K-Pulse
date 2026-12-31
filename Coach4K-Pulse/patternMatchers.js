import {PATTERNS_CONFIG} from './dan/js/lib/patterns/config.js'
import {detectDirection,Direction} from './dan/js/lib/patterns/primitives.js'
import {
 CORE_STREAM,CORE_CHORDSTREAM,CHORDSTREAM_4K_HANDSTREAM,CHORDSTREAM_4K_JUMPSTREAM,
 CHORDSTREAM_4K_DOUBLE_JUMPSTREAM,CHORDSTREAM_4K_TRIPLE_JUMPSTREAM,
 CHORDSTREAM_4K_JUMPTRILL,CHORDSTREAM_4K_SPLITTRILL,
 STREAM_4K_TRILL,STREAM_4K_MINITRILL,
 CHORDSTREAM_7K_BRACKETS,CHORDSTREAM_OTHER_CHORD_ROLL,
 CHORDSTREAM_OTHER_DENSE_CHORDSTREAM,
 jackBpm,JACKS_LONGJACKS,JACKS_4K_QUADSTREAM,JACKS_4K_GLUTS,JACKS_CHORDJACKS,JACKS_MINIJACKS,
 COORDINATION_COLUMN_LOCK,COORDINATION_SHIELD,DENSITY_OTHER_INVERSE
} from './dan/js/lib/patterns/patternsDef.js'

const lanes=Array.from({length:1024},(_,bits)=>{
 const row=[]
 for(let i=0;bits;bits>>=1,i++)if(bits&1)row.push(i)
 return row
})

export function patternTiming(text){
 const start=text.indexOf('[TimingPoints]')
 if(start<0)return []
 const end=text.indexOf('\n[',start),points=[]
 for(const line of text.slice(start+14,end<0?undefined:end).split(/\r?\n/)){
   const fields=line.trim().split(',',8)
   if(fields.length<2||fields[6]?.trim()==='0')continue
   const time=Number(fields[0]),beat=Number(fields[1])
   if(Number.isFinite(time)&&Number.isFinite(beat)&&beat>0)points.push([time,beat])
 }
 return points.sort((a,b)=>a[0]-b[0])
}

export function shield(lane,dt,beat,reverse){
 const key=lanes[1<<lane],empty=lanes[0]
 return COORDINATION_SHIELD([
   {Time:0,NormalNotes:reverse?empty:key,LNTails:reverse?key:empty},
   {Time:dt,BeatLength:beat,NormalNotes:reverse?key:empty,LNHeads:reverse?empty:key}
 ])>0
}

// Flow is defined by attacks. Only mixed windows with at least two tap rows can receive RC stream labels.
function flowMatchers(taps,heads,gap,mark){
 const inRange=dt=>dt>=20&&dt<=375
 const grouped=(lo,hi)=>inRange(lo)&&inRange(hi)&&hi<=2.1*lo
 const masks=taps.map((v,i)=>v|heads[i])
 const rows=masks.map((v,i)=>({RawNotes:lanes[v],Notes:lanes[v].length,
   Jacks:inRange(gap[i])?lanes[v&masks[i-1]].length:0}))
 for(let i=0;i+3<rows.length;i++){
   const lo=Math.min(gap[i+1],gap[i+2],gap[i+3]),hi=Math.max(gap[i+1],gap[i+2],gap[i+3])
   if(!grouped(lo,hi))continue
   const xs=rows.slice(i,i+5)
   const [a,b,c,d,e]=xs
   const tapCount=+(!!taps[i])+(!!taps[i+1])+(!!taps[i+2])+(!!taps[i+3])
   if(tapCount<2)continue
   const fifth=e&&grouped(Math.min(lo,gap[i+4]),Math.max(hi,gap[i+4]))
   if(a.Notes===1){
     if(fifth&&CORE_STREAM(xs))mark('stream',i,i+4)
     if(CHORDSTREAM_4K_DOUBLE_JUMPSTREAM(xs)){
       mark('doubleJS',i,i+3);mark('js',i,i+3)
     }else if(fifth&&CHORDSTREAM_4K_TRIPLE_JUMPSTREAM(xs)){
       mark('tripleJS',i,i+4);mark('js',i,i+4)
     }
   }else if(a.Notes===2||a.Notes===3){
     const n=CORE_CHORDSTREAM(xs)?4:fifth&&e.Notes===a.Notes&&!e.Jacks?5:0
     if(!n)continue
     if(CHORDSTREAM_4K_JUMPSTREAM(xs))mark('js',i,i+n-1)
     if(CHORDSTREAM_4K_HANDSTREAM(xs)&&(b.Notes===1||c.Notes===1||d.Notes===1))mark('hs',i,i+n-1)
   }
 }
}

export function tapMatchers(taps,heads,gap,quick,regular,columns,mark){
 flowMatchers(taps,heads,gap,mark)
 const rows=taps.map((m,i)=>{
   const raw=lanes[m],prev=quick(i)?taps[i-1]:0
   const [dir,roll]=prev&&m?detectDirection(lanes[prev],raw):[Direction.NONE,false]
   return {RawNotes:raw,Notes:raw.length,Jacks:lanes[m&prev].length,Direction:dir,Roll:roll}
 })
 const mini=end=>end+1===rows.length||!quick(end+1)||!!JACKS_MINIJACKS([rows[end],rows[end+1]])
 let fast=0
 const chord=new Uint8Array(taps.length)
 const dense=new Uint8Array(taps.length)
 for(let i=0;i<rows.length;i++){
   const a=rows[i],b=rows[i+1]
   fast=a.Jacks&&jackBpm(gap[i])>=PATTERNS_CONFIG.LONGJACK_VIBRO_MIN_BPM?fast+1:0
   if(fast>=5&&JACKS_LONGJACKS(rows.slice(i-4,i+1))&&
       (taps[i]&taps[i-1]&taps[i-2]&taps[i-3]&taps[i-4]&taps[i-5]))mark('vibro',i-5,i)
   if(a.Notes>=2&&b?.Notes>=2&&quick(i+1)){
     const pair=[a,b]
     chord[i]=+!!JACKS_CHORDJACKS(pair)
     dense[i]=+!!CHORDSTREAM_OTHER_DENSE_CHORDSTREAM(pair)
   }
   if(!a.Notes||!b?.Notes||!rows[i+2]?.Notes||!regular(i+2,3))continue
   const window=rows.slice(i,i+5)
   if(columns===4&&taps[i]!==taps[i+2]&&JACKS_4K_GLUTS(window))mark('glut',i,i+2)
   if(columns>=5&&a.Notes>=2){
     if(CHORDSTREAM_OTHER_CHORD_ROLL(window))mark('chordRoll',i,i+2)
     if(columns===7&&CHORDSTREAM_7K_BRACKETS(window))mark('bracket',i,i+2)
   }
   if(!window[3]?.Notes||!regular(i+3,4))continue
   const singles=window.slice(0,4).every(r=>r.Notes===1)
   if(singles){
     if(STREAM_4K_TRILL(window))mark('trill',i,i+3)
     else if((!quick(i)||taps[i-1]!==taps[i+1])&&STREAM_4K_MINITRILL(window))mark('miniTrill',i,i+2)
     continue
   }
   if(columns===4&&a.Notes===2&&CORE_CHORDSTREAM(window)){
     if(CHORDSTREAM_4K_JUMPTRILL(window))mark('jumpTrill',i,i+3)
     if(window[3].Notes===2&&CHORDSTREAM_4K_SPLITTRILL(window))mark('split',i,i+3)
   }
   if(columns>=4&&a.Notes===4&&JACKS_4K_QUADSTREAM(window)&&
      window.slice(1,4).filter(r=>r.Notes===1).length>=2)mark('qs',i,i+3)
 }
 return {mini,chord,dense}
}

// Include release-only rows in the upstream windows, but only mark actual onsets.
export function holdMatchers({time,taps,heads,tails,rate,columns,left,right,nearHold,mark}){
 if(columns<4||!heads.some(Boolean))return
 const events=new Map()
 for(let i=0;i<time.length;i++){
   const t=time[i]
   const row=events.get(t)||{tail:0}
   row.index=i
   events.set(t,row)
   for(const l of lanes[heads[i]]){
     const end=tails[i][l],endRow=events.get(end)||{tail:0}
     endRow.tail|=1<<l
     events.set(end,endRow)
   }
 }
 const split=32-Math.clz32(left)
 let held=0
 const rows=Array.from(events.keys()).sort((a,b)=>a-b).map(t=>{
   const {index:i,tail}=events.get(t)
   held&=~tail
   const r={Time:t/rate,index:i,Keys:columns,LeftHandKeys:split,
     NormalNotes:lanes[taps[i]||0],LNHeads:lanes[heads[i]||0],LNTails:lanes[tail],LNBodies:lanes[held]}
   held|=heads[i]||0
   return r
 })
 const starts=new Int32Array(columns).fill(-1)
 for(let j=0;j<rows.length;j++){
   const a=rows[j]
   for(const lane of a.LNTails)starts[lane]=-1
   for(const lane of a.LNHeads)starts[lane]=j
   // A late burst still belongs to the original hold. Never join hits across two holds.
   for(const lane of a.LNBodies){
     const start=starts[lane],side=1<<lane&left?left:1<<lane&right?right:0
     if(!side||start<0||j-start<3)continue
     for(const adj of a.NormalNotes){
       if(Math.abs(adj-lane)!==1||!(side&(1<<adj)))continue
       const hits=[]
       for(let r=Math.max(start+1,j-6);r<=j;r++)if(rows[r].NormalNotes.includes(adj))hits.push(rows[r])
       if(hits.length<3)continue
       const head=rows[start]
       if(COORDINATION_COLUMN_LOCK([{...head,LNHeads:lanes[1<<lane]},...hits])){
         const first=j-start<8&&hits[0].Time-head.Time<=650?head:hits[0]
         mark('lock',first.index,a.index)
       }
     }
   }
   if(!(a.LNTails.length||a.LNHeads.length)||j+4>=rows.length)continue
   const window=rows.slice(j,j+5)
   if(!DENSITY_OTHER_INVERSE(window))continue
   const onsets=window.filter(x=>x.index!==undefined&&nearHold[x.index])
   if(onsets.length>=2)for(const row of onsets)mark('inverse',row.index)
 }
}
