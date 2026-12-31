export const skillVersion='mt-3be1060-0.72.3-r4'
// Whole-chart grades before the first version stamp use these same rules.
export const gradeVersion=1
export const currentGrade=row=>!!row?.whole&&!!row.mark&&(row.gradeVersion??1)===gradeVersion
export const kindVersion=skillVersion+'-whole3'
export function kindFields({style,secondary,sustain,kindVersion}){
 return {style,secondary,sustain,kindVersion}
}
export function sustainedLoad(seconds,peak,run,median,staminaGroup){
 return seconds>=140&&peak>=14&&(run>=49||(seconds>=180||staminaGroup)&&median>.70*peak)
}
const chordGroups=new Set(['Chordstream','Jumpstream','Handstream','Split Trill','Jumptrill','Jumpstream/Handstream'])
const streamGroups=new Set(['Stream','Rolls','Trills','Minitrills'])
export function checkChordstream(style,category){
 return (style==='Tech'||style==='Speed')&&(!category||chordGroups.has(category))
}
export function checkBurst(style,category){
 return (style==='Tech'||style==='Speed')&&(!category||streamGroups.has(category))
}
// With rounded duration/peak and no saved median, reuse a decision only
// when both ends of the possible workload range give the same answer.
export function cachedKind(v){
 // The last revision only changed Tech/Speed for uniform Jumptrills.
 if(v?.kindVersion===skillVersion+'-whole2'&&['Jack','Stream','Speed','Tech'].includes(v.style)&&
     typeof v.sustain==='boolean'&&(!['Speed','Tech'].includes(v.style)||v.cluster&&v.cluster!=='Jumptrill'))
   return {...kindFields(v),kindVersion}
 if(!hasSkills(v)||!supportsSkills(v)||!Array.isArray(v.buckets)||!v.style||
    checkChordstream(v.style,v.cluster)||checkBurst(v.style,v.cluster)||typeof v.sustain!=='boolean')return null
 const kind={...kindFields(v),kindVersion}
 if(v.sustain)return kind
 if(![v.sec,v.peak,v.run].every(Number.isFinite))return null
 const tile=v.buckets[0]==='stamina'
 const low=sustainedLoad(v.sec-.5,v.peak-.05,v.run,0,tile)
 const high=sustainedLoad(v.sec+.5,v.peak+.05,v.run,Infinity,tile)
 return low===high?{...kind,sustain:low}:null
}
export const axes=['Stream','Jumpstream','Handstream','JackSpeed','Chordjack','Technical']
export const dimensions=[...axes,'Stamina','Overall']
export const family={Stream:'stream',Jumpstream:'jumpstream',Handstream:'handstream',Stamina:'stamina',JackSpeed:'jack',Chordjack:'chordjack',Technical:'tech'}
const families=Object.values(family)
export const hasValues=v=>dimensions.every(k=>Number.isFinite(v?.[k])&&v[k]>=0)&&v.Overall>0&&axes.some(k=>v[k]>0)
export const hasSkills=v=>v?.skillVersion===skillVersion&&hasValues(v?.msd)&&v?.skillSource==='tracker'&&
 families.includes(v.primaryPattern)&&v.strengths?.[v.primaryPattern]===1&&
 families.every(k=>Number.isFinite(v.strengths[k])&&v.strengths[k]>=0&&v.strengths[k]<=1)
export const supportsSkills=v=>(v?.columns??4)===4
export const skillFields=['style','sustain','kindVersion','skillVersion','skillSource','msd','msdEngine','buckets','secondary','cluster','patternTags','primaryPattern','strengths','share']
export function withSkills(rank,data){
 const out={...rank}
 for(const key of skillFields){
   if(Object.hasOwn(data,key))out[key]=data[key]
   else delete out[key]
 }
 return out
}
