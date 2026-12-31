import {validId,checkSet} from './packIndex.js'
import {practiceSeries,topicOf} from './packSeries.js'
import {lnPercent,goalMix,kindStage} from './plan.js?v=250'
const status=['','ranked','loved','approved','graveyard','pending','wip','qualified']
const norm=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[\s_-]+/g,' ').trim()
const modes=k=>Number.isInteger(k)&&k>=1&&k<=10
const filters=[
 ['Jack','Jack',/\b(?:\w*jack(?:s|ing|speed)?|cj)\b|叠|縦連|纵连/],
 ['chord','Chordjack',/chord\s*jacks?|chordal jack|\bcj\b|大叠/],
 ['mini','Mini Jack',/mini\s*jack|短叠/],['full','Full Jack',/full\s*jack|全叠/],['long','Long Jack',/long\s*jack|长叠/],
 ['speedJack','Speed Jack',/speed\s*jack|jack\s*speed/],['anchor','Anchor Jack',/anchor\s*jack/],
 ['quadJack','Quad Jack',/quad\s*jack/],['vibro','Vibro',/\bvibro|震动/],
 ['Stream','Stream',/\b(?:jump|hand|single|chord|quad|dump|over|tech|speed)?streams?\b|切换|切替/],['js','Jumpstream',/jump\s*stream|\b(?:js|jpp)\b/],
 ['hs','Handstream',/hand\s*stream|\bhs\b/],['chordstream','Chordstream',/chord\s*stream/],
 ['qs','Quadstream',/quad\s*stream/],['Speed','Speed',/\b(?:high\s*bpm|speed(?!\s*(?:mapping|up|core)\b)(?:s|train\w*|jack\w*)?\b)|高(?:速|bpm)/],
 ['Stamina','Stamina',/stamina|endurance|耐力/],['Tech','Tech',/\btech(?:nical|nique)?\b|技巧|技术|技術/],
 ['trill','Trill',/trill|交互/],['burst','Burst',/\bbursts?\b|爆发/],['roll','Roll',/\broll(?:s|ing)?\b/],
 ['polyrhythm','Polyrhythm',/polyrhythm|复合节奏|複合節奏/],['bracket','Bracket',/bracket|衩|外开/],['wideBracket','Wide Bracket',/wide\s*bracket|大衩/],['gallop','Gallop',/\bgallop|跳拍/],
 ['grace','Grace',/\bgrace notes?|滑键/],['glut','Glut',/\bglut\b/],['jumpTrill','Jump Trill',/jump\s*trill|对拍/],
 ['triple','Triple Jack',/triple\s*jack|三连叠/],['stream','Single Stream',/single\s*stream|单点切/],['oneHand','One Hand Trill',/one\s*hand(?:ed)?\s*trill|单手交互/],
 ['delay','Delay',/\bdelay(?:s|ed)?\b/],['LN','LN',/\b(?:lns?|fln|lnv\d+|long notes?|holds?|hybrid|inverse|release|noodle)\b|长条|長押/],
 ['sea','Full LN',/\b(?:fln|full\s*ln|noodle|full\s*long note)|面海/],
 ['inverse','Inverse',/inverse|noodle|面条/],['reverse','Reverse',/reverse|倒面/],
 ['lock','Handlock',/hand\s*lock|锁手|鎖手/],['hybrid','Hybrid',/\bhybrid|混合/],
 ['shield','Shield',/shield/],['release','Release',/\b(?:ln\s*)?releases?\b|松尾|放尾/],
 ['lnJack','LN Jack',/ln\s*jack/],['rice','Rice',/\brice\b|纯米/],
 ['dan','Dan',/\bdans?\b|段位|段認定|reform|genoside/],
 ['bms','BMS',/\bbms\b|genoside|stella/],['o2jam','O2Jam',/o2jam|劲乐团/],
 ['begin','Beginner',/beginner|starter|newcomer|入门|入門/]
]
export const categories=Object.fromEntries(filters.map(([key,name])=>[key,name]))
export const sayoPage=id=>{
 if(!validId(id))throw Error('谱集 ID 无效。')
 return 'https://osu.sayobot.cn/home?search='+id
}
const curated=new Map()
for(const p of practiceSeries){
 const entry={theme:topicOf(p),keywords:norm([p.keywords,p.title].join(' '))}
 for(const id of p.ids)curated.set(p.columns+'/'+id,entry)
}
const tracks=['Jack','Tech','Stamina','Speed','Stream','LN']
const genreText=s=>norm(s).replace(/(jack|stamina|speed|tech|stream|ln)(maps?|charts?|packs?)(?=\W|$)/g,'$1 $2')
function topicText(title){
 return genreText(title)
   .replace(/\b(?:no|non|anti|without)\s+(?:jack(?:s)?|speed|stream|tech|ln)(?:\s+(?:and|or|&)\s+(?:jack(?:s)?|speed|stream|tech|ln))?\b/g,' ')
   .replace(/\b(?:\w+jack|jack|speed|stream|dan)['’]s\b/g,' ')
}
const namesIn=text=>{
 const names=filters.filter(([,,test])=>test.test(text)).map(([key])=>key)
 for(const [key,parts] of [['Jack',['chord','mini','full','speedJack','anchor','quadJack','vibro']],['Stream',['js','hs','qs','chordstream']],['LN',['sea','inverse','release','hybrid','shield','lock','lnJack']]]){
    if(!names.includes(key)&&parts.some(p=>names.includes(p)))names.push(key)
 }
 return names
}
export function peakStars(x,k){
 let highest=0
 for(const m of x.maps||[]){
   if(k&&m.cs!==k)continue
   if(Number.isFinite(m.difficulty_rating)&&m.difficulty_rating>highest)highest=m.difficulty_rating
 }
 return highest
}
export const seriesPeak=(p,k=p.columns)=>p.entries.reduce((peak,x)=>Math.max(peak,peakStars(x,k)),0)
function material(x){
 const {theme,keywords}=curated.get(x.maps[0].cs+'/'+x.sid)||{}
 const title=topicText(x.title)
 const text=[title,...x.maps.map(d=>topicText(d.version))].join(' ')
 const names=namesIn(text),specific=namesIn(title)
 let measured=0,holds=0,full=0
 for(const m of x.maps){
   if(m.ln<0)continue
   measured++
   if(m.ln>=300)holds++
   if(m.ln>=980)full++
 }
 if(holds&&!names.includes('LN'))names.push('LN')
 if(full&&!names.includes('sea'))names.push('sea')
 const antiLN=/\b(?:anti|non|no) ?ln\b/.test(genreText(x.title))
 const dominantLN=!antiLN&&(measured*2>=x.maps.length?holds*2>=measured:specific.includes('LN'))
 const lnPractice=!antiLN&&(theme==='LN'||dominantLN||specific.includes('LN')&&(!measured||holds>0))
 if(theme&&theme!=='other'&&!names.includes(theme))names.push(theme)
 const stamina=theme==='Stamina'||specific.includes('Stamina')
 const main=dominantLN?['LN']:tracks.filter(t=>t!=='LN'&&t!=='Stamina'&&specific.includes(t))
 if(!main.length&&['Jack','Stream','Speed','Tech'].includes(theme))main.push(theme)
 const other=theme==='other'||!theme&&!lnPractice&&!names.includes('dan')&&!tracks.some(t=>t!=='LN'&&names.includes(t))
 const query=[x.title,text,x.artist,x.creator,x.sid,keywords,...x.maps.map(d=>d.id)].map(norm).join(' ')
 return {...x,labels:names,main,stamina,dominantLN,lnPractice,theme,other,query}
}
const goodMap=b=>Array.isArray(b)&&validId(b[0])&&Number.isFinite(b[1])&&Number.isInteger(b[2])&&Number.isInteger(b[3])&&typeof b[4]==='string'
export function parseShelf(file,k){
 if(!modes(k)||file?.columns!==k||file.schema!==2||!Array.isArray(file.rows)||!/^\d{4}-\d\d-\d\d$/.test(file.date))throw Error('曲包目录读取失败。')
 const index=new Map()
 for(const row of file.rows){
   if(!Array.isArray(row))continue
   const [sid,artist,title,creator,st,count,stars,keys,flags,diffs]=row
   if(!validId(sid)||index.has(sid)||!status[st]||![artist,title,creator].every(x=>typeof x==='string')||
    !Number.isSafeInteger(count)||!Number.isSafeInteger(stars)||!Array.isArray(keys)||!keys.includes(k)||!keys.every(modes)||
    !Number.isInteger(flags)||!Array.isArray(diffs)||!diffs.length||!diffs.every(goodMap))continue
   const maps=diffs.map(([id,score,total_length,ln,version])=>({id,cs:k,version,difficulty_rating:score/100,total_length,ln}))
   const collection=!!(flags&64)&&maps.length>1
   if(!collection&&!(flags&128))continue
   index.set(sid,material({sid,title,artist,creator,status:status[st],count,favourites:stars,keys,collection,official:!!(flags&128),maps}))
 }
 const items=[...index.values()].filter(a=>a.collection)
 const series=practiceSeries.filter(p=>p.columns===k).map(p=>{
   const entries=p.ids.map(id=>index.get(id)).filter(a=>a?.official&&a.collection)
   const labels=[...new Set(entries.flatMap(x=>x.labels))]
   return {...p,labels,entries,volumes:entries}
 }).filter(p=>p.entries.length)
 return {date:file.date,items,series,index,verified:items.filter(row=>row.official)}
}
const loaded=new Map()
export function loadShelf(k,request=fetch){
 if(!modes(k))throw Error('无效键数。')
 if(!loaded.has(k)){
   const url=new URL('./shelf/k'+k+'.json',import.meta.url)
   const job=Promise.resolve().then(()=>request(url,{credentials:'same-origin',cache:'no-cache'})).then(async response=>{
     if(!response.ok)throw Error('曲包目录读取失败。')
     return parseShelf(await response.json(),k)
   }).catch(e=>{loaded.delete(k);throw e})
   loaded.set(k,job)
 }
 return loaded.get(k)
}
export const needs=s=>!s.blocked&&(!s.local||s.partial)
export function selectPacks(list,k,index,conditions={}){
 const {status:filter,category,sort,query,missing,verified}=conditions
 const words=norm(query).split(' ').filter(Boolean)
 const chosen=[]
 for(const row of list){
   if(filter&&(filter==='unranked'?['ranked','approved'].includes(row.status):filter!==row.status))continue
   if(verified&&!row.official||!row.keys.includes(k))continue
   if(category==='LN'){
     if(!(row.lnPractice??row.labels?.includes('LN')))continue
   }else if(category==='other'?!row.other:category&&!row.labels?.includes(category))continue
   if(words.length){
     const search=row.query||norm([row.title,row.artist,row.creator,row.sid,...(row.maps||[]).map(d=>d.version+' '+d.id)].join(' '))
     if(!words.every(w=>search.includes(w)))continue
   }
   const item={...row,...checkSet(row,k,index),peakStars:peakStars(row,k)}
   if(!missing||needs(item))chosen.push(item)
 }
 if(sort==='order')return chosen
 if(!sort||sort==='maxStars')return chosen.sort((a,b)=>b.peakStars-a.peakStars||a.sid-b.sid)
 const field=sort==='difficulty'?'available':sort==='stars'?'favourites':sort==='recent'?'sid':'count'
 return chosen.sort((a,b)=>(b[field]||0)-(a[field]||0)||a.sid-b.sid)
}
const named=['alpha','beta','gamma','delta','epsilon','zeta']
export function stageMatch(a,c,stage){
 if(!stage||c.columns!==4||a.dominantLN||(!a.main.length&&!a.stamina))return 0
 const title=genreText(a.title)
 const ranks=Array.from(a.title.normalize('NFKC').toLowerCase().matchAll(/\b(alpha|beta|gamma|delta|epsilon|zeta)(\+{1,2}|-{1,2}(?=\s|$|\]))?(?=[^a-z]|$|jack|speed|tech|stamina|stream)/g),([,name,sign=''])=>55+named.indexOf(name)*5+(sign.startsWith('-')?-1:1)*sign.length)
 const lower=title.match(/\b(\d{1,2})(?:st|nd|rd|th)(?:\s*(?:to\s*)?(\d{1,2})(?:st|nd|rd|th))?\s+(?:speed|jack|tech|stamina|stream)\b/)
 if(!ranks.length&&!lower)return 0
 const min=ranks.length?Math.min(...ranks):Number(lower[1])*5
 const max=ranks.length?Math.max(...ranks):Number(lower[2]||lower[1])*5
 if(min<5||max>82)return 0
 return (a.main.length?a.main:['Jack','Tech','Speed','Stream'].filter(kind=>c.weights[kind]>0)).some(kind=>{
    const range=kindStage(stage,c,kind)
    return (!range.high||min<=range.high)&&(!range.low||max>=range.low)
 })?1:-1
}
function diversify(rows){
 const chosen=[],taken=new Set(),hits=new Map()
 while(chosen.length<4&&rows.length){
   let winner=0,best=-Infinity,key
   for(let i=0;i<rows.length;i++){
      const a=rows[i]
      const labels=a.tracks.length?a.tracks:['variety']
      const tag=labels.reduce((m,k)=>(hits.get(k)||0)<(hits.get(m)||0)?k:m)
      const repeats=a.entries.filter(v=>taken.has(v.sid)).length/a.entries.length
      const value=a.score-24*(hits.get(tag)||0)-80*repeats
      if(value>best){winner=i;best=value;key=tag}
   }
   const [p]=rows.splice(winner,1)
   if(p.entries.every(v=>taken.has(v.sid)))continue
   for(const a of p.entries)taken.add(a.sid)
   hits.set(key,(hits.get(key)||0)+1)
   if(p.reason==='focus'&&key!=='variety')p.reasonKey=key
   chosen.push(p)
 }
 return chosen.concat(rows)
}
export function recommended(t,k,shelf,local){
 const c=t.config,session=t.s||{},own=c.columns===k
 const weights=new Map(own?goalMix(session,c).map(o=>[o.tag,o.weight]):[])
 const priorities=own&&session.intent?.type!=='weak'?session.intent?.priority||[]:[]
 const prefer=new Set(own?[...c.patternRules?.prefer||[],...c.patternRules?.include||[]]:[])
 const include=own?c.patternRules?.include||[]:[]
 const exclude=own?c.patternRules?.exclude||[]:[]
 const share=own?lnPercent(c):20
 const stage=own?c.stages?.filter(v=>v.on).findLast(v=>v.curve!=='warm'):null
 const ranked=[],seen=new Set()
 const match=a=>own&&stage?stageMatch(a,c,stage):0
 const permitted=a=>{
    if(exclude.some(s=>a.labels.includes(s))||include.length&&!include.some(s=>a.labels.includes(s)))return false
    if(share===100&&!a.dominantLN||share===0&&a.dominantLN||match(a)<0)return false
    if(own&&!a.dominantLN&&(c.staminaShare===0&&a.stamina||c.staminaShare===100&&!a.stamina))return false
    return !own||!a.main.length||a.main.some(tag=>weights.has(tag))
 }
 function consider(p,candidates){
   if(!candidates.length)return
   const labels=[...new Set(candidates.flatMap(x=>x.labels))]
   const strong=[...new Set(candidates.flatMap(x=>x.main))]
   const applicable=tag=>tag==='Stamina'?candidates.some(x=>x.stamina):tracks.includes(tag)?strong.includes(tag):labels.includes(tag)
   const main=strong.filter(key=>weights.has(key)).sort((a,b)=>weights.get(b)-weights.get(a))[0]
   const aim=priorities.find(applicable)
   const preferred=Array.from(prefer).find(applicable)
   const fit=candidates.some(a=>match(a)>0)?12:0
   const allLN=strong.length===1&&strong[0]==='LN'
   const shareFit=allLN&&share<50?-5:own&&candidates.every(x=>x.stamina)?((c.staminaShare??20)-20)/4:0
   const weight=weights.get(main)||0
   const continuing=p.entries?.some(x=>local.get(x.sid)?.local>0)
    const score=(continuing?14:0)+(aim?90:0)+(preferred?40:0)+weight+shareFit+fit+Math.log10(1+candidates.reduce((n,a)=>n+a.count,0))+(p.single?0:9)
   ranked.push({...p,entries:candidates,score,tracks:strong,reason:aim?'goal':preferred?'prefer':fit>0?'stage':main?'focus':'series',reasonKey:aim||preferred||main||''})
   for(const x of candidates)seen.add(x.sid)
 }
 for(const p of shelf.series)consider(p,selectPacks(p.entries,k,local,{missing:true,sort:'order'}).filter(permitted))
 const pools=new Map()
 for(const a of shelf.items){
   if(seen.has(a.sid)||!a.official||!permitted(a)||!needs(checkSet(a,k,local)))continue
   const topic=priorities.find(x=>a.labels.includes(x))||a.labels.find(x=>prefer.has(x))||a.main[0]||'mix'
   const limit=pools.get(topic)||0
   if(limit>=4)continue
   pools.set(topic,limit+1)
   consider({id:'set'+a.sid,title:a.title,name:a.creator||a.artist,single:true},[a])
 }
 return diversify(ranked.sort((a,b)=>b.score-a.score))
}
