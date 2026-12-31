import {validate} from './plan.js?v=250'
import {rcKinds} from './kind.js'
import {locale} from './i18n.js'

const select=(value,fields)=>Object.fromEntries(fields.filter(k=>Object.hasOwn(value,k)).map(k=>[k,structuredClone(value[k])]))
const fields='columns focus staminaShare lnShare lowAcc highAcc miss step auto cooldown lnMin lnSplit ln mods rcCap lnCap starMin starMax repeat countFree follow recordFailures practiceRate practicePitch'.split(' ')
const stageFields='id name on curve unit amount low high lnLow lnHigh short long keyGoal columns bias'.split(' ')
const msg=(cn,en)=>locale()==='en'?en:cn
const requireOk=v=>{if(!v)throw Error(msg('请使用 Coach 导出的训练计划。','Choose a training plan exported by Coach.'))}
const within=(n,high,low=0)=>Number.isFinite(n)&&n>=low&&n<=high
function parameters(c){
 requireOk(Array.isArray(c.stages)&&c.stages.length<=64&&Array.isArray(c.lnGroups)&&c.lnGroups.length<=64&&c.weights&&c.shifts&&c.patternRules)
 const v=select(c,fields)
 v.stages=c.stages.map(s=>select(s,stageFields))
 v.lnGroups=c.lnGroups.map(a=>select(a,['label','min','max','weight','difficulty']))
 v.weights=select(c.weights,rcKinds)
 v.shifts=select(c.shifts,[...rcKinds,'LN'])
 v.patternRules=select(c.patternRules,['include','exclude','prefer','min','preferMin','excludeMin','priority'])
 return v
}
export function exportRoutine(c){
 const copy=structuredClone(c)
 validate(copy)
 return JSON.stringify({format:'coach-training',version:1,plan:parameters(copy)},null,2)
}
export function readRoutine(text,c){
 requireOk(typeof text==='string'&&text.length<=131072)
 let data
 try{data=JSON.parse(text)}catch{requireOk(false)}
 requireOk(data?.format==='coach-training'&&data.version===1&&data.plan)
 if(data.plan.columns!==c.columns)throw Error(msg('请先切换到对应键数。','Switch to the matching key count first.'))
 let p
 try{p=parameters(data.plan)}catch{requireOk(false)}
 requireOk(fields.every(k=>typeof p[k]===typeof c[k]))
 requireOk(Array.isArray(p.mods)&&p.mods.length<=3&&p.mods.every(x=>['NM','HT','DT'].includes(x)))
 requireOk(['lowAcc','highAcc','miss','lnMin','lnSplit','ln'].every(k=>within(p[k],100)))
 requireOk(['starMin','starMax'].every(k=>within(p[k],100)))
 requireOk(Number.isInteger(p.step)&&within(p.step,20)&&Number.isInteger(p.cooldown)&&within(p.cooldown,3650))
 requireOk(rcKinds.every(k=>within(p.weights[k],1000)))
 requireOk(Object.values(p.shifts).every(v=>Number.isInteger(v)&&Math.abs(v)<=20))
 requireOk(p.stages.every(a=>Number.isSafeInteger(a.id)&&a.id>=0&&a.columns===c.columns&&typeof a.name==='string'&&a.name.length<=60&&
    ['warm','steady','rise','fall'].includes(a.curve)&&(!Object.hasOwn(a,'bias')||within(a.bias,20,-20))))
 requireOk(new Set(p.stages.map(s=>s.id)).size===p.stages.length)
 const result={...structuredClone(c),...p}
 validate(result)
 return result
}