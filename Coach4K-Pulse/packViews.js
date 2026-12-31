import {hostedCovers} from './coverIds.js'
import {communityGuides,seriesGroups,topicOf} from './packSeries.js'
import {locale} from './i18n.js'
import {setPage} from './packIndex.js'
import {needs,categories,seriesPeak} from './packShelf.js'
const text=(zh,en)=>locale()==='en'?en:zh
const count=n=>n.toLocaleString('en-US')
const attrs='target="_blank" rel="noopener noreferrer"'
const reasons={goal:'今日重点',stage:'当前阶段',prefer:'偏好键型',focus:'按计划',series:'系列练习'}
const mins=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0')
function stepTitle(x,p,i){
 const position=p.ids?.indexOf(x.sid)??-1
 if(position>=0)i=position
 const part=x.title.match(/\b(\d{4})\.(\d{1,2})\s+part\s*(\d+)/i)
 if(part)return part[1]+'.'+part[2].padStart(2,'0')+' / '+part[3]
 const arc=x.title.match(/\bArc\s+([IVX]+(?:\s*&\s*[IVX]+)?)\b/i)
 if(arc)return 'Arc '+arc[1].toUpperCase()
 const volume=x.title.match(/\b(?:vol(?:ume)?\.?|part|phase)\s*([IVX]+|\d+[A-Z]?)\s*$/i)
 if(volume)return volume[1].toUpperCase()
 const range=p.name?.match(/^(\d+)–(\d+)$/)
 if(range&&+range[2]-range[1]+1===p.ids?.length)return String(+range[1]+i).padStart(range[1].length,'0')
 if(p.id==='vnJack'){
    const n=x.title.match(/Pack\s*(\d+)\b/i)?.[1]||'1'
    return n==='9'?'9 '+x.title.split(' - ').at(-1):n
 }
 if(p.id==='lnHuche'){
    const bpm=x.title.match(/(\d{3}\+*)(?=\s)/)?.[1],pack=x.title.match(/Pack\s+(\d+)$/)?.[1]
    if(bpm&&pack)return bpm+' / '+pack
 }
 if(p.id==='lnAdvancedMaps')return x.title.split(': ').at(-1)
 if(p.id==='lncourse'||p.id==='lnIseri')return x.title.match(/- (.+?)\s+-(?:$|\s)/)?.[1]||x.title.match(/v[\d.]+/)?.[0]||String(i+1)
 if(['lnVerdon','lnMiruro','lnHardSeries','eightDan','tenCt','sevenHigh','sevenSpeed','sevenCjEt','sevenStreamDrill','sixChords','sixAdvancedStream'].includes(p.id))return p.name.split(' / ')[i]
 if(['streamComplex','jsComplex'].includes(p.id))return x.title.match(/Vol\.\s*(\d)\s*([A-Z])/i)?.slice(1).join('')||String(i+1)
 if(p.id==='yuSpeed')return x.title.match(/\b(1\d\d)\b/)?.[1]||String(i+1)
 if(p.id==='dingSpeed')return x.title.match(/Pack (\d+)/)?.[1]||String(i+1)
 if(p.id==='nineTable')return x.title.replace(/\bPMS\s+/i,'').replace(/\s*Collection\s*/i,' ')
 if(p.id==='tenTwo')return x.title.replace(/10K2S Collection\s*/i,'')||'1'
 if(p.id==='flashnia'){
    const n=x.title.match(/(\d{3}\+*)\s/)?.[1]
    if(n)return n+(/Pack 2/i.test(x.title)?' II':'')
 }
 if(p.single)return String(x.sid)
 if(['jackDan','staminaDan','speedDan','techPractice'].includes(p.id)){
   const rank=x.title.match(/alpha|beta|gamma|delta|epsilon|zeta|6th-7th|10th/i)?.[0]
   if(rank)return rank+' / '+x.creator
 }
 if(p.id==='hardjack')return x.title.replace(/^impossible jack\??\s*/i,'').replace(/\s*-\s*Route /i,'')||'1'
 if(['reform','sevenDan','malodyExtra2','malodyExtra3','sevenLN'].includes(p.id)){
    const label=x.title.match(/jack|tech|stamina|speed|stream|general|inverse|release|pack [12]/i)?.[0]
    if(label)return label
 }
 const bpm=x.title.match(/\b(\d{2,3}(?:\s*[-–]\s*\d{2,3})?\+?)\s*BPM\b/i)
 if(bpm)return bpm[1]+' BPM'
 const number=x.title.match(/\b(?:pack|part|collection|level|lvl?\.?|book|vol\.?)\s*#?\s*(\d{1,3}[A-Z]?|[IVX]+)\b/i)
 if(number)return number[1].toUpperCase()
 const stage=x.title.match(/\b(?:alpha|beta|gamma|delta|epsilon|zeta|eta|\d{1,2}(?:st|nd|rd|th))\b/i)?.[0]
 if(stage)return stage
 return String(i+1).padStart(2,'0')
}
export function volumeLabels(p,items){
 const all=p.volumes||p.entries||items
 const labels=all.map((x,i)=>stepTitle(x,p,i))
 return items.map((x,i)=>{
   const label=stepTitle(x,p,i)
   const first=labels.indexOf(label)
   if(first===labels.lastIndexOf(label))return label
   const n=all.filter((v,j)=>labels[j]===label).findIndex(v=>v.sid===x.sid)+1
   return (n||i+1)+'　'+label
 })
}
export function renderGuides(k,ids,esc){
 return communityGuides.filter(g=>g.keys.includes(k)).map(g=>`<section>
 <div><b>${esc(g.title)}</b><small>${esc(text(g.zh,g.en))}</small>
 ${g.packs?'<small translate="no">'+g.packs[k].map(esc).join(' / ')+'</small>':''}</div>
 ${g.series&&ids.has(g.series)?`<button class="small" data-practice-pack="${g.series}">查看分卷</button>`:''}
 <a class="link" href="${g.url}" ${attrs}>${g.collection?'查看曲单 ↗':g.packs?'整包原帖 ↗':'推荐原帖 ↗'}</a></section>`).join('')
}
const topicIndex=new Map(seriesGroups.map((key,i)=>[key,i]))
export const topicName=key=>key==='dan'?text('段位','Dan'):key==='other'?text('其他','Other'):key
export function orderSeries(rows,k,grouped=true){
 const peak=new Map(rows.map(p=>[p,seriesPeak(p,k)]))
 return [...rows].sort((a,b)=>(grouped?topicIndex.get(topicOf(a))-topicIndex.get(topicOf(b)):0)||peak.get(b)-peak.get(a))
}
const titles={
 flashnia:'Chordjack 130–170++++',hsPotion:'Handstream 1–3',sixAdvanced:'Advanced 1–6',
 fiveLevel:'Lv.17–18',sevenSuzuha:'LN Fun Rate',sevenKpop:'K-pop LN',sevenBMS:'BMS Vol. 1–3',
 sevenApoLar25:'Jack Maps 2025',sevenApoLar26:'Jack Maps 2026',eightBaby:'Baby Pack',eightToddler:'Toddler Pack',
 eightNiord:'8K Pack',eightTrain:'8K Training',nineMaps:'9K Map Pack',ninePMS:'PMS Collection'
}
function seriesDetail(p){
  if(p.single||!p.name)return ''
  const title=titles[p.id]||p.title
  const clean=s=>s.replace(/[\s.\-–—]/g,'').toLowerCase()
  if(clean(p.name).replace(/bpm$/,'')===clean(title))return titles[p.id]?p.title:''
  return p.name
}
export function showSeries(choices,selected,esc,expanded=false,k){
 const tile=p=>{
   const title=titles[p.id]||p.title
   const by=titles[p.id]?p.title.replace(/ Jack Maps$/,''):''
   const sid=p.entries.find(x=>hostedCovers.has(+x.sid))?.sid??p.entries[0].sid
   const detail=expanded?by:p.reason?text(reasons[p.reason],({goal:'Today',stage:'Current stage',prefer:'Preference',focus:'Plan',series:'Practice'})[p.reason]):''
   const peak=seriesPeak(p,k)
   const count=p.single?'':text(p.entries.length+' 卷',p.entries.length+' vol.')
   return `<button type="button" data-practice-pack="${p.id}" title="${esc([title,seriesDetail(p)].filter(Boolean).join('　'))}" aria-pressed="${selected===p.id}">
     <span class="seriesCover" data-cover="${sid}" aria-hidden="true"><span>${esc(topicOf(p)==="LN"?"LN":k+"K")}</span></span>
     <span class="seriesText" translate="no"><b>${esc(title)}</b><small>${esc([peak?peak.toFixed(2)+'★':'',detail,count].filter(Boolean).join('　'))}</small></span></button>`
 }
 if(!expanded)return `<div class="seriesTiles">${choices.map(tile).join('')}</div>`
 return seriesGroups.map(key=>{
   const items=choices.filter(p=>topicOf(p)===key)
   if(!items.length)return ''
   const caption=topicName(key)
   return `<section class="seriesGroup" data-series-group="${key}"><h3 translate="no">${caption}</h3><div class="seriesTiles">${items.map(tile).join('')}</div></section>`
 }).join('')
}
export function featureMarkup(p,items,esc){
 const missing=items.filter(needs)
 const labels=volumeLabels(p,items),detail=seriesDetail(p)
 return `<div class="packLine"><strong translate="no">${esc(titles[p.id]||p.title)}</strong>${detail?`<span class="volumeInfo" translate="no">${esc(detail)}</span>`:''}
 <span class="tiny">${items.length} 卷　${count(items.reduce((n,v)=>n+v.available,0))} 个难度</span>
 ${p.url?`<a class="link" href="${p.url}" ${attrs}>推荐原帖 ↗</a>`:''}
 <button type="button" class="small" data-series-add="${p.id}" ${!missing.length?'disabled':''}>${missing.length?'加入缺少的 '+missing.length+' 卷':'已收录'}</button></div>
 <div class="volumes">${items.map((x,i)=>{
 const label=labels[i]
 return `<a class="${x.blocked?'blocked':needs(x)?'fresh':'own'}" ${needs(x)?`data-download="${x.sid}"`:`href="${setPage(x.sid)}"`} title="${esc(x.title)}${x.peakStars?'　'+x.peakStars.toFixed(2)+'★':''}" translate="no" ${attrs}>${esc(label)} ${x.blocked?'×':needs(x)?'↗':'✓'}</a>`
 }).join('')}</div>`
}
export function tableMarkup(rows,k,esc,canOpen,isMonthly,installed){
 return `<table><thead><tr><th><input id="packPageCheck" type="checkbox" aria-label="选中本页缺包"></th><th>${isMonthly?'谱集':'曲包'}</th><th>状态</th><th>难度</th><th>游玩量</th><th>本机</th><th>操作</th></tr></thead>
 <tbody>${rows.map(x=>{
   const series=x.maps?.filter(b=>b.cs===k).sort((a,b)=>(b.difficulty_rating||0)-(a.difficulty_rating||0))||[]
   const inDb=installed.get(x.sid)?.ids
   const labels=x.labels?.filter(v=>!['Jack','Stream','LN'].includes(v)).slice(0,2).map(v=>categories[v]).join(' / ')
   const more=series.length>0
   const head=`<b title="${esc(x.title)}">${esc(x.title)}</b><small>${esc([x.creator||(!/^various artists?$/i.test(x.artist)?x.artist:''),labels].filter(Boolean).join('　'))}</small>`
   const stars=series.map(b=>+b.difficulty_rating).filter(n=>Number.isFinite(n)&&n>0)
   const range=stars.length?Math.min(...stars).toFixed(2)+(Math.max(...stars)>Math.min(...stars)?'–'+Math.max(...stars).toFixed(2):'')+'★':''
   const cover=`<div class="packCover" data-cover="${x.sid}" style="--tone:${(x.sid*91)%360}">
     <span translate="no">${k}K</span><strong translate="no">${range}</strong>
     <button type="button" data-preview="${x.sid}" data-own="${x.local?'1':''}" aria-pressed="false"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4l13 8-13 8z"/><rect x="5" y="5" width="14" height="14" rx="2"/></svg></button>
   </div>`
   const missing=needs(x)
   return `<tr data-pack-id="${x.sid}"><td><input type="checkbox" aria-label="${esc(x.title)}" data-basket="${x.sid}" ${missing?'':'disabled'}></td><td class="name" translate="no">${cover}${more?`<details><summary>${head}</summary><div class="packMaps">${series.map(b=>`<a title="${esc(b.version)}" href="${setPage(x.sid)}#mania/${b.id}" ${attrs}>
    <span>${inDb?.has(b.id)?'✓ ':''}${esc(b.version)||b.id}</span><small>${b.difficulty_rating?b.difficulty_rating.toFixed(2)+'★ ':''}${b.total_length?mins(b.total_length):''}${b.ln>=0?'　LN '+(b.ln/10).toFixed(1)+'%':''}</small></a>`).join('')}</div></details>`:head}</td>
    <td class="packStatus" translate="no">${esc(x.status||'—')}</td><td class="packDiffCount">${x.available||'—'}</td><td class="packPlays">${count(x.count)}</td>
    <td class="packOwnership">${x.blocked?'已拉黑':x.downloaded?text('已安装','Installed'):x.partial?'缺 '+x.missing+' 张':x.local?'已收录':'缺少'}</td>
    <td class="ops">${x.local&&!x.downloaded&&canOpen?`<button class="small" data-pack-local="${x.sid}">查找</button>`:''}
    <a class="link" href="${setPage(x.sid)}" ${attrs}>官网 ↗</a>
    ${missing?`<a class="packDirect" data-download="${x.sid}">${text('下载并安装','Download & install')}</a>`:''}</td></tr>`
 }).join('')}</tbody></table>`
}
