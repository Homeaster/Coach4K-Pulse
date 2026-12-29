import {wifeGoal,etternaScore,danCredit} from './scores.js?v=240'
import {analyzeEtternaFromText} from './dan/js/lib/ett/index.js'
import {APP} from './dan/js/app/config.js'
import {parseRc,tierMark,parseLn,resolveLnLabel,splitCombined} from './dan/js/app/dan.js'
import {runAnalysisPipeline} from './dan/js/lib/pipeline/runAnalysisPipeline.js'
import {classifyCompanellaDifficulty} from './dan/js/lib/estimator/companellaEstimator.js'
import {applyCompanellaToMixedResult} from './dan/js/lib/estimator/mixedEstimator.js'

import {calculateLN} from './dan/js/lib/rework/sunnyWindowAlgorithm.js'
import {OsuFileParser} from './dan/js/lib/parser/osuFileParser.js'
async function grade(raw,rate) {
  const options={speedRate:rate,odFlag:null,cvtFlag:null,withGraph:false,withPattern:false,
    withEtterna:true,withInterlude:true,withPpMetrics:false,enableAnalyzeLN:true,
    enableAlwaysShowLNDifficulty:true,forceSunnyReferenceHo:true,forceSunnyWindow:true,
    display6kLevel:true,extendedEstimationRange:APP.extendedRange,etternaVersion:APP.etternaVersion,
    companellaEtternaVersion:APP.companellaEtternaVersion}
  const parsed=new OsuFileParser(raw)
  parsed.process()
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
  return {rank:d.rank,mark,label,second,lnRank,lnMark,whole:true,rawDan}
}

import {parseNotes,features,database,readChart} from './chart.js?v=240'
import {rates,minor,judgementCount} from './plan.js?v=240'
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
   let notes,od
   try{
     ;({notes,od}=parseNotes(raw))
   }catch(e){throw Object.assign(e,{code:'INVALID_CHART'})}
   if(task==='score'){
     const {row,rate}=data
     const holds=notes.filter(v=>v[2]>v[0]).length
     if(judgementCount({count:notes.length,holds},row.flags)!==row.hits.reduce((s,v)=>s+v,0))throw Error('谱面版本已变化')
     const ratio=holds/notes.length
     const goal=wifeGoal(row.hits,od,rate,ratio,row.flags)
     const value={}
     if(!row.mark||!row.whole){
       try{
         const g=await grade(raw,rate),tags=features(notes,rate)
         Object.assign(value,{rawDan:g.rawDan,grade:minor(g.mark,g.rank),mark:g.mark,
            lnGrade:minor(g.lnMark,g.lnRank),lnMark:g.lnMark,tag:row.tag||(ratio*100>=data.split?'LN':tags.sustain?'Stamina':tags.style)})
       }catch{}
     }
     value.dan=danCredit({...row,...value})
     try{
       value.ett=await etternaScore(goal,async scoreGoal=>{
          const result=await analyzeEtternaFromText(raw,{musicRate:rate,scoreGoal,keyOverride:4,etternaVersion:'0.72.3'})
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
   const value=[]
   for(const mode of modes){
     try{
       const rate=rates[mode],v=await grade(raw,rate)
       value.push({...v,...features(notes,rate),mode,md:chart.md})
       if(value.length<modes.length)postMessage({id,progress:{grade:value.at(-1)}})
     }catch(e){value.push({mode,error:String(e.message||e).slice(0,140)})}
   }
   postMessage({id,value})
 }catch(e){postMessage({id,error:String(e.message||e).slice(0,160),code:e.name==='NotFoundError'?'NO_CHART':e.code})}
}
