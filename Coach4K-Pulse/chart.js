import {clamp,med} from './plan.js?v=240'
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
export function database(data,notify){
 const f=new Reader(data),version=f.int()
 if(version<20191106||version>21000000)throw Error('请选择新版 osu!stable 的 osu!.db。')
 f.skip(13)
 const owner=f.text(),num=f.int(),maps=new Map(),ranked=new Set(),modern=version>=20250107,unit=modern?10:14
 if(num<1||num>2e6)throw Error('谱面数据库为空或版本不受支持。')
 const stride=Math.max(1,Math.ceil(num/100))
 for(let p=0;p<num;p++){
   if(notify&&p%stride===0)notify({phase:'parse',done:p,total:num,found:maps.size})
   const artist=f.text();f.text(true)
   const title=f.text();f.text(true)
   const mapper=f.text(),diff=f.text(),audio=f.text(),md=f.text().toLowerCase(),file=f.text(),status=f.u8()
   const taps=f.u16(),holds=f.u16(),count=taps+holds+f.u16()
   f.skip(12);const cs=f.float();f.skip(16)
   for(let j=0;j<3;j++)f.skip(f.int()*unit)
   const n=f.int(),stars={}
   if(n<0||n>1024)throw Error('无法读取星级。请确认文件来自 osu!stable。')
   if(cs===4)for(let j=0;j<n;j++){
     f.skip(1);const mod=f.int();f.skip(1)
     const sr=modern?f.float():f.double()
     if([0,64,256].includes(mod)&&Number.isFinite(sr)&&sr>=0)stars[mod]=+sr.toFixed(3)
   }else f.skip(n*unit)
   f.skip(12);f.skip(f.int()*17)
   const bid=f.int(),sid=f.int()
   f.skip(14);const mode=f.u8()
   f.text(true);f.text(true);f.skip(2);f.text(true);f.skip(10)
   const folder=f.text();f.skip(18)
   if(status===4)ranked.add(md)
   if(mode!==3||cs!==4||!file.toLowerCase().endsWith('.osu')||!/^[0-9a-f]{32}$/.test(md))continue
   if(!safe(folder)||!safe(file))continue
   maps.set(md,{artist,title,diff,mapper,md,file,folder,stars,status,count,holds,bid,sid,audio})
 }
 if(![1,4].includes(f.u.length-f.i)||!maps.size)throw Error('没有找到原生 4K 谱面。请先在游戏中刷新曲库。')
 for(const id of ranked)if(maps.has(id))maps.get(id).status=4
 notify?.({phase:'parse',done:num,total:num,found:maps.size})
 return {owner,rows:Array.from(maps.values())}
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
     throw Object.assign(Error('等待 tosu 连接 osu!，或选择本机 Songs 文件夹。'),{code:'WAIT_GAME'})
   }
   throw Object.assign(Error('tosu 无法读取谱面（HTTP '+res.status+'）。'),{code:res.status===404?'NO_CHART':'READ_ERROR'})
 }
 if(Number(res.headers?.get?.('content-length'))>maxChartBytes){await res.body?.cancel();throw chartError('谱面文件太大')}
 return chartText(await res.text())
}
export function parseNotes(raw){
 const start=raw.indexOf('[HitObjects]')
 if(start<0||raw.length>15e6)throw Error('谱面内容无效')
 const intro=raw.slice(0,start)
 const od=Number(intro.match(/^OverallDifficulty\s*:\s*([\d.]+)/mi)?.[1])
 if(!/^Mode\s*:\s*3\s*$/mi.test(intro)||!/^CircleSize\s*:\s*4(?:\.0+)?\s*$/mi.test(intro)||!Number.isFinite(od))throw Error('仅支持原生 4K')
 const notes=[]
 for(const line of raw.slice(start+12).split(/\r?\n/)){
   if(!line||!/[0-9]/.test(line[0]))continue
   const [x,,at,type,,data]=line.split(',',6)
   const t=+at,lane=clamp(Math.floor(+x/128),0,3),end=(+type&128)?Number(data?.split(':',1)[0]):0
   if(!Number.isFinite(t+lane+end))throw Error('谱面物件无效')
   notes.push([t,lane,end])
 }
 if(!notes.length)throw Error('空谱面')
 return {notes,od}
}
const bits=[0,1,1,2,1,2,2,3,1,2,2,3,2,3,3,4]
export function signature(seq){
 let h=0x811c9dc5,k=0x45d9f3b
 for(let i=0;i<seq.length;i++){h=Math.imul(h^seq.charCodeAt(i),16777619);k=Math.imul(k+seq.charCodeAt(i),0x27d4eb2d)^(k>>>15)}
 return (h>>>0).toString(36)+'-'+(k>>>0).toString(36)
}
export function features(notes,rate){
 const ts=[],ms=[],masks=[],weights={},density=[]
 let h=0,last=null
 for(const [t,lane,end] of notes){
  if(last!==t){ts.push(t);ms.push(0);masks.push(0);last=t}
  const j=ts.length-1
  ms[j]|=1<<lane;masks[j]|=1<<(lane+(end?4:0));if(end)h++
 }
 const len=(ts.at(-1)-ts[0])/rate/1000
 if(ts.length<3||len<=0)throw Error('谱面太短')
 for(let i=0;i<ts.length;){
  let j=i,reps=0,chord=0,chain=0,prev=false,cnt=0,rough=0,sw=0
  const gaps=[]
  while(j<ts.length&&ts[j]-ts[i]<7000*rate){
   cnt+=bits[ms[j]];chord+=+(bits[ms[j]]>1)
   const gap=(ts[j]-ts[j-1])/rate
   if(j>i&&gap>=20&&gap<=280){
     const r=!!(ms[j]&ms[j-1]);reps+=+r;chain+=+(r&&prev);prev=r
     const x=gaps.at(-1)
     if(Math.abs(x-gap)>.24*Math.max(x,gap))sw++
     gaps.push(gap)
   }
   j++
  }
  const g=Math.max(1,gaps.length),middle=med(gaps)||400,r=reps/g
  for(const gap of gaps)if(Math.abs(gap-middle)>middle*.24)rough++
  const dur=clamp((ts[j-1]-ts[i])/rate/1000+.1,2.5,7),nps=cnt/dur
  const kind=(r>=.53&&chain/g>=.18||r>=.40&&chord/(j-i)>=.59&&middle>=82&&chain/g>=.10)?'Jack'
      :(sw/g>.36&&rough/g>.23||rough/g>.43)?'Tech'
      :middle<=73&&chord/(j-i)<=.44&&r<.4?'Speed':'Stream'
  weights[kind]=(weights[kind]||0)+cnt*Math.max(5,nps)**1.25
  density.push(nps);i=j
 }
 const d=density.slice().sort((a,b)=>a-b),peak=d[Math.floor(.87*(d.length-1))]
 let run=0,longest=0
 for(const n of density){run=n>=peak*.75?run+1:0;longest=Math.max(longest,run)}
 const style=Object.keys(weights).sort((a,b)=>weights[b]-weights[a])[0]
 const sustain=len>=140&&(longest>=7||len>=180&&d[d.length>>1]>.70*peak)&&peak>=14
 return {style,sec:Math.round(len),peak:+peak.toFixed(1),share:weights[style]/Object.values(weights).reduce((a,b)=>a+b,0),
     ln:h/notes.length,sustain,run:longest*7,layout:signature(masks.join('/'))}
}

export function families(rows){
 const groups=new Map(),sets=new Map()
 for(const a of rows){
   if(!groups.has(a.folder))groups.set(a.folder,new Set())
   groups.get(a.folder).add(a.audio)
 }
 for(const a of rows){
   const packed=groups.get(a.folder).size>=5||/\bvarious\b|^v\.?a\.?$/i.test(a.artist)||/\bpacks?\b|\bvol\.?\s*\d|dan\s*~|malody .*dan\b|\bcomplexes\b|\banthology\b|\bcollection\b/i.test(a.title)
   let name=(packed?a.diff:a.title).normalize('NFKC').toLowerCase()
   if(packed)name=name.replace(/^(?:extra|reg)-\d+\s+|^.*?-stage\s*\d+\s*-\s*/,'').split(/\s*\/\/|\s+~\s+/)[0]
   for(let j=0;j<4;j++){
     name=name.replace(/\[[^\]]*]/g,' ').replace(/\s*\((?:low|mid|high|low\/mid|mid\/high|marathon|full|\d+\s*bpm|[^()]*remix)\)\s*$/,'')
       .replace(/\s*\(?\s*(?:\d+(?:[.,]\d+)?x|x\d+(?:[.,]\d+)?)(?: rate)?\s*\)?$/,'').trim()
     if(packed)name=name.replace(/\s+(?:[01]\.\d{1,3}|4k|(?:chord)?jack|stamina|tech|speed|stream)$/,'')
   }
   const key=name.replace(/[^\p{L}\p{N}]+/gu,'')
   const tags=[a.audio?'a'+signature(a.folder.toLowerCase()+'/'+a.audio.toLowerCase()):null,a.layout?'l'+a.layout:null,
     key.length>=3&&!/^(?:(?:extra|reg|dan|stage|lv|level)\d+|alpha|beta|gamma|delta|epsilon|easy|normal|hard|insane|expert|another|extra|marathon|beginner|difficulty|vibro|4k|regular|jack|speed|tech|stream)$/.test(key)?'t'+signature(key):null].filter(Boolean)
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
