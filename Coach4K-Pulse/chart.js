import {clamp} from './plan.js?v=250'
import {sustainedLoad} from './skillData.js'
import {OsuFileParser} from './dan/js/lib/parser/osuFileParser.js'
import {chartColumns,validColumns} from './keymode.js'
const decoder=new TextDecoder()
export class Reader {
 constructor(bytes){this.u=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes);this.d=new DataView(this.u.buffer,this.u.byteOffset,this.u.byteLength);this.i=0}
 skip(n){const p=this.i;this.i+=n;if(n<0||this.i>this.u.length)throw Error('文件不完整');return p}
 u8(){return this.d.getUint8(this.skip(1))}
 u16(){return this.d.getUint16(this.skip(2),true)}
 int(){return this.d.getInt32(this.skip(4),true)}
 float(){return this.d.getFloat32(this.skip(4),true)}
 double(){return this.d.getFloat64(this.skip(8),true)}
 text(ignore=false){
  const type=this.u8()
  if(!type)return ''
  if(type!==11)throw Error('文件格式不符')
  let n=0,b=0
  for(let i=0;i<5;i++){b=this.u8();n+=(b&127)*2**(7*i);if(b<128)break}
  if(b>=128||n>4e6)throw Error('文件字段异常')
  const p=this.skip(n)
  return ignore?'':decoder.decode(this.u.subarray(p,p+n))
 }
}
function baseTempo(f,end){
 const count=f.int()
 if(count<0||count>Math.floor((f.u.length-f.i)/17))throw Error('文件不完整')
 let tempo=0,start=0,minutes,best=0,span=-1
 function commit(stop){
   if(!tempo)return
   const total=(minutes?.get(tempo)||0)+Math.max(0,Math.min(stop,end)-start)
   minutes?.set(tempo,total)
   if(total>span){best=tempo;span=total}
 }
 for(let j=0;j<count;j++){
   const length=f.double(),offset=f.double(),base=f.u8()
   if(!base||!Number.isFinite(length)||length<=0||!Number.isFinite(offset))continue
   const bpm=Math.round(6000000/length)/100
   if(!Number.isFinite(bpm)||bpm<=0||tempo===bpm)continue
   if(tempo){minutes??=new Map();commit(offset)}
   tempo=bpm;start=Math.max(0,offset)
 }
 commit(end)
 return best||null
}
export function database(data,notify){
 const f=new Reader(data),version=f.int()
 if(version<20191106||version>21000000)throw Error('请选择新版 osu!stable 的 osu!.db。')
 f.skip(13)
 const owner=f.text(),num=f.int(),maps=new Map(),ranked=new Set(),modern=version>=20250107,unit=modern?10:14
 if(num<1||num>2e6)throw Error('谱面数据库为空或版本不受支持。')
 const stride=Math.max(1,Math.ceil(num/100))
 for(let p=0;p<num;p++){
   if(notify&&p%stride===0)notify({phase:'parse',done:p,total:num,found:maps.size})
   const artist=f.text(),localArtist=f.text()
   const title=f.text(),localTitle=f.text()
   const mapper=f.text(),diff=f.text(),audio=f.text(),md=f.text().toLowerCase(),file=f.text(),status=f.u8()
   const taps=f.u16(),holds=f.u16(),count=taps+holds+f.u16()
   f.skip(8);const ar=f.float(),cs=f.float(),hp=f.float(),od=f.float();f.skip(8)
   for(let j=0;j<3;j++)f.skip(f.int()*unit)
   const n=f.int(),stars={}
   if(n<0||n>1024)throw Error('无法读取星级。请确认文件来自 osu!stable。')
   const columns=chartColumns(cs)
   if(columns)for(let j=0;j<n;j++){
     f.skip(1);const mod=f.int();f.skip(1)
     const sr=modern?f.float():f.double()
     if([0,64,256].includes(mod)&&Number.isFinite(sr)&&sr>=0)stars[mod]=+sr.toFixed(3)
   }else f.skip(n*unit)
   const drain=f.int(),totalMs=f.int();f.skip(4)
   const bpm=baseTempo(f,Math.max(0,totalMs))
   const bid=f.int(),sid=f.int()
   f.skip(14);const mode=f.u8()
   const source=f.text(),tags=f.text();f.skip(2);f.text(true);f.skip(10)
   const folder=f.text();f.skip(18)
   if(status===4)ranked.add(md)
   if(mode!==3||!columns||!file.toLowerCase().endsWith('.osu')||!/^[0-9a-f]{32}$/.test(md))continue
   if(!safe(folder)||!safe(file))continue
   maps.set(md,{columns,artist,title,diff,mapper,md,file,folder,stars,status,count,holds,bid,sid,audio,bpm,ar,hp,od,drain,totalMs,
     localArtist:localArtist===artist?'':localArtist,localTitle:localTitle===title?'':localTitle,source:source.slice(0,360),tags:tags.slice(0,768)})
 }
 if(![1,4].includes(f.u.length-f.i)||!maps.size)throw Error('没有找到原生 1K–10K 谱面。请先在游戏中刷新曲库。')
 for(const id of ranked)if(maps.has(id))maps.get(id).status=4
 notify?.({phase:'parse',done:num,total:num,found:maps.size})
 return {owner,allKeys:true,rows:Array.from(maps.values())}
}
export function safe(name){return typeof name==='string'&&name&&name!=='.'&&name!=='..'&&!/[\\\/:\0]/.test(name)}
const maxChartBytes=48*1024*1024
function chartError(message){return Object.assign(Error(message),{code:'INVALID_CHART'})}
function chartText(text){
 if(text.length<=15e6)return text
 const events=/^\[Events\][ \t]*\r?$/mi.exec(text)
 if(events){
   const next=/^\[(?:General|Editor|Metadata|Difficulty|TimingPoints|Colours|HitObjects)\][ \t]*\r?$/gmi
   next.lastIndex=events.index+events[0].length
   const section=next.exec(text)
   if(section)text=text.slice(0,events.index)+text.slice(section.index)
 }
 if(text.length>15e6)throw chartError('谱面数据超过大小上限。')
 return text
}
export function songDir(name){return typeof name==='string'?name.replace(/[. ]+$/,''):''}
export async function readChart(a,root,signal){
 const dir=songDir(a.folder)
 if(!safe(a.file)||!safe(dir)||!/\.osu$/i.test(a.file))throw Error('无效谱面文件名')
 if(!root||root.nativeSongs){
   const {localClient,nativeSong}=await import('./nativeSongs.js')
   if(localClient){
     const res=await nativeSong('chart',dir,a.file,signal)
     if(res?.ok&&res.status!==204){
       if(+res.headers.get('content-length')>maxChartBytes){await res.body?.cancel();throw chartError('谱面文件太大')}
       return chartText(await res.text())
     }
     await res?.body?.cancel()
   }
   if(root?.nativeSongs)root=null
 }
 if(root){
  const file=typeof root.getDirectoryHandle==='function'?
    await (await (await root.getDirectoryHandle(dir)).getFileHandle(a.file)).getFile():root
  if(file.size>maxChartBytes)throw chartError('谱面文件太大')
  return chartText(await file.text())
 }
 const url='/Songs/'+encodeURIComponent(dir)+'/'+encodeURIComponent(a.file)
 const res=await fetch(url,{cache:'no-store',signal:signal||AbortSignal.timeout(8000)})
 if(!res.ok){
   const info=await res.json().catch(()=>null)
   if(/osu.*not ready|osu.*not running/i.test(info?.error||'')){
     throw Object.assign(Error('打开 PulseBridge.exe 或启动 osu!，然后重试。'),{code:'WAIT_GAME'})
   }
   throw Object.assign(Error('tosu 无法读取谱面（HTTP '+res.status+'）。'),{code:res.status===404?'NO_CHART':'READ_ERROR'})
 }
 if(Number(res.headers?.get?.('content-length'))>maxChartBytes){await res.body?.cancel();throw chartError('谱面文件太大')}
 return chartText(await res.text())
}
export function parseSource(raw){
 const start=raw.indexOf('[HitObjects]')
 if(start<0||raw.length>15e6)throw Error('谱面内容无效')
 const intro=raw.slice(0,start)
 const od=Number(intro.match(/^OverallDifficulty\s*:\s*([\d.]+)/mi)?.[1])
 const columns=chartColumns(intro.match(/^CircleSize[ \t]*:[ \t]*([^\r\n]*)$/mi)?.[1])
 if(!/^Mode\s*:\s*3\s*$/mi.test(intro)||!columns||!Number.isFinite(od))throw Error('请选择原生 osu!mania 1K–10K 谱面。')
 const text=intro.replace(/^(Mode|CircleSize|OverallDifficulty)[ \t]+:/gmi,'$1:')+raw.slice(start)
 const parser=new OsuFileParser(text)
 parser.process()
 const data=parser.getParsedData()
 if(data.columnCount!==columns||data.status!=='OK'||data.od!==od)throw Error('谱面格式无效')
 const notes=data.noteStarts.map((t,i)=>{
   const lane=data.columns[i],type=data.noteTypes[i],end=type&128?data.noteEnds[i]:0
   if(!Number.isFinite(t+lane+type+end))throw Error('谱面物件无效')
   return [t,lane,end]
 })
 if(!notes.length)throw Error('空谱面')
 return {notes,od,columns,parser}
}
export function parseNotes(raw){
 const {notes,od,columns}=parseSource(raw)
 return {notes,od,columns}
}
const bits=new Uint8Array(1<<10)
for(let i=1;i<bits.length;i++)bits[i]=bits[i>>1]+(i&1)
export function signature(seq){
 let h=0x811c9dc5,k=0x45d9f3b
 for(let i=0;i<seq.length;i++){h=Math.imul(h^seq.charCodeAt(i),16777619);k=Math.imul(k+seq.charCodeAt(i),0x27d4eb2d)^(k>>>15)}
 return (h>>>0).toString(36)+'-'+(k>>>0).toString(36)
}
export function features(notes,rate,columns=4,profile={}){
 if(!validColumns(columns))throw Error('键数无效')
 const ts=[],ms=[],masks=[],density=[]
 let h=0,last=null
 for(const [t,lane,end] of notes){
  if(last!==t){ts.push(t);ms.push(0);masks.push(0);last=t}
  const j=ts.length-1
  ms[j]|=1<<lane;masks[j]|=1<<(lane+(end?columns:0));if(end)h++
 }
 const len=(ts.at(-1)-ts[0])/rate/1000
 if(ts.length<3||len<=0)throw Error('谱面太短')
 // Density is for workload only. No primary class is inferred from time gaps.
 for(let i=0;i<ts.length;){
  let j=i,cnt=0
  while(j<ts.length&&ts[j]-ts[i]<7000*rate)cnt+=bits[ms[j++]]
  density.push(cnt/clamp((ts[j-1]-ts[i])/rate/1000+.1,2.5,7))
  i=j
 }
 const d=density.slice().sort((a,b)=>a-b),peak=d[Math.floor(.87*(d.length-1))]
 let run=0,longest=0
 for(const n of density){run=n>=peak*.75?run+1:0;longest=Math.max(longest,run)}
 // A Tracker stamina tile includes Handstream. Require sustained load as well.
 const sustain=profile.sustain===true||sustainedLoad(len,peak,longest*7,d[d.length>>1],profile.buckets?.[0]==='stamina')
 return {sec:Math.round(len),peak:+peak.toFixed(1),ln:h/notes.length,run:longest*7,
   layout:signature((columns===4?'':columns+'K:'+ts.map((t,i)=>i?t-ts[i-1]:0).join('/')+':')+masks.join('/')),...profile,sustain}
}

export function isPack(a){
 return /\bvarious\b|^v\.?a\.?$/i.test(a.artist)||/\bpacks?\b|\bvol\.?\s*\d|dan\s*~|malody .*dan\b|\bcomplexes\b|\banthology\b|\bcollection\b/i.test(a.title)
}
export function families(rows){
 const groups=new Map(),sets=new Map()
 for(const a of rows){
   if(!groups.has(a.folder))groups.set(a.folder,new Set())
   groups.get(a.folder).add(a.audio)
 }
 for(const a of rows){
   const packed=groups.get(a.folder).size>=5||isPack(a)
   let name=(packed?a.diff:a.title).normalize('NFKC').toLowerCase()
   if(packed)name=name.replace(/^(?:extra|reg)-\d+\s+|^.*?-stage\s*\d+\s*-\s*/,'').split(/\s*\/\/|\s+~\s+/)[0]
   for(let j=0;j<4;j++){
     name=name.replace(/\[[^\]]*]/g,' ').replace(/\s*\((?:low|mid|high|low\/mid|mid\/high|marathon|full|\d+\s*bpm|[^()]*remix)\)\s*$/,'')
       .replace(/\s*\(?\s*(?:\d+(?:[.,]\d+)?x|x\d+(?:[.,]\d+)?)(?: rate)?\s*\)?$/,'').trim()
     if(packed)name=name.replace(/\s+(?:[01]\.\d{1,3}|(?:10|[1-9])k|(?:chord)?jack|stamina|tech|speed|stream)$/,'')
   }
   const key=name.replace(/[^\p{L}\p{N}]+/gu,'')
   const tags=[a.audio?'a'+signature(a.folder.toLowerCase()+'/'+a.audio.toLowerCase()):null,a.layout?'l'+a.layout:null,
     key.length>=3&&!/^(?:(?:extra|reg|dan|stage|lv|level)\d+|alpha|beta|gamma|delta|epsilon|easy|normal|hard|insane|expert|another|extra|marathon|beginner|difficulty|vibro|(?:10|[1-9])k|regular|jack|speed|tech|stream)$/.test(key)?'t'+signature(key):null].filter(Boolean)
   const nameId=tags.find(x=>x.startsWith('t'))||tags[0]||a.md
   const linked=tags.map(k=>sets.get(k)).filter(Boolean)
   let group=linked[0]||{key:nameId,more:null}
   if(!linked.length&&tags.length===0)sets.set(a.md,group)
   for(let old of linked.slice(1)){
     while(old.more)old=old.more
     while(group.more)group=group.more
     if(group!==old)old.more=group
   }
   for(const k of tags)sets.set(k,group)
   a.family=group
 }
 for(const a of rows){let g=a.family;while(g.more)g=g.more;a.family=g.key}
}
