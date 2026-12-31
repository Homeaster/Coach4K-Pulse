import {supportsSkills,hasSkills,currentGrade,kindVersion} from './skillData.js'
import {stopSkills,stopKindRefresh,refreshKinds,applyKind,toggleKinds} from './skillCache.js'
import {normalizeScore,validJudgements,validLanes,withLaneScores} from './accuracy.js'
import {toggleFavorite} from './favorites.js'
import {cardOps} from './quick.js'
import {hasKind,kindLabel,restoreKind} from './kind.js'
import {Cache,Job,directory,openFile,csv,mergedCollection,download,songFiles} from './storage.js?v=250'
import {extendSession,speedKey,lastSpeeds,playedVariant,playedFamilies,day,kinds,savedPlan,stageIndex,mod,gradeScale,tune,nearestStage,quickStyles,focusNames,rates,defaults,validate,gradeThreads,included,inRange,belowMinimum,entry,enabled,reference,progress,remaining,fits,choose,shortPlan,add,fresh,same,acc,judgementCount,playMode} from './plan.js?v=250'
import {signature,readChart,families,parseSource} from './chart.js?v=250'
import {ScrollIndex,scrollShare} from './scroll.js'
import {cachedText} from './lanes.js?v=250'
import {danCredit} from './scores.js?v=250'
import {displaySettings,Bridge,Feed,rowFor} from './tosu.js?v=250'
import {header,matches,playerMatches} from './replay.js?v=250'
import {keyModes,validColumns,laneNames,profileId,perLane,layoutChanges} from './keymode.js'
import {saveNotes,requestedDrill,drillsEnabled,availableKeys} from './notebook.js'
import {buildCoach} from './coach.js'
import {adviceFor} from './coachAdvice.js'
import {needForNext} from './weak.js'
import {mergeCheckpoints,courseFamily} from './course.js'
import {phaseStructure,resume} from './resume.js'
import {intention,intentions} from './intention.js'
import {PatternIndex} from './patternIndex.js'
import {indexed,needsPatternUpdate,patternReady,acceptsPattern,restrictsPatterns} from './patterns.js'
const byRank=(a,b)=>a.grade-b.grade||a.title.localeCompare(b.title)
const sum=a=>a.reduce((p,q)=>p+q,0)
const sleep=t=>new Promise(r=>setTimeout(r,t))
const lower=v=>String(v||'').trim().toLowerCase()
import {tr} from './i18n.js'
import {replayPrompt} from './bridge.js'
import {parseSearch,matchesSearch,orderMaps,pageSize} from './libraryQuery.js'
const rateKey=(md,mode)=>md+':'+mode
const analysisMask={basic:12,skills:1,patterns:2,full:15}
function pendingAnalysis(row,chart){
 const four=supportsSkills(chart)
 return (four&&!hasSkills(row)?1:0)|(!indexed(row)||needsPatternUpdate(row)?2:0)|
        (!currentGrade(row)?4:0)|(four&&row?.kindVersion!==kindVersion?8:0)
}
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
 return perLane(primary?.length||other?.length||4,i=>{
   const a=primary?.[i],b=other?.[i],grade=Number.isFinite(a?.acc)?a:b
   return {keys:a?.keys??b?.keys??null,kps:a?.kps??b?.kps??null,peakCps:b?.peakCps??a?.peakCps??null,n:grade?.n??0,max:grade?.max??null,miss:grade?.miss??null,acc:grade?.acc??null}
 })
}
import {holdCounts,mergeHolds,combineLanes} from './holdTiming.js'
import {SessionWrites} from './sessionWrites.js'
export class Trainer{
 constructor(){
  this.writes=new SessionWrites(this)
  this.cache=new Cache()
  this.patternIndex=new PatternIndex(this)
  this.workers=[];this.blacklist=new Map();this.excluded=new Map()
  this.decoder=new Job('decode.js?v=250')
  this.scores=new Set()
  this.config=defaults();this.days={};this.owner='';this.included=new Set()
  this.libraries=new Map();this.profiles={};this.allKeys=false
  this.scroll=new ScrollIndex()
  this.ranks=new Map();this.omitted=new Map();this.catalog=new Map();this.lookup=new Map();this.choices=[];this.candidates=[]
  this.frame={online:false,scene:-1};this.scan=scanState();this.generation=0;this.paused=false;this.s=fresh()
  this.roster=[];this.files=[];this.pendingGrades=[];this.keysQueue=Promise.resolve();this.undoSongs=[];this.relaySince=Date.now();this.retry=[];this.ref={};this.info='';this.error='';this.replaySource='';this.songSource=''
  this.feed=new Feed({settings:()=>displaySettings(this.config,this.styles),session:()=>this.identity+'/'+this.s.startedAt,chartFor:d=>this.liveChart(d),courseFor:d=>courseFamily(this.catalog.get(d.md))?this.notebook?.courses?.find(c=>c.md===d.md):null,recording:()=>this.s.active&&!this.s.paused,paint:d=>{
     const was=this.frame
     if(was.scene!==d.scene&&[2,7].includes(was.scene))this.helpUntil=0
     this.frame=d;this.onFrame?.(d,was)
   },finish:(d,m)=>this.finish(d,m),enter:()=>{stopKindRefresh(this);if(day()!==this.s.date)this.newDay();this.last=null;this.info='';this.helpUntil=0;this.feedback=null}})
  this.bridge=new Bridge(v=>this.receive(v),()=>{this.linkError='请从 tosu 打开训练面板。';this.synced=false})
  this.bridge.onRecovery=()=>{this.linkError='';if(this.s.active&&!this.synced)this.schedule(100)}
 }
 get user(){return this.config.player||this.owner}
 get identity(){return profileId(idFor(this.user),this.config.columns)}
 get playing(){return this.frame.online&&this.frame.scene===2}
 get ready(){return this.catalog.size>0}
 async init(){
  await this.cache.start()
  const [db,options,ratings,allDays,omitted,request]=await Promise.all([this.cache.get('local','catalog'),this.cache.get('local','options'),this.cache.all('grades'),this.cache.all('days'),this.cache.get('local','omitted'),this.cache.get('local','requestedRegrade')])
  if(Number.isSafeInteger(request?.stamp))this.requestedRegrade=request
  if(Array.isArray(omitted))this.omitted=new Map(omitted)
  this.ranks=new Map(ratings.map(d=>[rateKey(d.md,d.mode),d]))
  if(options){this.config=savedPlan(options.config);this.included=new Set(options.included);this.profiles=options.profiles||{}}
  if(db?.rows?.length)this.indexCatalog(db)
  for(const d of allDays)for(const row of d.plays){
    normalizeScore(row)
    restoreKind(row,this.ranks.get(rateKey(row.md,mod(row.flags))))
  }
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
    if(this.ready&&!this.playing)this.updateKinds()
    if(this.writes.dirty&&!this.playing&&!this.switching)this.writes.retry()
    if(day()!==this.s.date&&!this.playing&&!this.frame.resultMania&&(!this.feed.interrupted||performance.now()-this.feed.interrupted.at>10000))this.newDay()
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
  this.notebook=await this.cache.get('local','notebook:'+this.identity)||{}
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
 indexCatalog(db){
  this.owner=db.owner;this.allKeys=db.allKeys===true
  this.scroll=new ScrollIndex(db.rows,this.ranks)
  this.libraries=new Map()
  for(const a of db.rows){
    const k=a.columns??4
    if(!validColumns(k))continue
    if(!this.libraries.has(k))this.libraries.set(k,new Map())
    this.libraries.get(k).set(a.md,a)
  }
  if(!this.libraries.size)throw Error('曲库中没有 1K 至 10K 谱面。')
  const largest=[...this.libraries].sort((a,b)=>b[1].size-a[1].size)[0][0]
  if(!this.libraries.has(this.config.columns)){
    this.rememberMode()
    this.useMode(largest)
    this.info='已选用曲库中的 '+largest+'K'
  }else this.catalog=this.libraries.get(this.config.columns)
  this.included=new Set([...this.included].filter(id=>this.catalog.has(id)))
  this.roster=[];this.candidates=[]
 }
 options(config=this.config){
  return {config,included:[...this.included],profiles:this.profiles}
 }
 rememberMode(){
  this.profiles[this.config.columns]={config:this.config,included:[...this.included]}
 }
 useMode(columns){
  const old=this.config,saved=this.profiles[columns]
  const cfg=saved?.config?.columns===columns?savedPlan(saved.config):defaults(columns)
  if(!saved)for(const key of ['mods','status','ranked','onlineOnly','skipSV','slow','threads','showDuring','showResults','playStyle','resultStyle','average','accWindow','liveOffsets','localKeys']){
    cfg[key]=structuredClone(old[key])
  }
  Object.assign(cfg,{multiKey:old.multiKey,hot:{...old.hot},hotkeys:old.hotkeys,player:old.player})
  validate(cfg)
  this.config=cfg;this.catalog=this.libraries.get(columns)
  this.included=new Set((saved?.included||[]).filter(md=>this.catalog.has(md)))
  delete this.profiles[columns]
 }
 async switchColumns({columns,enableMulti=false},disableMulti=false){
  if(columns!==4&&!this.config.multiKey&&!enableMulti)throw Error('请在设置中开启多键数训练。')
  if(!validColumns(columns)||!this.libraries.has(columns))throw Error('曲库中没有该键数的谱面。')
  if(columns===this.config.columns)return this.setup()
  if(this.playing||this.sleeping||this.closed||this.repairing||this.dbWorker||this.switching)throw Error('请在选歌时切换键数。')
  this.switching=true
  try{
   this.generation++;this.stopWorkers();this.releaseScorer()
   await this.flush()
   const active=this.s.active
   if(active)this.s.active=false
   await this.persist(true)
   this.rememberMode()
   this.useMode(columns)
   if(enableMulti)this.config.multiKey=true
   if(disableMulti)this.config.multiKey=false
   this.roster=[];this.candidates=[];this.feedback=null;this.helpUntil=0;this.helpAt=0;this.info='';this.relaySince=Date.now()
   await this.loadProfile()
   this.s.active=active
   if(active)this.s.startedAt||=Date.now()
   this.planScan()
   await this.persist(true);await this.sync()
   if(this.replayDir)this.findHistory().catch(()=>{})
   return this.setup()
  }finally{this.switching=false}
 }
 setup(){
  const {columns}=this.config,scale=gradeScale(columns)
  const grades=scale.steps.map(n=>({n,label:scale.label(n)}))
  const keyCounts=Object.fromEntries(keyModes.map(k=>[k,this.libraries.get(k)?.size||0]))
  return {settings:this.config,included:[...this.included],defaults:defaults(columns),grades,keyCounts,allKeys:this.allKeys,owner:this.owner,rows:this.catalog.size,attached:this.ready,
    replay:this.replaySource||'未选择回放',songs:this.songSource||'tosu'}
 }
 async persist(options=false){
   const key=this.identity
   this.s.owner=key
   this.s.structure=phaseStructure(this.config)
   if(!this.allDays.includes(this.s))this.allDays.push(this.s)
   const tasks=[this.writes.put('days',key+':'+this.s.date,this.s)]
   if(options)tasks.push(this.writes.put('local','options',this.options()))
   await Promise.all(tasks)
 }
 receive({history,styles}){
   const previous=this.styles
   this.styles=styles
   if(['theme','surface','motion'].some(k=>previous?.[k]!==styles?.[k]))this.onAppearance?.()
   if(this.switching)return
   if(this.ready&&this.s.active&&styles?.keyRelay)this.relay(styles.keyRelay)
   if(this.sleeping||this.closed||!this.ready||history?.date!==this.s.date||history.owner!==this.identity||!Array.isArray(history.rows))return
   let changed=false,moreSplits=false,lanesUpdated=false,completed
   for(const r of history.rows){
     if(r.watching||(r.columns??4)!==this.config.columns||!r.md||!this.catalog.has(r.md)||!validJudgements(r.hits)||!sum(r.hits)||!Number.isFinite(r.at)||r.at<(this.s.startedAt||0))continue
     if(!this.s.startedAt||!mod(r.flags))continue
     const duplicate=this.s.plays.find(x=>same(x,r))
     if(duplicate){
       if(mergeHolds(duplicate,r))lanesUpdated=true
       if(mergeCheckpoints(duplicate,r.splits))moreSplits=true
       if(Array.isArray(r.byLane)&&r.byLane.length===(duplicate.columns??4)){
          const incoming=normalizeScore({...r})
          const live=incoming.laneSource==='hud'&&duplicate.laneSource!=='hud'&&validLanes(incoming)
          if(live||incoming.byLane.some((lane,i)=>{
            const old=duplicate.byLane?.[i]
            return ['keys','kps','peakCps','acc'].some(key=>Number.isFinite(lane?.[key])&&!Number.isFinite(old?.[key]))
          })){
            const merged=preferLaneData(duplicate.byLane,incoming.byLane)
            duplicate.byLane=live?withLaneScores(merged,incoming.byLane):merged
            if(live)duplicate.laneSource='hud'
            normalizeScore(duplicate)
            lanesUpdated=true
          }
       }
       if(duplicate.kps==null&&Number.isFinite(r.kps)){duplicate.kps=r.kps;changed=true}
       continue
     }
     const a=this.catalog.get(r.md)
     if(this.filtered(a,mod(r.flags)))continue
     const {splits,...play}=r
     const rec=normalizeScore({...play,title:a.title,diff:a.diff,family:a.family||r.family})
     mergeCheckpoints(rec,splits)
     if(add(this.s,rec,this.config)){
       const key=rateKey(r.md,mod(r.flags))
       const source=this.lookup.get(key)||(this.ranks.has(key)?entry(a,this.ranks.get(key),this.config):a)
       if(source.mode)Object.assign(rec,{tag:source.tag,quota:source.tag,sustain:source.tag!=='LN'&&!!source.sustain,mark:source.mark,grade:source.grade,lnMark:source.lnMark,rawDan:source.rawDan,lnGrade:source.lnGrade})
       rec.dan=danCredit(rec)
       this.compare(rec);this.performance(rec,{},source)
       this.reportChange(rec)
       if(this.feed.last?.md===rec.md&&this.feed.last.score===rec.score)this.last=rec
       this.waitForReplay(rec)
       if(!completed||rec.at>completed.at)completed=rec
       changed=true
     }
   }
   if(changed){
     this.s.plays.sort((a,b)=>a.at-b.at)
     this.refreshSpeeds()
     this.pick(false)
     if(completed===this.s.plays.at(-1))this.armNextCopy(completed)
     this.persist(true);this.schedule()
   }else if(moreSplits||lanesUpdated){this.persist();if(lanesUpdated)this.schedule()}
   if(moreSplits||lanesUpdated)this.onScores?.()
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
       msg.start!==this.s.startedAt||msg.owner!==this.identity||!['skip','back','free','stop','harder','easier','copy','title','focus','help','block','more','favorite','practice','drill',...quickStyles].includes(msg.op))continue
     if(msg.op==='drill'&&!drillsEnabled(this.notebook))continue
     const menu=msg.source==='card'
     if(menu?!cardOps.includes(msg.op):!this.config.hotkeys||msg.op==='more')continue
     this.relaySince=msg.at
     const matches=()=>{
       if(['favorite','practice','block'].includes(msg.op)&&msg.md)
         return /^[a-f0-9]{32}$/.test(msg.md)&&this.feed.song?.md===msg.md
       if((msg.op==='harder'||msg.op==='easier')&&Number.isInteger(msg.phase))
         return msg.phase===this.progress.phase&&msg.playCount===this.s.plays.length
       return this.s.current===msg.current
     }
     if(menu&&!matches())continue
     this.keysQueue=this.keysQueue.then(async()=>{
       if(!this.s.active||this.playing&&msg.op!=='help'||!menu&&!this.config.hotkeys||msg.start!==this.s.startedAt||msg.owner!==this.identity)return
       if(menu&&(!this.frame.online||![5,13].includes(this.frame.scene)||!matches()))return
       if(['copy','title'].includes(msg.op)){this.onHot?.({message:msg.op==='title'?'已复制歌名':'已复制推荐曲目'});return}
       if(this.beforeHot&&!this.beforeHot(msg.op))return
       const pending=this.command({op:msg.op,at:msg.at,selected:msg.md,id:menu&&!msg.md&&['block','favorite','practice'].includes(msg.op)?this.next?.md:undefined})
      if(msg.op==='practice'){
        const owner=this.identity
        pending.then(v=>{if(v&&owner===this.identity)this.onHot?.(v)}).catch(e=>{
          if(owner!==this.identity||!this.s.active||this.playing||this.closed||this.sleeping)return
          this.feedback={at:Date.now(),message:e.message};this.schedule(10);this.onHot?.({message:e.message,error:true})
        })
        return
      }
      this.onHot?.(await pending)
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
   const ticket=this.syncTicket={},s=this.s,c=this.config
   while(c.skipSV&&s.active&&!s.free&&!s.paused&&this.next&&!this.playing){
     const id=this.next.id
     const blocked=await this.checkSV(this.next.md)
     if(ticket!==this.syncTicket||s!==this.s||c!==this.config||this.closed||this.sleeping||this.next?.id!==id)return
     if(!blocked||this.playing)break
     this.rebuild()
     if(this.nextCopy)this.armNextCopy(s.plays.at(-1))
     this.onScan?.(this.scan)
     await this.persist()
     if(ticket!==this.syncTicket||s!==this.s||c!==this.config||this.closed||this.sleeping)return
   }
   const snap=shortPlan(this.s,this.config,this.choices,this.ref,this.last||this.s.plays.at(-1))
   if(this.config.multiKey)snap.displays=Object.fromEntries(Object.entries(this.profiles).map(([k,{config}])=>[k,{maxCps:config.maxCps,laneOrder:config.laneOrder}]))
   snap.language=globalThis.document?.documentElement?.lang==='en'?'en':'zh-CN'
   snap.owner=this.identity
   snap.canUndo=!!this.undoChoice()
   if(this.ratePending)snap.ratePending=true
   Object.assign(snap,this.drillOptions())
   if(this.notebook?.showAdvice)snap.advice=adviceFor(this.s,this.next,this.config)||needForNext(this)
   snap.hot=this.config.hotkeys?availableKeys(this.config.hot,this.notebook):null
   const copy=this.nextCopy
   if(copy&&this.config.autoCopyNext&&this.s===copy.session&&this.s.active&&!this.s.free&&!this.s.paused&&
      this.s.current===copy.id&&Date.now()-copy.at<12000)snap.copyNext={at:copy.at,id:copy.id}
   if(this.feedback&&Date.now()-this.feedback.at<4200)snap.feedback=this.feedback
   if(this.helpAt)snap.helpAt=this.helpAt
   if(this.helpUntil>Date.now())snap.helpUntil=this.helpUntil
   try{await this.bridge.post('plan',snap);this.synced=true;this.lastPush=Date.now();this.error=''}
   catch{this.synced=false;this.error='进度已保存，等待连接 tosu。'}
   if(ticket===this.syncTicket)this.updateKinds()
 }
 updateKinds(){
   refreshKinds(this).catch(e=>{this.error=e.message})
 }
 chartSource(){return this.songs||null}
 async rememberFolders(){
   const usable=h=>h?.kind==='directory'&&h.queryPermission?h:null
   const folders={replays:usable(this.replayDir),useBridge:this.songs?.nativeSongs===true,owner:this.owner}
   await this.cache.put('local','folders',folders).catch(()=>{})
 }
 async restoreFolders(){
   const from=await this.cache.get('local','folders').catch(()=>null)
   if(!from||from.owner!==this.owner)return
   const canRead=async h=>{
     try{return h?.kind==='directory'&&await h.queryPermission({mode:'read'})==='granted'}catch{return false}
   }
   if(from.useBridge){this.songs={nativeSongs:true};this.songSource='PulseBridge'}
    if(from.useBridge&&!from.replays)await this.linkLocalReplays()
   if(await canRead(from.replays)){this.replayDir=from.replays;this.replaySource=from.replays.name==='r'?'Data/r':from.replays.name}
 }
 async source(kind,date=this.s.date){
   let replayDay=date||this.s.date,repaired=0
   if(this.playing)throw Error('请在本局结束后连接文件。')
   if(kind==='bridge'){
     const {bridgeDatabase}=await import('./nativeSongs.js')
     const file=await bridgeDatabase()
     if(this.playing||this.closed||this.sleeping)throw Error('请在本局结束后连接文件。')
     this.pendingDb=file;this.songs={nativeSongs:true};this.songSource='PulseBridge'
     await this.linkLocalReplays()
   }else if(kind==='db'){
     const file=await openFile('.db')
     if(file.name.toLowerCase()!=='osu!.db')throw Error('请选择 osu!.db。')
     this.pendingDb=file
     if(this.ready){this.replayDir=null;this.songs=null;this.files=[];this.replaySource='';this.songSource=''}
   }else if(kind==='retryBridge'){
     this.songs=await songFiles()
     this.songSource='PulseBridge'
     if(this.ready&&!this.pendingDb){await this.rememberFolders();await this.flush();this.planScan()}
   }else if(kind==='replays'){
     const dir=await directory('replays')
     this.replayDir=dir;this.files=[];this.fileDates=null;this.replaySource=dir.name
     if(this.ready&&!this.pendingDb)await this.rememberFolders()
     if(this.ready)repaired=await this.recheck(true,replayDay)
   }else if(kind==='files'){
     this.files=await openFile('.osr',true);this.replaySource=this.files.length+' 份回放'
     this.fileDates=new Set()
     for(const f of this.files)try{
       const r=header(await f.slice(0,8192).arrayBuffer())
       if(playerMatches(r.user,this.user)&&this.catalog.has(r.md)&&r.at<=Date.now()+10000)this.fileDates.add(day(r.at))
     }catch{}
     if(this.fileDates.size===1)replayDay=this.fileDates.values().next().value
     if(this.ready)repaired=await this.recheck(true,replayDay)
   }
   return {...this.setup(),replayDay,repaired}
 }
 async attach({setup,manual}){
   if(!this.pendingDb)throw Error('请选择 osu!.db。')
   if(this.playing)throw Error('请在本局结束后连接曲库。')
   const cfg=setup||this.config;validate(cfg)
   this.generation++;this.stopWorkers()
   await this.flush()
   const task=this.dbWorker=new Job('calculate.js?v=250')
   this.scan={...scanState(),running:true,revision:this.generation}
   const notify=step=>{this.scan.step=step;this.onScan?.(this.scan)}
   notify({phase:'file',done:0,total:this.pendingDb.size})
   let db
   try{
     db=this.waitingCatalog?.file===this.pendingDb?this.waitingCatalog.db:await task.run({task:'database',file:this.pendingDb},60000,[],notify)
     if(!cfg.multiKey&&!db.rows.some(r=>r.columns===4)){
       const available=[...new Set(db.rows.map(a=>a.columns))].sort((a,b)=>a-b)
       this.waitingCatalog={file:this.pendingDb,db,available}
       throw Error('曲库中没有 4K 谱面。请在设置中开启多键数训练。')
     }
     notify({phase:'save',done:db.rows.length,total:db.rows.length})
     await this.cache.put('local','catalog',db)
   }catch(err){
     this.scan.error=err.message;this.scan.inputError=true
     throw err
   }finally{
     task.cancel();this.dbWorker=null;this.scan.running=false
     if(this.scan.inputError)this.onScan?.(this.scan)
   }
   this.currentDb=this.pendingDb;this.pendingDb=null;this.waitingCatalog=null;this.fileDates=null
   this.omitted.clear();await this.cache.put('local','omitted',[])
   this.config=cfg
   this.indexCatalog(db)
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
 async saveLayouts({layouts,style,appearance={},laneOrder}){
   const play=['total','lanes','accuracy'].includes(style)
   const results=['summary','compare','judges','fingerKps','fingerAcc','all'].includes(style)
   if(this.closed||this.sleeping)throw Error('请先连接 tosu。')
   const update=layoutChanges(this.config,layouts,laneOrder)
   if(play)update.playStyle=style
   if(results)update.resultStyle=style
   const save=config=>this.cache.put('local','options',this.options(config))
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
 async configure({settings,included:list,intent}){
   if(this.playing)throw Error('请在本局结束后保存设置。')
   validate(settings)
   if(intent&&(!Object.hasOwn(intentions,intent.type)||intent.md&&typeof intent.md!=='string'))throw Error('请选择今日目标。')
   if(settings.columns!==this.config.columns)throw Error('键数已切换，请重新查看设置。')
   const toFour=!settings.multiKey&&settings.columns!==4
   if(toFour){
     if(!this.libraries.has(4))throw Error('切回 4K 前，请先连接含 4K 谱面的曲库。')
     if(this.sleeping||this.closed||this.repairing||this.dbWorker||this.switching)throw Error('请等当前操作结束。')
   }
   const selected=new Set(list.filter(id=>this.catalog.has(id)))
   if(settings.scope==='only'&&selected.size){
     const picks=[...selected].map(id=>this.catalog.get(id))
     if(!picks.some(a=>included(a,settings,selected))){
       const onlyRanked=picks.every(a=>a.status===4)
       throw Error(onlyRanked?'已选谱面均为 Ranked，请勾选 Ranked。':'请勾选对应的谱面状态。')
     }
   }
   const prev=this.identity,old=this.config
   const reuse=['scope','ranked','status','mods','includeLight','skipSV','starMin','starMax','lnMin','ln','onlineOnly'].every(k=>JSON.stringify(old[k])===JSON.stringify(settings[k]))&&
     (settings.scope==='all'||selected.size===this.included.size&&[...selected].every(md=>this.included.has(md)))
   this.config=structuredClone(settings)
   if(toFour)this.config.multiKey=true
   this.included=selected
   if(prev!==this.identity){this.patternIndex.reset();await this.loadProfile();this.roster=[]}
   if(intent){
     this.s.intent=intention(this,intent.type,intent.md)
     this.s.current='';this.undoSongs=[];this.s.serial++
   }
   if(toFour)return this.switchColumns({columns:4},true)
   const now=this.config.stages[progress(this.s,this.config).phase],before=old.stages[this.progress.phase]
   if(now?.id!==before?.id||now?.curve!==before?.curve||old.focus!==settings.focus||old.lnShare!==settings.lnShare||
      old.staminaShare!==settings.staminaShare||['weights','shifts','lnGroups','patternRules'].some(k=>JSON.stringify(old[k])!==JSON.stringify(settings[k]))){this.s.current='';this.undoSongs=[]}
   if(reuse&&this.subset){this.rebuild();this.onScan?.(this.scan)}else this.planScan()
   await this.persist(true);await this.sync()
   return this.setup()
 }
 gradeScope(){
   const c=this.config
   return JSON.stringify([this.identity,c.scope,c.ranked,c.status,c.mods,!!c.includeLight,!!c.skipSV,c.starMin,c.starMax,c.lnMin,c.ln,!!c.onlineOnly,c.scope==='all'?null:[...this.included].sort()])
 }
 *analysisCharts(allKeys){
   yield* this.catalog.values()
   if(allKeys&&this.config.multiKey){
     for(const [k,rows] of this.libraries)if(k!==this.config.columns)yield* rows.values()
   }
 }
 filtered(a,mode){
   if(a&&this.config.skipSV&&this.scroll.blocked(a.md))return true
   if(!a||this.config.includeLight)return false
   if(belowMinimum(a,this.config))return true
   const low=m=>belowMinimum(a,this.config,this.ranks.get(rateKey(a.md,m)))
   return mode?low(mode):this.config.mods.every(low)
 }
 async checkSV(md){
   const index=this.scroll
   if(!this.config.skipSV||!index.byChart.has(md))return false
   return index.verify(md,async a=>{
     if(this.playing||this.closed||this.sleeping||index!==this.scroll)return null
     let share
     try{
       const raw=cachedText(a.md)||await readChart(a,this.chartSource(a),AbortSignal.timeout(3000))
       if(this.playing||this.closed||this.sleeping||index!==this.scroll)return null
       const {notes,columns}=parseSource(raw)
       if(columns!==(a.columns??4)||a.count&&notes.length!==a.count)return null
       share=scrollShare(raw,notes)
     }catch{return null}
     if(!Number.isFinite(share))return null
     for(const mode of ['NM','HT','DT']){
       const grade=this.ranks.get(rateKey(a.md,mode))
       if(!grade)continue
       grade.svShare=share
       this.pendingGrades.push(grade)
     }
     await this.flush().catch(e=>{this.error=e.message})
     return share
   })
 }
 selectionPreview(c,chosen){
  const key=JSON.stringify([c.columns,c.ranked,c.status,c.mods,c.includeLight,c.skipSV,c.onlineOnly,c.starMin,c.starMax,c.lnMin,c.ln,c.analysisMode])
  let scope=this.previewCache
  if(!scope||scope.catalog!==this.catalog||scope.key!==key||scope.scan!==this.scan){
   const matches=new Map(),filter={...c,scope:'all'}
   const mask=c.analysisMode==='full'?15:c.analysisMode==='skills'?13:12
   let versions=0,pending=0
   for(const a of this.catalog.values()){
    if(!included(a,filter,chosen)||a.count>=0&&a.count<3||this.omitted.has(a.md)||c.skipSV&&this.scroll.blocked(a.md))continue
    let count=0,missing=0
    for(const mode of c.mods){
     const row=this.ranks.get(rateKey(a.md,mode))
     if(!this.allowedVersion(a,c,mode,row))continue
     count++
     if(!row||pendingAnalysis(row,a)&mask)missing++
    }
    if(!count)continue
    matches.set(a.md,{count,missing})
    versions+=count;pending+=missing
   }
   scope=this.previewCache={catalog:this.catalog,key,scan:this.scan,matches,versions,pending}
  }
  const {matches}=scope
  let charts=matches.size,versions=scope.versions,pending=scope.pending,picked=0
  if(c.scope!=='all'){
   const only=c.scope==='only'
   if(only)charts=versions=pending=0
   for(const md of chosen){
    const row=matches.get(md)
    if(!row)continue
    picked++
    charts+=only?1:-1
    versions+=only?row.count:-row.count
    pending+=only?row.missing:-row.missing
   }
  }
  return {charts,versions,pending,picked,matches}
 }
 allowedVersion(a,c,mode,row,library=false){
  return !belowMinimum(a,c,row)&&(library||inRange(a,c,mode,row))
 }
 analysisSummary(){
   const c=this.config,zero=()=>({basic:0,skills:0,patterns:0,full:0,charts:0,four:0})
   const result={library:zero(),included:zero()}
   if(c.multiKey&&this.libraries.size>1)result.allKeys=zero()
   const add=(counts,mask,chart)=>{
     counts.charts++
     if(supportsSkills(chart))counts.four++
     if(mask&12)counts.basic++
   if(mask&1)counts.skills++
     if(mask&2)counts.patterns++
     if(mask)counts.full++
   }
   for(const a of this.analysisCharts(!!result.allKeys)){
     if(a.count>=0&&a.count<3||this.omitted.has(a.md)||this.filtered(a))continue
     const own=(a.columns??4)===c.columns,selected=own&&included(a,c,this.included)
     let mask=0,filteredMask=0,match=false
     for(const mode of c.mods){
       const row=this.ranks.get(rateKey(a.md,mode))
       if(belowMinimum(a,c,row))continue
       const need=pendingAnalysis(row,a)
       mask|=need
       if(selected&&inRange(a,c,mode,row)){match=true;filteredMask|=need}
     }
     if(result.allKeys)add(result.allKeys,mask,a)
     if(own)add(result.library,mask,a)
     if(match)add(result.included,filteredMask,a)
   }
   return result
 }
 planScan(regrade=false){
   this.generation++;this.stopWorkers();this.paused=false
   if(this.requestedRegrade&&(this.requestedRegrade.scope!==this.gradeScope()||this.requestedRegrade.allKeys&&!this.config.multiKey)){
     this.requestedRegrade=null
     this.cache.put('local','requestedRegrade',null).catch(()=>{this.error='请检查浏览器本地存储。'})
   }
   const request=this.requestedRegrade
   const retryKeys=regrade==='retry'&&this.failedRatings?.size&&!this.scan.error?new Set(this.failedRatings.keys()):null
   this.failedRatings=new Map()
   const bulk=request?.bulk||(request?.skills?'skills':'')
   this.retryRequest=null
   if(regrade!=='retry'||request)this.refreshPending=new Set()
   const c=this.config
   this.scan={...scanState(),revision:this.generation,legacy:0,needsSkills:0,regrade,bulk,force:!!request?.force,charts:0}
   this.todo=[]
   this.subset=[]
   for(const a of this.analysisCharts(bulk&&request?.allKeys)){
     const active=(a.columns??4)===c.columns&&included(a,c,this.included)
     if(!active&&!(bulk&&request.library))continue
     if(a.count===0){this.scan.skipped++;continue}
     if(a.count>0&&a.count<3||belowMinimum(a,c)){this.scan.short++;continue}
     const reason=this.omitted.get(a.md)
     if(reason==='short'||reason==='stale'){this.scan[reason]++;continue}
     if(active)this.subset.push(a)
     if(this.filtered(a))continue
     if(bulk==='skills'&&!supportsSkills(a))continue
     const modes=c.mods.filter(mode=>{
       const cached=this.ranks.get(rateKey(a.md,mode))
       return this.allowedVersion(a,c,mode,cached,request?.library)
     })
     if(!modes.length)continue
     this.scan.charts++
     this.scan.total+=modes.length
     const missing=modes.filter(mode=>{
       const id=rateKey(a.md,mode),cached=this.ranks.get(id)
       if(active&&cached&&!currentGrade(cached))this.scan.legacy++
       if(retryKeys)return retryKeys.has(id)
       const needsSkills=!!cached&&supportsSkills(a)&&!hasSkills(cached)
       if(active&&needsSkills)this.scan.needsSkills++
       if(request&&cached&&cached.refreshed!==request.stamp&&
          (request.force||(bulk?pendingAnalysis(cached,a)&(analysisMask[bulk]|(request.fillGrades?12:0)):!currentGrade(cached))))this.refreshPending.add(id)
       return !cached||this.refreshPending.has(id)
     })
     if(missing.length)this.todo.push([a,missing])
   }
   this.scan.remaining=this.todo.reduce((n,[,m])=>n+m.length,0)
   this.scan.done=this.scan.total-this.scan.remaining
   this.scan.cached=this.scan.done
   if((bulk||retryKeys||request)&&this.scan.remaining){
     this.scan.total=this.scan.remaining;this.scan.cached=this.scan.done=0
   }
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
   while(this.gradeWrite)await this.gradeWrite
   if(!this.pendingGrades.length)return
   const write=async()=>{
     while(this.pendingGrades.length){
       const batch=this.pendingGrades.slice(0,512)
       try{await this.cache.batch(batch)}
       catch{throw Error('评级暂未写入，请检查存储空间后重试。')}
       this.pendingGrades.splice(0,batch.length)
     }
   }
   this.gradeWrite=write()
   try{await this.gradeWrite}finally{this.gradeWrite=null}
 }
 stopWorkers(){
   stopSkills(this)
   this.patternIndex.reset()
   for(const job of this.workers)job.cancel()
   this.workers=[]
 }
 parallelism(running=0){
   return Math.min(gradeThreads(this.config),this.todo.length+running)
 }
 async work(g){
   const state=this.scan,busy=new Set(),ready=[]
   const failure=(chart,mode,message,code)=>{
     const id=rateKey(chart.md,mode)
     this.failedRatings.set(id,{title:chart.title,diff:chart.diff,columns:chart.columns||4,md:chart.md,mode,
       error:String(message||'单谱评级结果缺失').slice(0,220),code})
     state.failed=this.failedRatings.size
     state.detail=message
     if(code==='NO_CHART'||code==='WAIT_GAME')state.sourceIssue=true
     this.refreshPending.add(id)
   }
   let lastRefresh=0,errorStreak=0,retryAt=0,wake
   const pull=async(job,index,probe)=>{
     const [chart,modes,retried]=job,partial=[]
     busy.add(index)
     try{
       const worker=this.workers[index]??=new Job('calculate.js?v=250')
       const timeout=(retried?80000:40000)+Math.min(90000,Math.max(0,(chart.count||0)-10000))
       const preserve=state.bulk||this.requestedRegrade||state.regrade==='retry'?
         Object.fromEntries(modes.map(m=>[m,this.ranks.get(rateKey(chart.md,m))]).filter(([,v])=>v)):null
       let analysis=state.bulk||this.config.analysisMode||'skills'
       if(analysis==='basic'&&modes.some(m=>hasSkills(this.ranks.get(rateKey(chart.md,m)))))analysis='skills'
       const nm=this.ranks.get(rateKey(chart.md,'NM'))
       const result=await worker.run({task:'grade',chart,modes,preserve,analysis,force:state.force,onlyExtras:state.bulk==='patterns'||state.bulk==='skills'&&!this.requestedRegrade?.fillGrades,
         msdByMode:!state.force&&hasSkills(nm)?{NM:nm.msd}:null,measureScroll:this.scroll.byChart.has(chart.md),dir:this.chartSource(chart)},timeout,[],progress=>{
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
       if(state.waitingGame&&Date.now()<retryAt){await sleep(700);continue}
       if(state.waitingGame&&!this.frame.online){
         const {songReader}=await import('./nativeSongs.js')
         if(!await songReader(true)){retryAt=Date.now()+4000;continue}
         if(g!==this.generation)return
       }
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
         else if(++errorStreak>=4){this.todo.push(job);state.error=e.message+' 请检查谱面来源。';continue}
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
           failure(chart,mode,x?.error||e?.message||result?.error,e?.code||'RATING')
           continue
         }
         const id=rateKey(chart.md,x.mode),old=this.ranks.get(id)
         if(indexed(old)&&!indexed(x))Object.assign(x,{patternVersion:old.patternVersion,patterns:old.patterns})
         if(x.detailError){
           failure(chart,mode,x.detailError,'PATTERN');delete x.detailError
         }else{
           if(this.requestedRegrade)x.refreshed=this.requestedRegrade.stamp
           this.refreshPending.delete(id)
         }
         const active=(chart.columns??4)===this.config.columns&&(!this.requestedRegrade?.library||included(chart,this.config,this.included))
         if(active&&old&&!currentGrade(old)&&currentGrade(x))state.legacy--
         if(active&&supportsSkills(chart)){
           if(old&&!hasSkills(old))state.needsSkills--
           if(!hasSkills(x))state.needsSkills++
         }
         this.scroll.record(chart,x.svShare)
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
     if(state.failed)this.retryRequest=this.requestedRegrade
     this.requestedRegrade=null
     await this.cache.put('local','requestedRegrade',null)
     if(g!==this.generation)return
   }
   state.legacy=0
   for(const a of this.subset){
     if(this.omitted.has(a.md)||this.filtered(a))continue
     for(const mode of this.config.mods){
       const row=this.ranks.get(rateKey(a.md,mode))
       if(row&&!currentGrade(row)&&!belowMinimum(a,this.config,row)&&inRange(a,this.config,mode,row))state.legacy++
     }
   }
   this.rebuild();this.schedule()
   if(state.total&&!state.remaining)state.finishedAt=Date.now()
   this.onScan?.(state)
 }

 rebuild(){
  this.previewCache=null
  this.searchCache=null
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
  if(c.follow)for(const r of this.roster){
    if(!Number.isFinite(r.at))continue
    const family=this.catalog.get(r.md)?.family
    const gap=Math.round((Date.parse(s.date)-Date.parse(day(r.at)))/864e5)
    if(family&&gap>=0&&gap<(recent.get(family)??Infinity))recent.set(family,gap)
  }
  const speeds=c.follow?lastSpeeds([...this.prior,...s.plays],this.catalog):null
  this.lookup=new Map()
  for(const a of this.subset)for(const m of c.mods){
    const v=this.ranks.get(rateKey(a.md,m))
    if(!v||this.omitted.has(a.md)||belowMinimum(a,c,v)||c.skipSV&&this.scroll.blocked(a.md))continue
    const x=entry(a,v,c)
    if(tried.has(x.id))Object.assign(x,tried.get(x.id))
    x.lastSpeed=speeds?.get(speedKey(a))?.id||speeds?.get(a.md)?.id
    x.seen=recent.has(x.family)
    x.cool=Math.max(0,c.cooldown+1-(recent.get(x.family)??999))*1.5
    this.lookup.set(x.id,x)
  }
  for(const r of s.plays)if(this.catalog.has(r.md)){
    r.family=this.catalog.get(r.md).family
    restoreKind(r,this.ranks.get(rateKey(r.md,mod(r.flags))))
  }
  this.excluded.clear()
  for(const entry of this.blacklist.values()){
    this.excluded.set(entry.family,entry.md)
    for(const md of entry.members||[entry.md]){
      const a=this.catalog.get(md)
      if(a)this.excluded.set(a.family,entry.md)
    }
  }
  const allowed=id=>{
    const [md,mode]=id.split(':'),a=this.catalog.get(md)
    return !this.filtered(a,mode)&&!this.excluded.has(a?.family)&&
    (!restrictsPatterns(c.patternRules)||acceptsPattern(this.lookup.get(id),c.patternRules))
  }
  s.queue=s.queue.filter(allowed)
  if(s.current&&!allowed(s.current))s.current=''
  this.undoSongs=this.undoSongs.filter(item=>allowed(item.id))
  this.choices=[...this.lookup.values()].filter(a=>enabled(a,c)&&!this.excluded.has(a.family))
  this.scan.eligible=this.choices.length;this.scan.revision++
  this.refreshReference()
  this.pick()
 }
 refreshReference(){
  const c=this.config
  const earlier=this.prior.length?this.prior:this.roster.map(r=>{
    const a=this.lookup.get(rateKey(r.md,r.mode))
    return a&&{columns:a.columns,tag:a.tag,sustain:a.sustain,grade:a.grade,lnGrade:a.lnGrade,acc:acc(r.hits,r.flags),complete:true}
  }).filter(Boolean)
  this.ref=reference(this.choices,c.follow?earlier:[],c.columns)
 }
 refreshSpeeds(){
   if(!this.config.follow||!this.s.plays.length)return
   const latest=lastSpeeds(this.s.plays,this.catalog)
   for(const a of this.lookup.values()){
     const pref=latest.get(a.md)||latest.get(speedKey(this.catalog.get(a.md)||a))
     if(pref)a.lastSpeed=pref.id
   }
 }
 pick(keep=true){
  const {s,config:c,choices}=this
  if(s.intent?.type==='weak')s.intent=null
  if(s.intent&&(this.intentBook!==this.notebook||this.intentSize!==s.plays.length||this.intentProfile!==c||this.intentSession!==s||this.intentMask!==c.focus)){
    s.intent=intention(this,s.intent.type,s.intent.md,s.intent.flags)
    this.intentBook=this.notebook;this.intentSize=s.plays.length;this.intentProfile=c;this.intentSession=s;this.intentMask=c.focus
  }
  const coach=buildCoach(this)
  if(coach)s.coach=coach
  else delete s.coach
  const result=choose(s,c,choices,this.ref,keep)
  this.next=result.next;this.why=result.why;this.recovery=result.recovery
  if(!s.free){
    s.current=this.next?.id||''
  }
  this.remainder=remaining(s,c,choices)
  this.progress=progress(s,c)
  this.suggestion=!this.next&&result.why&&!this.scan.remaining?nearestStage(s,c,choices,this.progress.phase):null
 }
 drillOptions(){
   if(!drillsEnabled(this.notebook))return {}
   if(this.s.coach?.drill&&this.s.coach.drill.stage!=='done')return {drillsEnabled:true,drilling:true}
   if(!this.s.free&&!this.progress?.finished&&requestedDrill(this,this.s.plays.at(-1)))return {drillsEnabled:true,canDrill:true}
   return {drillsEnabled:true}
 }
 status(){
  const {s,config:c,frame:f,progress:p}=this,live=s.active&&f.online&&!f.returned&&(f.scene===2?f.playingMania:f.scene===7&&f.resultMania)
  return {...f,...this.drillOptions(),advice:live||!this.notebook?.showAdvice?null:adviceFor(s,this.next,c)||needForNext(this),active:s.active,paused:s.paused,date:s.date,free:s.free,completed:s.plays.length,
   played:s.plays.filter(a=>a.complete).length,totalKeys:sum(s.plays.map(r=>r.keys)),scan:{...this.scan},last:live?(f.resultMania?this.last:null):s.plays.at(-1),
   phase:p.phase,finished:p.finished,manual:s.done.filter(id=>c.stages[stageIndex(c,id)]?.on),skipped:s.skip.length,canUndo:!live&&!!this.undoChoice(),revision:s.serial,configurable:this.ready,catalog:this.catalog.size,
   status:this.storageError||this.linkError||this.error||this.info,playing:this.playing,synced:this.synced,
   ...(live?{}:{remaining:this.remainder,counts:p.counts,next:f.settling?null:this.next,why:this.why,recovery:this.recovery,suggestion:this.suggestion?.label,queue:s.queue.map(k=>this.lookup.get(k)).filter(a=>a&&enabled(a,c))})}
 }
 undoChoice(){
   const t=this.config.stages[this.progress.phase]
   if(!t||!this.undoSongs.length)return
   for(let i=this.undoSongs.length-1;i>=0;i--){
     const item=this.undoSongs[i],a=this.lookup.get(item.id)
     if(a&&a.id!==this.next?.id&&!this.excluded.has(a.family)&&enabled(a,this.config)&&fits(a,t,this.config)&&
        (this.config.repeat||!playedFamilies(this.s).has(a.family)))return item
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
   throw Error('请先将当前谱面收录到 '+this.config.columns+'K 曲库。')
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
 blocked({q='',page=0,limit,by,desc}){
   const terms=parseSearch(q),size=pageSize(limit,36)
   const rows=[...this.blacklist.values()].reverse().map(a=>({...this.catalog.get(a.md),...a})).filter(a=>matchesSearch(a,terms)||a.members?.some(md=>{
     const member=this.catalog.get(md)
     return member&&matchesSearch(member,terms)
   }))
   orderMaps(rows,{by,desc})
   return {rows:rows.slice(page*size,(page+1)*size),total:rows.length}
 }
 async command({op,id,at,selected}){
   if(this.sleeping)throw Error('请先重新连接 tosu。')
   if(!this.ready)throw Error('请先选择曲库。')
   const {s,config:c,progress:p}=this
   if(op==='skip'&&p.finished&&this.remainder?.celebrate)op='more'
   if(['more','resume','intent','next','skip','queue','unqueue','stage','undoStage','clear','harder','easier','nearest','back','focus','drill',...quickStyles].includes(op)&&s.active&&this.frame.online&&![5,13].includes(this.frame.scene))throw Error('请在选歌时操作。')
   if(quickStyles.includes(op)){
     if(p.finished)throw Error('今日训练已完成。')
     const match=this.choices.filter(a=>hasKind(a,op)&&a.family!==this.next?.family)
     const tmp={...s,free:false,current:'',queue:[],serial:s.serial+1}
     const result=choose(tmp,c,match,this.ref,false,op)
     if(!result.next&&op==='Stamina'&&c.staminaShare===0)throw Error('Stamina 占比为 0%，请在训练计划中调整。')
     if(!result.next)throw Error(op+' 暂无符合当前筛选的其他谱面。')
     if(this.next)this.remember(result.next.id)
     s.free=false;s.serial++;s.current=result.next.id
     s.queue=[s.current,...s.queue.filter(id=>id!==s.current)]
     this.pick();this.feedback={at:Date.now(),message:'已选择 '+op};await this.persist();await this.sync()
     return {message:this.feedback.message}
   }
   switch(op){
    case 'resume':{
      resume(this,id);this.pick();await this.persist();await this.sync()
      return {message:id==='today'?'已返回今日进度':'已接续上次训练'}
    }
    case 'intent':{
      const [kind,md,flagText]=String(id).split('/')
      if(!Object.hasOwn(intentions,kind))throw Error('请选择今日目标。')
      s.intent=intention(this,kind,md,flagText&&/^\d+$/.test(flagText)?Number(flagText):undefined);s.current='';s.serial++;this.undoSongs=[]
      this.pick(false);await this.persist();await this.sync()
      return {message:'今日目标　'+intentions[kind]}
    }
    case 'drill':{
      if(!drillsEnabled(this.notebook))return {}
      if(this.playing)throw Error('请在选歌时操作。')
      const ending=s.coach?.drill&&s.coach.drill.stage!=='done'
      const drill=ending?null:requestedDrill(this,s.plays.at(-1))
      if(!ending&&(s.free||p.finished||!drill))throw Error('先完成一局计划训练。')
      const owner=this.identity
      await saveNotes(this,()=>({drill}))
      if(this.s!==s||this.identity!==owner||this.closed)return {}
      this.undoSongs=[]
      this.pick(false)
      const message=ending?'已结束专项':this.next?.tag===drill.tag?
        (globalThis.document?.documentElement.lang==='en'?'Training ':'专项 ')+drill.tag+'　0/2':'暂时没有同类谱，按计划继续'
      this.feedback={at:Date.now(),message}
      await this.persist();await this.sync()
      return {message}
    }
    case 'favorite':
    case 'practice':{
      if(this.playing||this.frame.online&&![5,13].includes(this.frame.scene))throw Error('请在选歌时操作。')
      const md=id||selected||this.feed.song?.md||(!this.frame.online&&this.next?.md)
      const a=this.catalog.get(md)
      if(!a)throw Error('请先收录选中的谱面。')
      if(!id&&selected&&this.feed.song?.md&&this.feed.song.md!==selected)throw Error('选曲已变化，请重试。')
      const tell=async message=>{this.feedback={message,at:Date.now()};await this.sync();return {message}}
      if(op==='favorite')return tell((await toggleFavorite(this,a.md)?'已收藏 ':'已取消收藏 ')+a.title)
      if(!this.onPractice)throw Error('请打开训练面板。')
      if(this.ratePending)throw Error('倍速谱正在生成。')
      const job=new AbortController(),start=s.startedAt,owner=this.identity
      this.ratePending=job
      try{
        const rate=c.practiceRate,keepPitch=c.practicePitch
        this.feedback={message:'生成 '+rate+'×  '+a.title,at:Date.now()};this.schedule(0)
        await this.onPractice(a,{rate,keepPitch,signal:job.signal})
        if(job.signal.aborted||s!==this.s||start!==s.startedAt||owner!==this.identity||this.sleeping||this.closed||this.playing)return {}
        this.ratePending=false
        return tell('已生成 '+rate+'×  '+a.title)
       }finally{if(this.ratePending===job){this.ratePending=false;this.schedule(0)}}
    }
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
      if(!moved)throw Error('已到难度边界。')
      s.serial++;s.current=''
      this.pick(false)
      this.info='';this.feedback={at:Date.now(),message:moved.message}
      await this.persist(true);await this.sync()
      return moved
    }
    case 'more':{
      const extended={...s}
      if(!extendSession(extended,c))throw Error('请先完成今天的计划。')
      const result=choose(extended,c,this.choices,this.ref,false)
      if(!result.next)throw Error('加练暂无可选谱，请调整选曲范围。')
      Object.assign(s,extended)
      s.startedAt||=Date.now()
      this.undoSongs=[]
      break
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
    case 'stage':if(p.extra)s.extraGoal=p.extraDone;else if(!p.finished)s.done.push(c.stages[p.phase].id);s.current='';break
    case 'undoStage':{
      const j=s.done.findLastIndex(id=>c.stages[stageIndex(c,id)]?.on)
      if(j>=0)s.done.splice(j,1)
      s.current='';break
    }
    case 'next':
    case 'queue':{
      const a=this.lookup.get(id)
      if(!a||this.excluded.has(a.family)||!enabled(a,c)||!fits(a,c.stages[p.phase],c))throw Error('不在当前阶段的训练范围。')
      const blocked=await this.checkSV(a.md)
      if(s!==this.s||c!==this.config||this.playing||this.closed||this.sleeping)return
      if(blocked){
        this.rebuild();this.onScan?.(this.scan)
        await this.persist();await this.sync()
        throw Error('已跳过 SV 单曲。')
      }
      if(!c.repeat&&playedFamilies(s).has(a.family))throw Error('本次训练已打过这首歌。')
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
 availability(a){
   if(this.excluded.has(a.family))return '已拉黑'
   const c=this.config
   if(!included(a,c,this.included))return '训练范围外'
   if(this.omitted.get(a.md)==='stale')return '请更新曲库'
   if(!a.count||this.omitted.has(a.md))return '音符不足'
   let missing=false,failed=false,matching=false
   for(const mode of c.mods){
     const id=rateKey(a.md,mode),grade=this.ranks.get(id)
     if(!this.allowedVersion(a,c,mode,grade))continue
     matching=true
     if(!grade&&this.failedRatings?.has(id))failed=true
     else if(!grade||!this.lookup.has(id))missing=true
   }
   if(missing)return '等待评级'
   if(failed)return '评级待重试'
   return matching?'计划未选用':'训练范围外'
 }
 search(q,pick){
   const {page=0,limit,matchSet,...filters}=q
   const t=this.config.stages[this.progress.phase]
   const played=pick?null:playedFamilies(this.s)
   const key=JSON.stringify([!!pick,filters,q.unplayed?[...played]:null,q.phase?t:null])
   let result=this.searchCache
   if(!result||result.matchSet!==matchSet||result.key!==key||result.catalog!==this.catalog||result.size!==this.catalog.size||
      result.choices!==this.choices||result.config!==this.config){
     const terms=parseSearch(q.q),out=[]
     const outside=!pick&&q.browseAll&&!q.phase&&!q.all&&!q.unplayed&&!q.kind&&!q.pattern&&!q.mode&&!q.low&&!q.high&&!q.lnLow&&!q.lnHigh&&!terms.fields.has('mod')&&!terms.fields.has('kind')&&!terms.fields.has('grade')
     const seen=outside?new Set():null
     const counted=!pick&&!q.all&&this.config.mods.length>1?new Set():null
     const status=q.state===''||q.state==null?null:Number(q.state)
     for(const a of pick?this.catalog.values():this.choices){
       if(pick&&(matchSet?!matchSet.has(a.md):!q.showAll&&this.filtered(a)))continue
       seen?.add(a.md)
       if(status!==null&&status!==a.status||!matchesSearch(a,terms))continue
       if(!pick){
         if(q.mode&&q.mode!==a.mode||q.kind&&!hasKind(a,q.kind)||q.pattern&&!(patternReady(a,q.pattern)&&a.patterns[q.pattern]?.[0]>0))continue
         if(q.low&&a.grade<q.low||q.high&&a.grade>q.high)continue
         if((q.lnLow||q.lnHigh)&&(!a.lnGrade||a.lnGrade<q.lnLow||a.lnGrade>(q.lnHigh||Infinity)))continue
         if(q.unplayed&&played.has(a.family)||q.phase&&!fits(a,t,this.config))continue
       }
       out.push(a)
       counted?.add(a.md)
     }
     if(q.all)return {ids:out.map(a=>a.md)}
     const versions=out.length,charts=counted?.size??versions
     if(seen)for(const a of this.catalog.values()){
       if(seen.has(a.md)||this.filtered(a)||status!==null&&status!==a.status||!matchesSearch(a,terms))continue
       out.push(a)
     }
     orderMaps(out,q)
     if(terms.prefer)out.sort((a,b)=>Number(b.bid===terms.prefer)-Number(a.bid===terms.prefer))
     result=this.searchCache={key,out,seen,versions,charts:charts+out.length-versions,matchSet,catalog:this.catalog,size:this.catalog.size,choices:this.choices,config:this.config}
   }
   const {out,seen}=result
   const size=pageSize(limit,pick?48:36),start=page*size
   const rows=out.slice(start,start+size).map(a=>pick?{...a,blocked:this.excluded.has(a.family)}:
     seen&&!seen.has(a.md)?{...a,outside:true,reason:this.availability(a),blocked:this.excluded.has(a.family),fits:false}:
     {...a,fits:!!q.phase||fits(a,t,this.config),played:played.has(a.family),queued:this.s.queue.includes(a.id)})
   return {rows,total:out.length,charts:result.charts,versions:result.versions}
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
 export({date,playlist,rows}){
   if(playlist)return csv([['歌名','难度','ID','速度','键型','RC','LN','物件','秒'].map(x=>tr(x)),...this.list().map(a=>[a.title,a.diff,a.bid,a.mode,kindLabel(a),a.mark,a.lnMark,a.count,a.sec])])
   const entries=rows||this.history(date).rows
   const labels=laneNames(this.config.columns)
   const extra=labels.flatMap(name=>[tr(name)+' ACC',tr(name)+' KPS'])
   const round=n=>Number.isFinite(n)?+n.toFixed(3):''
   const head=['时间','歌名','难度','键型','RC','速度','ACC','彩率','Miss %','偏移 ms','标准差 ms',...labels,'样本','来源','键数','峰值 KPS','Etterna','段位分','日期','LN','长条数','按下偏移 ms','松开偏移 ms','按下样本','松开样本'].map(x=>tr(x))
   return csv([[...head,...extra],...entries.map(r=>{
     const total=Array.isArray(r.hits)?sum(r.hits):0
     const {holds}=holdCounts(r,this.catalog?.get(r.md))
     const timing=r.holdTiming?.length?combineLanes(r.holdTiming):null
     return [r.time,r.title,r.diff,kindLabel(r),r.mark,r.mode,r.acc,total?round(r.hits[5]*100/total):'',round(r.misspct),
       r.mean,r.sd,...labels.map((_,i)=>r.lanes?.[i]?.mean),r.n,r.source?tr(r.source):'',r.keys,r.kps,r.ett??'',r.dan??danCredit(r)??'',
       r.date||date,r.lnMark,r.complete&&holds>0?holds:'',round(timing?.head.mean),round(timing?.tail.mean),timing?.head.n,timing?.tail.n,
       ...labels.flatMap((_,i)=>[round(r.byLane?.[i]?.acc),round(r.byLane?.[i]?.kps)])]
   })])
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
   const owner=this.identity,session=this.s,rate=d.rate||row.rate||rates[mod(row.flags)]
   const job=this.idleScorer||new Job('calculate.js?v=250')
   clearTimeout(this.scoreExpiry);this.idleScorer=null
   this.scores.add(job)
   try{
     const text=raw||cachedText(row.md)
     const data=await job.run({task:'score',text,chart:{file:chart.file,folder:chart.folder},
       dir:text?null:this.chartSource(chart),rate,split:this.config.lnSplit,
       row:{columns:row.columns??4,hits:row.hits,focus:row.focus,complete:true,flags:row.flags,tag:row.tag,grade:row.grade,mark:row.mark,
        rawDan:row.rawDan,lnGrade:row.lnGrade,kindVersion:chart.kindVersion,whole:chart.whole&&chart.rawDan!==undefined}},Math.min(120000,30000+Math.max(0,(chart.count||0)-10000)))
     if(!data||this.closed||this.identity!==owner)return
     if(row.focus?.source==='replay'&&data.focus?.source!=='replay')delete data.focus
     const {kind,...result}=data
     Object.assign(row,result)
     const mode=mod(row.flags)
     if(kind&&session===this.s&&mode&&rate===rates[mode]){
       const changed=applyKind(this,rateKey(row.md,mode),kind)
       this.flush().catch(e=>{this.error=e.message})
       if(changed){
         if(!this.playing){
           this.pick(true)
           if(this.nextCopy)this.armNextCopy(session.plays.at(-1))
         }
         this.onScan?.(this.scan)
       }
     }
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
 armNextCopy(row){
   const {s,config:c,next}=this
   const now=Date.now()
   this.nextCopy=c.autoCopyNext&&s.active&&!s.free&&!s.paused&&!this.progress.finished&&
     row?.complete&&!row.free&&!row.recovered&&row.at<=now&&now-row.at<12000&&
     Number.isSafeInteger(next?.bid)&&next.bid>0&&next.id===s.current&&next.md!==row.md?
     {session:s,id:next.id,at:row.at}:null
 }
 finish(d,meter){
   const {s,config:c}=this
   if(this.switching)return
   if(d.nativeMania&&d.columns!==c.columns){this.info='本局为 '+d.columns+'K，当前训练为 '+c.columns+'K';return}
   if(!d.watching&&d.nativeMania&&d.md&&this.recentSong?.attempt!==meter)this.recentSong={at:Date.now(),md:d.md,attempt:meter}
   if(!s.active||s.paused||!d.mode||d.watching)return
   if(!playerMatches(d.user||d.account,this.user)){this.info='请核对设置里的玩家名。';return}
   const id=rateKey(d.md,d.mode),known=this.lookup.get(id)
   const pick=this.next?.md===d.md&&s.current===this.next.id?this.next:null
   const original=this.catalog.get(d.md)
   const cached=!known&&pick&&original&&this.ranks.get(id)
   const variant=pick&&playedVariant(pick,d,known||(cached&&entry(original,cached,c)))
   const a=this.liveChart(d,variant||known)
   const eligible=(!d.ranked||c.ranked)&&!!(known||variant)&&!belowMinimum(a,c,a)&&(s.free||!this.excluded.has(a.family)&&(!!variant||enabled(a,c))&&!this.progress.finished)
   const row=rowFor(d,a,s,c,meter)
   if(!row){
     if(d.failed)this.info=c.recordFailures?'本局提前结束':'已跳过失败局'
     else this.info='等待完整成绩'
     return
   }
   let saved=s.plays.find(r=>same(r,row))
   if(!eligible&&!saved){
     this.info='本局在训练范围外'
     if(displaySettings(c,this.styles).showResults){
       this.last=row;this.compare(row);this.schedule(0);this.performance(row,d,a,false)
     }
     return
   }
   if(!saved){
     this.compare(row);add(s,row,c);saved=row;this.reportChange(row)
     this.refreshSpeeds();this.waitForReplay(row);this.pick(false)
     this.armNextCopy(row)
     this.persist(!!row.level)
   }else{
     this.compare(saved)
     const merged=mergeCheckpoints(saved,row.splits)
     const holdGain=mergeHolds(saved,row)
   const gainKps=saved.kps==null&&row.kps!=null
     if(gainKps)saved.kps=row.kps
     if(row.byLane){saved.byLane=preferLaneData(saved.byLane,row.byLane);normalizeScore(saved)}
     if(merged||holdGain||gainKps||row.byLane)this.persist()
     if(merged||holdGain)this.onScores?.()
   }
   if(!d.delayed||!this.feed.active)this.last=saved
   this.schedule(0)
   this.performance(saved,d,a)
 }

 waitForReplay(row){
   if(row.complete&&row.estimated&&!this.replayDir&&!this.files.length&&this.ready&&!this.playing){
     const owner=this.identity
     this.linkLocalReplays().then(linked=>{
       if(linked&&owner===this.identity&&this.replayDir&&this.s.plays.includes(row)&&!row.replayStamp)this.waitForReplay(row)
     }).catch(()=>{})
     return
   }
   if(row.complete&&row.estimated&&this.replayDir&&!this.retry.some(p=>p.row===row)){
    this.retry.push({row,at:Date.now(),attempt:0})
    setTimeout(()=>this.recheck(),400)
   }
 }
 async linkLocalReplays(){
    if(this.replayDir)return true
    const {bridgeCan}=await import('./bridge.js')
    if(this.closed||this.sleeping)return false
    if(!await bridgeCan('replays'))return this.files.length>0
    if(this.closed||this.sleeping)return false
    if(!this.replayDir){
      this.replayDir={nativeReplays:true}
      this.replaySource='PulseBridge / Data/r'
    }
    return true
 }
 async readCandidates(since,until,filter,limit=600,view=null){
    const ended=()=>this.sleeping||this.closed||(view?!view.current():this.playing)
    const matchesByFile=new Map()
    for(const f of this.files){
     const md=/^([a-f0-9]{32})-\d{18,19}\.osr$/i.exec(f.name)?.[1]?.toLowerCase()
     if(md&&filter&&!filter.has(md))continue
     if(view?.name&&f.name.toLowerCase()!==view.name)continue
     matchesByFile.set(f.name,f)
   }
    if(this.replayDir?.nativeReplays&&!ended()){
     const {nativeReplayFiles}=await import('./nativeSongs.js')
     try{
       for(const file of await nativeReplayFiles(since,until,filter,view?limit+1:limit,ended)){
         if(view?.name&&file.name.toLowerCase()!==view.name)continue
         if(this.catalog.has(file.name.slice(0,32).toLowerCase())&&!matchesByFile.has(file.name))matchesByFile.set(file.name,file)
       }
     }catch(e){
       if(!this.files.length)throw e
     }
    }else if(this.replayDir&&!ended()){
     for await(const [name,handle] of this.replayDir.entries()){
       if(ended())break
       if(handle.kind!=='file'||!name.toLowerCase().endsWith('.osr'))continue
       const parts=/^([a-f0-9]{32})-(\d{18,19})\.osr$/i.exec(name)
       const md=parts?.[1].toLowerCase()
       if(!md||!this.catalog.has(md)||filter&&!filter.has(md)||view?.name&&name.toLowerCase()!==view.name)continue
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
     if(ended())break
     try{
       const file=handle.kind==='file'?await handle.getFile():handle
       if(file.size<80||file.size>10e6)continue
       let r
       try{r=header(await file.slice(0,8192).arrayBuffer())}
       catch(err){
         if(!this.replayDir?.nativeReplays||file.size<=4096)throw err
         r=header(await file.arrayBuffer())
       }
       if(!playerMatches(r.user,view?.user||this.user)||r.at<since||r.at>until||filter&&!filter.has(r.md))continue
       const a=this.catalog.get(r.md)
       const id=r.md+':'+r.at+':'+r.score+':'+r.flags+(view?':'+r.replayHash:'')
       if(!seen.has(id)&&a&&sum(r.hits)===judgementCount(this.lookup.get(rateKey(r.md,r.mode))||a,r.flags)){
         seen.add(id);replay.push({...r,file})
       }
     }catch{}
    }
    if(view&&files.length>limit)replay.truncated=true
    return replay.sort((a,b)=>a.at-b.at)
 }
 async findHistory(){
    if(!this.config.follow||this.prior?.length||!this.replayDir||this.replayDir.nativeReplays)return
    const owner=this.identity
    const list=await this.readCandidates(Date.now()-60*86400000,Date.now(),null,200)
    if(owner!==this.identity||this.closed)return
    this.roster=list.slice(-150).map(({md,mode,hits,flags,at})=>({md,mode,hits,flags,at}))
    if(this.roster.length&&!this.s.plays.length){this.s.current='';this.rebuild();this.schedule()}
 }
 async fill(row,rep,scoreChart){
    const a=this.catalog.get(row.md)
    if(!a||!rep||!matches(rep,row))return false
    const raw=cachedText(row.md)||await readChart(a,this.chartSource(a))
    if(scoreChart)await this.performance(row,rep,scoreChart,false,raw)
    if(this.closed||this.sleeping)return false
    const bytes=await rep.file.arrayBuffer()
    const data=await this.decoder.run({raw,bytes,practiceTarget:row.practiceTarget,lnSplit:this.config.lnSplit},14000,[bytes])
    if(data.columns!==(row.columns??4))return false
    if(row.complete&&row.ett==null&&this.s.plays.includes(row))this.performance(row,{},this.lookup.get(rateKey(row.md,mod(row.flags)))||a,true,raw)
    if(data.holdTiming){
     mergeHolds(row,{complete:true,holdTiming:data.holdTiming,holdSource:'replay',noteCount:a.count,holds:a.holds})
   }
   delete data.holdTiming
    if(data.focus&&!row.free)row.focus=data.focus
    else if(row.free)delete data.focus
    if(data.byLane){
      const combined=preferLaneData(data.byLane,row.byLane)
      row.byLane=validLanes(row)?withLaneScores(combined,row.byLane):combined
      normalizeScore(row)
      data.byLane=row.byLane
    }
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
 async recheck(all=false,date=this.s.date,holdsOnly=false,active=()=>true){
   const session=this.days[date]
   if(!session||this.sleeping||this.closed||this.playing||this.repairing||!this.ready||(!this.replayDir&&!this.files.length))return 0
   const now=Date.now()
   const missing=a=>holdCounts(a,this.catalog.get(a.md)).repair
   const pending=all?session.plays.filter(a=>a.complete&&(missing(a)||!holdsOnly&&(a.laneRepair||!a.replayStamp&&(a.estimated||!validLanes(a))))).map(row=>({row})):this.retry.filter(x=>x.at<=now&&x.row.estimated)
   if(!pending.length)return 0
   this.repairing=true
   let updated=0
   try{
     const list=await this.readCandidates(Math.min(...pending.map(p=>p.row.at))-240000,Math.max(...pending.map(p=>p.row.at))+240000,new Set(pending.map(p=>p.row.md)))
     for(const p of pending){
       if(!active()||this.playing||this.sleeping||this.closed||session!==this.days[date])break
       const r=p.row
       const rep=list.filter(a=>matches(a,r)&&!session.plays.some(x=>x!==r&&x.replayStamp===a.at)).sort((a,b)=>Math.abs(a.at-r.at)-Math.abs(b.at-r.at))[0]
       if(rep)try{
         if(holdsOnly){
           const a=this.catalog.get(r.md)
           const raw=cachedText(r.md)||await readChart(a,this.chartSource(a))
           if(!active()||this.playing||this.sleeping||this.closed)break
           const bytes=await rep.file.arrayBuffer()
           const data=await this.decoder.run({raw,bytes,lnSplit:this.config.lnSplit},14000,[bytes])
           if(data.columns===(r.columns??4)&&data.holdTiming&&mergeHolds(r,{complete:true,noteCount:a.count,holds:a.holds,holdTiming:data.holdTiming,holdSource:'replay'}))updated++
         }else if(await this.fill(r,rep))updated++
       }catch(e){this.info=e.message}
       if(!all)p.at=now+[2000,4000,8000,14000,22000,35000,60000,90000][p.attempt++]
     }
     this.retry=this.retry.filter(x=>x.row.estimated&&!x.row.replayStamp&&x.attempt<8)
     if(updated){
       if(holdsOnly)await this.writes.put('days',session.owner+':'+date,session)
       else await this.savePlays(session)
     }
   }catch(e){this.retry=[];this.info=this.replayDir?.nativeReplays?replayPrompt():'请重新选择回放目录。';if(all)throw e}
   finally{this.decoder.cancel();this.repairing=false}
   return updated
 }
 async recover(selected,date=this.s.date){
   if(this.sleeping||this.closed||this.playing||this.repairing)throw Error('请在结算和回放检查结束后再试。')
   if(!await this.linkLocalReplays())throw Error(replayPrompt())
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
    case 'source':return this.source(arg.kind,arg.date)
    case 'attach':return this.attach(arg)
    case 'columns':return this.switchColumns(arg)
    case 'status':return this.status()
    case 'toggleKinds':toggleKinds(this);this.updateKinds();return {}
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
      if(!await this.linkLocalReplays())throw Error(replayPrompt())
      {
        const changed=await this.recheck(true,arg.date)
        return {message:changed?'已补齐 '+changed+' 局数据。':'没有可补齐的成绩。'}
      }
    case 'regrade':
      if(this.playing||this.scan.running||this.patternIndex.busy||this.scan.remaining&&!this.scan.error)throw Error('请等当前任务结束。')
      const bulk=arg?.bulk||(arg?.skills?'skills':'')
      if(bulk&&!Object.hasOwn(analysisMask,bulk))throw Error('请选择计算内容。')
      const allKeys=!!bulk&&!!arg?.allKeys&&this.config.multiKey&&this.libraries.size>1
      if(bulk==='skills'&&!(allKeys?this.libraries.has(4):this.config.columns===4))throw Error('请选择 4K 谱面')
      const request={bulk,allKeys,fillGrades:bulk==='skills'&&arg?.fillGrades===true,force:arg?.force===true,library:allKeys||!!bulk&&!!arg?.library,scope:this.gradeScope(),stamp:Date.now()}
      if(arg?.skills&&!this.scan.needsSkills)return {}
      await this.cache.put('local','requestedRegrade',request)
      this.requestedRegrade=request
      this.planScan();return {}
    case 'scan':
      if(this.scan.running||this.scan.remaining&&!this.scan.error)throw Error('正在评级。')
      if(arg?.retry&&this.retryRequest?.scope===this.gradeScope()){
        this.requestedRegrade=this.retryRequest
        await this.cache.put('local','requestedRegrade',this.requestedRegrade)
      }
      if(!arg?.retry){
        this.omitted.clear()
        await this.cache.put('local','omitted',[])
      }
      this.planScan(arg?.retry?'retry':false);return {}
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
