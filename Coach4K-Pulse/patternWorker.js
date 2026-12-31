import {readChart,parseNotes} from './chart.js?v=250'
import {patternReader} from './patternAnalysis.js'
import {rates} from './plan.js?v=250'

self.onmessage=async({data:{chart,dir,modes}})=>{
 try{
   const raw=await readChart(chart,dir)
   const {notes,columns}=parseNotes(raw)
   if(columns!==(chart.columns??4)||chart.count&&chart.count!==notes.length)
     throw Object.assign(Error('请更新曲库。'),{code:'INVALID_CHART'})
   const analyze=patternReader(raw,notes,columns)
   const value=modes.map(mode=>({mode,...analyze(rates[mode])}))
   postMessage({value})
 }catch(e){
   postMessage({error:e.message||'读取谱面失败。',code:e.name==='NotFoundError'?'NO_CHART':e.code})
 }
}
