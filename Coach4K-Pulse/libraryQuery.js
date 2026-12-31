const plain=x=>String(x??'').trim().normalize('NFKC').toLowerCase()
const labels=['unknown','local','pending','other','ranked','approved','qualified','loved']
const statusAlias=new Map([['未提交','local'],['本地','local'],['unsubmitted','local'],['待审','pending'],['未知','unknown'],['其他','other']])
const aliases={
 artist:'artist',composer:'artist',曲师:'artist',作曲家:'artist',title:'title',song:'title',标题:'title',歌名:'title',
 mapper:'mapper',creator:'mapper',author:'mapper',谱师:'mapper',作图人:'mapper',source:'source',tags:'tags',tag:'tags',
 diff:'diff',version:'diff',难度名:'diff',difficulty:'difficulty',stars:'sr',star:'sr',sr:'sr',星数:'sr',星级:'sr',
 bpm:'bpm',tempo:'bpm',ratebpm:'ratebpm',length:'length',time:'length',duration:'length',时长:'length',drain:'drain',
 mode:'mode',mod:'mod',mods:'mod',status:'status',ranked:'ranked',状态:'status',grade:'grade',dan:'grade',段位:'grade',
 modeid:'mode',k:'columns',keys:'columns',key:'columns',cs:'columns',columns:'columns',键数:'columns',
 id:'bid',bid:'bid',beatmapid:'bid',sid:'sid',set:'sid',setid:'sid',beatmapsetid:'sid',ar:'ar',hp:'hp',od:'od',
 objects:'count',notes:'count',count:'count',circles:'taps',sliders:'holds',holds:'holds',ln:'ln',长条:'ln',
 kind:'kind',type:'kind',键型:'kind'
}
let searchIndex=new WeakMap()
export function resetSearchIndex(){searchIndex=new WeakMap()}
const collator=new Intl.Collator(undefined,{numeric:true,sensitivity:'base'})
const cmp=(a,b)=>a>b?1:a<b?-1:0
const mods={NM:1,DT:1.5,HT:.75}
export const pageSizes=[20,40,80,200]
export function pageSize(n,fallback=40){return pageSizes.includes(+n)?+n:fallback}
export function valueOfChart(a,k){
 switch(k){
   case 'columns':return a.columns??4
   case 'sr':return a.sr??(a.mode&&a.mode!=='NM'?a.stars?.[a.mode==='DT'?64:256]:a.stars?.[0])
   case 'ratebpm':return a.bpm>0?a.bpm*(mods[a.mode]||1):null
   case 'length':return a.totalMs>0?a.totalMs/1000:a.sec!=null?a.sec*(mods[a.mode]||1):null
   case 'sec':return a.sec??(a.totalMs>0?a.totalMs/1000/(mods[a.mode]||1):null)
   case 'ln':return a.ln??(a.count&&a.holds!=null?a.holds/a.count:null)
   case 'taps':return a.count!=null&&a.holds!=null?a.count-a.holds:null
   case 'bpm':return a.bpm>0?a.bpm:null
   case 'grade':return a.grade||null
   default:return a[k]
 }
}
function textMatch(a,key){
 if(key==='title')return [a.title,a.localTitle]
 if(key==='artist')return [a.artist,a.localArtist]
 if(key==='kind')return [a.tag,(a.sustain&&a.tag!=='LN')?'stamina':'']
 return [a[key]]
}
function comparison(op,c){
 return op==='!='||op==='!=='?c!==0:op==='>'?c>0:op==='>='?c>=0:op==='<'?c<0:op==='<='?c<=0:c===0
}
function compile(alias,op,v){
 const key=aliases[alias]
 if(!v)return ()=>false
 if(key==='mode'||key==='status'||key==='mod'||key==='ranked'){
   const values=v.split(/[|,]/).map(x=>statusAlias.get(x)||x)
   return a=>{
     const ok=values.some(x=>key==='mode'?['mania','osu!mania','3','m'].includes(x):
       key==='mod'?plain(a.mode||'NM')===x:
       key==='ranked'?(['true','yes','1'].includes(x)?a.status===4:['false','no','0'].includes(x)?a.status!==4:false):
       (a.status!=null&&(labels[a.status]===x||String(a.status)===x||x==='unranked'&&a.status!==4)))
     return op==='!='||op==='!=='?!ok:['=','==',':'].includes(op)&&ok
   }
 }
 if(['title','artist','diff','mapper','source','tags','kind'].includes(key)||(key==='difficulty'&&!/^\d*\.?\d+$/.test(v))){
   const exact=op==='=='||op==='!=='||key==='kind'
   return a=>{
     const ok=textMatch(a,key==='difficulty'?'diff':key).some(x=>exact?plain(x)===v:plain(x).includes(v))
     return op==='!='||op==='!=='?!ok:ok
   }
 }
 const f=key==='difficulty'?'sr':key
 if(f==='length'||f==='drain'){
   if(/^\d+:[0-5]\d$/.test(v)){const [m,s]=v.split(':');v=String(60*(+m)+(+s))}
   else if(/^\d+(?:\.\d+)?m$/.test(v))v=String(60*parseFloat(v))
   else v=v.replace(/s$/,'')
 }
 const n=Number(v.replace(/(?:bpm|k|%|★|\*)$/,''))
 if(!Number.isFinite(n))return ()=>false
 return a=>{
   const x=valueOfChart(a,f)
   if(!Number.isFinite(x))return false
   const real=f==='ln'?x*100:x
   return comparison(op,Math.abs(real-n)<.00001?0:cmp(real,n))
 }
}
const linkPattern=/^(?:(?:https?:\/\/)?(?:www\.)?osu\.ppy\.sh\/|osu:\/\/)(?:beatmapsets\/(\d+)(?:#[a-z]+\/(\d+))?|s\/(\d+)|(?:beatmaps|b)\/(\d+))(?:[/?#&].*)?$/
export function parseSearch(input){
 const q=plain(input).replace(/≥/g,'>=').replace(/≤/g,'<=').replace(/≠/g,'!=')
 const words=[],checks=[],fields=new Set()
 const tokens=q.match(/(?:[^\s"]+|"[^"]*"?)+/gu)||[]
 for(let i=0;i<tokens.length;i++){
   let token=tokens[i]
   const link=token.match(linkPattern)
   if(link||/^#\d+$/.test(token)){
     const id=link?(link[2]||link[4]):token.slice(1),key=id?'bid':'sid',n=Number(id||link[1]||link[3])
     checks.push(a=>a[key]===n);fields.add(key);continue
   }
   if(Object.hasOwn(aliases,token)&&/^(?:[!<>]?=|[<>:])/.test(tokens[i+1]||''))token+=tokens[++i]
   const filter=token.match(/^([\p{L}]+)(!==|==|!=|>=|<=|[=<>:])(.*)$/u)
   if(filter&&Object.hasOwn(aliases,filter[1])){
     const [,key,op,first]=filter
     const value=(first||tokens[++i]||'').replace(/^"|"$/g,'')
     checks.push(compile(key,op,value));fields.add(aliases[key])
   }else words.push(token.replace(/^"|"$/g,''))
 }
 return {words,checks,fields,prefer:/^\d+$/.test(q)?Number(q):0}
}
export function matchesSearch(a,query){
 for(const check of query.checks)if(!check(a))return false
 if(!query.words.length)return true
 let desc=searchIndex.get(a)
 if(desc===undefined){
   desc=plain([a.title,a.artist,a.diff,a.mapper,a.folder,a.localTitle,a.localArtist,a.source,a.tags].join(' '))
   searchIndex.set(a,desc)
 }
 return query.words.every(w=>desc.includes(w)||(/^\d+$/.test(w)&&(query.words.length===1?String(a.bid).includes(w)||String(a.sid).includes(w):a.bid===+w||a.sid===+w)))
}
const numberSort=new Set(['grade','lnGrade','sec','bpm','sr','ln','count','peak','bid','sid','status','od','hp','ar','at'])
const byText=new Set(['title','artist','diff','mapper'])
export function orderMaps(rows,{by,desc,pattern}){
 const sign=desc?-1:1
 if(byText.has(by))return rows.sort((a,b)=>{
   const x=a[by],y=b[by]
   return (!x||!y?Number(!x)-Number(!y):sign*collator.compare(x,y))||collator.compare(a.title||'',b.title||'')||collator.compare(a.diff||'',b.diff||'')
 })
 if(!numberSort.has(by)&&!(by==='coverage'&&pattern))return rows
 const value=by==='coverage'?a=>a.patterns?.[pattern]?.[0]:a=>valueOfChart(a,by)
 return rows.sort((a,b)=>{
   const x=value(a),y=value(b)
   if(!Number.isFinite(x)||!Number.isFinite(y))return Number.isFinite(y)-Number.isFinite(x)
   return sign*(x-y)
 })
}
