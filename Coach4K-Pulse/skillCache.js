import {Job} from './storage.js?v=250'
import {entry,enabled,gradeThreads,mod,rates} from './plan.js?v=250'
import {cachedKind,hasSkills,supportsSkills,withSkills,skillFields,kindFields,kindVersion} from './skillData.js'
import {rcKinds,restoreKind} from './kind.js'
import {cachedText} from './lanes.js?v=250'

const pending=new WeakMap()
const refreshes=new WeakMap()
export function stopSkills(t){
 stopKindRefresh(t)
 pending.get(t)?.worker.cancel()
 pending.delete(t)
}
export function stopKindRefresh(t){
 for(const worker of refreshes.get(t)||[])worker.cancel()
 refreshes.delete(t)
}

function updateSlot(t,chart,next){
 const id=next.md+':'+next.mode,item=t.lookup.get(id)
 t.ranks.set(id,next)
 let changed=false
 for(const row of t.s.plays){
   if(row.md!==next.md||mod(row.flags)!==next.mode)continue
   const {tag,sustain,quota}=row
   restoreKind(row,next)
   if(tag!==row.tag||sustain!==row.sustain||quota!==row.quota)changed=true
 }
 if(!item)return changed
 const wasEligible=enabled(item,t.config)
 for(const field of skillFields)if(!Object.hasOwn(next,field))delete item[field]
 Object.assign(item,entry(chart,next,t.config))
 if(!t.excluded.has(item.family)){
   const ok=enabled(item,t.config)
   if(ok&&!wasEligible)t.choices.push(item)
   else if(!ok&&wasEligible){
     const i=t.choices.indexOf(item)
     if(i>=0)t.choices.splice(i,1)
   }
 }
 return changed
}

export function applyKind(t,id,kind){
 const old=t.ranks.get(id),chart=old&&t.catalog.get(old.md)
 if(!chart||!supportsSkills(chart)||kind?.kindVersion!==kindVersion||!rcKinds.includes(kind.style))return false
 if(old.kindVersion===kindVersion&&old.style===kind.style&&old.sustain===kind.sustain)return false
 const next={...old,...kindFields(kind)}
 const changed=updateSlot(t,chart,next)
 t.pendingGrades.push(next)
 t.searchCache=t.intentChoices=null
 t.scan.eligible=t.choices.length
 t.scan.revision++
 return changed||old.style!==next.style||!!old.sustain!==next.sustain
}

// Index stored ratings, including disabled mods and charts outside today's plan.
const upgrades=new WeakMap()
function upgradeQueue(t){
 let q=upgrades.get(t)
 if(q?.scan===t.scan&&q?.catalog===t.catalog)return q
 const todo=new Map(),past=new Map()
 for(const v of t.ranks.values()){
   if(v.kindVersion===kindVersion||!Object.hasOwn(rates,v.mode))continue
   const chart=t.catalog.get(v.md)
   if(!chart?.file||!supportsSkills(chart))continue
   if(!todo.has(v.md))todo.set(v.md,[])
   todo.get(v.md).push(v.mode)
 }
 if(todo.size){
   for(const day of Object.values(t.days)){
     if(day===t.s)continue
     for(const r of day.plays){
       if(!todo.has(r.md)||r.tag==='LN')continue
       const id=r.md+':'+mod(r.flags)
       if(!past.has(id))past.set(id,[])
       past.get(id).push(r)
     }
   }
 }
 const progress={total:todo.size,done:0,failed:0,paused:!!t.pauseKinds,waiting:false}
 q={scan:t.scan,catalog:t.catalog,todo,past,progress}
 upgrades.set(t,q)
 t.scan.kinds=progress
 return q
}

export function toggleKinds(t){
 const q=upgrades.get(t)
 if(!q)return
 if(q.progress.waiting||!q.todo.size&&q.progress.failed){
   upgrades.delete(t)
   t.pauseKinds=false
 }else{
   q.progress.paused=t.pauseKinds=!q.progress.paused
   if(t.pauseKinds)stopKindRefresh(t)
 }
}

function *upgradeOrder(t,todo){
 const first=new Set([t.next?.md])
 for(let i=t.s.plays.length-1;i>=0;i--)first.add(t.s.plays[i].md)
 for(const md of first)if(todo.has(md))yield md
 for(const md of todo.keys())if(!first.has(md))yield md
}

export async function refreshKinds(t){
 const s=t.s,c=t.config,scan=t.scan
 const idle=()=>!t.closed&&!t.sleeping&&!t.playing&&!t.feed.settling&&!t.scores.size&&!t.switching&&
   !scan.running&&!scan.remaining&&!scan.inputError&&!t.patternIndex.busy&&!pending.has(t)&&
   s===t.s&&c===t.config&&scan===t.scan&&!t.pauseKinds&&!s.paused
 if(c.columns!==4||refreshes.has(t)||t.closed||t.sleeping||t.playing||t.switching||scan.running||scan.remaining||scan.inputError)return
 const q=upgradeQueue(t),{todo,progress}=q
 if(!idle()||!todo.size||progress.waiting&&Date.now()<q.retryAt)return
 progress.waiting=false
 const jobs=new Set(),ids=upgradeOrder(t,todo)
 refreshes.set(t,jobs)
 const running=()=>refreshes.get(t)===jobs&&idle()&&!progress.waiting
 let changed=false,dirty=false,notifyAt=0
 const notify=()=>{
   if(s!==t.s||scan!==t.scan||t.closed||t.sleeping||t.playing)return
   notifyAt=performance.now()+1000
   if(changed){
     changed=false
     if(s.active){
       t.pick(true)
       if(t.nextCopy)t.armNextCopy(s.plays.at(-1))
     }
     t.onScores?.()
     t.schedule()
   }
   t.onScan?.(scan)
 }
 const run=async()=>{
   const worker=new Job('calculate.js?v=250')
   jobs.add(worker)
   while(running()){
     const {value:md,done}=ids.next()
     if(done)return
     const chart=t.catalog.get(md),previous=new Map(),cached={},msdByMode={},missing=[]
     for(const mode of Object.keys(rates)){
       const old=t.ranks.get(md+':'+mode)
       if(!old)continue
       if(hasSkills(old))msdByMode[mode]=old.msd
       if(old.kindVersion===kindVersion||!todo.get(md).includes(mode))continue
       previous.set(mode,old)
       cached[mode]=cachedKind(old)
       if(!cached[mode])missing.push(mode)
     }
     let updates={}
     if(missing.length){
       const text=cachedText(md)
       try{
         updates=await worker.run({task:'kind',chart,modes:missing,msdByMode,
            text,dir:text?null:t.chartSource(chart)},30000)
       }catch(e){
         if(!running())return
         if(e.code!=='INVALID_CHART'&&e.code!=='NO_CHART'&&e.code!=='TIMEOUT'){
           progress.waiting=true
           q.retryAt=Date.now()+15000
           return
         }
       }
     }
     if(!running()||t.catalog.get(md)!==chart)return
     let failed=false
     for(const [mode,old] of previous){
       const id=md+':'+mode,kind=cached[mode]||updates[mode]
       if(t.ranks.get(id)!==old)continue
       if(kind?.kindVersion!==kindVersion||!rcKinds.includes(kind.style)){failed=true;continue}
       changed=applyKind(t,id,kind)||changed
       for(const r of q.past.get(id)||[])restoreKind(r,kind)
       q.past.delete(id)
       dirty=q.dirty=true
     }
     todo.delete(md)
     if(failed)progress.failed++
     else progress.done++
     if(t.pendingGrades.length>=128)await t.flush()
     if(performance.now()>=notifyAt)notify()
   }
 }
 try{
   const width=Math.min(gradeThreads(c),todo.size)
   await Promise.all(Array.from({length:width},run))
 }finally{
   for(const worker of jobs)worker.cancel()
   if(refreshes.get(t)===jobs)refreshes.delete(t)
   if(dirty)await t.flush()
   if(!todo.size){
     q.past.clear()
     if(q.dirty&&s===t.s&&scan===t.scan&&!t.closed&&!t.sleeping){
       if(t.prior&&t.roster)t.refreshReference?.()
       changed=true
     }
   }
   if(dirty&&s===t.s&&scan===t.scan&&!t.closed&&!t.sleeping&&s.plays.length)await t.persist()
   notify()
 }
}

export async function ensureSkills(t,row){
 if(!supportsSkills(row)||hasSkills(row))return row
 const chart=t.catalog.get(row.md)
 if(!chart||!t.lookup.has(row.id))throw Error('请重新选择谱面')
 const pendingJob=pending.get(t)
 if(pendingJob?.md===row.md)return pendingJob.promise.then(()=>t.lookup.get(row.id))
 if(t.playing||t.scan.running||t.scan.remaining||t.patternIndex.busy)throw Error('请等当前任务结束。')
 stopSkills(t)
 const worker=new Job('calculate.js?v=250'),job={worker,md:row.md}
 const changed=()=>t.closed||t.sleeping||pending.get(t)!==job||t.catalog.get(row.md)!==chart
 pending.set(t,job)
 job.promise=(async()=>{
   const key=mode=>row.md+':'+mode
   const modes=t.config.mods.filter(m=>t.ranks.has(key(m))&&!hasSkills(t.ranks.get(key(m))))
   const text=cachedText(row.md)
   const result=await worker.run({task:'skills',modes,chart,text,dir:text?null:t.chartSource(chart)})
   if(changed())return
   const updates=[]
   for(const mode of modes){
     const data=result.find(d=>d.mode===mode)
     if(!hasSkills(data)||data.md!==row.md){
       if(mode===row.mode)throw Error(data?.error||'六维计算失败')
       continue
     }
     const previous=t.ranks.get(key(mode))
     if(previous&&!hasSkills(previous))updates.push(withSkills(previous,data))
   }
   if(!updates.length)return
   await t.cache.batch(updates)
   if(changed())return
   // Update the selected chart in place. Keep the current pick if it still qualifies.
   let changedRows=false
   for(const next of updates)changedRows=updateSlot(t,chart,next)||changedRows
   if(changedRows){await t.persist();t.onScores?.()}
   t.searchCache=null
   t.scan.needsSkills=Math.max(0,(t.scan.needsSkills||0)-updates.length)
   t.scan.eligible=t.choices.length
   t.scan.revision++
   t.intentChoices=null
   if(t.s.active&&!t.playing)t.pick(true)
   t.onScan?.(t.scan)
   t.schedule()
 })()
 try{
   await job.promise
   return changed()?null:t.lookup.get(row.id)
 }finally{
   worker.cancel()
   if(pending.get(t)===job)pending.delete(t)
 }
}
