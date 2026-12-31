import {hasKind,paidKind} from './kind.js'
import {chartKey,validAcc,rankPoint,group,comparable,rankLabel,peakTier,tierBests,tierTracks} from './insights.js'
import {availableScores,scoreTracks,trackDefault,recordsBySkill,scoreNames} from './progressScores.js'
import {overview} from './review.js?v=250'

export function trainingVolume(rows){
 const assigned=new Map()
 for(const r of rows){
    const tag=paidKind(r)
    if(!tag||!Number.isFinite(r.keys)||r.keys<=0)continue
    assigned.set(tag,(assigned.get(tag)||0)+r.keys)
 }
 return assigned
}
export function report(now,prior,older){
 const full=now.filter(validAcc)
 const best=new Map()
 for(const x of older)if(validAcc(x))best.set(chartKey(x),Math.max(best.get(chartKey(x))??0,x.acc))
 const improvements=[]
 let fresh=0
 for(const [key,attempts] of group(full,chartKey)){
   const row=attempts.reduce((a,b)=>b.acc>a.acc?b:a)
   if(!best.has(key)){fresh++;continue}
   const old=best.get(key)
   if(row.acc-old>=.005)improvements.push({r:row,old,change:row.acc-old})
 }
 improvements.sort((a,b)=>b.change-a.change)
 const hits=full.filter(r=>r.hits?.length===6&&r.hits.every(x=>Number.isFinite(x)&&x>=0))
 const miss=hits.reduce((n,r)=>n+r.hits[0],0),judged=hits.reduce((n,r)=>n+r.hits.reduce((a,b)=>a+b,0),0)
 const stable=full.filter(r=>Number.isFinite(r.sd)&&r.n>1)
 const n=stable.reduce((n,r)=>n+r.n,0)
 const sd=n?Math.sqrt(stable.reduce((v,r)=>v+r.sd*r.sd*r.n,0)/n):null
 return {daily:[...group(now,r=>r.date)].map(([date,rows])=>({date,...overview(rows)})),
    full:full.length,summary:overview(now),matched:comparable(now,prior),
    minutes:Math.round(now.reduce((n,r)=>n+(r.seconds>0?r.seconds:0),0)/60),
    missRate:judged?miss*10000/judged:null,sd,improvements,fresh}
}
export function ceiling(rows,goal){
 return peakTier(rows,goal)?.value??null
}
const baseMeasures={acc:'ACC',gold:'彩率',keys:'按键数',bias:'偏移',complete:'完整局'}
export function reportView(ctx,prefs){
 const {root,now,prior,all,date,start,stats,cols,tile,deltaInk,num,sign,pct,fmt,text,empty,lineChart,draw}=ctx
 const r=report(now,prior,all.filter(x=>x.date<start))
 const scores=scoreTracks(now,cols,prior),goal=prefs.goal
 const tracks=scores.length?scores:tierTracks(now,cols,goal)
 const measures={...Object.fromEntries(tracks.map(t=>[t.key,t.title])),...baseMeasures}
 const key=Object.hasOwn(measures,prefs.metric)?prefs.metric:trackDefault(tracks)?.key||'acc'
 const track=tracks.find(t=>t.key===key)
 const print=track?.format|| (track?v=>fmt(v):key==='bias'?v=>sign(v,2,' ms'):['keys','complete'].includes(key)?num:pct)
 const daily=track?[...group(now,r=>r.date)].map(([date,rows])=>({date,v:track.day(rows)})):r.daily.map(x=>({...x,v:x[key]}))
 const hi=stats.filter(s=>s.complete&&s.tag!=='Stamina').sort((a,b)=>b.summary.keys-a.summary.keys)
 const total=r.summary.keys,assigned=trainingVolume(now)
 const older=all.filter(x=>x.date<start)
 const modes=availableScores(cols).filter(k=>scores.some(t=>t.score===k))
 const options=[...modes,...(now.some(r=>validAcc(r)&&rankPoint(r)!=null)?['tier']:[]),'acc']
 const active=options.includes(prefs.breakthrough)?prefs.breakthrough:trackDefault(tracks)?.score||options[0]
 const scoreTiles=scores.map(({pair:p,title})=>tile(title,fmt(p.now),p.change!=null?'相较上期 '+sign(p.change):'最高 '+fmt(p.peak.value),p.change)).join('')
 const pb=active==='acc'?r.improvements.map(p=>({...p,value:p.r.acc,diff:p.change})):active==='tier'?tierBests(now,older,goal):recordsBySkill(now,older,active)
 const bestTitle={dan:'段位分新高',ett:'Etterna 新高',tier:'达标档位新高',acc:'同谱 ACC 新高'}[active]
 const bestTile=tile(bestTitle,pb.length+(active==='acc'?' 首':' 个键型'),'新谱 '+r.fresh+' 首')
 const rate=(v,row)=>active==='tier'?text(rankLabel(cols,row.tag,v)):active==='acc'?pct(v):fmt(v)
 root.innerHTML=`<div class="jTitle"><h2>训练报告</h2><div class="actions"><small>${cols}K　${start} 至 ${date}</small></div></div>
 ${now.length?`<div class="jGrid">${tile('训练日',r.daily.length,r.minutes+' 分钟')}${tile('按键数',num(r.summary.keys),r.summary.complete+' 局完成')}${tile('加权 ACC',pct(r.summary.acc),'彩率 '+pct(r.summary.gold))}${tile('同档 ACC',sign(r.matched.change),r.matched.groups+' 组对照（百分点）')}${tile('每万判定 Miss',fmt(r.missRate,1),'局内标准差 '+fmt(r.sd,1,' ms'))}${bestTile}</div>
 ${scoreTiles?`<div class="jTitle"><h3>跨谱表现</h3><small>每张谱取最高分，前 5 张取中位数</small></div><div class="jGrid">${scoreTiles}</div><details class="jInfo"><summary>对照范围</summary>分别比较 RC 和 LN。两期各有至少 3 张时，取相同数量的最高分。换歌后依旧可比较。</details>`:''}
 <div class="jTitle"><h3>每日趋势</h3><div class="actions">${Object.entries(measures).map(([k,v])=>`<button class="small" data-rep="${k}" aria-pressed="${key===k}">${v}</button>`).join('')}</div></div>
 ${lineChart(daily,x=>x.date+'　'+measures[key],print,measures[key])}
 <div class="jTitle"><h3>键型突破</h3><label class="jInline">目标 ACC<select id="reportGoal">${[90,95,96,97,98,99,99.5].map(v=>`<option value="${v}" ${v===goal?'selected':''}>${v}%</option>`).join('')}</select></label></div>
 ${hi.length?`<div class="tablewrap"><table><thead><tr><th>键型</th><th>键数占比</th>${modes.map(k=>`<th>${scoreNames[k]} Δ</th>`).join('')}<th>达标局数</th><th>达标最高档</th><th>上期最高档</th><th>同档 ACC 变化</th></tr></thead><tbody>${hi.map(s=>{
    const top=ceiling(s.rows,goal),before=ceiling(prior.filter(x=>hasKind(x,s.tag)),goal),share=total?(assigned.get(s.tag)||0)*100/total:0
    return `<tr><td>${s.tag}</td><td><span class="jBar"><i style="width:${share}%"></i></span> ${fmt(share,1,'%')}</td>${modes.map(k=>`<td class="${deltaInk(s.scores[k]?.change)}">${sign(s.scores[k]?.change)}</td>`).join('')}<td>${s.rows.filter(x=>validAcc(x)&&x.acc>=goal).length} / ${s.complete}</td><td>${text(rankLabel(cols,s.tag,top))}</td><td>${text(rankLabel(cols,s.tag,before))}</td><td>${sign(s.matched.change)}</td></tr>`
 }).join('')}</tbody></table></div>`:empty('等待完整成绩')}
 <div class="jTitle"><h3>个人突破</h3><div class="actions">${options.map(k=>`<button class="small" data-breakthrough="${k}" aria-pressed="${k===active}">${k==='tier'?'达标最高档':scoreNames[k]||'同谱 ACC'}</button>`).join('')}</div></div>
 <p class="jReadout">${active==='acc'?'同谱同 Mod 对比本期之前的最佳 ACC':active==='tier'?'各键型达标最高档对比历史最佳　ACC ≥ '+goal+'%':'各键型跨谱最高分对比历史最佳'}</p>
 ${pb.length?`<div class="tablewrap jScroll jBests"><table><thead><tr><th>键型</th><th>歌曲</th><th>速度</th><th>此前最佳</th><th>本期最佳</th><th>提升</th></tr></thead><tbody>${pb.map(({r,old,diff,value},i)=>`<tr><td>${text(r.tag)}</td><td><button class="link" translate="no" data-best-song="${i}">${text(r.title)}</button>　<small translate="no">${text(r.diff)}</small></td><td>${text(r.mode)}</td><td>${rate(old,r)}</td><td>${rate(value,r)}</td><td class="green">${active==='tier'?sign(diff,0)+' 档':sign(diff)}</td></tr>`).join('')}</tbody></table></div>`:empty('本期暂无可对照的新纪录')}`:empty('这段时间还没有训练记录')}`
 ctx.click=b=>{
   if(b.dataset.bestSong!=null)return ctx.openSong(pb[Number(b.dataset.bestSong)].r)
   if(b.dataset.breakthrough){prefs.breakthrough=b.dataset.breakthrough;draw()}if(b.dataset.rep){prefs.metric=b.dataset.rep;draw()}}
 const pick=root.querySelector('#reportGoal')
 if(pick)pick.onchange=()=>{prefs.goal=Number(pick.value);draw()}
}
