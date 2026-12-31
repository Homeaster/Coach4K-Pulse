import {
 parseManiaBeatmap,analyzeManiaPatterns,analyzeEffectiveLn,chordJackRows,
 classifyFourKeyJackDemand,motionFeatures,chartSkillInfo4K,
 danSkillsetBucketsForValues,dominantSkillset,BASE_MSD_SKILLSETS,pickSkillsets
} from './lib/mania-tracker.js'
import {parseOsuManiaFromText} from './dan/js/lib/parser/patternOsuParser.js'
import {fromChart} from './dan/js/lib/patterns/summary.js'
import {find} from './dan/js/lib/patterns/findPatterns.js'
import {PATTERNS_CONFIG} from './dan/js/lib/patterns/config.js'
import {NoteType} from './dan/js/lib/patterns/chart.js'
import {analyzeEtternaFromText} from './dan/js/lib/ett/index.js'
import {checkBurst,checkChordstream,family,hasValues,kindVersion,skillVersion} from './skillData.js'
import {features,parseNotes} from './chart.js?v=250'
import SPM from './lib/spm-tag.js'

const rc={jack:'Jack',speed:'Speed',tech:'Tech',stamina:'Stream'}
export const compatibilityMsd='0.68.0-Unofficial'
const alternate=new WeakSet()
export async function msdAt(raw,rate,scoreGoal){
 const options={musicRate:rate,keyOverride:4,scoreGoal}
 const {values}=await analyzeEtternaFromText(raw,{...options,etternaVersion:'0.72.3'})
 if(hasValues(values))return values
 // Dense rows can cause a successful WASM call with eight zeroes.
 const result=await analyzeEtternaFromText(raw,{...options,etternaVersion:compatibilityMsd})
 if(!hasValues(result.values))throw Error('MinaCalc 未返回完整分项')
 alternate.add(result.values)
 return result.values
}

function prelude(raw){
 try{
   const chart=parseOsuManiaFromText(raw)
   return {chart,report:fromChart(chart)}
 }catch{return {}}
}

export function tracker4(raw,values,coreOnly=false,{report}=prelude(raw)){
 if(!hasValues(values))throw Error('缺少原速分项')
 const map=parseManiaBeatmap(raw)
 if(map.keyCount!==4||!map.notes.length)throw Error('请选择原生 4K 谱面')
 const rate=1,a=analyzeManiaPatterns(map,{rate})
 const lnRatio=a.metrics.holdRatio
 const lnEffectiveRatio=lnRatio?analyzeEffectiveLn(map.notes,{rate,od:map.od,keyCount:4}).effectiveLnRatio:0
 // Keep Importance and format() from the original Prelude cluster objects.
 const clusters=(report?.Clusters??[]).map(c=>({pattern:c.Pattern,bpm:c.BPM,importance:c.Importance,label:c.format(1)}))
 const jackDemand=classifyFourKeyJackDemand({keyCount:4,metrics:a.metrics,patterns:a.patterns,clusters,chordJack:chordJackRows(map.notes)})
 const motion=motionFeatures(map.notes,4)
 const seconds=Math.round(a.metrics.durationMs/1000)
 const info=chartSkillInfo4K({patterns:a.patterns,clusters,clusterCategory:report?.Category,lnRatio,lnEffectiveRatio,jackDemand,motion},values,seconds)
 const buckets=danSkillsetBucketsForValues(4,'rc',values,seconds,rate,info)
 // Stamina is an attribute in Coach. Resolve that group again on Tracker's
 // six base skills so enduring tech/speed maps keep their training type.
 let training=buckets
 if(buckets[0]==='stamina'){
   const base=pickSkillsets(values,BASE_MSD_SKILLSETS)
   training=danSkillsetBucketsForValues(4,'rc',base,seconds,rate,info)
 }
 if(!rc[training[0]])throw Error('未识别到 4K 主键型')
 const group={kindVersion,skillVersion,skillSource:'tracker',style:rc[training[0]],secondary:rc[training[1]]||'',buckets}
 // A difficulty bucket can follow the peak. Preserve it as the secondary
 // when both full-chart pattern models instead identify a chordstream.
 const top=report?.Clusters?.[0]
 if(checkChordstream(group.style,report?.Category)&&!info.jackDemand&&!info.techCategory&&
    top?.Pattern==='Chordstream'&&!top.Mixed){
   try{
     const uniform=report.ModeTag==='RC'&&report.Category==='Jumptrill'&&report.Clusters.length===1
     if(uniform||SPM.analyzeMap(raw,{speedRate:1}).coarse?.dominant==='chordstream'){
       group.secondary=group.style
       group.style='Stream'
     }
   }catch{/* Keep the Tracker group when the second model cannot read the chart. */}
 }
 if(coreOnly)return group
 // SearchCard receives relative MSD strengths. Its inputs differ from the
 // raw pattern scores used by chartSkillInfo4K above.
 const dominant=dominantSkillset(values)
 const primaryPattern=family[dominant]
 const strengths=Object.fromEntries(Object.entries(family).map(([skill,id])=>[id,values[skill]/values[dominant]]))
 return {
   primaryPattern,strengths,
   ...group,
   cluster:report?.Category,patternTags:info.patterns
 }
}

// Prelude's overlapping matches measure importance. A passage only counts
// once for elapsed time. Review outliers against the chart's own tempo.
function withoutSpeedBurst(raw,{chart,report}){
 const top=report?.Clusters[0]
 if(top?.Pattern!=='Stream'||top.Mixed||report.ModeTag!=='RC')return
 const gaps=[]
 let previous=chart.FirstNote
 for(const row of chart.Notes){
   const start=gaps.length
   for(const n of row.Data)if(n===NoteType.NORMAL||n===NoteType.HOLDHEAD)gaps.push(4*(row.Time-previous))
   if(start!==gaps.length)previous=row.Time
 }
 const median=a=>a.sort((x,y)=>x-y)[a.length>>1]
 const typical=median(gaps),mad=median(gaps.map(x=>Math.abs(x-typical)))
 // Three robust standard deviations, with Prelude's tempo resolution as the floor.
 const limit=typical-Math.max(PATTERNS_CONFIG.BPM_CLUSTER_THRESHOLD,3*1.4826*mad)
 if(60000/top.BPM>=limit)return
 const spans=[]
 let covered=0,end=0
 for(const p of find(chart)){
   if(p.Pattern!=='Stream'||p.Mixed)continue
   covered+=Math.max(0,p.End-Math.max(p.Start,end))
   end=Math.max(end,p.End)
   if(covered*2>=report.Duration)return
   if(p.MsPerBeat>=limit)continue
   const last=spans.at(-1)
   if(last&&p.Start<=last.end)last.end=Math.max(last.end,p.End)
   else spans.push({start:p.Start,end:p.End})
 }
 if(!spans.length)return
 const times=new Set()
 let i=0
 for(const row of chart.Notes){
   const t=row.Time-chart.FirstNote
   while(i<spans.length&&t>spans[i].end)i++
   if(i===spans.length)break
   if(t>=spans[i].start)times.add(row.Time)
 }
 const header=/^\[HitObjects\][ \t]*\r?$/mi.exec(raw)
 if(!header)return
 const start=header.index+header[0].length
 let total=0,removed=0
 const body=raw.slice(start).split(/\r?\n/).filter(line=>{
   const m=/^\s*-?\d+,[^,]+,(-?\d+),/.exec(line)
   if(!m)return true
   total++
   if(!times.has(+m[1]))return true
   removed++
   return false
 })
 if(removed&&2*removed<total)return raw.slice(0,start)+body.join('\n')
}

async function trainingShape(raw,base,coreOnly){
 const analysis=prelude(raw)
 const group=tracker4(raw,base,coreOnly,analysis)
 if(!checkBurst(group.style,analysis.report?.Category))return group
 try{
   const body=withoutSpeedBurst(raw,analysis)
   if(body){
     const main=tracker4(body,await msdAt(body,1),true)
     if(main.style!=='Speed'){
       group.style=main.style
       group.secondary='Speed'
     }
   }
 }catch{/* An optional review cannot invalidate the full chart's result. */}
 return group
}

// One base classification for all speed mods. Store the actual MSD at each rate.
export function fourKeyProfile(raw,coreOnly=false,notes=parseNotes(raw).notes,original){
 let base=hasValues(original)?original:null,shape
 return async (rate,calculated)=>{
   const msd=hasValues(calculated)?calculated:rate===1&&base?base:await msdAt(raw,rate)
   base??=rate===1?msd:await msdAt(raw,1)
   shape??=trainingShape(raw,base,coreOnly)
   const data=features(notes,rate,4,{...await shape,sustain:dominantSkillset(msd)==='Stamina'})
   if(coreOnly)delete data.buckets
   else{
     data.msd=msd
     if(alternate.has(msd))data.msdEngine=compatibilityMsd
   }
   return data
 }
}
