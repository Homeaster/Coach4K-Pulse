import {DAN_INDEX} from './dan/js/lib/estimator/intervals/index.js'
import {validColumns} from './keymode.js'

const suffixes={low:'--','mid/low':'-',mid:'','mid/high':'+',high:'++'}
const memo=new Map()
const compact=label=>label.replace(/^Regular /,'R').replace(/^R(?=[A-Za-z])/,'')
 .replace(/\s+(low|mid\/low|mid|mid\/high|high)$/i,(_,s)=>suffixes[s.toLowerCase()])

// IDs 1–20 are reserved for relative LN group adjustments. Keep the 4K scale in plan.js.
export function scaleFor(columns,ln=false){
 if(!validColumns(columns)||columns===4)throw Error('请选择对应键数的难度表。')
 const cacheKey=columns*2+Number(ln)
 if(memo.has(cacheKey))return memo.get(cacheKey)
 const table=DAN_INDEX[columns]?.[ln?'LN':'RC']?.default
 const labels=table?['< '+compact(table[0][2]).replace(/--$/,''),...table.map(row=>compact(row[2]))]:
   Array.from({length:101},(_,i)=>(ln?'LN ':'')+'★ '+(i/5).toFixed(1))
 const steps=labels.map((_,i)=>25+i)
 const scale={steps,stars:!table,label:n=>labels[n-25]||'',
   rate(star){
    if(!Number.isFinite(star)||star<0)throw Error('无法计算 '+columns+'K 星级。')
    if(!table)return {grade:25+Math.min(100,Math.round(star*5)),mark:(ln?'LN ':'')+'★ '+star.toFixed(2)}
    const pos=star<table[0][0]?0:table.findIndex(row=>star<=row[1])+1||table.length
    const mark=(star>table.at(-1)[1]?'> ':'')+labels[pos]
    return {grade:25+pos,mark}
   }}
 memo.set(cacheKey,scale)
 return scale
}
