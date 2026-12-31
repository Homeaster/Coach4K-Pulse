const scoreV2=1<<29
export const validJudgements=h=>Array.isArray(h)&&h.length===6&&h.every(n=>Number.isSafeInteger(n)&&n>=0&&n<=1e8)
const validValue=n=>Number.isFinite(n)&&n>=0&&n<=100
export function weightedAccuracy(points,n,max,v2){
 if(!n)return null
 const p=points+(v2?5*max:0)
 const cap=n*(v2?305:300)
 return p===cap?100:100*p/cap
}
export function acc(h,flags=0){
 if(!validJudgements(h))return null
 return weightedAccuracy(50*h[1]+100*h[2]+200*h[3]+300*(h[4]+h[5]),h.reduce((a,b)=>a+b,0),h[5],!!(flags&scoreV2))
}
export const rowFlags=r=>Number.isInteger(r?.flags)?r.flags:/\b(?:V2|ScoreV2)\b/i.test(r?.mode)?scoreV2:0
export function resultAcc(r){
 const h=r?.hits
 if(!validJudgements(h))return {acc:validValue(r?.acc)?r.acc:null}
 const n=h.reduce((a,b)=>a+b,0)
 return {acc:acc(h,rowFlags(r)),n,max:h[5],miss:h[0]}
}
export function measuredKeys(lanes,k){
 if(!Array.isArray(lanes)||lanes.length!==k||!lanes.every(x=>Number.isSafeInteger(x?.keys)&&x.keys>=0&&x.keys<1e7))return null
 return lanes.reduce((sum,l)=>sum+l.keys,0)
}
export function validLanes(row,score=resultAcc(row)){
 const lanes=row.byLane
 if(!score.n||!Array.isArray(lanes)||lanes.length!==(row.columns??4)||!lanes.every(l=>Number.isSafeInteger(l?.n)&&l.n>=0))return false
 const active=lanes.filter(l=>l?.n>0)
 return active.reduce((s,l)=>s+l.n,0)===score.n&&active.every(l=>validValue(l.acc))&&
   active.reduce((s,l)=>s+(l.miss||0),0)===score.miss&&active.reduce((s,l)=>s+(l.max||0),0)===score.max&&
   Math.abs(active.reduce((s,l)=>s+l.n*l.acc,0)/score.n-score.acc)<.00001
}
// Preserve one complete assignment. Merging grades lane by lane can count a judgement twice.
export function withLaneScores(rows,scores){
 return scores.map(({n,max,miss,acc},i)=>({...scores[i],...rows?.[i],n,max,miss,acc}))
}
export function normalizeScore(row){
 const keys=measuredKeys(row.byLane,row.columns??4)
 if(keys!=null)row.keys=keys
 const score=resultAcc(row)
 row.acc=score.acc
 if(score.n){
   row.misspct=100*score.miss/score.n
   if(!Number.isInteger(row.flags)&&rowFlags(row))row.flags=rowFlags(row)
 }
 if(row.byLane&&Array.isArray(row.byLane)&&score.n){
   if(validLanes(row,score))delete row.laneRepair
   else if(row.byLane.some(v=>v?.n>0&&v.acc!=null)){
    row.priorLaneScores??=row.byLane.map(l=>l&&({acc:l.acc,max:l.max,miss:l.miss,n:l.n}))
    row.byLane=row.byLane.map(l=>l?{...l,acc:null,n:0,max:null,miss:null}:l)
    row.laneRepair=true
   }
 }
 return row
}
// An almost-perfect result must never trigger a perfect badge after rounding.
export function accText(n){
 if(!validValue(n))return '—'
 return n===100?'100%':Math.min(99.99,n).toFixed(2)+'%'
}
