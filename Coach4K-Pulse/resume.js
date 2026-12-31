import {stageId,progress,choose,enabled,splitCounts} from './plan.js?v=250'
export const phaseStructure=c=>JSON.stringify(c.stages.map((v,i)=>[stageId(v,i),v.unit,v.amount,v.on]))
function previousDay(t){
 return Object.values(t.days).filter(r=>r.date<t.s.date&&r.owner===t.identity&&r.plays?.some(x=>!x.free||t.config.countFree))
 .sort((a,b)=>b.date.localeCompare(a.date))[0]
}
export function previousSession(t){
 const v=previousDay(t),c=t.config,s=t.s
 if(!v||s.carried||v.structure&&v.structure!==phaseStructure(c))return null
 const p=progress(v,c)
 if(p.finished||!p.counts.some(n=>n>0)&&!v.done.length)return null
 const totals=c.stages.filter(a=>a.on).map(stage=>{
   const i=c.stages.indexOf(stage)
   return {id:stageId(stage,i),unit:stage.unit,count:p.counts[i],keys:p.keys[i]}
 })
 const seen=new Set([...(v.carried?.seen||[]),...v.plays.map(x=>t.catalog.get(x.md)?.family||x.family)].filter(Boolean))
 const carried={date:v.date,totals,split:splitCounts(v,c),seen:[...seen].slice(-10000),from:v.startedAt}
 const extraGoal=p.extra?p.extraGoal:s.extraGoal||0
 if(p.extra)carried.extraDone=p.extraDone
 const canUse=id=>{
  const a=t.lookup.get(id)
  return a&&enabled(a,c)&&!t.excluded.has(a.family)&&(c.repeat||!(seen.has(a.family)||s.plays.some(r=>r.family===a.family)))
 }
 const queue=[...new Set([...s.queue,...v.queue])].filter(canUse).slice(0,60)
 const done=[...new Set([...s.done,...v.done])]
 const skip=[...new Set([...s.skip,...v.skip])].slice(-10000)
 const current=canUse(v.current)?v.current:''
 const candidate={...s,carried,queue,skip,done,current,extraGoal,free:false}
 const future=progress(candidate,c)
 if(future.finished)return null
 return {carried,queue,skip,done,current,extraGoal,extra:future.extra,phase:future.phase,count:future.extra?future.extraDone:future.counts[future.phase]}
}
export function resume(t,date){
 if(t.playing||t.switching||t.scan.running||t.frame.resultMania)throw Error('请在选歌时恢复进度。')
 const s=t.s,c=t.config
 if(date==='today'){
   if(!s.resumeRestore)return
   const restore=s.resumeRestore
   const still=id=>t.lookup.has(id)&&!t.excluded.has(t.lookup.get(id).family)
   s.queue=restore.queue.filter(still)
   s.skip=restore.skip;s.done=restore.done;s.current=still(restore.current)?restore.current:''
   s.free=restore.free;s.active=restore.active;s.paused=restore.paused
   if(restore.extraGoal)s.extraGoal=restore.extraGoal
   else delete s.extraGoal
   if(Object.hasOwn(restore,'startedAt')){
     if(restore.startedAt)s.startedAt=restore.startedAt
     else delete s.startedAt
   }
   delete s.carried;delete s.resumeRestore
 }else{
   const from=previousSession(t)
   if(!from||from.carried.date!==date)throw Error('上次训练已更新，请重新选择。')
   const {carried,queue,done,skip,current,extraGoal}=from
   const restored={carried,queue,done,skip,current,extraGoal,free:false,active:true,paused:false}
   const preview=choose({...s,...restored},c,t.choices,t.ref)
   if(!preview.next)throw Error(preview.why||'当前阶段没有匹配谱面。')
   s.resumeRestore=structuredClone({queue:s.queue,skip:s.skip,done:s.done,current:s.current,free:s.free,paused:s.paused,active:s.active,extraGoal:s.extraGoal||0,startedAt:s.startedAt||0})
   Object.assign(s,restored)
   if(!s.startedAt||!s.resumeRestore.active)s.startedAt=Date.now()
 }
 s.serial++;t.undoSongs=[]
}
export function renderResume(t,el){
 const s=t.s
 if(s.carried){
   el.hidden=false;el.dataset.id='today'
   el.textContent='已接续 '+s.carried.date+'　返回今日进度'
   return
 }
 const last=previousSession(t)
 el.hidden=!last
 if(last){
   const stage=t.config.stages[last.phase]
   el.dataset.id=last.carried.date
   if(last.extra){el.textContent='续练 '+last.carried.date+'　加练 '+last.count+'/'+last.extraGoal+' 局';return}
   const count=stage.unit==='分钟'?Number(last.count.toFixed(1)):last.count
   el.textContent='续练 '+last.carried.date+'　'+stage.name+' '+count+'/'+stage.amount+' '+stage.unit
 }
}
