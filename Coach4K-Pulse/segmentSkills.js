import {features} from './chart.js?v=250'
import {patternClass} from './chartPatterns.js'

export function segmentFeatures(raw){
 const header=raw.slice(0,raw.indexOf('[HitObjects]')+12)+'\n'
 return (rows,rate,k)=>{
   const text=header+rows.map(([t,l,end])=>[Math.floor(512*(l+.5)/k),192,t,end?128:1,0,(end?end+':':'')+'0:0:0:0:'].join(',')).join('\n')+'\n'
   return features(rows,rate,k,patternClass(text,k))
 }
}
