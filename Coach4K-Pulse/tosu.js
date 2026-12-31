import {bridgeBase} from './bridge.js'
import {validJudgements,measuredKeys} from './accuracy.js'
import {observeWindow,hardestWindow,sameWindow} from './bottleneck.js'
import {isWatching,judgementFrame} from './replayTrack.js'
import {cardOps} from './quick.js'
import {hasStamina} from './kind.js'
import {acc,change,mod,rates,progress,playMode,judgementCount} from './plan.js?v=250'
import {Meter,currentChart} from './lanes.js?v=250'
import {recordCheckpoint,checkpoints} from './course.js'
import {stats} from './replay.js?v=250'
import {danCredit} from './scores.js?v=250'
import {validColumns,chartColumns} from './keymode.js'
const here=typeof location==='undefined'?null:new URL('.',location.href)
const folder=here?decodeURIComponent(here.pathname.split('/').filter(Boolean).at(-1)||'Coach4K-Pulse'):'Coach4K-Pulse'
const tag=folder==='Coach4K-Pulse-Menu'?'Coach4K-Pulse':folder
const endpoint='/api/counters/settings/'+encodeURIComponent(tag)
const sum=a=>a.reduce((x,y)=>x+y,0)
export function packet(path,receive,down){
 let socket,retry,closed=false
 function open(){
  if(closed)return
  const url=new URL(path,here)
  url.protocol=here.protocol==='https:'?'wss:':'ws:'
  socket=new WebSocket(url)
  socket.onmessage=e=>{
   let p;try{p=JSON.parse(e.data)}catch{return}
   if(p&&!closed)receive(p)
  }
  socket.onclose=()=>{if(!closed){down?.();retry=setTimeout(open,1500)}}
 }
 open()
 return ()=>{closed=true;clearTimeout(retry);socket?.close()}
}
function unpack(v){
 if(!v)return null
 try{return typeof v==='object'?v:JSON.parse(v)}catch{return null}
}
export class Bridge{
 constructor(notify,error){
  this.notify=notify;this.error=error;this.queue=Promise.resolve();this.last='';this.seq=0
 }
 async start(){
   this.closed=false;this.last='';this.lost=0
   this.stop=packet('/websocket/commands?l='+encodeURIComponent(tag),v=>{
     if(v.command==='getSettings'||v.command==='updateSettings')this.refresh()
   },()=>this.checkHost())
   this.bc=typeof BroadcastChannel==='function'?new BroadcastChannel('pulse-'+tag):null
   if(this.bc)this.bc.onmessage=()=>this.refresh()
   this.timer=setInterval(()=>{if(Date.now()-(this.lastRead||0)>1550)this.refresh()},1800)
   return this.read().catch(e=>this.failure(e))
 }
 failure(e){
   if(this.closed)return
   if(!this.lost)this.lost=Date.now()
   this.error(e)
   if(Date.now()-this.lost>=1500)this.checkHost()
 }
 async checkHost(){
   if(this.closed||!this.onLost||this.checking)return
   const token=this.checking={}
   for(let i=0;i<2;i++){
     if(i)await new Promise(resolve=>setTimeout(resolve,450))
     if(this.closed||this.checking!==token)return
     try{
       await fetch(new URL('metadata.txt',here),{cache:'no-store',signal:AbortSignal.timeout(1050)})
       if(this.checking===token)this.checking=null
       return
     }catch{}
   }
   if(!this.closed&&this.checking===token){this.checking=null;this.onLost()}
 }
 refresh(){
    if(this.closed)return
    clearTimeout(this.reread)
    if(document.hidden){this.read().catch(e=>this.failure(e));return}
    this.reread=setTimeout(()=>this.read().catch(e=>this.failure(e)),70)
 }
 async read(force=false){
    const i=++this.seq
    const r=await fetch(endpoint,{cache:'no-store',signal:AbortSignal.timeout(5500)})
    if(!r.ok)throw Error('请从本机 tosu 打开插件。')
    const x=await r.json()
    if(x.error||!Array.isArray(x.settings))throw Error('tosu 读不到本插件的设置。')
    if(i!==this.seq)return
    this.appearance=new Map(x.settings.filter(a=>a.uniqueID==='theme'||a.uniqueID==='surface')
      .map(a=>[a.uniqueID,a.options]))
    const values={...Object.fromEntries(x.settings.map(a=>[a.uniqueID,a.value])),...x.values}
    try{this.recentKeys=JSON.parse(values.keyRelay||'[]')}catch{this.recentKeys=[]}
    const recovered=!!this.lost
    this.lost=0;this.checking=null;this.lastRead=Date.now()
    if(recovered)this.onRecovery?.()
    const key=JSON.stringify(values)
    if(force||key!==this.last){
      this.last=key
      const {plan,history,...styles}=values
      this.notify({plan:unpack(plan),history:unpack(history),styles})
    }
 }
 async post(field,value){
    if(!['history','plan'].includes(field))throw Error('未知设置')
    return this.write([{uniqueID:field,value:JSON.stringify(value)}],'训练进度未同步到 tosu。')
 }
 async quick(plan,op,md){
    if(!cardOps.includes(op)||!plan?.state?.active||!plan.owner||!plan.state.startedAt)throw Error('请先开始训练。')
    const at=Date.now(),start=plan.state.startedAt,owner=plan.owner
    const items=(Array.isArray(this.recentKeys)?this.recentKeys:[]).filter(m=>m?.owner===owner&&m.start===start&&Math.abs(at-m.at)<8000).slice(-8)
    const msg={at:Math.max(at,(items.at(-1)?.at||0)+1),owner,start,source:'card',op,current:plan.state.current}
    if(op==='harder'||op==='easier'){
      msg.phase=progress(plan.state,plan.cfg).phase
      msg.playCount=plan.state.plays.length
    }
    if(['favorite','practice','block'].includes(op)&&/^[a-f0-9]{32}$/.test(md))msg.md=md
    this.recentKeys=[...items,msg]
    await this.write([{uniqueID:'keyRelay',value:JSON.stringify(this.recentKeys)}],'请检查训练面板连接。')
    return msg.at
 }
 async postAppearance(changes){
    const fields=Object.entries(changes).map(([uniqueID,value])=>({uniqueID,value}))
    if(!fields.length)return
    if(fields.some(f=>!this.appearance?.get(f.uniqueID)?.includes(f.value)))throw Error('请刷新 tosu 插件设置后重试。')
    await this.write(fields,'外观保存失败，请检查 tosu 连接。')
 }
 write(fields,message){
    const body=JSON.stringify(fields).replace(/[^\x00-\x7f]/g,ch=>'\\u'+ch.charCodeAt(0).toString(16).padStart(4,'0'))
    const work=async()=>{
      try{
        if(this.closed)throw Error()
        const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body,signal:AbortSignal.timeout(6500)})
        if(!r.ok||(await r.json()).result!=='success')throw Error()
      }catch{throw Error(message)}
      this.seq++
      this.bc?.postMessage(1);this.refresh()
    }
    this.queue=this.queue.then(work,work)
    return this.queue
 }
 close(){
    this.closed=true;this.seq++
    clearInterval(this.timer);clearTimeout(this.reread);this.checking=null
    this.stop?.();this.bc?.close();this.bc=null
 }
}
export {Meter} from './lanes.js?v=250'
export function unpackGame(p){
 const scene=p.state?.number,b=p.beatmap||{},g=p.play||{},rs=p.resultsScreen
 const hits=x=>['0','50','100','katu','300','geki'].map(k=>Math.max(0,Number(x?.hits?.[k])||0))
 const obj=scene===7&&rs?.mode?.number===3&&sum(hits(rs))?rs:g
 const h=hits(obj),flags=obj.mods?.number??g.mods?.number??0,mode=mod(flags)
 const cs=b.stats?.cs
 const columns=chartColumns(cs?.converted||cs?.original)
 const ruleset=scene===5||scene===13?b.mode?.number??obj.mode?.number:obj.mode?.number??b.mode?.number
 const nativeMania=ruleset===3&&validColumns(columns)&&!b.isConvert
 const selectedFlags=g.mods?.number??p.settings?.mods?.number??p.menu?.mods?.num
 const selectedMode=Number.isInteger(selectedFlags)?mod(selectedFlags&(64|512|256)):null
 const watching=[p,g,p.settings,p.game].some(a=>a?.isReplay||a?.isSpectating||a?.isWatchingReplay||a?.watchingReplay)
  ||p.profile?.banchoStatus?.number===6||!!(flags&(2048|8192))||/spectat|watching/i.test(p.profile?.banchoStatus?.name||'')||/^auto(play)?$/i.test(obj.playerName||'')
 const replayName=[p.files?.replay,g.replayFile].find(x=>typeof x==='string'&&/\.osr$/i.test(x))?.split(/[\\/]/).at(-1).toLowerCase()
 const replayHash=[g.replayHash,p.replay?.hash].find(x=>typeof x==='string'&&/^[0-9a-f]{32}$/i.test(x))?.toLowerCase()
 return {scene,replayName,replayHash,md:(b.checksum||'').toLowerCase(),flags,mode,rate:obj.mods?.rate||rates[mode]||1,columns,nativeMania,watching,
  folder:p.folders?.beatmap,file:p.files?.beatmap,pos:b.time?.live??0,paused:p.game?.paused,score:obj.score||0,user:obj.playerName||'',account:p.profile?.name||'',
  hits:h,total:sum(h),failed:g.failed,errors:g.hitErrorArray,ranked:b.status?.number===4||b.status?.name==='Ranked',
  count:b.stats?.objects?.total||0,holds:b.stats?.objects?.sliders,title:b.title||'',diff:b.version||'',bid:b.id||0,sid:b.set||0,selectedMode,
  first:b.time?.firstObject,span:((b.time?.lastObject||0)-(b.time?.firstObject||0))/(1000*(obj.mods?.rate||rates[mode]||1)),
  sec:Math.round(((b.time?.lastObject||0)-(b.time?.firstObject||0))/(1000*(rates[mode]||1)))}
}
export function rowFor(d,a,s,c,m,opts={}){
 if(d.watching)return
 const columns=d.columns??a.columns??4
 if(!validColumns(columns)||a.columns!=null&&a.columns!==columns)return
 if(!validJudgements(d.hits))return
 const total=sum(d.hits),expected=judgementCount(a,d.flags),complete=!d.failed&&total===expected
 if(!total||!expected||total>expected||!complete&&(!d.failed||!c.recordFailures||total<Math.min(30,a.count)))return
 const timing=stats((m?.errors||[]).filter(v=>Number.isFinite(v)&&Math.abs(v)<300).map(v=>v/d.rate))
 const at=d.at||Date.now(),free=opts.recovered||s.free
 const phase=progress(s,c),stage=c.stages[phase.phase]
 const r={columns,at,time:new Date(at).toTimeString().slice(0,8),score:d.score,flags:d.flags,md:d.md,hits:d.hits,
   tag:a.tag,sustain:hasStamina(a),quota:a.tag,pattern:a.pattern,ln:a.ln,mark:a.mark,grade:a.grade,rawDan:a.rawDan,lnGrade:a.lnGrade,lnMark:a.lnMark,family:a.family,title:a.title,diff:a.diff,
   stage:stage?.id??-1,stageName:phase.extra?'加练':stage?.name,extra:!!phase.extra,keys:Math.max(0,Math.min(a.count,Math.round(a.count*total/expected))-d.hits[0]),complete,free,seconds:Math.round(a.sec*total/expected),
   mode:playMode(d.mode,d.flags),rate:Number.isFinite(d.rate)&&d.rate>0?d.rate:rates[d.mode],
   requestedMode:!free&&s.current?.startsWith(d.md+':')?s.current.split(':')[1]:undefined,acc:acc(d.hits,d.flags),
   misspct:100*d.hits[0]/total,kps:m?.peak??null,estimated:true,source:timing?'整体估算':'待匹配回放',
   n:0,mean:null,sd:null,lanes:m?.match?.summary()||Array(columns).fill(null),...timing}
 const elapsed=complete&&d.span>0?d.span:!complete&&Number.isFinite(d.first)&&d.pos>d.first?(d.pos-d.first)/(1000*(d.rate||1)):r.seconds
 if(complete){
   r.noteCount=a.count
   const holds=Number.isInteger(a.holds)?a.holds:Number.isFinite(a.ln)?Math.round(a.count*a.ln):d.holds
   if(Number.isSafeInteger(holds)&&holds>=0&&holds<=a.count)r.holds=holds
   const timing=m?.packetSeen&&(m.interrupted?(m.sealed?.(d.hits)?m.beforeGap.holds:null):m.match?.holdSummary?.())
   if(timing){
     r.holdTiming=timing;r.holdSource='keys'
     r.holds=timing.reduce((n,v)=>n+v.total,0)
   }
 }
 if(m?.breakdown){
   r.byLane=m.breakdown(elapsed,d)
   r.keys=measuredKeys(r.byLane,columns)??r.keys
 }
 if(!free&&m?.windows){
   const focus=hardestWindow(m.windows.bins,m.windows.rate,d.flags,'live',m.windows.gaps)
   if(focus)r.focus=focus
   const drill=s.coach?.drill
   if(complete&&drill?.md===r.md&&drill.stage!=='done'&&(drill.flags??0)===(r.flags??0)&&Math.abs(drill.rate-r.rate)<.005&&drill.focus){
     r.practiceTarget=drill.focus
     r.practiceResult=sameWindow(m.windows,r.rate,r.flags,r.practiceTarget)
   }
 }
 const splits=checkpoints(m,total)
 if(splits.length)r.splits=splits
 r.dan=danCredit(r)
 r.step=phase.extra?0:change(r,c)
 return r
}
const collectLanes=c=>!!c.showDuring&&(c.localKeys===true||c.playStyle==='accuracy'||c.playStyle==='lanes'&&c.liveOffsets)
const resultDelay=5000
const enabled=v=>v!==false&&v!=='false'
export function displaySettings(c,overlay){
 if(!overlay||enabled(overlay.meter)&&enabled(overlay.result))return c
 return {...c,showDuring:enabled(overlay.meter)&&c.showDuring,showResults:enabled(overlay.result)&&c.showResults!==false}
}
export class Feed{
 constructor({settings,paint,finish,enter,chartFor,courseFor,recording=()=>true,session=()=>null}){
  Object.assign(this,{settings,paint,finish,enter,chartFor,courseFor,recording,session})
  this.pendingResults=new Map()
  this.online=false;this.scene=-1;this.active=null;this.last=null;this.meter=new Meter();this.over=false
 }
 start(){
  this.closeV=packet('/websocket/v2',p=>this.process(p),()=>this.offline())
  this.timer=setInterval(()=>{
   if(this.online&&performance.now()-this.pulse>4500)this.offline()
   if(!this.quiet&&this.active&&!this.active.paused&&this.online&&performance.now()-this.painted>80)this.draw()
  },80)
 }
 offline(){
   if(this.active){
     this.interrupted={frame:this.active,at:performance.now()}
     if(!this.quiet&&(this.meter.packetSeen||this.active.total>0))this.meter.gap()
   }
   this.quiet=false;this.online=false;this.toggle(false);this.active=null;this.last=null
   this.over=false;this.returned=false;this.scene=-1;this.draw()
 }
 hand(on,d,c){
   if(!on){
     clearTimeout(this.keyRetry);this.keyRetry=null
     this.stream?.close();this.stream=null;this.chartRequest?.abort();this.chartRequest=null
     this.meter.idle();return
   }
   if(!here||!['http://127.0.0.1:24050','http://localhost:24050'].includes(here.origin)||typeof EventSource!=='function')return
   if(!this.stream&&!this.keyRetry){
     const stream=this.stream=new EventSource(bridgeBase+'live')
     stream.onmessage=event=>{
       if(stream!==this.stream||!this.active||this.active.paused)return
       const pkt=unpack(event.data)
       if(pkt?.md&&pkt.md!==this.active.md||pkt?.columns!=null&&pkt.columns!==this.active.columns)return
       this.meter.receive(pkt)
       this.draw()
     }
     stream.onerror=()=>{
       if(this.stream!==stream)return
       stream.close();this.stream=null
       if(this.meter.packetSeen||this.active?.total>0)this.meter.gap()
       else this.meter.idle()
       this.keyRetry=setTimeout(()=>{
         this.keyRetry=null
         if(this.online&&this.active&&!this.active.paused&&this.recording()&&collectLanes(this.settings()))
           this.hand(true,this.active,this.settings())
       },1200)
       this.draw()
     }
   }
   if(!d.mode||!d.md)return
   const meter=this.meter
   if(!this.chartRequest&&!meter.match.chartLanes){
     const controller=this.chartRequest=new AbortController()
     const deadline=setTimeout(()=>controller.abort(),3400)
     currentChart(d,controller.signal).then(result=>{
       if(!controller.signal.aborted&&meter===this.meter)meter.match.chart(result,d)
     }).catch(()=>{}).finally(()=>{
       clearTimeout(deadline)
       if(!meter.match.chartLanes&&meter===this.meter&&this.chartRequest===controller&&(meter.retry||0)<2){
         meter.retry=(meter.retry||0)+1
         setTimeout(()=>{if(this.chartRequest===controller)this.chartRequest=null},700*meter.retry)
       }
     })
   }
   meter.match.frame(d,Date.now())
 }
 toggle(on){
   if(!on){this.precise?.();this.precise=null;this.hand(false);return}
   if(here&&!this.precise)this.precise=packet('/websocket/v2/precise',p=>{
    const d=this.active
    if(!d||d.paused||p.error)return
    this.meter.observe(p.hitErrors,null,d.rate,this.settings().average||4)
    if(performance.now()-this.painted>=16)this.draw()
   })
 }
 get settling(){return this.pendingResults.size>0}
 settle(out,meter,c){
   if(!this.finish||!this.recording())return
   const commit=d=>{
     if(!meter.used&&Array.isArray(d.errors))meter.errors=d.errors
     this.finish(d,meter)
   }
   if(c.showResults!==false){commit(out);return}
   const pending=this.pendingResults.get(meter)
   if(pending){pending.out=out;return}
   const item={out,at:Date.now(),session:this.session()}
   this.pendingResults.set(meter,item)
   item.timer=setTimeout(()=>{
     if(!this.pendingResults.delete(meter))return
     if(this.recording()&&this.session()===item.session)commit({...item.out,at:item.at,delayed:true})
     if(!this.active)this.draw()
   },resultDelay)
 }
 process(p){
   if(p.error||!Number.isInteger(p.state?.number)){this.offline();return}
   const d=unpackGame(p),now=performance.now()
   if(d.flags&(1<<29))d.expected=judgementCount(this.chartFor?.(d)||d,d.flags)
   const back=this.interrupted
   this.interrupted=null
   const resume=back&&now-back.at<10000&&back.frame.md===d.md&&d.flags===back.frame.flags&&
     d.nativeMania&&d.columns===back.frame.columns&&!d.watching&&[2,7].includes(d.scene)&&d.total>=back.frame.total&&
     (!d.user||!back.frame.user||d.user===back.frame.user)
   const before=this.active||(resume?back.frame:null),wasQuiet=this.quiet
   this.pulse=now;this.online=true
   const c=this.settings()
   const playing=d.scene===2&&d.nativeMania&&!d.watching&&(d.columns===4||c.multiKey!==false)
   const reset=!before||d.md!==before.md||d.columns!==before.columns||d.flags!==before.flags||d.pos<before.pos-2000||d.pos<before.pos-150&&d.total<before.total||d.total===0&&before.total>=3&&d.pos<before.pos
   if([2,5,7,13].includes(d.scene))this.returned=false
   else if([2,7].includes(this.scene))this.returned=true
   this.quiet=playing&&(!c.showDuring||!this.recording())
   if(playing){
    if(reset){this.toggle(false);this.meter=new Meter(c.average,d.columns);this.last=null;this.over=false;this.enter?.(d)}
    this.active=d
    if(this.quiet){
      if(!wasQuiet&&!reset)this.toggle(false)
      this.scene=d.scene;this.song=d
      if(!wasQuiet||reset||!!before?.paused!==!!d.paused)this.draw()
      return
    }
    if(!d.paused){
      recordCheckpoint(this.meter,d,this.meter.cp?null:this.courseFor?.(d))
      observeWindow(this.meter,d)
    }else if(this.meter.windows)this.meter.windows.last=null
    const view=!d.paused
    const useKeys=view&&collectLanes(c)
    this.toggle(useKeys||view&&c.liveOffsets)
    if(useKeys)this.hand(true,d,c)
    else if(this.stream||this.keyRetry)this.hand(false)
    if(!d.paused)this.meter.observe(d.errors,null,d.rate,c.average||4)
   }else{
    const matchesResult=frame=>frame&&d.scene===7&&d.md===frame.md&&!d.watching&&!p.beatmap?.isConvert&&
      (d.columns===frame.columns||p.beatmap?.stats?.cs==null)&&
      (!d.user||!frame.user||d.user===frame.user)
    const sameGame=!!matchesResult(before)
    if(!wasQuiet&&sameGame&&d.total>=before.total){
      const m=this.meter,at=Date.now()
      if(d.errors?.length)m.observe(d.errors,null,before.rate,c.average||4,at)
      if(m.match.epoch!==null){
        m.match.frame({...before,pos:(at-m.match.epoch)*before.rate,hits:d.hits},at)
        m.match.flush(at+85)
      }
    }
    if(before||this.stream||this.precise||this.keyRetry)this.toggle(false)
    if(before){
      const useResult=sameGame&&d.total>=before.total&&d.total>0
      const out=useResult?{...before,hits:d.hits,total:d.total,score:d.score||before.score,errors:d.errors?.length?d.errors:before.errors}:before
      this.over=sameGame
      const complete=(out.expected||out.count)>0&&out.total===(out.expected||out.count)
      const abort=d.watching||!this.over&&!out.failed&&!complete
      this.last=abort?null:out
      this.active=null
      const meter=this.meter
      if(abort){this.meter=new Meter(c.average,c.columns??4);this.over=false}
      if(!abort&&!out.watching&&(out.failed||complete||!out.count))this.settle(out,meter,c)
    }else if(this.over&&this.scene===7&&matchesResult(this.last)&&
             !this.last.failed&&this.last.total<(this.last.expected||this.last.count||d.expected||d.count)&&d.total===(this.last.expected||this.last.count||d.expected||d.count)){
      this.last={...this.last,hits:d.hits,total:d.total,score:d.score||this.last.score,errors:d.errors?.length?d.errors:this.last.errors}
      this.settle(this.last,this.meter,c)
    }else if(this.scene!==7||!matchesResult(this.last)){
      this.active=null;this.over=false;this.last=null
    }
   }
   this.scene=d.scene;this.song=d
   this.draw()
 }
 draw(){
   this.painted=performance.now()
   const c=this.settings()
   const d=this.song,review=this.online&&this.scene===2&&isWatching(d)&&(d.columns===4||c.multiKey!==false)&&c.showDuring
   if(!review&&this.wasWatching)this.endReview?.()
   this.wasWatching=review
   const view=review?this.viewReplay?.(d,c):null
   let spectator=null
   if(review){
     const raw=judgementFrame(d,c.average)
     spectator=view?{...raw,...view,reviewAcc:raw.reviewAcc??view.reviewAcc,timing:view.timing??raw.timing,reviewTotals:d.hits}:raw
   }
   const settling=!this.active&&!review&&this.settling
   this.paint({settling,pending:settling,scene:this.scene,returned:this.returned,online:this.online,watching:!!review,playingMania:!!this.active||!!spectator,gamePaused:!!(this.active?.paused||review&&d.paused),resultMania:this.over,columns:this.active?.columns??this.last?.columns??c.columns??4,allowKps:c.showDuring,liveOffsets:c.liveOffsets,
    playStyle:c.playStyle,accWindow:c.accWindow,resultStyle:c.resultStyle,showKps:c.localKeys,showResults:c.showResults!==false,offsetCount:c.average,...(this.active&&!this.quiet&&c.showDuring?this.meter.read(Date.now(),c.accWindow):spectator||{})})
 }
 stop(){
   for(const item of this.pendingResults.values())clearTimeout(item.timer)
   this.pendingResults.clear()
   this.quiet=false
   this.endReview?.();this.wasWatching=false;this.closeV?.();this.toggle(false);clearInterval(this.timer)
   this.active=null;this.interrupted=null;this.last=null;this.over=false;this.returned=false;this.online=false;this.scene=-1
 }
}
