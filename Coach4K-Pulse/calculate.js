import {wifeGoal,etternaScore,danCredit} from './scores.js?v=250'
import {scrollShare} from './scroll.js'
import {analyzeEtternaFromText} from './dan/js/lib/ett/index.js'
import {APP} from './dan/js/app/config.js'
import {parseRc,tierMark,parseLn,resolveLnLabel,splitCombined} from './dan/js/app/dan.js'
import {runAnalysisPipeline} from './dan/js/lib/pipeline/runAnalysisPipeline.js'
import {classifyCompanellaDifficulty} from './dan/js/lib/estimator/companellaEstimator.js'
import {applyCompanellaToMixedResult} from './dan/js/lib/estimator/mixedEstimator.js'

import {calculateLN} from './dan/js/lib/rework/sunnyWindowAlgorithm.js'
import {fourKeyProfile,msdAt} from './skillProfile.js'
import {withSkills,hasSkills,kindFields,kindVersion,gradeVersion,currentGrade} from './skillData.js'
import {indexed,needsPatternUpdate} from './patterns.js'
import {calculate as sunny} from './dan/js/lib/rework/sunnyAlgorithm.js'
import {scaleFor} from './levels.js'
import {SUPPORTED_KEYS} from './dan/js/lib/ett/constants.js'

function otherGrade(raw,rate,columns,parsed){
 const rc=scaleFor(columns),ln=scaleFor(columns,true)
 const result=sunny(raw,rate,null,null,{withMeta:true},parsed)
 if(result?.columnCount!==columns)throw Error('键数与谱面文件不符')
 const star=result.star
 const base=rc.rate(star)
 let hold=null,lnStar=null,lnState='none'
 if(result.lnRatio>0){
   const resultLN=calculateLN(raw,rate,null,null,{},parsed)
   if(resultLN?.NoLN)lnState='no-window'
   else if(resultLN?.columnCount===columns&&Number.isFinite(resultLN.star)&&resultLN.star>=0){
     hold=ln.rate(resultLN.star)
     lnStar=+resultLN.star.toFixed(3)
     lnState='rated'
   }else throw Error('长条难度计算失败')
 }
 return {...base,columns,label:base.mark,rank:base.grade,lnGrade:hold?.grade??0,lnRank:hold?.grade??0,lnMark:hold?.mark??'',
  star:+star.toFixed(3),lnStar,lnState,whole:true,rawDan:null,second:false}
}
async function grade(raw,rate,columns,parsed) {
  const options={speedRate:rate,odFlag:null,cvtFlag:null,withGraph:false,
    withEtterna:true,withInterlude:true,withPpMetrics:false,enableAnalyzeLN:true,
    enableAlwaysShowLNDifficulty:true,forceSunnyReferenceHo:true,forceSunnyWindow:true,
    display6kLevel:true,extendedEstimationRange:APP.extendedRange,etternaVersion:APP.etternaVersion,
    companellaEtternaVersion:APP.companellaEtternaVersion}
  if(columns!==4)return otherGrade(raw,rate,columns,parsed)
  const p=await runAnalysisPipeline({parsed,rawText:raw,estimatorAlgorithm:APP.defaultAlgorithm,options})
  let result=p.rework,second=false
  if(Number(result?.columnCount)!==4)throw Error('无法解析 4K 段位')
  if(result.mixedCompanellaPlan){
    try{
      const est=await classifyCompanellaDifficulty({
        msdValues:p.companellaEttResult?.values||p.ettResult?.values,
        interludeStar:p.interludeStar,sunnyStar:Number(result.star)})
      result=applyCompanellaToMixedResult(result,est)
      second=true
    }catch{
      if(!result.estDiff)throw Error('整图段位计算失败')
    }
  }
  const combined=splitCombined(result.estDiff)
  const label=combined.rc,d=parseRc(label,4)
  if(!d)throw Error('无法解析整图 RC 段位')
  const mark=d.prefix==='<'?'< Intro':d.big.replace(/^Reform /,'')+tierMark(d.suffix)
  let lnRank=0,lnMark=''
  if(Number(parsed.getParsedData()?.lnRatio)>0){
    const local=calculateLN(raw,rate,null,null,{},parsed)
    const gate=resolveLnLabel(Number(local?.star),4,APP.extendedRange,true)
    if(gate.label){
      const ln=combined.ln||splitCombined(p.sunnyWindow?.estDiff).ln
      const lx=parseLn(ln&&!ln.startsWith('<')?ln:gate.label,4)
      if(lx?.hasDan&&lx.rank>=5){lnRank=lx.rank;lnMark=lx.big+tierMark(lx.suffix)}
    }
  }
  const rawDan=Number.isFinite(result.numericDifficulty)&&result.numericDifficulty>0?+result.numericDifficulty.toFixed(2):null
  return {columns,rank:d.rank,mark,label,second,lnRank,lnMark,whole:true,rawDan,msd:p.ettResult?.values}
}

import {parseSource,features,database,readChart} from './chart.js?v=250'
import {rates,minor,judgementCount} from './plan.js?v=250'
self.onmessage=async ({data})=>{
 const {id,task,chart,modes,dir}=data
 try{
   if(task==='database'){
     const notify=progress=>postMessage({id,progress})
     const bytes=await new Promise((ok,bad)=>{
       const reader=new FileReader()
       reader.onprogress=e=>notify({phase:'file',done:e.loaded,total:data.file.size})
       reader.onload=()=>ok(reader.result)
       reader.onerror=()=>bad(Error('无法读取 osu!.db，请重新选择文件。'))
       reader.readAsArrayBuffer(data.file)
     })
     return postMessage({id,value:database(bytes,notify)})
   }
   const raw=data.text||await readChart(chart,dir)
   if(task==='course'){
     const {splitCourse}=await import('./course.js')
     const {segmentFeatures}=await import('./segmentSkills.js')
     return postMessage({id,value:splitCourse(raw,data.columns,data.size,segmentFeatures(raw))})
   }
   let notes,od,columns,parser
   try{
     ;({notes,od,columns,parser}=parseSource(raw))
     if(chart?.columns!=null&&chart.columns!==columns||data.row?.columns!=null&&data.row.columns!==columns)throw Error('谱面键数已变化，请更新曲库。')
   }catch(e){throw Object.assign(e,{code:'INVALID_CHART'})}
   const scope=task==='grade'?data.analysis||'skills':'skills'
   const details=scope==='full'||scope==='patterns'
   const includeSkills=scope==='full'||scope==='skills'
   const four=columns===4?fourKeyProfile(raw,!includeSkills||task==='kind'||task==='score',notes,data.msdByMode?.NM):null
   let detailReader
   let multi
   async function profile(rate,calculated){
     if(four)return four(rate,calculated)
     if(!multi){
       const {patternClass}=await import('./chartPatterns.js')
       multi=patternClass(raw,columns)
     }
     return features(notes,rate,columns,multi)
   }
   if(task==='kind'){
     const requested=modes||[data.mode]
     if(!four||requested.some(m=>!Object.hasOwn(rates,m))||chart?.count&&notes.length!==chart.count)throw Object.assign(Error('谱面版本已变化'),{code:'INVALID_CHART'})
     const result={}
     try{
       for(const mode of requested)result[mode]=kindFields(await profile(rates[mode],data.msdByMode?.[mode]??data.msd))
     }catch(e){throw Object.assign(e,{code:'INVALID_CHART'})}
     return postMessage({id,value:modes?result:result[data.mode]})
   }
   if(task==='score'){
     const {row,rate}=data
     const holds=notes.filter(v=>v[2]>v[0]).length
     if(judgementCount({count:notes.length,holds},row.flags)!==row.hits.reduce((s,v)=>s+v,0))throw Error('谱面版本已变化')
     const ratio=holds/notes.length
     const value={}
     if(row.focus){
       try{
         const {describeWindow}=await import('./bottleneck.js')
         const {segmentFeatures}=await import('./segmentSkills.js')
         value.focus=describeWindow(row.focus,notes,rate,columns,data.split,segmentFeatures(raw))
       }catch{/* A missing optional analysis must not discard the chart result. */}
     }
     const needGrade=!row.mark||!row.whole
     if(needGrade||four&&row.kindVersion!==kindVersion){
       try{
         const g=needGrade?await grade(raw,rate,columns,parser):null
         const tags=await profile(rate,g?.msd)
         if(g)Object.assign(value,{rawDan:g.rawDan,grade:g.grade??minor(g.mark,g.rank),mark:g.mark,
            lnGrade:g.lnGrade??minor(g.lnMark,g.lnRank),lnMark:g.lnMark})
         const ln=row.tag==='LN'||!row.tag&&ratio*100>=data.split
         const rc=four||!row.tag||row.tag==='Stamina'?tags.style:row.tag
         value.tag=ln?'LN':rc
         value.quota=value.tag
         value.sustain=!ln&&tags.sustain
         if(four)value.kind=kindFields(tags)
       }catch{}
     }
     value.dan=danCredit({...row,...value,columns})
     if(!SUPPORTED_KEYS.has(columns))return postMessage({id,value:{...value,ett:null}})
     const goal=wifeGoal(row.hits,od,rate,ratio,row.flags,columns)
     try{
       value.ett=await etternaScore(goal,async scoreGoal=>{
          if(columns===4)return (await msdAt(raw,rate,scoreGoal)).Overall
          const result=await analyzeEtternaFromText(raw,{musicRate:rate,scoreGoal,keyOverride:columns,etternaVersion:'0.72.3'})
          return result?.values?.Overall
       })
     }catch{value.ett=null}
     return postMessage({id,value})
   }
   const skip=(reason,error)=>{
     const value=modes.map(mode=>({mode,skip:reason,error}))
     value.skip=reason
     postMessage({id,value})
   }
   if(chart?.count&&notes.length!==chart.count)return skip('stale','文件与曲库版本不一致')
   const first=notes[0][0],last=notes.at(-1)[0]
   if(last<=first||!notes.some(n=>n[0]>first&&n[0]<last))return skip('short','有效打击时刻不足三个')
   const share=data.measureScroll?scrollShare(raw,notes):null
   const value=[]
   const order=modes.includes('NM')?['NM',...modes.filter(m=>m!=='NM')]:modes
   for(const mode of order){
     try{
       const rate=rates[mode],saved=data.preserve?.[mode]
       if(!rate)throw Error('无效倍速')
       let row=saved
       if(task==='skills'){
         if(!four)throw Error('请选择 4K 谱面')
         row=withSkills(saved||{mode,md:chart.md,columns},await profile(rate))
       }else if(!saved||!data.onlyExtras&&(!currentGrade(saved)||data.force)){
         const {msd,...v}=await grade(raw,rate,columns,parser)
         const needTags=!saved||data.force||four&&(saved.kindVersion!==kindVersion||includeSkills&&!hasSkills(saved))
         row={...saved,...v,mode,md:chart.md,gradeVersion}
         if(needTags){
           try{
             const tags=await profile(rate,msd)
             if(tags.msd&&!tags.msdEngine)delete row.msdEngine
             Object.assign(row,tags)
           }catch(e){
             if(!four)throw e
             Object.assign(row,features(notes,rate,4),{detailError:String(e.message||e).slice(0,140)})
           }
         }
         if(columns===4){delete row.grade;delete row.lnGrade}
       }else if(includeSkills&&four&&(data.force||!hasSkills(saved))){
         row=withSkills(saved,await profile(rate))
       }else if(four&&saved.kindVersion!==kindVersion){
         row={...saved,...kindFields(await profile(rate,hasSkills(saved)?saved.msd:null))}
       }
       if(details&&(data.force||!indexed(row)||needsPatternUpdate(row))){
         try{
           detailReader??=(await import('./patternAnalysis.js')).patternReader(raw,notes,columns)
           row={...row,...detailReader(rate)}
         }catch(e){
           row={...row,detailError:String(e.message||e).slice(0,140)}
         }
       }
       if(share!=null)row={...row,svShare:share}
       value.push(row)
       if(value.length<modes.length)postMessage({id,progress:{grade:value.at(-1)}})
     }catch(e){value.push({mode,error:String(e.message||e).slice(0,140)})}
   }
   postMessage({id,value:order===modes?value:modes.map(m=>value.find(v=>v.mode===m))})
 }catch(e){postMessage({id,error:String(e.message||e).slice(0,160),code:e.name==='NotFoundError'?'NO_CHART':e.code})}
}
