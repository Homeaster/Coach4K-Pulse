import {laneCode} from './keymode.js'
import {matchesRetest} from './plan.js?v=250'
import {paidKind} from './kind.js'
import {resultAcc} from './accuracy.js'
import {isWindow} from './bottleneck.js'
import {combineLanes} from './holdTiming.js'

const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null
const grade=r=>r.tag==='LN'?r.lnGrade:r.grade
const clock=x=>Math.floor(x/60000)+':'+String(Math.floor(x/1000)%60).padStart(2,'0')
function consistent(data,limit){
 if(data.length<2||data.some(v=>!Number.isFinite(v)||Math.abs(v)<limit||Math.sign(v)!==Math.sign(data[0])))return
 return Math.round(mean(data)*10)/10
}

export function adviceFor(s,next,c){
 if(!next||s.free||s.paused)return
 const k=c.columns??4
 const training=s.plays.filter(r=>!r.watching&&!r.free&&(r.columns??4)===k)
 const drill=s.coach?.drill
 const compact={id:next.id,played:s.plays.length}
 if(drill?.stage==='retest'&&matchesRetest(next,drill))
   return {...compact,type:'retest',start:drill.focus?.start,mode:drill.mode}
 if(drill?.stage==='similar'&&next.tag===drill.tag&&!s.queue?.length&&next.md!==drill.md)
   return {...compact,type:'similar',round:Math.min(2,drill.round+1),tag:drill.tag}
 const gradeOf=grade(next)
 const candidates=training.filter(r=>paidKind(r)===next.tag&&r.complete&&r.md&&((r.flags??0)&(1<<29))===((training.at(-1)?.flags??0)&(1<<29))&&
    gradeOf&&grade(r)&&Math.abs(grade(r)-gradeOf)<=3&&Number.isFinite(resultAcc(r).acc))
 const pairs=candidates.slice(-2)
 if(pairs.length<2||!pairs.some(r=>training.slice(-5).includes(r)))return
 if(next.tag==='LN'){
   const holds=pairs.map(r=>combineLanes(r.holdTiming||[]))
   if(holds.every(h=>h.tail.n>=20&&h.head.n>=20)){
     const bias=consistent(holds.map(h=>h.tail.mean-h.head.mean),11)
     if(bias)return {...compact,type:'release',bias}
   }
 }
 const offsets=[]
 for(let i=0;i<k;i++){
   const values=pairs.map(r=>{
     const other=(r.lanes||[]).filter((l,j)=>j!==i&&l?.n>=24&&Number.isFinite(l.mean))
     const lane=r.lanes?.[i]
     if(other.length<2||!(lane?.n>=24)||!Number.isFinite(lane.mean))return
     return lane.mean-mean(other.map(l=>l.mean))
   })
   const bias=consistent(values,8)
   if(bias)offsets.push({bias,lane:i+1})
 }
 if(offsets.length&&k>=3)return {...compact,type:'lane',...offsets.sort((a,b)=>Math.abs(b.bias)-Math.abs(a.bias))[0]}
 const bias=consistent(pairs.map(r=>r.n>=60?r.mean:null),8)
 if(bias)return {...compact,type:'offset',bias}
 if(pairs.every(r=>isWindow(r.focus)&&r.focus.miss>=2&&r.seconds>=60&&
      r.focus.start>=.67*r.seconds*1000*(r.rate||1)))return {...compact,type:'finish'}
 const missed=consistent(pairs.map(r=>r.misspct),c.miss)
 if(missed>0&&pairs.every(r=>r.misspct>c.miss))return {...compact,type:'steady',limit:c.miss}
 if(s.coach?.form==='ease')return {...compact,type:'ease'}
 if(s.intent?.type==='accuracy'||s.intent?.type==='push'){
   const v=mean(pairs.map(r=>resultAcc(r).acc))
   const aim=Math.min(100,Math.round(Math.max(v,Math.min(v+.5,c.highAcc))*100)/100)
   return {...compact,type:'accuracy',tag:next.tag,aim}
 }
}
export function adviceText(a,english=false,small=false){
 if(!a)return ''
 const tr=(x,y)=>english?y:x
 const early=a.bias<0
 const ms=Math.abs(a.bias)+' ms'
 const lane=laneCode(a.lane)
 const earlier=tr(early?'偏早':'偏晚',early?'early':'late')
 const tap=tr(early?'稍晚落键':'稍早落键',early?'tap later':'tap earlier')
 const release=tr(early?'稍晚松手':'稍早松手',early?'release later':'release earlier')
 switch(a.type){
  case 'practice':{
    const task={
     Jack:tr('稳住同列连击','Keep repeated taps even'),
     Stream:tr('保持换手节奏','Keep transitions even'),
     Speed:tr('加速段留意抢拍','Avoid rushing faster runs'),
     Tech:tr('留意节奏变化','Watch timing changes'),
     Stamina:tr('前半程留力','Save energy for the finish'),
     LN:tr('对准长条尾','Time your releases')
    }[a.tag]
    if(!task)return ''
    const note=a.reason==='gap'?tr('相对弱项','Relative gap'):tr('近期回落','Recent dip')
    return a.tag+'　'+(small?'':note+'　')+task
  }
  case 'retest':return tr('原谱复测','Retest')+(Number.isFinite(a.start)?'　'+clock(a.start):'')+(a.mode&&a.mode!=='NM'?'　'+a.mode:'')
  case 'similar':return tr('专项 ','Drill ')+a.tag+'　'+a.round+'/2'
  case 'release':return small?tr('长条尾','LN ends')+'　'+release:tr('近两首松手比按下'+earlier+' '+ms+'，长条尾'+release,'Releases were '+ms+' '+earlier+' relative to presses in the last two charts. Try to '+release+'.')
  case 'lane':return small?lane+'　'+tap:tr('近两首 '+lane+' 比其他轨'+earlier+' '+ms+'，这轨'+tap,lane+' was '+ms+' '+earlier+' vs. other lanes in the last two charts. Try to '+tap+'.')
  case 'offset':return small?tap:tr('近两首整体'+earlier+' '+ms+'，这首'+tap,'Last two charts averaged '+ms+' '+earlier+'. Try to '+tap+'.')
  case 'finish':return small?tr('稳住最后三分之一','Steady finish'):tr('近两首的失误集中在后段，前半程留力','Both difficult passages came late. Save energy for the finish.')
  case 'steady':return tr('先把失误率降到 ','Aim for a miss rate of ')+a.limit+'%'
  case 'ease':return tr('放慢节奏，先稳住准度','Focus on precision')
  case 'accuracy':return a.tag+'　'+tr('目标 ','Aim for ')+a.aim.toFixed(2)+'%'
  default:return ''
 }
}
