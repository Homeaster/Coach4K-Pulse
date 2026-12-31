import {laneCode} from './keymode.js'
// Match starts within their own half-interval. Release error uses real ms, never a scoring multiplier.
const bucket=()=>({n:0,sum:0,square:0,early:0,late:0})
const lane=()=>({total:0,breaks:0,head:bucket(),tail:bucket()})
function add(bucket,error){
  bucket.n++;bucket.sum+=error;bucket.square+=error*error
  if(error<0)bucket.early++
  if(error>0)bucket.late++
}
export function holdTiming(cols,presses,rate){
 if(!(rate>0))return
 const lanes=cols.map((notes,i)=>{
   const out=lane(),keys=presses[i]||[]
   let j=0
   for(let m=0;m<notes.length;m++){
     const {time,end}=notes[m]
     if(!(end>time))continue
     out.total++
     const duration=(end-time)/rate
     const band=duration<250?0:duration<500?1:duration<1000?2:3
     const region=((out.duration??=[])[band]??=lane())
     region.total++
     const prev=notes[m-1],next=notes[m+1]
     const from=Math.max(time-180*rate,prev?(prev.time+time)/2:-Infinity)
     const until=Math.min(time+180*rate,end,next?(next.time+time)/2:Infinity)
     while(j<keys.length&&keys[j].at<from)j++
     const key=keys[j]
     if(!key||key.at>=until)continue
     if(prev&&key.at*2===prev.time+time)continue
     const after=keys[j+1]
     // Exclude a second press that could equally be the head. Count broken holds separately.
     if(after?.at<until&&Math.abs(after.at-time)<=Math.abs(key.at-time))continue
     add(out.head,(key.at-time)/rate);add(region.head,(key.at-time)/rate)
     const boundary=next?Math.min(end,(end+next.time)/2):end
     if(Number.isFinite(key.up)&&key.up<boundary&&after?.at<boundary&&
        (!next||Math.abs(after.at-next.time)>Math.abs(after.at-time)||after.at<next.time-180*rate)){
       out.breaks++;region.breaks++;continue
     }
     if(!Number.isFinite(key.up)||key.up<key.at||Math.abs(key.up-end)>300*rate)continue
     add(out.tail,(key.up-end)/rate);add(region.tail,(key.up-end)/rate)
   }
   return out
 })
 return lanes.some(v=>v.total)?lanes:null
}
export function combineLanes(data){
 const out=lane()
 for(const group of data){
   if(!group||!(group.total>0))continue
   out.total+=group.total;out.breaks+=group.breaks||0
   for(const k of ['head','tail'])for(const field of Object.keys(out[k]))out[k][field]+=group[k]?.[field]||0
 }
 for(const key of ['head','tail']){
   const v=out[key];v.mean=v.n?v.sum/v.n:null;v.sd=v.n?Math.sqrt(Math.max(0,v.square/v.n-v.mean*v.mean)):null
 }
 return out
}
export function holdCounts(r,chart){
 const lanes=Array.isArray(r.holdTiming)?r.holdTiming:[]
 const tracked=lanes.reduce((n,l)=>n+(l?.total||0),0)
 const valid=lanes.length===(r.columns??4)
 const head=valid&&lanes.some(l=>l?.head?.n>0)
 const tail=valid&&lanes.some(l=>l?.tail?.n>0)
 const timed=!!(head&&tail)
 const ratio=Number.isFinite(r.ln)?r.ln:chart?.ln
 const events=r.complete&&Array.isArray(r.hits)?r.hits.reduce((s,n)=>s+n,0):0
 const known=r.holds||chart?.holds||tracked||0
 const v2=!!(r.flags&(1<<29))
 const count=r.noteCount||chart?.count||(v2?known?events-known:Math.round(events/(1+(ratio||0))):events)
 const holds=known||Math.round(count*(ratio||0))
 const repair=holds>0&&!timed&&r.holdSource!=='replay'
 return {count:Math.max(count,holds),holds,timed,repair}
}
export function mergeHolds(row,update){
 if(!row.complete||!update.complete)return false
 let changed=false
 for(const key of ['noteCount','holds'])if(row[key]==null&&Number.isSafeInteger(update[key])&&update[key]>=0){
   row[key]=update[key];changed=true
 }
 const lanes=update.holdTiming
 if(!Array.isArray(lanes)||lanes.length!==(row.columns??4))return changed
 const quality=a=>a?.reduce((n,v)=>n+(v?.head?.n||0)+(v?.tail?.n||0),0)||0
 if(!Array.isArray(row.holdTiming)||row.holdTiming.length!==lanes.length||quality(lanes)>quality(row.holdTiming)){
   row.holdTiming=lanes;row.holdSource=update.holdSource||'keys';changed=true
 }
 return changed
}
export function holdView(ctx){
 const {root,cols,now,text,sign,fmt,pct,num,tile,empty,trainer,openSong}=ctx
 const songs=[]
 for(const r of now){
   if(!r.complete)continue
   const info=holdCounts(r,trainer.catalog.get(r.md))
   if(info.holds>0)songs.push({r,...info})
 }
 const total=songs.reduce((n,s)=>n+s.holds,0),notes=songs.reduce((n,s)=>n+s.count,0)
 const rows=songs.filter(s=>s.r.holdTiming?.length===cols).map(s=>s.r)
 const lanes=Array.from({length:cols},(_,i)=>combineLanes(rows.map(r=>r.holdTiming[i])))
 const group=combineLanes(lanes)
 const split=rows.flatMap(r=>r.holdTiming).filter(a=>a?.duration)
 const lengths=['< 250','250 – < 500','500 – < 1,000','≥ 1,000']
 const early=b=>b.n?pct(b.early*100/b.n):'—'
 const late=b=>b.n?pct(b.late*100/b.n):'—'
 function line(label,v){
   const pair=b=>`<td>${b.n}</td><td class="${b.mean<0?'lnEarly':b.mean>0?'lnLate':''}">${sign(b.mean)}</td><td>${fmt(b.sd)}</td><td>${early(b)}</td><td>${late(b)}</td>`
   return `<tr><td>${text(label)}</td><td>${v.total}</td>${pair(v.head)}${pair(v.tail)}<td>${v.breaks}</td></tr>`
 }
 function table(label,body){
   return `<div class="tablewrap"><table class="holdStats"><thead><tr><th>${text(label)}</th><th>长条</th><th>头样本</th><th>头均值</th><th>头标准差</th><th>早按</th><th>晚按</th><th>尾样本</th><th>尾均值</th><th>尾标准差</th><th>早松</th><th>晚松</th><th>重按</th></tr></thead><tbody>${body}</tbody></table></div>`
 }
 const durations=split.length?`<details class="jInfo"><summary>按长条时长查看</summary>${table('时长 ms',lengths.map((label,i)=>line(label,combineLanes(split.map(a=>a.duration[i])))).join(''))}</details>`:''

 const pending=songs.filter(s=>s.repair)
 const title='<div class="jTitle"><h2>长条头尾</h2><small>'+num(songs.length)+' 局</small></div>'
 if(!songs.length){root.innerHTML=title+empty('所选日期暂无含长条的完整成绩');return}
 const summary=tile('长条总数',num(total),pct(total*100/notes)+' LN')+tile('头尾记录',num(songs.filter(s=>s.timed).length)+' / '+num(songs.length),'完整局')
 const head=tile('按下偏移',sign(group.head.mean,2,' ms'),num(group.head.n)+' 次')
 const tail=tile('松开偏移',sign(group.tail.mean,2,' ms'),num(group.tail.n)+' 次')
 const extra=group.head.n?tile('中途重按',num(group.breaks),num(group.total)+' 根长条'):''
 const details=group.head.n||group.tail.n?table('轨道',lanes.map((v,i)=>line(laneCode(i+1),v)).join('')+line('总计',group))+durations:''
 const status=pending.length?'<div class="holdNotice"><span id="holdStatus" role="status"></span><button class="link" id="holdLink">成绩补录</button></div>':''
 root.innerHTML=title+'<div class="jGrid">'+summary+head+tail+extra+'</div>'+status+details+
  '<div class="jTitle"><h3>含长条的谱面</h3></div><div class="holdSong"><span>谱面</span><span>长条</span><span>占比</span><span>整曲 ACC</span><span>按下 ms</span><span>松开 ms</span></div><div id="holdList"></div><button type="button" id="moreHolds" class="link" hidden>显示更多</button>'
 const list=root.querySelector('#holdList'),more=root.querySelector('#moreHolds')
 songs.reverse()
 let shown=0
 function extend(){
   const end=Math.min(shown+20,songs.length)
   let html=''
   while(shown<end){
     const i=shown++,{r,holds,count}=songs[i],v=combineLanes(r.holdTiming||[])
     html+='<button class="holdSong" data-hold-play="'+i+'"><span><b translate="no">'+text(r.title)+'</b><small translate="no">'+text([r.date,r.time,r.diff].filter(Boolean).join('　'))+'</small></span><span>'+num(holds)+'</span><span>'+pct(100*holds/count)+'</span><span>'+pct(r.acc)+'</span><span>'+sign(v.head.mean)+'</span><span>'+sign(v.tail.mean)+'</span></button>'
   }
   list.insertAdjacentHTML('beforeend',html)
   more.hidden=shown===songs.length
 }
 extend()
 ctx.click=b=>{
   if(b.id==='holdLink')document.querySelector('button[data-sheet=replays]').click()
   if(b.id==='moreHolds')extend()
   if(b.dataset.holdPlay!=null)openSong(songs[+b.dataset.holdPlay].r)
 }
 if(pending.length)ctx.restoreHolds(pending.map(s=>s.r))
}
