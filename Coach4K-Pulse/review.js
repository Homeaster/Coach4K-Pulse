import {danCredit} from './scores.js?v=250'

const total=(rows,f)=>rows.reduce((n,r)=>n+f(r),0)
const mean=xs=>xs.length?total(xs,x=>x)/xs.length:null
export const points=r=>Number.isFinite(r.dan)?r.dan:danCredit(r)
export function overview(rows){
 const finished=rows.filter(r=>r.complete!==false)
 const bias=finished.filter(r=>Number.isFinite(r.mean)&&r.n>0)
 const valid=finished.filter(r=>r.hits?.length===6&&r.hits.every(n=>Number.isSafeInteger(n)&&n>=0))
 const n=r=>total(r.hits,x=>x)
 const rated=valid.filter(r=>Number.isFinite(r.acc))
 const count=total(valid,n),judged=total(rated,n),samples=total(bias,r=>r.n)
 const dan=finished.map(points).filter(Number.isFinite),ett=finished.map(r=>r.ett).filter(Number.isFinite)
 return {n:rows.length,complete:finished.length,keys:total(rows,r=>Number.isFinite(r.keys)?r.keys:0),
    acc:judged?total(rated,r=>n(r)*r.acc)/judged:null,gold:count?100*total(valid,r=>r.hits[5])/count:null,
    bias:samples?total(bias,r=>r.mean*r.n)/samples:null,dan:mean(dan),ett:mean(ett)}
}
export const metricsList={acc:'ACC',gold:'彩率',bias:'偏移',keys:'键数',ett:'Etterna',dan:'段位分'}
export function model(series,date,key,metric){
 const list=series.map(d=>metric?{date:d.date,n:d.rows.length,[key]:metric(d.rows)}:{date:d.date,...overview(d.rows)})
 const row=list.find(d=>d.date===date)
 const before=list.filter(d=>d.date<date&&Number.isFinite(d[key])&&d.n).at(-1)
 const val=d=>d?.n&&Number.isFinite(d[key])?d[key]:null
 const now=val(row),last=val(before)
 const diff=last==null||now==null?null:now-last
 const better=diff==null?0:key==='bias'?Math.abs(last)-Math.abs(now):diff
 const ys=list.map(val).filter(Number.isFinite)
 const zero=['bias','keys'].includes(key)
 const hi=Math.max(...ys,zero||!ys.length?0:-Infinity),lo=Math.min(...ys,zero||!ys.length?0:Infinity)
 const y=v=>v==null?null:hi===lo?52:86-(v-lo)/(hi-lo)*66
 const data=list.map((d,i)=>({date:d.date,v:val(d),y:y(val(d)),x:(i+.5)*100/list.length}))
 return {data,base:before?.date,diff,better,zero:zero?y(0):null}
}

