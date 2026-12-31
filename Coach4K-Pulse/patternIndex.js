import {Job} from './storage.js?v=250'
import {gradeThreads} from './plan.js?v=250'
import {indexed,needsPatternUpdate} from './patterns.js'

// The prompt authorises one fixed set of beatmaps and speeds. Nothing is queued at startup.
export class PatternIndex{
 constructor(trainer){
   this.t=trainer
   this.pending=null
   this.run=null
   this.state={total:0,done:0,failed:0}
 }
 reset(){
   this.pending=null
   if(this.run)this.stop()
   this.state={total:0,done:0,failed:0}
 }
 get busy(){return !!this.run}
 summary(){
   const t=this.t
   let versions=0,ready=0,updates=0
   for(const a of t.lookup.values())if(!t.excluded.has(a.family)){
     versions++
     if(indexed(a))ready++
     if(needsPatternUpdate(a))updates++
   }
   return {versions,ready,updates}
 }
 check(){
   const t=this.t
   if(this.run)throw Error('正在计算详细键型。')
   if(t.closed||t.sleeping||!t.ready||t.switching||t.dbWorker||t.scan.running||t.scan.remaining||t.workers.length)
     throw Error('请先完成曲库评级。')
   if(t.playing)throw Error('请在选歌时开始计算。')
 }
 prepare(){
   this.check()
   const t=this.t,charts=new Map(),modes=new Set()
   let versions=0,skipped=0,updates=0
   for(const a of t.lookup.values()){
     if(t.excluded.has(a.family))continue
     if(indexed(a)&&!needsPatternUpdate(a)){skipped++;continue}
     if(needsPatternUpdate(a))updates++
     if(!charts.has(a.md))charts.set(a.md,{chart:t.catalog.get(a.md),modes:[]})
     charts.get(a.md).modes.push(a.mode)
     modes.add(a.mode);versions++
   }
   if(!charts.size)throw Error(skipped?'当前谱面已全部计算。':'当前范围没有已评级谱面。')
   const prompt=Object.freeze({columns:t.config.columns,charts:charts.size,versions,skipped,updates,modes:[...modes]})
   this.pending={prompt,queue:[...charts.values()],generation:t.generation,revision:t.scan.revision,owner:t.identity,songs:t.songs}
   return prompt
 }
 decline(){this.pending=null}
 start(prompt){
   const t=this.t,ticket=this.pending
   this.pending=null
   this.check()
   if(!ticket||ticket.prompt!==prompt||ticket.generation!==t.generation||ticket.revision!==t.scan.revision||
      ticket.owner!==t.identity||ticket.songs!==t.songs)
     throw Error('曲库已变化，请重新确认计算范围。')
   const threads=Math.min(gradeThreads(t.config),ticket.queue.length)
   const state=this.state={total:prompt.charts,done:0,failed:0,paused:false,error:''}
   const job=this.run={state,queue:ticket.queue,owner:ticket.owner,songs:ticket.songs,files:ticket.files,workers:Array.from({length:threads},()=>new Job('patternWorker.js'))}
   this.notify?.()
   job.finished=this.process(job)
   return job.finished
 }
 stop(){
   const job=this.run
   if(!job)return
   job.state.stopped=true
   job.queue.length=0
   for(const w of job.workers)w.cancel()
   this.notify?.()
 }
 async process(job){
   const {state,queue,workers}=job,t=this.t,g=t.generation
   let last=0,streak=0
   const active=()=>this.run===job&&!state.stopped&&!t.closed&&!t.sleeping&&t.generation===g
   const work=async worker=>{
     while(active()&&queue.length){
       if(job.owner!==t.identity||job.songs!==t.songs){
         this.stop()
         return
       }
       if(t.playing||t.bridge.checking){
         if(!state.paused){state.paused=true;this.notify?.()}
         await new Promise(resolve=>setTimeout(resolve,300))
         continue
       }
       state.paused=false
       const {chart,modes}=queue.pop()
       if(t.excluded.has(chart.family)){state.total--;continue}
       let result
       try{
         result=await worker.run({chart,modes,dir:t.chartSource(chart)})
         if(!active())return
         if(result.length!==modes.length||!result.every((x,i)=>x.mode===modes[i]&&indexed(x)&&!needsPatternUpdate(x)))throw Error('键型结果缺失。')
         streak=0
       }catch(e){
         if(!active())return
         state.failed++;state.done++
         if(e.code==='WAIT_GAME'||!['NO_CHART','INVALID_CHART'].includes(e.code)&&++streak>=4)throw e
         continue
       }
       const rows=result.map(v=>({...t.ranks.get(chart.md+':'+v.mode),...v}))
       await t.cache.batch(rows)
       for(const row of rows){
         const id=row.md+':'+row.mode
         const saved=t.ranks.get(id)
         if(saved)Object.assign(saved,{patterns:row.patterns,patternVersion:row.patternVersion})
         const entry=t.lookup.get(id)
         if(entry)Object.assign(entry,{patterns:row.patterns,patternVersion:row.patternVersion})
       }
       state.done++
       if(Date.now()-last>260){last=Date.now();this.notify?.()}
     }
   }
   try{
     await Promise.all(workers.map(w=>work(w).catch(e=>{
       if(active()){
         state.error=e.message||'请检查谱面目录。'
         this.stop()
       }
     })))
   }finally{
     for(const w of workers)w.cancel()
     if(this.run===job)this.run=null
     if(!t.closed&&!t.sleeping&&g===t.generation){
       t.rebuild()
       if(t.s.active)t.schedule()
       this.notify?.(true)
     }
   }
   return state
 }
}
