import {combineLanes} from './holdTiming.js'
import {availableScores,scoreNames,scoreOf,primaryScore} from './progressScores.js'
import {chartKey,group,validAcc,rateLabel} from './insights.js'
export function songView(ctx,prefs){
 const {root,now,trainer,draw,lineChart,pct,sign,fmt,num,tile,text,empty}=ctx
 const lists=[...group(now,chartKey)].map(([id,rows])=>{
   const r=rows.at(-1),chart=trainer.catalog.get(r.md)
   const label=[r.title||'—','['+(r.diff||'—')+']',rateLabel(r),'×'+rows.length].join(' ')
   return {id,rows,r,label,index:[r.title,r.diff,rateLabel(r),chart?.artist,chart?.mapper,chart?.bid,chart?.sid].join(' ').toLowerCase().normalize('NFKC')}
 }).sort((a,b)=>b.r.at-a.r.at)
 if(!lists.length){root.innerHTML=empty('所选时段内还没有单曲成绩');return}
 const options=availableScores(ctx.cols)
 const baseMetrics={...Object.fromEntries(options.map(k=>[k,scoreNames[k]])),acc:'ACC',score:'分数',gold:'彩率',miss:'Miss',kps:'峰值 KPS',mean:'偏移',sd:'标准差'}

 root.innerHTML=`<div class="jTitle"><h2>单曲成绩</h2><small>${lists.length} 个谱面版本</small></div>
 <div class="songPick"><input id="historyFind" placeholder="歌名、难度、谱师、ID" aria-label="搜索单曲"><select id="historySong" aria-label="歌曲与 Mod" translate="no"></select></div><div id="songTrack"></div>`
 let shown=[],history=[]
 const input=root.querySelector('#historyFind'),choice=root.querySelector('#historySong'),area=root.querySelector('#songTrack')
 input.value=prefs.search
 function display(){
   const item=lists.find(it=>it.id===choice.value)
   ctx.trackChanged?.(item?.r,item?.rows)
   if(!item){area.innerHTML=empty('没有匹配的歌曲');return}
   const {rows,r}=item,done=rows.filter(validAcc)
   const hasHolds=done.some(x=>x.holdTiming?.some(l=>l.total>0))
   const metrics=hasHolds?{...baseMetrics,head:'按下偏移',tail:'松开偏移'}:baseMetrics
   const key=metrics[prefs.key]?prefs.key:primaryScore(ctx.cols,done)||'acc'
   const print=v=>options.includes(key)?fmt(v):['acc','gold'].includes(key)?pct(v):['kps','miss','score'].includes(key)?num(v):key==='sd'?fmt(v,2,' ms'):sign(v,2,' ms')
   const data=done.map((x,i)=>{
     const n=x.hits?.reduce((a,b)=>a+b,0)
     const v=['head','tail'].includes(key)?combineLanes(x.holdTiming||[])[key].mean:options.includes(key)?scoreOf(x,key):key==='miss'?x.hits?.[0]:key==='gold'?n?100*x.hits[5]/n:null:x[key]
     return {...x,label:'#'+(i+1),v}
   })
   const valid=data.filter(x=>Number.isFinite(x.v)),low=['sd','miss','mean'].includes(key)
   const cost=x=>['mean','head','tail'].includes(key)?Math.abs(x.v):low?x.v:-x.v
   const pb=valid.reduce((best,x)=>!best||cost(x)<cost(best)?x:best,null)
   const change=valid.length>=2?valid.at(-1).v-valid.at(-2).v:null
   shown=valid;history=rows.slice().reverse()
   const variants=lists.filter(other=>other.r.md===r.md)
   const modes=variants.length<=1?`<small>${text(rateLabel(r))}</small>`:`<div class="actions">${variants.map(x=>`<button type="button" class="small" data-songrate="${text(x.id)}" aria-pressed="${x.id===item.id}">${text(rateLabel(x.r))}</button>`).join('')}</div>`
   area.innerHTML=`<div class="jTitle"><div class="actions">${ctx.favButton?.(r.md)||''}<h3 translate="no">${text(r.title)}　${text(r.diff)}</h3></div>${modes}</div>
   <div class="jGrid">${tile('完成',done.length+' / '+rows.length,'局')}${tile('最佳 '+metrics[key],print(pb?.v),pb?.date)}${tile('最近 '+metrics[key],print(valid.at(-1)?.v),valid.at(-1)?.date)}${tile('较上次',sign(change),['acc','gold'].includes(key)?'百分点':metrics[key])}</div>
   <div class="jTitle"><h3>完整局趋势</h3><div class="actions">${Object.entries(metrics).map(([k,v])=>`<button type="button" class="small" data-songmetric="${k}" aria-pressed="${key===k}">${v}</button>`).join('')}</div></div>
   ${lineChart(data,x=>x.date+' '+x.time,print,metrics[key])}
   <div class="tablewrap jScroll"><table><thead><tr><th>时间</th>${options.map(k=>`<th>${scoreNames[k]}</th>`).join('')}<th>ACC</th><th>分数</th><th>Miss</th><th>偏移</th><th>峰值 KPS</th></tr></thead><tbody>
   ${history.map((x,i)=>`<tr><td><button class="link" data-openrun="${i}">${text(x.date+' '+x.time)}</button> ${pb&&x.at===pb.at?'<b class="green">PB</b>':''}</td>${options.map(k=>`<td>${fmt(scoreOf(x,k))}</td>`).join('')}<td>${x.complete===false?'未完成':pct(x.acc)}</td><td>${num(x.score)}</td><td>${num(x.hits?.[0])}</td><td>${sign(x.mean,2,' ms')}</td><td>${num(x.kps)}</td></tr>`).join('')}</tbody></table></div>`
 }
 function filter(){
   prefs.search=input.value
   const words=prefs.search.normalize('NFKC').trim().toLowerCase().split(/\s+/)
   const matched=lists.filter(x=>words.every(w=>x.index.includes(w)))
   const selected=matched.find(x=>x.id===prefs.id)||matched[0]
   const window=matched.slice(0,500)
   if(selected&&!window.includes(selected))window.unshift(selected)
   choice.replaceChildren(...window.map(x=>new Option(x.label,x.id,false,x===selected)))
   choice.disabled=!matched.length
   if(matched.length>500)choice.append(Object.assign(new Option('继续输入以缩小范围',''),{disabled:true}))
   display()
 }
 input.oninput=filter
 choice.onchange=()=>{prefs.id=choice.value;display()}
 ctx.click=b=>{
   if(b.dataset.songrate){
     prefs.id=b.dataset.songrate
     input.value=''
     return filter()
   }
   if(b.dataset.songmetric){prefs.key=b.dataset.songmetric;return display()}
   const run=b.classList.contains('jPoint')?shown[+b.dataset.index]:history[+b.dataset.openrun]
   if(run&&ctx.openPlay)return ctx.openPlay(run)
 }
 filter()
}
