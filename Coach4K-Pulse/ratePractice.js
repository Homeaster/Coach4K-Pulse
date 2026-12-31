import {parseNotes,safe,songDir} from './chart.js?v=250'
import {rateChart,rateTag,songName} from './rateChart.js'
import {cutChart,cutAudio} from './sectionPractice.js'
import {decodePractice,changeTempo,packFiles} from './rateArchive.js'
const encode=new TextEncoder()
const bytesMax=100*1024*1024
export function speedSteps(from,to=from,step=.05){
 if(![from,to,step].every(Number.isFinite)||Math.min(from,to)<.5||Math.max(from,to)>2)throw Error('倍速范围为 0.50–2.00。')
 const a=Math.round(from*1000),b=Math.round(to*1000),d=Math.round(step*1000)
 if(d<1||d>1500)throw Error('请输入有效步长。')
 const values=[]
 for(let v=a;a<=b?v<=b:v>=b;v+=(a<=b?d:-d)){
   values.push(v/1000)
   if(values.length>16)throw Error('每次最多生成 16 档。')
 }
 if(values.at(-1)!==b/1000)values.push(b/1000)
 if(values.length>16)throw Error('每次最多生成 16 档。')
 return values
}
export function chartInfo(raw){
 const {columns,notes}=parseNotes(raw)
 const header=raw.split('[HitObjects]')[0],timing=header.split('[TimingPoints]')[1]?.split(/\r?\n\[/)[0]||''
 let end=0,start=Infinity,holds=0
 for(const [ms,,tail] of notes){start=Math.min(ms,start);end=Math.max(tail,ms,end);if(tail>0)holds++}
 const points=[]
 for(const line of timing.trim().split(/\r?\n/)){
   const c=line.split(','),ms=Number(c[0]),bpm=60000/Number(c[1])
   if(Number.isFinite(ms)&&Number.isFinite(bpm)&&bpm>0&&(c[6]==null||+c[6]!==0))points.push({ms,bpm})
 }
 points.sort((a,b)=>a.ms-b.ms)
 const spans=new Map()
 let base=0,longest=-1,low=Infinity,high=0
 for(let i=0;i<points.length;i++){
   const {ms,bpm}=points[i]
   const duration=Math.min(end,points[i+1]?.ms??end)-Math.max(start,i?ms:start)
   if(duration<0||duration===0&&end>start)continue
   low=Math.min(low,bpm);high=Math.max(high,bpm)
   const key=bpm.toFixed(2),span=(spans.get(key)||0)+duration
   spans.set(key,span)
   if(span>longest){longest=span;base=bpm}
 }
 return {columns,start,end,holds,notes,count:notes.length,low:high?low:0,high,base}
}
export function byBpm(stats,target){
 if(!Number.isFinite(target)||!stats?.base)return null
 const speed=Math.round(1000*target/stats.base)/1000
 return speed>=.5&&speed<=2?speed:null
}
export function chartOverview(stats,speed){
 let output=stats.columns+'K　'+stats.count.toLocaleString('en-US')+' notes　LN '+stats.holds.toLocaleString('en-US')
 if(stats.low){
   const s=b=>String(Number((b*speed).toFixed(2)))
   output+='　'+s(stats.low)+(s(stats.high)===s(stats.low)?'':'–'+s(stats.high))+' BPM'
 }
 const seconds=Math.round((stats.end-stats.start)/speed/1000)
 return output+'　'+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
}
export function checkAudio(file,source){
 if(!file?.name||file.name.toLowerCase()!==songName(source).toLowerCase())throw Error('请选择与谱面同名的原音频。')
 if(!file.size||file.size>bytesMax)throw Error('请选择 100 MB 以内的音频。')
 return file
}
export async function localAudio(t,chart,source,signal,host=location,request=fetch){
 const name=songName(source),folder=songDir(chart.folder)
 if(!safe(folder)||!safe(name))return null
 if(t.songs?.getDirectoryHandle){
   const dir=await t.songs.getDirectoryHandle(folder)
   return (await dir.getFileHandle(name)).getFile()
 }
 let response
 if(chart.file){
   const {nativeSong}=await import('./nativeSongs.js')
   response=await nativeSong('audio',folder,chart.file,signal)
 }
 if(!response?.ok||response.status===204){
   await response?.body?.cancel()
   if(!['http:','https:'].includes(host.protocol)||!['localhost','127.0.0.1','[::1]'].includes(host.hostname))return null
   const path='/Songs/'+encodeURIComponent(folder)+'/'+encodeURIComponent(name)
   response=await request(path,{credentials:'omit',cache:'no-store',redirect:'error',signal})
 }
 if(!response.ok||response.redirected||Number(response.headers.get('content-length'))>bytesMax){
    await response.body?.cancel()
    return null
 }
 const mime=response.headers.get('content-type')||''
 if(mime&&!/^(?:audio\/|application\/(?:octet-stream|ogg))/i.test(mime)){
    await response.body?.cancel()
    return null
 }
 const r=response.body?.getReader()
 if(!r)return null
 const chunks=[]
 let size=0
 for(;;){
    const {value,done}=await r.read()
    if(done)break
    size+=value.byteLength
    if(size>bytesMax){await r.cancel();return null}
    chunks.push(value)
 }
 return size?new File(chunks,name,{type:mime}):null
}
export async function renderPractice(raw,audio,rates,{keepPitch=false,onProgress=()=>{},signal,section}={}){
 if(!Array.isArray(rates)||!rates.length||rates.length>16||new Set(rates.map(rateTag)).size!==rates.length)throw Error('请选择不同的倍速。')
 checkAudio(audio,raw)
 signal?.throwIfAborted()
 const part=section?cutChart(raw,section):null
 const converted=rates.map(r=>rateChart(part?.raw||raw,r))
 let decoded=await decodePractice(await audio.arrayBuffer(),signal)
 if(part)decoded=cutAudio(decoded,part)
 let audioBytes=0
 const files=[]
 for(const [i,rate] of rates.entries()){
   signal?.throwIfAborted()
   const name=rates.length>1?'-'+rateTag(rate):''
   const ogg='practice'+name+'.ogg'
   const score=converted[i].replace('AudioFilename: practice.ogg','AudioFilename: '+ogg)
   onProgress(i/rates.length,i+1)
   const encoded=await changeTempo(decoded,rate,p=>onProgress((i+p)/rates.length,i+1),signal,keepPitch)
   audioBytes+=encoded.data.size
   if(audioBytes>512*1024*1024)throw Error('成品超过 512 MB，请减少档位。')
   files.push({name:'Practice'+name+'.osu',data:encode.encode(score)},{...encoded,name:ogg})
 }
 signal?.throwIfAborted()
 return packFiles(files)
}
