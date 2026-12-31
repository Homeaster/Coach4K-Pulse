export const keyModes=Object.freeze(Array.from({length:10},(_,i)=>i+1))
export const validColumns=n=>Number.isInteger(n)&&n>=1&&n<=10
export const experimentalMode=k=>validColumns(k)&&k!==4
export const keyModeLabel=k=>k+'K'+(experimentalMode(k)?'　实验性':'')
const cpsDefaults=[20,20,20,20,19,18,16,14,12,10]
export const defaultCps=(columns=4)=>cpsDefaults[columns-1]??20
export const validCps=n=>Number.isFinite(n)&&n>=1&&n<=500&&Number.isInteger(n*10)
export const peakCps=(columns,custom)=>validCps(custom)?custom:defaultCps(columns)
export const totalFactor=columns=>Math.max(1,(validColumns(columns)?columns:4)*.75)
export const totalGlow=(columns,custom)=>Math.ceil(peakCps(columns,custom)*totalFactor(columns)-1e-9)
export function chartColumns(value){
 if(typeof value==='string'&&!/^\d+(?:\.0+)?$/.test(value.trim()))return null
 if(typeof value!=='number'&&typeof value!=='string')return null
 const n=Number(value)
 return n===0?10:validColumns(n)?n:null
}
export function perLane(columns,make){
 if(!validColumns(columns))throw Error('键数范围为 1K 至 10K。')
 return Array.from({length:columns},(_,i)=>make(i))
}
export const laneCode=number=>'K'+number
export const laneNames=columns=>perLane(columns,i=>laneCode(i+1))
export const laneBits=columns=>(1<<columns)-1
export const profileId=(owner,columns=4)=>columns===4?owner:owner+'@'+columns+'K'

export function laneOrderFor(columns,preferred){
 if(columns<=4)return 'line'
 if(preferred==='line'||preferred==='stagger')return preferred
 return columns<=7?'line':'stagger'
}
// Virtual half-cells preserve horizontal lane order across both rows.
export function laneCell(columns,order,i){
 const stagger=laneOrderFor(columns,order)==='stagger'
 return {span:stagger?2:1,tracks:columns+(stagger?1:0),row:stagger&&i%2===0?1:0,col:i}
}
const keypadPages=['lanes','accuracy','summary','fingerKps','fingerAcc','replay']
export function visibleLayouts(c,order=c.laneOrder){
 if(laneOrderFor(c.columns,order)===laneOrderFor(c.columns))return c.layouts||{}
 const pages={...c.layouts}
 for(const key of keypadPages){
   if(c.alternateLayouts?.[key])pages[key]=c.alternateLayouts[key]
   else delete pages[key]
 }
 return pages
}
export function layoutChanges(c,pages,order=c.laneOrder){
 const laneOrder=laneOrderFor(c.columns,order)
 const layouts=structuredClone(pages)
 if(laneOrder===laneOrderFor(c.columns))return {layouts,laneOrder}
 const alternateLayouts={}
 for(const key of keypadPages){
   if(layouts[key])alternateLayouts[key]=layouts[key]
   if(c.layouts?.[key])layouts[key]=c.layouts[key]
   else delete layouts[key]
 }
 return {layouts,alternateLayouts,laneOrder}
}
