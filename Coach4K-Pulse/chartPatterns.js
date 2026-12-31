import {parseManiaBeatmap,analyzeManiaPatterns} from './lib/mania-tracker.js'
import SPM from './lib/spm-tag.js'
import {analyzePatternFromText} from './dan/js/lib/patterns/service.js'

const spmKinds={
 jack:'Jack',anchor:'Jack',minijack:'Jack',chordjack:'Jack',vibro:'Jack',
 speed:'Speed',tech:'Tech',technical:'Tech',chordstream:'Stream',
 'dense chordstream':'Stream','fast chordstream':'Stream'
}
const trackerKinds={stream:'Speed',chordstream:'Stream',chordjack:'Jack',jack:'Jack',tech:'Tech',bracket:'Tech',delay:'Speed'}
const preludeKinds={Stream:'Speed',Chordstream:'Stream',Jacks:'Jack'}
export function patternClass(text,k){
 if(k===1)return {style:'Jack',skillSource:'1k'}
 if([4,6,7].includes(k)){
  try{
    const x=SPM.analyzeMap(text,{speedRate:1})
    const weights=x.coarse?.composition||x.overall?.composition||{}
    const labels=x.coarse?[x.coarse.dominant]:x.overall.tags
    const id=labels.find(t=>spmKinds[t])||Object.keys(weights)
     .filter(t=>spmKinds[t]&&weights[t]>0).sort((a,b)=>weights[b]-weights[a])[0]
    if(id)return {style:spmKinds[id],share:weights[id],skillSource:'spm',patternTags:labels}
  }catch{/* Missing timing data and short windows can leave SPM without a result. */}
 }
 try{
   const {report:r}=analyzePatternFromText(text)
   const top=r.Clusters.find(c=>preludeKinds[c.Pattern])
   if(top)return {style:top.Mixed?'Tech':preludeKinds[top.Pattern],skillSource:'prelude',cluster:r.Category}
 }catch{}
 if(k!==4){
   try{
     const {primary}=analyzeManiaPatterns(parseManiaBeatmap(text),{rate:1})
     if(trackerKinds[primary?.id])return {style:trackerKinds[primary.id],skillSource:'mt-pattern',patternTags:[primary.id]}
   }catch{}
 }
 return {style:null,skillSource:'unknown'}
}
