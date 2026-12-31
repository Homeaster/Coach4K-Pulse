import {dailyScores,scoreNames,scoreTracks} from './progressScores.js'
import {chartKey,rateLabel,daysBefore,group,validAcc,rankPoint,median,skills} from './insights.js'
export const tierKey=r=>{const n=rankPoint(r);return n==null?null:[r.tag,n,r.flags??0,rateLabel(r)].join('/')}
export function halfPerformance(today){
 const split=Math.floor(today.length/2)
 if(split<3)return null
 const first=today.slice(0,split),second=today.slice(-split)
 const values=[]
 const add=(key,label,left,right,suffix='',benefit=0)=>{
   if(!Number.isFinite(left)||!Number.isFinite(right))return
   values.push({key,label,left,right,delta:right-left,suffix,benefit})
 }
 for(const x of scoreTracks(second,today[0]?.columns??4,first)){
   const {before,now,change}=x.pair
   if(change!=null)add(x.key,x.title,before,now,'',1)
 }
 const metric=(key,label,get,suffix,benefit)=>{
   const half=xs=>{
     const data=xs.map(get).filter(Number.isFinite)
     return data.length>=3?median(data):null
   }
   add(key,label,half(first),half(second),suffix,benefit)
 }
 metric('acc','ACC',r=>r.acc,'%',1)
 metric('miss','Miss 率',r=>{
   if(Number.isFinite(r.misspct)&&r.misspct>=0&&r.misspct<=100)return r.misspct
   const n=r.hits?.reduce((v,a)=>v+a,0)
   return n>0?100*r.hits[0]/n:null
 },'%',-1)
 metric('bias','打击偏移',r=>r.n>0?r.mean:null,' ms')
 metric('sd','标准差',r=>r.n>1&&r.sd>=0?r.sd:null,' ms',-1)
 metric('kps','峰值 KPS',r=>r.kps>0?r.kps:null)
 return {split,values}
}
function halves(s,{fmt,sign,tile,text}){
 const half=s.halves
 if(!half?.values.length)return ''
 const detail=half.values.map(({key,label,left,right,delta,suffix,benefit})=>{
   const print=key==='bias'?sign:fmt
   const p=suffix===' ms'?1:2
   return tile(label,print(left,p)+' → '+print(right,p,suffix),sign(delta,p,suffix==='%'?' 个百分点':suffix),benefit*delta)
 }).join('')
 const end=s.today.length
 return `<div class="jTitle"><h3>前后半程</h3><small>#1–${half.split}　→　#${end-half.split+1}–${end}</small></div>
 <div class="jGrid halfForm">${detail}</div>`
}
export function condition(rows,date){
 const before=rows.filter(r=>r.date<date&&r.date>=daysBefore(date,30)&&validAcc(r))
 const today=rows.filter(r=>r.date===date&&validAcc(r))
 const charts=group(before,chartKey),tiers=group(before,tierKey)
 const tracked=[]
 for(const r of today){
   const same=charts.get(chartKey(r)),other=tiers.get(tierKey(r))
   if(!same?.length&&!(other?.length>=3))continue
   const baseline=same||other
   const base=median(baseline.map(a=>a.acc))
   tracked.push({r,exact:!!same,base,error:r.acc-base})
 }
 function summarize(values){
   const errors=[...group(values,x=>chartKey(x.r)).values()].map(xs=>median(xs.map(x=>x.error)))
   const change=median(errors)
   return {change,count:errors.length,samples:values.length,exact:values.filter(x=>x.exact).length,
     label:errors.length<3?'积累中':change>=.5?'高于平时':change<=-.5?'低于平时':'接近平时'}
 }
 const total=summarize(tracked),byTag=skills.map(tag=>({tag,...summarize(tracked.filter(x=>x.r.tag===tag))})).filter(x=>x.samples)
 const half=Math.floor(today.length/2),index=new Map(today.map((r,i)=>[r,i]))
 const start=summarize(tracked.filter(x=>index.get(x.r)<half)),end=summarize(tracked.filter(x=>index.get(x.r)>=today.length-half))
 const shift=start.count>=3&&end.count>=3?end.change-start.change:null
 const performance=dailyScores(today,before,today[0]?.columns??4)
 return {...total,byTag,today,tracked,shift,halves:halfPerformance(today),performance,display:performance.label||total.label}
}
export function formView({all,date,root,text,tile,fmt,sign,lineChart,empty}){
 const s=condition(all,date)
 const chart=s.tracked.map(({r,error},i)=>({v:error,date:r.time,label:'#'+(i+1),title:r.title}))
 const tip=!s.performance.label&&s.count<3?'至少需要 3 个可对照的谱面版本。':s.shift!=null&&s.shift<-.7?'后半段表现下降，可以缩短下一阶段。':s.display==='高于平时'?'今天可以尝试提高一小段。':s.display==='低于平时'?'建议先打熟悉的谱面找回节奏。':'当前训练强度可以保持。'
 root.innerHTML=`<div class="jTitle"><h2>当日状态</h2><small>${text(date)}　对比此前 30 天</small></div>
 <div class="jGrid">${tile('表现',s.display,s.performance.label?'跨谱成绩对照':'同档 ACC 对照')}${tile('ACC 差值',sign(s.change),'百分点，中位数')}${tile('可对照局数',s.samples+' / '+s.today.length,'同谱 '+s.exact+' 局')}${tile('后半段变化',sign(s.shift),'相对前半段，百分点')}</div>
 <p class="caption">${tip}</p>
 ${halves(s,{fmt,sign,tile,text})}
 ${s.performance.out.length?`<div class="jTitle"><h3>跨谱状态</h3><small>按键型分别比较</small></div><div class="tablewrap"><table><thead><tr><th>键型</th><th>指标</th><th>本日</th><th>平时</th><th>变化</th><th>历史谱面</th></tr></thead><tbody>
 ${s.performance.out.map(t=>`<tr><td>${text(t.tag)}</td><td>${scoreNames[t.key]}</td><td>${fmt(t.value)}</td><td>${fmt(t.baseline)}</td><td>${sign(t.diff)}</td><td>${t.reference}</td></tr>`).join('')}</tbody></table></div>`:''}
 ${s.samples?`<div class="jTitle"><h3>逐局表现</h3><small>相对平时的 ACC 变化</small></div>
 ${lineChart(chart,p=>p.date+'　'+p.title,v=>sign(v)+' 个百分点','逐局表现')}
 <div class="tablewrap"><table><thead><tr><th>键型</th><th>可对照局数</th><th>同谱</th><th>ACC 变化</th><th>表现</th></tr></thead><tbody>
 ${s.byTag.map(row=>`<tr><td>${row.tag}</td><td>${row.samples}</td><td>${row.exact}</td><td>${sign(row.change)}</td><td>${row.label}</td></tr>`).join('')}</tbody></table></div>`:empty('累积同谱或同难度记录后显示对照')}
 <details class="jInfo"><summary>对照规则</summary>优先比较相同键型的段位分或 Etterna。各谱最佳分取中位数，按历史波动衡量变化。每个键型至少 3 张历史谱，本日共至少 3 张可比谱。分数样本不足时比较 ACC。ACC 优先对比同谱同 Mod 的历史 ACC 中位数。新谱要求同键型、同档位、同 Mod 至少 3 局。重复谱先取中位数，再按谱面版本等权。相差 0.5 个百分点以内视为接近平时，前后半段各有 3 个版本后显示后段变化。前后半程各取相同局数。段位分和 Etterna 分开对比 RC 与 LN，各半程至少 3 张谱，其余指标取每局中位数。</details>`
}
