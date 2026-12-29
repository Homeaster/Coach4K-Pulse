import {Cache,Job,directory,openFile,readFile,csv,mergedCollection,download,songFiles,pathKey} from './storage.js?v=240.1'
import {day,kinds,savedPlan,stageIndex,mark,mod,rcSteps,tune,nearestStage,quickStyles,focusNames,rates,defaults,validate,gradeThreads,included,entry,enabled,reference,progress,remaining,fits,choose,shortPlan,add,fresh,same,acc,judgementCount,playMode} from './plan.js?v=240'
import {signature,readChart,families} from './chart.js?v=240'
import {cachedText} from './lanes.js?v=240'
import {danCredit} from './scores.js?v=240'
import {Bridge,Feed,rowFor} from './tosu.js?v=240.1'
import {header,matches,playerMatches} from './replay.js?v=240'
const grades=rcSteps.map(n=>({n,label:mark(n)}))
const byRank=(a,b)=>a.grade-b.grade||a.title.localeCompare(b.title)
const sum=a=>a.reduce((p,q)=>p+q,0)
const sleep=t=>new Promise(r=>setTimeout(r,t))
const lower=v=>String(v||'').trim().toLowerCase()
const replayPrompt=()=>typeof window.showDirectoryPicker==='function'?'请在设置中选择 Data/r 或导入 .osr 回放。':'请在设置中导入 .osr 回放。'
const searchIndex=new WeakMap()
function parseSearch(input){
 const q=lower(input).normalize('NFKC')
 const link=q.match(/^(?:(?:https?:\/\/)?(?:www\.)?osu\.ppy\.sh\/|osu:\/\/)(?:beatmapsets\/(\d+)(?:#[a-z]+\/(\d+))?|s\/(\d+)|(?:beatmaps|b)\/(\d+))(?:[/?#&].*)?$/)
 if(link){
   const diff=link[2]||link[4]
   return diff?{bid:Number(diff)}:{sid:Number(link[1]||link[3])}
 }
 if(/^#\d+$/.test(q))return {bid:Number(q.slice(1))}
 return {words:q.split(/\s+/).filter(Boolean),prefer:/^\d+$/.test(q)?Number(q):0}
}
function matchesSearch(a,query){
 if(query.bid!=null)return a.bid===query.bid
 if(query.sid!=null)return a.sid===query.sid
 if(!query.words.length)return true
 let desc=searchIndex.get(a)
 if(desc===undefined){
   desc=lower([a.title,a.artist,a.diff,a.mapper,a.bid,a.sid,a.folder].join(' ')).normalize('NFKC')
   searchIndex.set(a,desc)
 }
 return query.words.every(w=>desc.includes(w))
}
const rateKey=(md,mode)=>md+':'+mode
const idFor=user=>signature(lower(user))
function scanState(){return {revision:0,failed:0,skipped:0,short:0,stale:0,detail:'',remaining:0,total:0,eligible:0,done:0,error:'',running:false,step:null}}
export class ScanTime{
  constructor(){this.samples=[]}
  complete(now=performance.now()){if(this.from!=null)this.samples.push(now)}
  sample(state,hold,now=performance.now()){
    const left=state.pendingCharts
    if(hold||!left||state.error||state.waitingGame){this.samples.length=0;this.from=null;return null}
    if(this.from==null){this.from=now;return null}
    const q=this.samples,elapsed=Math.min(5000,now-this.from)
    while(q.length&&q[0]<=now-5000)q.shift()
    return q.length&&elapsed>0?Math.max(1,Math.ceil(left*elapsed/(1000*q.length))):null
  }
}
function preferLaneData(primary,other){
 return Array.from({length:4},(_,i)=>{
   const a=primary?.[i],b=other?.[i],grade=Number.isFinite(a?.acc)?a:b
   return {keys:a?.keys??b?.keys??null,kps:a?.kps??b?.kps??null,n:grade?.n??0,max:grade?.max??null,acc:grade?.acc??null}
 })
}
export class Trainer{
 constructor(){
  this.cache=new Cache()
  this.workers=[];this.blacklist=new Map();this.excluded=new Map()
  this.decoder=new Job('decode.js?v=240')
  this.scores=new Set()
  this.config=defaults();this.days={};this.owner='';this.included=new Set()
  this.ranks=new Map();this.omitted=new Map();this.catalog=new Map();this.lookup=new Map();this.choices=[];this.candidates=[]
  this.frame={online:false,scene:-1};this.scan=scanState();this.generation=0;this.paused=false;this.s=fresh()
  this.roster=[];this.files=[];this.pendingGrades=[];this.keysQueue=Promise.resolve();this.undoSongs=[];this.relaySince=Date.now();this.retry=[];this.ref={};this.info='';this.error='';this.replaySource='';this.songSource=''
  this.feed=new Feed({settings:()=>this.config,chartFor:d=>this.liveChart(d),recording:()=>this.s.active&&!this.s.paused,paint:d=>{
     const was=this.frame
     if(was.scene!==d.scene&&[2,7].includes(was.scene))this.helpUntil=0
     this.frame=d;this.onFrame?.(d,was)
   },finish:(d,m)=>this.finish(d,m),enter:()=>{if(day()!==this.s.date)this.newDay();this.last=null;this.info='';this.helpUntil=0;this.feedback=null}})
  this.bridge=new Bridge(v=>this.receive(v),()=>{this.error='请从 tosu 打开训练面板。'})
 }
 get user(){return this.config.player||this.owner}
 get identity(){return idFor(this.user)}
 get playing(){return this.frame.online&&this.frame.scene===2}
 get ready(){return this.catalog.size>0}
 async init(){
  await this.cache.start()
  const [db,options,ratings,allDays,omitted,request]=await Promise.all([this.cache.get('local','catalog'),this.cache.get('local','options'),this.cache.all('grades'),this.cache.all('days'),this.cache.get('local','omitted'),this.cache.get('local','requestedRegrade')])
  if(Number.isSafeInteger(request?.stamp))this.requestedRegrade=request
  if(Array.isArray(omitted))this.omitted=new Map(omitted)
  this.ranks=new Map(ratings.map(d=>[rateKey(d.md,d.mode),d]))
  if(db?.rows?.length){this.owner=db.owner;this.catalog=new Map(db.rows.map(a=>[a.md,a]))}
  if(options){this.config=savedPlan(options.config);this.included=new Set(options.included)}
  this.allDays=allDays
  if(this.ready)await this.restoreFolders()
  await this.loadProfile()
  if(this.ready)this.planScan()
  else this.pick()
  this.bridge.onLost=()=>this.sleep()
  await this.listen()
  return this.setup()
 }
 async listen(){
  await this.bridge.start()
  if(this.closed||this.sleeping)return
  this.feed.start()
  this.timer=setInterval(()=>{
    if(day()!==this.s.date&&!this.playing&&!this.frame.result4k&&(!this.feed.interrupted||performance.now()-this.feed.interrupted.at>10000))this.newDay()
    if(this.s.active&&!this.playing&&this.replayDir&&this.retry.some(x=>x.at<=Date.now()))this.recheck()
  },1300)
  if(this.ready&&this.s.active)this.schedule(200)
 }
 sleep(){
   if(this.closed||this.sleeping)return
   this.sleeping=true;this.shutdown()
   this.synced=false;this.frame={online:false,scene:-1}
   this.flush().catch(()=>{this.error='曲库保存失败'})
   this.onSleep?.()
 }
 async wake(){
   if(!this.sleeping||this.closed)return
   await this.bridge.read(true)
   this.sleeping=false;this.error='';this.relaySince=Date.now()
   if(day()!==this.s.date)this.newDay()
   if(this.ready)this.planScan(this.refreshPending?.size?'retry':false)
   await this.listen()
 }
 async loadProfile(){
  this.blacklist=new Map((await this.cache.get('local','blocked:'+this.identity)||[]).map(a=>[a.md,a]))
  this.excluded=new Map();this.recentSong=null
  this.days=Object.fromEntries(this.allDays.filter(d=>d.owner===this.identity).map(d=>[d.date,d]))
  this.s=this.days[day()]||fresh()
  this.days[this.s.date]=this.s;this.last=null;this.retry=[];this.undoSongs=[]
 }
 newDay(){
   const {active,free,paused}=this.s,now=day()
   if(now===this.s.date)return
   this.s=this.days[now]||fresh(now);this.undoSongs=[];this.last=null;this.recentSong=null
   this.retry=[];this.feedback=null;this.helpUntil=0;this.candidates=[]
   Object.assign(this.s,{active,free,paused})
   if(active)this.s.startedAt=Date.now()
   this.days[now]=this.s
   this.rebuild();this.persist();this.schedule()
 }
 setup(){
  return {settings:this.config,included:[...this.included],defaults:defaults(),grades,owner:this.owner,rows:this.catalog.size,attached:this.ready,
    replay:this.replaySource||'未选择回放',songs:this.songSource||'由 tosu 读取 Songs'}
 }
 async persist(options=false){
   const key=this.identity
   this.s.owner=key
   if(!this.allDays.includes(this.s))this.allDays.push(this.s)
   const tasks=[this.cache.put('days',key+':'+this.s.date,this.s)]
   if(options)tasks.push(this.cache.put('local','options',{config:this.config,included:[...this.included]}))
   try{await Promise.all(tasks)}catch{this.error='保存失败。请检查浏览器本地存储。'}
 }
 receive({history,styles}){
   const previous=this.styles
   this.styles=styles
   if(['theme','surface','motion'].some(k=>previous?.[k]!==styles?.[k]))this.onAppearance?.()
   if(this.ready&&this.s.active&&this.config.hotkeys&&styles?.keyRelay)this.relay(styles.keyRelay)
   if(this.sleeping||this.closed||!this.ready||history?.date!==this.s.date||history.owner!==this.identity||!Array.isArray(history.rows))return
   let changed=false
   for(const r of history.rows){
     if(!r.md||!this.catalog.has(r.md)||!Array.isArray(r.hits)||r.hits.length!==6||!Number.isFinite(r.at)||r.at<(this.s.startedAt||0))continue
     if(!this.s.startedAt||!mod(r.flags))continue
     const a=this.catalog.get(r.md)
     const rec={...r,title:a.title,diff:a.diff,family:a.family||r.family}
     if(add(this.s,rec,this.config)){
       const source=this.lookup.get(rateKey(r.md,mod(r.flags)))||a
       rec.rawDan=source.rawDan;rec.lnGrade=source.lnGrade
       rec.dan=danCredit(rec)
       this.compare(rec);this.performance(rec,{},source)
       this.reportChange(rec)
       if(this.feed.last?.md===rec.md&&this.feed.last.score===rec.score)this.last=rec
       this.waitForReplay(rec)
       changed=true
     }
   }
   if(changed){
     this.s.plays.sort((a,b)=>a.at-b.at)
     this.pick(false);this.persist(true);this.schedule()
   }
 }
 reportChange(row){
   if(!row.level)return
   this.feedback={at:Date.now(),message:row.level}
   const phase=stageIndex(this.config,row.stage)
   if(phase>=0)this.onLevel?.({phase,stage:this.config.stages[phase],message:row.level})
 }
 relay(value){
   let items
   try{items=typeof value==='string'?JSON.parse(value):value}catch{return}
   if(!Array.isArray(items))return
   for(const msg of items.slice(-10)){
     if(!msg||!Number.isSafeInteger(msg.at)||msg.at<=this.relaySince||Math.abs(Date.now()-msg.at)>8000||
       msg.start!==this.s.startedAt||msg.owner!==this.identity||!['skip','back','free','stop','harder','easier','copy','title','focus','help','block',...quickStyles].includes(msg.op))continue
     this.relaySince=msg.at
     this.keysQueue=this.keysQueue.then(async()=>{
       if(!this.s.active||this.playing&&msg.op!=='help'||!this.config.hotkeys||msg.start!==this.s.startedAt)return
       if(['copy','title'].includes(msg.op)){this.onHot?.({message:msg.op==='title'?'已复制歌名':'已复制推荐曲目'});return}
       if(this.beforeHot&&!this.beforeHot(msg.op))return
       const v=await this.command({op:msg.op,at:msg.at,selected:msg.md})
       this.onHot?.(v)
     }).catch(e=>{this.feedback={at:Date.now(),message:e.message,brief:msg.op==='block'};this.schedule(10);this.onHot?.({message:e.message,error:true})})
   }
 }
 schedule(delay=100){
   clearTimeout(this.sendTimer)
   if(this.closed||this.sleeping||!this.ready||!this.s.startedAt)return
   this.sendTimer=setTimeout(()=>this.sync(),delay)
 }
 async sync(){
   clearTimeout(this.sendTimer)
   if(this.closed||this.sleeping||!this.ready||!this.s.startedAt)return
   const snap=shortPlan(this.s,this.config,this.choices,this.ref,this.last||this.s.plays.at(-1))
   snap.owner=this.identity
   snap.hot=this.config.hotkeys?this.config.hot:null
   if(this.feedback&&Date.now()-this.feedback.at<4200)snap.feedback=this.feedback
   if(this.helpAt)snap.helpAt=this.helpAt
   if(this.helpUntil>Date.now())snap.helpUntil=this.helpUntil
   try{await this.bridge.post('plan',snap);this.synced=true;this.lastPush=Date.now();this.error=''}
   catch{this.synced=false;this.error='进度已保存，等待连接 tosu。'}
 }
 chartSource(chart){
   if(!this.localSongs)return this.songs||null
   const file=this.localSongs.get(pathKey(chart.folder,chart.file))
   if(!file)throw Object.assign(Error('所选目录中没有匹配的谱面文件。'),{code:'NO_CHART'})
   return file
 }
 async rememberFolders(){
   const usable=h=>h?.kind==='directory'&&h.queryPermission?h:null
   const folders={songs:usable(this.songs),replays:usable(this.replayDir),owner:this.owner}
   await this.cache.put('local','folders',folders).catch(()=>{})
 }
 async restoreFolders(){
   const from=await this.cache.get('local','folders').catch(()=>null)
   if(!from||from.owner!==this.owner)return
   const canRead=async h=>{
     try{return h?.kind==='directory'&&await h.queryPermission({mode:'read'})==='granted'}catch{return false}
   }
   if(await canRead(from.songs)){this.songs=from.songs;this.songSource=from.songs.name}
   if(await canRead(from.replays)){this.replayDir=from.replays;this.replaySource=from.replays.name==='r'?'Data/r':from.replays.name}
 }
 async source(kind){
   if(this.playing)throw Error('请在本局结束后连接文件。')
   if(kind==='root'){
     const root=await directory('game')
     let db
     try{db=await readFile(root,'osu!.db')}catch{throw Error('请选含 osu!.db 的游戏文件夹。')}
     this.pendingDb=db;this.localSongs=null
     this.songs=await root.getDirectoryHandle('Songs').catch(()=>null)
     this.songSource=this.songs?.name||''
     this.replayDir=await root.getDirectoryHandle('Data').then(d=>d.getDirectoryHandle('r')).catch(()=>null)
     this.replaySource=this.replayDir?'Data/r':'';this.files=[]
   }else if(kind==='db'){
     const file=await openFile('.db')
     if(file.name.toLowerCase()!=='osu!.db')throw Error('请选择 osu!.db。')
     this.pendingDb=file
     if(this.ready){this.replayDir=null;this.songs=null;this.localSongs=null;this.files=[];this.replaySource='';this.songSource=''}
   }else if(kind==='songs'){
     if(typeof window.showDirectoryPicker==='function'){
       this.songs=await directory('songs');this.localSongs=null;this.songSource=this.songs.name
     }else{
       const files=await songFiles()
       if(this.ready&&!this.pendingDb&&![...this.catalog.values()].some(a=>files.has(pathKey(a.folder,a.file))))throw Error('这个目录与曲库不匹配，请选对应的 Songs。')
       this.localSongs=files;this.songs=null
       this.songSource='本机 Songs　'+files.size.toLocaleString()+' 张'
     }
     if(this.ready&&!this.pendingDb){await this.rememberFolders();await this.flush();this.planScan()}
   }else if(kind==='replays'){
     const dir=await directory('replays')
     this.replayDir=dir;this.files=[];this.fileDates=null;this.replaySource=dir.name
     if(this.ready&&!this.pendingDb)await this.rememberFolders()
     if(this.ready)await this.recheck(true)
   }else if(kind==='files'){
     this.files=await openFile('.osr',true);this.replaySource=this.files.length+' 份回放'
     this.fileDates=new Set()
     for(const f of this.files)try{
       const r=header(await f.slice(0,8192).arrayBuffer())
       if(playerMatches(r.user,this.user)&&this.catalog.has(r.md)&&r.at<=Date.now()+10000)this.fileDates.add(day(r.at))
     }catch{}
     if(this.ready)await this.recheck(true)
   }
   return this.setup()
 }
 async attach({setup,manual}){
   if(!this.pendingDb)throw Error('先选择 osu!.db 或游戏文件夹。')
   if(this.playing)throw Error('请在本局结束后连接曲库。')
   const cfg=setup||this.config;validate(cfg)
   this.generation++;this.stopWorkers()
   await this.flush()
   const task=this.dbWorker=new Job('calculate.js?v=240')
   this.scan={...scanState(),running:true,revision:this.generation}
   const notify=step=>{this.scan.step=step;this.onScan?.(this.scan)}
   notify({phase:'file',done:0,total:this.pendingDb.size})
   let db
   try{
     db=await task.run({task:'database',file:this.pendingDb},60000,[],notify)
     notify({phase:'save',done:db.rows.length,total:db.rows.length})
     await this.cache.put('local','catalog',db)
   }catch(err){
     this.scan.error=err.message;this.scan.inputError=true
     throw err
   }finally{
     task.cancel();this.dbWorker=null;this.scan.running=false
     if(this.scan.inputError)this.onScan?.(this.scan)
   }
   this.currentDb=this.pendingDb;this.pendingDb=null;this.fileDates=null
   this.omitted.clear();await this.cache.put('local','omitted',[])
   this.owner=db.owner;this.catalog=new Map(db.rows.map(a=>[a.md,a]))
   this.config=cfg
   await this.rememberFolders()
   if(setup)this.included.clear()
   else this.included=new Set([...this.included].filter(md=>this.catalog.has(md)))
   if(manual)this.config.scope='only'
   await this.loadProfile()
   this.planScan()
   await this.persist(true)
   if(this.replayDir)this.findHistory().catch(()=>{})
   return this.setup()
 }
 async saveLayouts({layouts,style,appearance={}}){
   const play=['total','lanes','accuracy'].includes(style)
   const results=['summary','compare','judges','fingerKps','fingerAcc','all'].includes(style)
   if(this.closed||this.sleeping)throw Error('请先连接 tosu。')
   const update={layouts:structuredClone(layouts)}
   if(play)update.playStyle=style
   if(results)update.resultStyle=style
   const save=config=>this.cache.put('local','options',{config,included:[...this.included]})
   try{await save({...this.config,...update})}
   catch{throw Error('布局保存失败，请检查浏览器存储空间。')}
   if(Object.keys(appearance).length){
     try{await this.bridge.postAppearance(appearance)}
     catch(err){await save(this.config);throw err}
     this.styles={...this.styles,...appearance}
   }
   Object.assign(this.config,update)
   await this.sync()
   return {synced:!this.s.startedAt||this.synced}
 }
 async configure({settings,included:list}){
   if(this.playing)throw Error('请在本局结束后保存设置。')
   validate(settings)
   const selected=new Set(list.filter(id=>this.catalog.has(id)))
   if(settings.scope==='only'&&selected.size){
     const picks=[...selected].map(id=>this.catalog.get(id))
     if(!picks.some(a=>included(a,settings,selected))){
       const onlyRanked=picks.every(a=>a.status===4)
       throw Error(onlyRanked?'已选谱面均为 Ranked，请勾选 Ranked。':'请勾选对应的谱面状态。')
     }
   }
   const prev=this.identity,old=this.config
   const reuse=['scope','ranked','status','mods'].every(k=>JSON.stringify(old[k])===JSON.stringify(settings[k]))&&
     (settings.scope==='all'||selected.size===this.included.size&&[...selected].every(md=>this.included.has(md)))
   this.config=structuredClone(settings)
   this.included=selected
   if(prev!==this.identity){await this.loadProfile();this.roster=[]}
   const now=this.config.stages[progress(this.s,this.config).phase],before=old.stages[this.progress.phase]
   if(now?.id!==before?.id||now?.curve!==before?.curve||old.focus!==settings.focus||old.lnShare!==settings.lnShare||JSON.stringify(old.lnGroups)!==JSON.stringify(settings.lnGroups)){this.s.current='';this.undoSongs=[]}
   if(reuse&&this.subset){this.rebuild();this.onScan?.(this.scan)}else this.planScan()
   await this.persist(true);await this.sync()
   return this.setup()
 }
 gradeScope(){
   const c=this.config
   return JSON.stringify([this.owner,c.scope,c.ranked,c.status,c.mods,c.scope==='all'?null:[...this.included].sort()])
 }
 planScan(regrade=false){
   this.generation++;this.stopWorkers();this.paused=false
   if(this.requestedRegrade&&this.requestedRegrade.scope!==this.gradeScope()){
     this.requestedRegrade=null
     this.cache.put('local','requestedRegrade',null).catch(()=>{this.error='请检查浏览器本地存储。'})
   }
   const request=this.requestedRegrade
   if(regrade!=='retry'||request)this.refreshPending=new Set()
   const c=this.config
   this.scan={...scanState(),revision:this.generation,legacy:0,regrade}
   this.todo=[]
   this.subset=[]
   for(const a of this.catalog.values()){
     if(!included(a,c,this.included))continue
     if(a.count===0){this.scan.skipped++;continue}
     if(a.count>0&&a.count<3){this.scan.short++;continue}
     const reason=this.omitted.get(a.md)
     if(reason==='short'||reason==='stale'){this.scan[reason]++;continue}
     this.subset.push(a)
     const missing=c.mods.filter(mode=>{
       const cached=this.ranks.get(rateKey(a.md,mode))
       if(cached&&!cached.whole)this.scan.legacy++
       const id=rateKey(a.md,mode)
       if(request&&cached&&cached.refreshed!==request.stamp&&(!request.legacy||!cached.whole))this.refreshPending.add(id)
       return !cached||this.refreshPending.has(id)
     })
     if(missing.length)this.todo.push([a,missing])
   }
   this.scan.total=this.subset.length*c.mods.length
   this.scan.remaining=this.todo.reduce((n,[,m])=>n+m.length,0)
   this.scan.done=this.scan.total-this.scan.remaining
   this.scan.charts=this.subset.length;this.scan.cached=this.scan.done
   this.scan.pendingCharts=this.todo.length
   if(!this.scan.charts&&!(c.scope==='only'&&!this.included.size))this.scan.empty=this.scan.stale?'请更新曲库后重新选择 osu!.db。':this.scan.skipped||this.scan.short?'音符不足，请重新选曲。':'请在曲库调整收录范围或谱面状态。'
   this.rebuild();this.schedule()
   this.onScan?.(this.scan)
   const current=this.scan
   const clock=this.clock=new ScanTime()
   clock.sample(current,this.paused||this.playing||this.bridge.checking)
   const timer=current.pendingCharts?setInterval(()=>{
     if(current!==this.scan)return
     current.eta=clock.sample(current,this.paused||this.playing||this.bridge.checking)
     this.onScan?.(current)
   },1000):null
   this.work(this.generation).catch(e=>{
     current.error=e.message
     if(current===this.scan){this.stopWorkers();current.threads=0;this.onScan?.(current)}
   }).finally(()=>clearInterval(timer))
 }
 async flush(){
   if(this.pendingGrades.length){
     const batch=this.pendingGrades.splice(0)
     await this.cache.batch(batch)
   }
 }
 stopWorkers(){
   for(const job of this.workers)job.cancel()
   this.workers=[]
 }
 parallelism(running=0){
   return Math.min(gradeThreads(this.config),this.todo.length+running)
 }
 async work(g){
   const state=this.scan,busy=new Set(),ready=[]
   let lastRefresh=0,errorStreak=0,retryAt=0,wake
   const pull=async(job,index,probe)=>{
     const [chart,modes,retried]=job,partial=[]
     busy.add(index)
     try{
       const worker=this.workers[index]??=new Job('calculate.js?v=240')
       const timeout=(retried?80000:40000)+Math.min(90000,Math.max(0,(chart.count||0)-10000))
       const result=await worker.run({task:'grade',chart,modes,dir:this.chartSource(chart)},timeout,[],progress=>{
         if(progress?.grade)partial.push(progress.grade)
       })
       ready.push({index,job,result,probe})
     }catch(error){
       if(error.code==='TIMEOUT'&&!retried&&g===this.generation){
         const done=partial.map(a=>a.mode),missing=modes.filter(m=>!done.includes(m))
         if(missing.length)this.todo.unshift([chart,missing,true])
         ready.push({index,job:[chart,done],result:partial,probe,deferred:!!missing.length})
       }else ready.push({index,job,error,result:partial,probe})
     }
     wake?.()
   }
   while(g===this.generation&&(this.todo.length||busy.size)){
     if(!busy.size){
       if(state.error)break
       if(this.paused||this.playing||this.bridge.checking){state.threads=0;await this.flush();await sleep(250);continue}
       if(state.waitingGame&&(!this.frame.online||Date.now()<retryAt)){await sleep(700);continue}
     }
     if(!state.error&&!this.paused&&!this.playing&&!this.bridge.checking&&(!state.waitingGame||!busy.size)){
       const width=state.waitingGame?1:this.parallelism(busy.size)
       for(let i=0;i<width&&busy.size<width&&this.todo.length;i++){
         if(!busy.has(i))pull(this.todo.pop(),i,state.waitingGame)
       }
     }
     state.threads=busy.size
     if(!ready.length)await new Promise(resolve=>{wake=resolve})
     wake=null
     if(g!==this.generation)return
     for(const {index,job,error:e,result,probe,deferred} of ready.splice(0)){
       busy.delete(index)
       const [chart,modes]=job
       if(e?.code==='WAIT_GAME'){
         this.todo.push(job);retryAt=Date.now()+1600
         if(!state.waitingGame){state.waitingGame=true;this.onScan?.(state)}
         continue
       }
       if(probe){state.waitingGame=false;this.onScan?.(state)}
       if(e){
         state.detail=e.message
         if(e.code==='NO_CHART'||e.code==='INVALID_CHART'||e.code==='TIMEOUT')errorStreak=0
         else if(++errorStreak>=4){this.todo.push(job);state.error=e.message+' 请检查 Songs 目录。';continue}
       }else errorStreak=0
       state.done+=modes.length;state.remaining-=modes.length
       if(!deferred){state.pendingCharts--;this.clock.complete()}
       const skip=result?.skip||result?.[0]?.skip
       if(skip==='short'||skip==='stale'){
         state[skip]++;this.omitted.set(chart.md,skip)
         await this.cache.put('local','omitted',[...this.omitted])
         if(g!==this.generation)return
         continue
       }
       const rows=Array.isArray(result)?result:Array.isArray(result?.grades)?result.grades:[result]
       for(const mode of modes){
         const x=rows.find(v=>v?.mode===mode)
         if(x?.error||x?.md!==chart.md||!x?.mark){
           state.failed++;state.detail=x?.error||e?.message||result?.error||'单谱评级结果缺失，已跳过'
           continue
         }
         const id=rateKey(chart.md,x.mode),old=this.ranks.get(id)
         if(this.requestedRegrade)x.refreshed=this.requestedRegrade.stamp
         this.refreshPending.delete(id)
         if(old&&!old.whole&&x.whole)state.legacy--
         chart.layout=x.layout;this.ranks.set(id,x)
         this.pendingGrades.push(x)
       }
     }
     state.threads=busy.size
     if(state.waitingGame&&!busy.size){
       this.stopWorkers();await this.flush();continue
     }
     if(this.pendingGrades.length>=24||!lastRefresh||!busy.size)await this.flush()
     if(g!==this.generation)return
     if(!lastRefresh||Date.now()-lastRefresh>4500){
       this.rebuild();lastRefresh=Date.now()
       if(this.s.active&&(!this.lastPush||state.done<=12||Date.now()-this.lastPush>30000))this.schedule()
     }
   }
   if(g!==this.generation)return
   state.eta=null;state.threads=0;this.stopWorkers();await this.flush()
   if(g!==this.generation)return
   if(this.requestedRegrade&&!state.remaining){
     this.requestedRegrade=null
     await this.cache.put('local','requestedRegrade',null)
     if(g!==this.generation)return
   }
   this.rebuild();this.schedule()
   if(state.total&&!state.remaining)state.finishedAt=Date.now()
   this.onScan?.(state)
 }

 rebuild(){
  const c=this.config,s=this.s
  for(const a of this.subset)if(!a.layout){
    const v=c.mods.map(m=>this.ranks.get(rateKey(a.md,m))).find(x=>x?.layout)
    if(v)a.layout=v.layout
  }
  if(!this.familiesReady||this.familiesReady!==this.catalog||this.scan.remaining===0){
    families([...this.catalog.values()]);this.familiesReady=this.catalog
  }
  const days=Object.values(this.days).filter(d=>d.date<s.date).sort((a,b)=>a.date.localeCompare(b.date))
  const recent=new Map(),tried=new Map()
  this.prior=days.flatMap(d=>{
    const gap=Math.round((Date.parse(s.date)-Date.parse(d.date))/864e5)
    for(const r of d.plays){
      const family=this.catalog.get(r.md)?.family||r.family
      recent.set(family,gap)
      if(c.follow&&r.complete){
        const id=rateKey(r.md,mod(r.flags)),old=tried.get(id)
        tried.set(id,{attempts:(old?.attempts||0)+1,previous:r.acc})
      }
    }
    return d.plays
  })
  this.lookup=new Map()
  for(const a of this.subset)for(const m of c.mods){
    const v=this.ranks.get(rateKey(a.md,m))
    if(!v)continue
    const x=entry(a,v,c)
    if(tried.has(x.id))Object.assign(x,tried.get(x.id))
    x.cool=Math.max(0,c.cooldown+1-(recent.get(x.family)??999))*1.5
    this.lookup.set(x.id,x)
  }
  for(const r of s.plays)if(this.catalog.has(r.md))r.family=this.catalog.get(r.md).family
  this.excluded.clear()
  for(const entry of this.blacklist.values()){
    this.excluded.set(entry.family,entry.md)
    for(const md of entry.members||[entry.md]){
      const a=this.catalog.get(md)
      if(a)this.excluded.set(a.family,entry.md)
    }
  }
  const allowed=id=>!this.excluded.has(this.catalog.get(id.split(':')[0])?.family)
  s.queue=s.queue.filter(allowed)
  if(s.current&&!allowed(s.current))s.current=''
  this.undoSongs=this.undoSongs.filter(item=>allowed(item.id))
  this.choices=[...this.lookup.values()].filter(a=>enabled(a,c)&&!this.excluded.has(a.family))
  this.scan.eligible=this.choices.length;this.scan.revision++
  const earlier=this.prior.length?this.prior:this.roster.map(r=>{
    const a=this.lookup.get(rateKey(r.md,r.mode))
    return a&&{tag:a.tag,grade:a.grade,acc:acc(r.hits,r.flags),complete:true}
  }).filter(Boolean)
  this.ref=reference(this.choices,c.follow?earlier:[])
  this.pick()
 }
 pick(keep=true){
  const {s,config:c,choices}=this
  const result=choose(s,c,choices,this.ref,keep)
  this.next=result.next;this.why=result.why
  if(!s.free)s.current=this.next?.id||''
  this.remainder=remaining(s,c,choices)
  this.progress=progress(s,c)
  this.suggestion=!this.next&&result.why&&!this.scan.remaining?nearestStage(s,c,choices,this.progress.phase):null
 }
 status(){
  const {s,config:c,frame:f,progress:p}=this,live=s.active&&f.online&&!f.returned&&(f.scene===2?f.game4k:f.scene===7&&f.result4k)
  return {...f,active:s.active,paused:s.paused,date:s.date,free:s.free,completed:s.plays.length,
   played:s.plays.filter(a=>a.complete).length,totalKeys:sum(s.plays.map(r=>r.keys)),scan:{...this.scan},last:live?(f.result4k?this.last:null):s.plays.at(-1),
   phase:p.phase,finished:p.finished,manual:s.done.filter(id=>c.stages[stageIndex(c,id)]?.on),skipped:s.skip.length,canUndo:!live&&!!this.undoChoice(),revision:s.serial,configurable:this.ready,catalog:this.catalog.size,
   status:this.error||this.info,playing:this.playing,synced:this.synced,
   ...(live?{}:{remaining:this.remainder,counts:p.counts,next:this.next,why:this.why,suggestion:this.suggestion?.label,queue:s.queue.map(k=>this.lookup.get(k)).filter(Boolean)})}
 }
 undoChoice(){
   const t=this.config.stages[this.progress.phase]
   if(!t||!this.undoSongs.length)return
   for(let i=this.undoSongs.length-1;i>=0;i--){
     const item=this.undoSongs[i],a=this.lookup.get(item.id)
     if(a&&a.id!==this.next?.id&&!this.excluded.has(a.family)&&enabled(a,this.config)&&fits(a,t,this.config)&&
        (this.config.repeat||!this.s.plays.some(r=>r.family===a.family)))return item
   }
 }
 remember(inserted){
   this.undoSongs.push({id:this.next.id,inserted})
   if(this.undoSongs.length>24)this.undoSongs.shift()
 }
 selectedForBlock(at=Date.now(),selected){
   const scene=this.frame.scene,song=this.feed.song,last=this.recentSong
   const recent=last&&at>=last.at-250&&at-last.at<=5000
   if(scene===7){
     if(!recent)throw Error('已超过 5 秒，请在选歌界面拉黑。')
     return last.md
   }
   if(!this.frame.online||![5,13].includes(scene))throw Error('请在选歌时或结算后 5 秒内操作。')
   if(typeof selected==='string'&&/^[0-9a-f]{32}$/.test(selected)){
     if(this.catalog.has(selected))return selected
     if(selected!==song?.md)throw Error('请先收录该谱面。')
   }
   if(recent&&(!song?.md||song.md===last.md))return last.md
   if(this.catalog.has(song?.md))return song.md
   if(song?.bid>0){
     const selected=[...this.catalog.values()].find(a=>a.bid===song.bid)
     if(selected)return selected.md
   }
   throw Error('请先将当前谱面收录到 4K 曲库。')
 }
 async blockSong(id,at,selected){
   if(this.playing)throw Error('请等本曲结束。')
   const md=id||this.selectedForBlock(at,selected),song=this.catalog.get(md)
   const key=this.blacklist.has(md)?md:this.excluded.get(song?.family)
   const saved=this.blacklist.get(key)
   if(!saved&&!song)throw Error('未找到这首歌。')
   const list=new Map(this.blacklist)
   if(saved)list.delete(key)
   else{
     const {title,diff,artist,family,bid,sid}=song
     const members=[...this.catalog.values()].filter(a=>a.family===family).map(a=>a.md)
     list.set(md,{md,title,diff,artist,family,bid,sid,members,at:Date.now()})
   }
   await this.cache.put('local','blocked:'+this.identity,[...list.values()])
   this.blacklist=list
   if(saved)this.s.skip=this.s.skip.filter(f=>f!==saved.family&&f!==song?.family)
   this.rebuild()
   const message=(saved?'已恢复 ':'已拉黑 ')+(saved||song).title
   this.feedback={at:Date.now(),message,brief:true};this.helpUntil=0
   await this.persist();await this.sync()
   return {message,changedList:true}
 }
 blocked({q='',page=0}){
   const terms=parseSearch(q)
   const rows=[...this.blacklist.values()].reverse().filter(a=>matchesSearch(a,terms)||a.members?.some(md=>{
     const member=this.catalog.get(md)
     return member&&matchesSearch(member,terms)
   }))
   return {rows:rows.slice(page*36,page*36+36),total:rows.length}
 }
 async command({op,id,at,selected}){
   if(this.sleeping)throw Error('请先重新连接 tosu。')
   if(!this.ready)throw Error('请先选择曲库。')
   const {s,config:c,progress:p}=this
   if(['next','skip','queue','unqueue','stage','undoStage','clear','harder','easier','nearest','back','focus',...quickStyles].includes(op)&&s.active&&this.frame.online&&![5,13].includes(this.frame.scene))throw Error('请在选歌时操作。')
   if(quickStyles.includes(op)){
     if(p.finished)throw Error('今日训练已完成。')
     const match=this.choices.filter(a=>a.tag===op&&a.family!==this.next?.family)
     const tmp={...s,free:false,current:'',queue:[],serial:s.serial+1}
     const result=choose(tmp,c,match,this.ref,false)
     if(!result.next)throw Error(op+' 暂无符合当前筛选的其他谱面。')
     if(this.next)this.remember(result.next.id)
     s.free=false;s.serial++;s.current=result.next.id
     s.queue=[s.current,...s.queue.filter(id=>id!==s.current)]
     this.pick();this.feedback={at:Date.now(),message:'已选择 '+op};await this.persist();await this.sync()
     return {message:this.feedback.message}
   }
   switch(op){
    case 'block':return this.blockSong(id,at,selected)
    case 'focus':{
      c.focus=c.focus==='both'?'rc':c.focus==='rc'?'ln':'both'
      if(c.focus==='rc'&&!kinds.some(k=>k!=='LN'&&c.weights[k]>0))c.focus='ln'
      s.current='';s.serial++
      this.rebuild()
      const message=focusNames[c.focus]
      this.feedback={at:Date.now(),message}
      await this.persist(true);await this.sync()
      return {message,focus:c.focus}
    }
    case 'help':{
      this.helpAt=at||Date.now()
      this.helpUntil=this.helpUntil>Date.now()?0:this.helpAt+12000
      await this.sync()
      return {helpUntil:this.helpUntil}
    }
    case 'nearest':
    case 'harder':
    case 'easier':{
      if(p.finished)throw Error('今日训练已完成。')
      if(op==='nearest'&&(!this.suggestion||this.suggestion.label!==id||this.suggestion.phase!==p.phase))throw Error('推荐已更新，请重新选择。')
      const moved=op==='nearest'?this.suggestion:tune(c,p.phase,(op==='harder'?1:-1)*c.step)
      if(op==='nearest')c.stages[p.phase]=moved.stage
      if(!moved)throw Error('已到段位边界。')
      s.serial++;s.current=''
      this.pick(false)
      this.info='';this.feedback={at:Date.now(),message:moved.message}
      await this.persist(true);await this.sync()
      return moved
    }
    case 'start':
      if(!this.ready||this.scan.running)throw Error('请先完成曲库读取。')
      if(!this.next&&!s.free)throw Error('等待首张匹配谱面完成评级。')
      s.active=true;s.paused=false;s.startedAt=Date.now();break
    case 'stop':s.active=false;s.paused=false;this.releaseScorer();break
    case 'pause':s.paused=!s.paused;break
    case 'free':s.free=s.paused||!s.free;s.paused=false;break
    case 'skip':
     if(!this.next||s.free)throw Error(s.free?'请先返回训练计划。':'当前没有推荐曲目。')
     this.remember();s.skip.push(this.next.family);s.queue=s.queue.filter(k=>this.lookup.get(k)?.family!==this.next.family)
     s.serial++;s.current='';break
    case 'back':{
     const prior=this.undoChoice()
     if(!prior)throw Error('暂无可恢复的歌曲。')
     const a=this.lookup.get(prior.id)
     this.undoSongs.length=this.undoSongs.lastIndexOf(prior);s.free=false;s.serial++;s.skip=s.skip.filter(k=>k!==a.family)
     s.current=a.id;s.queue=[a.id,...s.queue.filter(k=>k!==a.id&&k!==prior.inserted)]
     break
    }
    case 'clear':s.skip=[];s.serial++;s.current='';break
    case 'stage':if(!p.finished)s.done.push(c.stages[p.phase].id);s.current='';break
    case 'undoStage':{
      const j=s.done.findLastIndex(id=>c.stages[stageIndex(c,id)]?.on)
      if(j>=0)s.done.splice(j,1)
      s.current='';break
    }
    case 'next':
    case 'queue':{
      const a=this.lookup.get(id)
      if(!a||this.excluded.has(a.family)||!enabled(a,c)||!fits(a,c.stages[p.phase],c))throw Error('不在当前阶段的训练范围。')
      if(!c.repeat&&s.plays.some(r=>r.family===a.family))throw Error('今天已打过这首歌。')
      s.skip=s.skip.filter(x=>x!==a.family)
      s.queue=s.queue.filter(k=>this.lookup.get(k)?.family!==a.family)
      if(op==='next'){s.free=false;s.queue.unshift(id)}else s.queue.push(id)
      break
    }
    case 'unqueue':s.queue=s.queue.filter(k=>k!==id);if(s.current===id)s.current='';break
    case 'collection':{
      if(this.playing)throw Error('请在本局结束后操作。')
      const file=await openFile('.db')
      if(file.name.toLowerCase()!=='collection.db')throw Error('请选择原有的 collection.db。')
      download(mergedCollection(await file.arrayBuffer(),s.date,this.list()),'collection.db')
      return {message:'已导出合并后的收藏夹副本。'}
    }
    default:throw Error('未识别的操作。')
   }
   this.info='';this.feedback=null
   const message=op==='back'?'已恢复上一首':op==='skip'?'已换下一首':op==='free'?(s.free?'自由练习':'已返回训练计划'):op==='pause'?(s.paused?'已暂停记录':s.free?'已恢复自由练习':'已恢复训练记录'):''
   if(message)this.feedback={at:Date.now(),message}
   if(['stage','undoStage','clear','stop'].includes(op))this.undoSongs=[]
   this.pick();await this.persist();await this.sync()
   return {message}
 }
 list(){
   const used=new Set(),out=[]
   const sorted=this.choices.slice().sort((a,b)=>+(b.mode==='NM')-+(a.mode==='NM')||byRank(a,b))
   for(const a of [this.next,...this.s.queue.map(k=>this.lookup.get(k)),...sorted]){
    if(!a||this.excluded.has(a.family)||!enabled(a,this.config)||used.has(a.family)||!this.config.stages.some(t=>t.on&&fits(a,t,this.config)))continue
    out.push(a);used.add(a.family)
    if(this.config.limit&&out.length>=this.config.limit)break
   }
   return out
 }
 search(q,pick){
   const terms=parseSearch(q.q),played=new Set(this.s.plays.map(r=>r.family))
   const t=this.config.stages[this.progress.phase],out=[]
   for(const a of pick?this.catalog.values():this.choices){
    if(q.state!==''&&q.state!=null&&Number(q.state)!==a.status)continue
     if(!matchesSearch(a,terms))continue
     if(pick){out.push(a);continue}
    if(q.mode&&q.mode!==a.mode||q.kind&&q.kind!==a.tag)continue
    if(q.low&&a.grade<q.low||q.high&&a.grade>q.high)continue
    if((q.lnLow||q.lnHigh)&&(!a.lnGrade||a.lnGrade<q.lnLow||a.lnGrade>(q.lnHigh||87)))continue
    const fit=fits(a,t,this.config),used=played.has(a.family)
    if(q.phase&&!fit||q.unplayed&&used)continue
     out.push(a)
   }
   if(q.all)return {ids:out.map(a=>a.md)}
   if(!pick)out.sort((a,b)=>(q.desc?-1:1)*(q.by==='title'?a.title.localeCompare(b.title):(a[q.by]??0)-(b[q.by]??0)))
   if(terms.prefer)out.sort((a,b)=>Number(b.bid===terms.prefer)-Number(a.bid===terms.prefer))
   const size=pick?48:36,start=(q.page||0)*size
   const rows=out.slice(start,start+size).map(a=>pick?{...a,blocked:this.excluded.has(a.family)}:
     {...a,fits:fits(a,t,this.config),played:played.has(a.family),queued:this.s.queue.includes(a.id)})
   return {rows,total:out.length}
 }
 history(date){
   const prev=new Date(this.s.date+'T12:00:00')
   prev.setDate(prev.getDate()-1)
   const dates=[...new Set([...Object.keys(this.days),day(prev),...this.fileDates||[]])].sort().reverse()
   const d=dates.includes(date)?this.days[date]||fresh(date):this.s
   const recent=dates.filter(k=>this.days[k]?.plays.length||k===d.date)
   const start=Math.max(0,recent.indexOf(d.date)-3)
   const series=recent.slice(Math.min(start,Math.max(0,recent.length-10)),start+10).reverse()
   return {rows:d.plays.slice().reverse(),date:d.date,dates,series:series.map(date=>({date,rows:this.days[date]?.plays||[]}))}
 }
 export({date,playlist}){
   return playlist?csv([['歌名','难度','ID','速度','键型','RC','LN','物件','秒'],...this.list().map(a=>[a.title,a.diff,a.bid,a.mode,a.tag,a.mark,a.lnMark,a.count,a.sec])]):
    csv([['时间','歌名','难度','键型','RC','速度','ACC','彩率','Miss %','偏移 ms','标准差 ms','左外','左内','右内','右外','样本','来源','键数','峰值 KPS','Etterna','段位成绩'],
       ...this.history(date).rows.map(r=>[r.time,r.title,r.diff,r.tag,r.mark,r.mode,r.acc,+(r.hits[5]*100/sum(r.hits)).toFixed(3),+r.misspct.toFixed(3),
        r.mean,r.sd,...r.lanes.map(x=>x?.mean),r.n,r.source,r.keys,r.kps,r.ett??'',r.dan??danCredit(r)??''])])
 }
 compare(row,session=this.s){
   if(!row.complete)return
   const previous=[...this.prior||[],...session.plays].filter(r=>r!==row&&r.complete&&r.md===row.md&&
      r.flags===row.flags&&r.at<row.at&&Number.isFinite(r.acc)).sort((a,b)=>b.at-a.at)[0]
   if(previous)row.previous=previous.acc
 }
 async performance(row,d,chart,saved=true,raw){
   if(!row?.complete||this.closed||this.sleeping||this.rated?.has(row))return
   this.rated??=new WeakSet()
   this.rated.add(row)
   const owner=this.identity,session=this.s,rate=d.rate||rates[mod(row.flags)]
   const job=this.idleScorer||new Job('calculate.js?v=240')
   clearTimeout(this.scoreExpiry);this.idleScorer=null
   this.scores.add(job)
   try{
     const text=raw||cachedText(row.md)
     const data=await job.run({task:'score',text,chart:{file:chart.file,folder:chart.folder},
       dir:text?null:this.chartSource(chart),rate,split:this.config.lnSplit,
       row:{hits:row.hits,complete:true,flags:row.flags,tag:row.tag,grade:row.grade,mark:row.mark,
        rawDan:row.rawDan,lnGrade:row.lnGrade,whole:chart.whole&&chart.rawDan!==undefined}},Math.min(120000,30000+Math.max(0,(chart.count||0)-10000)))
     if(!data||this.closed||this.identity!==owner)return
     Object.assign(row,data)
     if(saved&&session.plays.includes(row)){
       if(session===this.s)await this.persist()
       else await this.cache.put('days',owner+':'+session.date,session)
     }
     if(this.last===row&&session===this.s){
       this.schedule(0);this.onScores?.()
     }
   }catch{this.rated.delete(row)}
   finally{
     this.scores.delete(job)
     if(!job.worker||this.idleScorer||this.closed||this.sleeping||!this.s.active)job.cancel()
     else{
       this.idleScorer=job
       this.scoreExpiry=setTimeout(()=>this.releaseScorer(),240000)
     }
   }
 }
 liveChart(d,known=this.lookup.get(rateKey(d.md,d.mode))){
   const a=known||this.catalog.get(d.md)
   if(!a)return d
   if(a.holds!=null||a.ln!=null||!Number.isInteger(d.holds)||d.holds<0||d.holds>a.count||d.count!==a.count)return a
   return {...a,holds:d.holds}
 }
 finish(d,meter){
   const {s,config:c}=this
   if(!d.watching&&d.game4k&&d.md&&this.recentSong?.attempt!==meter)this.recentSong={at:Date.now(),md:d.md,attempt:meter}
   if(!s.active||s.paused||!d.mode||d.watching)return
   if(!playerMatches(d.user||d.account,this.user)){this.info='请核对设置里的玩家名。';return}
   const known=this.lookup.get(rateKey(d.md,d.mode))
   const a=this.liveChart(d,known)
   const eligible=known&&(!d.ranked||c.ranked)&&(s.free||!this.excluded.has(a.family)&&enabled(a,c)&&!this.progress.finished)
   const row=rowFor(d,a,s,c,meter)
   if(!row){
     if(d.failed)this.info=c.recordFailures?'本局提前结束':'已跳过失败局'
     else this.info='等待完整成绩'
     return
   }
   if(!eligible){
     this.info='本局在训练范围外'
     if(c.showResults){
       this.last=row;this.compare(row);this.schedule(0);this.performance(row,d,a,false)
     }
     return
   }
   let saved=s.plays.find(r=>same(r,row))
   if(!saved){
     this.compare(row);add(s,row,c);saved=row;this.reportChange(row)
     this.waitForReplay(row);this.pick(false);this.persist(!!row.level)
   }else{
     this.compare(saved)
     if(!saved.kps&&row.kps!=null)saved.kps=row.kps
     if(row.byLane){
       saved.byLane=preferLaneData(saved.byLane,row.byLane)
       this.persist()
     }
   }
   this.last=saved;this.schedule(0)
   this.performance(saved,d,a)
 }

 waitForReplay(row){
   if(row.complete&&row.estimated&&this.replayDir){
    this.retry.push({row,at:Date.now(),attempt:0})
    setTimeout(()=>this.recheck(),400)
   }
 }
 async readCandidates(since,until,filter,limit=600){
    const matchesByFile=new Map()
    for(const f of this.files)matchesByFile.set(f.name,f)
    if(this.replayDir){
     for await(const [name,handle] of this.replayDir.entries()){
       if(this.sleeping||this.closed||this.playing)break
       if(handle.kind!=='file'||!name.toLowerCase().endsWith('.osr'))continue
       const parts=/^([a-f0-9]{32})-(\d{18,19})\.osr$/i.exec(name)
       const md=parts?.[1].toLowerCase()
       if(!md||!this.catalog.has(md)||filter&&!filter.has(md))continue
       const ticks=BigInt(parts[2])
       // stable names use Windows FILETIME, while the replay header uses .NET ticks.
       const epoch=ticks>=504911232000000000n?621355968000000000n:116444736000000000n
       const ms=Number((ticks-epoch)/10000n)
       if(ms<since-3600000||ms>until+3600000)continue
       matchesByFile.set(name,handle)
     }
    }
    const replay=[],seen=new Set()
    const files=[...matchesByFile.values()].sort((a,b)=>b.name.slice(33).localeCompare(a.name.slice(33)))
    for(const handle of files.slice(0,limit)){
     if(this.sleeping||this.closed||this.playing)break
     try{
       const file=handle.kind==='file'?await handle.getFile():handle
       if(file.size<80||file.size>10e6)continue
       const r=header(await file.slice(0,8192).arrayBuffer())
       if(!playerMatches(r.user,this.user)||r.at<since||r.at>until||filter&&!filter.has(r.md))continue
       const a=this.catalog.get(r.md)
       const id=r.md+':'+r.at+':'+r.score+':'+r.flags
       if(!seen.has(id)&&a&&sum(r.hits)===judgementCount(this.lookup.get(rateKey(r.md,r.mode))||a,r.flags)){
         seen.add(id);replay.push({...r,file})
       }
     }catch{}
    }
    return replay.sort((a,b)=>a.at-b.at)
 }
 async findHistory(){
    if(!this.config.follow||this.prior?.length||!this.replayDir)return
    const list=await this.readCandidates(Date.now()-60*86400000,Date.now(),null,200)
    this.roster=list.slice(-150).map(({md,mode,hits,flags})=>({md,mode,hits,flags}))
    if(this.roster.length&&!this.s.plays.length){this.s.current='';this.rebuild();this.schedule()}
 }
 async fill(row,rep,scoreChart){
    const a=this.catalog.get(row.md)
    if(!a||!rep||!matches(rep,row))return false
    const raw=cachedText(row.md)||await readChart(a,this.chartSource(a))
    if(scoreChart)await this.performance(row,rep,scoreChart,false,raw)
    if(this.closed||this.sleeping)return false
    const bytes=await rep.file.arrayBuffer()
    const data=await this.decoder.run({raw,bytes},14000,[bytes])
    if(row.complete&&row.ett==null&&this.s.plays.includes(row))this.performance(row,{},this.lookup.get(rateKey(row.md,mod(row.flags)))||a,true,raw)
    if(data.byLane)row.byLane=data.byLane=preferLaneData(data.byLane,row.byLane)
    if(data.source==='没有可配对的单点'){
     row.keys=data.keys;row.source=data.source;row.replayStamp=rep.at;return true
    }
    Object.assign(row,data)
    return true
 }
 async savePlays(session){
   if(session===this.s){this.pick();await this.persist();this.schedule();return}
   if(session.owner!==this.identity)return
   await this.cache.put('days',session.owner+':'+session.date,session)
   if(!this.allDays.includes(session))this.allDays.push(session)
   this.days[session.date]=session
   this.rebuild();this.schedule()
 }
 async recheck(all=false,date=this.s.date){
   const session=this.days[date]
   if(!session||this.sleeping||this.closed||this.playing||this.repairing||!this.ready||(!this.replayDir&&!this.files.length))return 0
   const now=Date.now(),pending=all?session.plays.filter(a=>a.complete&&a.estimated&&!a.replayStamp).map(row=>({row})):this.retry.filter(x=>x.at<=now&&x.row.estimated)
   if(!pending.length)return 0
   this.repairing=true
   let updated=0
   try{
     const list=await this.readCandidates(Math.min(...pending.map(p=>p.row.at))-240000,Math.max(...pending.map(p=>p.row.at))+240000,new Set(pending.map(p=>p.row.md)))
     for(const p of pending){
       if(this.playing||this.sleeping||this.closed||session!==this.days[date])break
       const r=p.row
       const rep=list.filter(a=>matches(a,r)&&!session.plays.some(x=>x.replayStamp===a.at)).sort((a,b)=>Math.abs(a.at-r.at)-Math.abs(b.at-r.at))[0]
       if(rep)try{
         if(await this.fill(r,rep))updated++
       }catch(e){this.info=e.message}
       if(!all)p.at=now+[2000,4000,8000,14000,22000,35000,60000,90000][p.attempt++]
     }
     this.retry=this.retry.filter(x=>x.row.estimated&&!x.row.replayStamp&&x.attempt<8)
     if(updated)await this.savePlays(session)
   }catch(e){this.retry=[];this.info='请重新选择回放目录。';if(all)throw e}
   finally{this.decoder.cancel();this.repairing=false}
   return updated
 }
 async recover(selected,date=this.s.date){
   if(this.sleeping||this.closed||this.playing||this.repairing)throw Error('请在结算和回放检查结束后再试。')
   if(!this.replayDir&&!this.files.length)throw Error(replayPrompt())
   const owner=this.identity
   if(this.history(date).date!==date)throw Error('请重新选择日期。')
   const session=this.days[date]||{...fresh(date),owner}
   if(!selected){
    const end=new Date(date+'T00:00:00'),since=end.getTime()
    end.setDate(end.getDate()+1)
    const list=await this.readCandidates(since,Math.min(end.getTime()-1,Date.now()+10000))
    const used=new Set()
    for(const row of session.plays.slice().sort((a,b)=>Number(!!b.replayStamp)-Number(!!a.replayStamp))){
      const closest=list.filter(r=>!used.has(r)&&matches(r,row)).sort((a,b)=>Math.abs(a.at-row.at)-Math.abs(b.at-row.at))[0]
      if(closest)used.add(closest)
    }
    this.candidates=list.filter(r=>!used.has(r)&&this.lookup.has(rateKey(r.md,r.mode))).reverse()
    return {rows:this.candidates.map((r,id)=>({...this.catalog.get(r.md),id,time:new Date(r.at).toTimeString().slice(0,8),mode:playMode(r.mode,r.flags),acc:acc(r.hits,r.flags)})),
      message:'没有漏记的完整回放。'}
   }
   this.repairing=true
   let n=0
   try{
     for(const id of [...new Set(selected)].sort((a,b)=>b-a)){
       if(this.playing||this.sleeping||this.closed||owner!==this.identity)break
       const file=this.candidates[+id]
       if(!file||!playerMatches(file.user,this.user)||day(file.at)!==date)continue
       const a=this.lookup.get(rateKey(file.md,file.mode))
       if(!a||session.plays.some(x=>(x.replayStamp||x.recovered)&&matches(file,x)))continue
       const r=rowFor({...file,rate:rates[file.mode]},a,session,this.config,null,{recovered:true})
       if(!r)continue
       r.recovered=true;this.compare(r,session)
       try{await this.fill(r,file,a)}catch{r.source='回放已记录，待补齐偏移'}
       if(add(session,r)){
         n++
         if(n%5===0&&owner===this.identity)await this.savePlays(session)
         this.onRecovery?.(n,selected.length)
       }
     }
     session.plays.sort((a,b)=>a.at-b.at);this.candidates=[]
     if(n&&owner===this.identity)await this.savePlays(session)
     return {message:'已补录 '+n+' 局自由练习。'}
   }finally{this.repairing=false;this.decoder.cancel()}
 }
 async call(name,arg={}){
   switch(name){
    case 'init':return this.init()
    case 'source':return this.source(arg.kind)
    case 'attach':return this.attach(arg)
    case 'status':return this.status()
    case 'layouts':return this.saveLayouts(arg)
    case 'save':return this.configure(arg)
    case 'command':return this.command(arg)
    case 'search':return this.search(arg,false)
    case 'picker':return this.search(arg,true)
    case 'blocked':return this.blocked(arg)
    case 'history':return this.history(arg.date)
    case 'export':return this.export(arg)
    case 'recover':return this.recover(arg.selected,arg.date)
    case 'repair':
      if(!this.replayDir&&!this.files.length)throw Error(replayPrompt())
      return {message:'已补齐 '+await this.recheck(true,arg.date)+' 局偏移。'}
    case 'regrade':
      if(this.playing||this.scan.running||this.scan.remaining&&!this.scan.error)throw Error('请等当前任务结束。')
      const request={legacy:!!this.scan.legacy,scope:this.gradeScope(),stamp:Date.now()}
      await this.cache.put('local','requestedRegrade',request)
      this.requestedRegrade=request
      this.planScan();return {}
    case 'scan':if(this.scan.running||this.scan.remaining&&!this.scan.error)throw Error('正在评级。');this.omitted.clear();await this.cache.put('local','omitted',[]);this.planScan(this.refreshPending?.size?'retry':false);return {}
    case 'toggle':this.paused=arg.paused;return {}
    default:throw Error('操作未识别。')
   }
 }
 close(){this.closed=true;this.shutdown();this.flush().catch(()=>{})}
 releaseScorer(){
   clearTimeout(this.scoreExpiry);this.idleScorer?.cancel();this.idleScorer=null
 }
 shutdown(){
   this.releaseScorer()
   this.generation++;clearInterval(this.timer);clearTimeout(this.sendTimer);this.dbWorker?.cancel()
   for(const job of this.scores)job.cancel()
   this.feed.stop();this.stopWorkers();this.decoder.cancel();this.bridge.close()
 }
}
