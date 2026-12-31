import {setsFromApi} from './packIndex.js'
import {readChart} from './chart.js?v=250'
import {localAudio,checkAudio} from './ratePractice.js'
import {tr} from './i18n.js'
const host='https://mirror.hinamizawa.ai/v3/osu/beatmaps/search/v2'
const statuses=['loved','ranked','pending','graveyard','approved','qualified']
const pageSize=48
export async function onlineSearch({text,status,sort,page=0},signal,request=fetch){
 const query=String(text||'').trim().slice(0,100)
 if(!Number.isSafeInteger(page)||page<0||page>9999)throw Error('请重新搜索')
 const key=sort==='recent'?'updated_desc':sort==='stars'?'favourites_desc':'plays_desc'
 const params=new URLSearchParams({query,mode:'3',status:statuses.includes(status)?status:'any',limit:String(pageSize),page:String(page),sort:key})
 let x
 try{
   const r=await request(host+'?'+params,{credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',
    signal:AbortSignal.any([signal,AbortSignal.timeout(16000)])})
   if(r.status===429)throw Error('busy')
   if(!r.ok||Number(r.headers.get('content-length'))>12582912)throw Error('invalid')
   x=await r.json()
   if(x.page!=null&&+x.page!==page||!Array.isArray(x.beatmapsets)||x.beatmapsets.length>100)throw Error('invalid')
 }catch(e){
   if(signal.aborted)throw new DOMException('Cancelled','AbortError')
   throw Error(e.message==='busy'?'搜索频繁，请稍后再试。':'镜像暂时无法访问，可以使用内置目录。')
 }
 const rows=x.beatmapsets.filter(a=>a&&!a.nsfw&&!a.deleted_at&&!a.availability?.download_disabled)
 const sets=[]
 for(const item of rows){
   try{
     const [a]=setsFromApi([item])
     if(!a.maps?.length)continue
     a.favourites=Number.isSafeInteger(item.favourite_count)?item.favourite_count:0
     sets.push(a)
   }catch{}
 }
 return {sets,page,more:page<9999&&x.beatmapsets.length>0&&(Number.isFinite(x.total_pages)?page+1<x.total_pages:x.beatmapsets.length>0)}
}
export function packPlayer(t,root,info,chooser){
 const audio=document.createElement('audio'),bar=document.getElementById('packNow')
 const name=bar.querySelector('b'),meter=bar.querySelector('progress')
 audio.preload='metadata';audio.volume=.4
 let active=0,owner='',picked=null,job=null,locationUrl='',started=0,stopGuard
 const setPlay=()=>{
   for(const b of root.querySelectorAll('[data-preview]')){
     const playing=active===+b.dataset.preview
     b.setAttribute('aria-pressed',String(playing))
     b.title=tr(playing?'停止试听':b.dataset.own?'试听本机音频':'从本机选择音频')
     b.setAttribute('aria-label',b.title)
   }
 }
 const stop=()=>{
   clearInterval(stopGuard)
   active=0;job?.abort();job=null
   audio.pause();audio.removeAttribute('src')
   if(locationUrl){audio.load();URL.revokeObjectURL(locationUrl);locationUrl=''}
   bar.hidden=true;meter.value=0;setPlay()
 }
 const start=async(row,file,ms=0,token)=>{
   if(token!==job||!active)return
   if(!file||file.size>100*1024*1024||!file.size||!(/\.(mp3|wav|ogg|m4a|flac|opus)$/i.test(file.name)))throw Error('请选择可播放的音频。')
   locationUrl=URL.createObjectURL(file)
   audio.src=locationUrl
   await new Promise((ok,no)=>{
     const abort=()=>finish(false),ready=()=>finish(true)
     const timeout=setTimeout(abort,6500)
     const finish=loaded=>{
       clearTimeout(timeout)
       audio.removeEventListener('loadedmetadata',ready);audio.removeEventListener('error',abort)
       token.signal.removeEventListener('abort',abort)
       loaded?ok():no(Error('音频读取失败'))
     }
     token.signal.addEventListener('abort',abort)
     audio.addEventListener('loadedmetadata',ready);audio.addEventListener('error',abort)
     audio.load()
   })
   if(token!==job||!active)return
   const len=Number.isFinite(audio.duration)?audio.duration:0
   started=ms>0&&ms/1000<len?ms/1000:len>30?len*.35:0
   meter.max=Math.min(20,len-started)||20;audio.currentTime=started
   await audio.play()
   if(token===job){name.textContent=row.title;bar.hidden=false;info.textContent=''}
 }
 const run=async(row,k,file)=>{
   if(t.playing){info.textContent=tr('打歌结束后可试听');return}
   stop();active=row.sid;owner=t.identity;setPlay()
   const token=job=new AbortController()
   stopGuard=setInterval(()=>{
     if(t.playing||t.identity!==owner||t.closed||!root.getClientRects().length||!root.querySelector('[data-preview="'+active+'"]'))stop()
   },200)
   try{
     if(file)return await start(row,file,0,token)
     const chart=[...(t.libraries.get(k)?.values()||[])].find(v=>v.sid===row.sid)
     if(!chart)throw Error('请选择本机音频。')
     const signal=AbortSignal.any([token.signal,AbortSignal.timeout(12000)])
     info.textContent=tr('正在准备试听')
     const raw=await readChart(chart,t.chartSource(chart),signal)
     const track=checkAudio(await localAudio(t,chart,raw,signal),raw)
     return await start(row,track,+raw.match(/^PreviewTime:\s*(\d+)/mi)?.[1]||0,token)
   }catch{if(job===token){stop();info.textContent=tr('请选择可播放的本机音频。');picked={row,k};document.getElementById('packChoose').hidden=false}}
 }
 audio.ontimeupdate=()=>{meter.value=Math.max(0,audio.currentTime-started);if(meter.value>=meter.max)stop()}
 audio.onended=stop;bar.querySelector('button').onclick=stop
 chooser.onchange=()=>{const file=chooser.files?.[0];chooser.value='';if(file&&picked)run(picked.row,picked.k,file)}
 document.getElementById('packChoose').onclick=()=>chooser.click()
 window.addEventListener('pagehide',stop)
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&active)stop()})
 return {
   refresh(){if(active&&!root.querySelector('[data-preview="'+active+'"]'))stop();else setPlay()},
   stop,
   play(row,k){
     document.getElementById('packChoose').hidden=true;info.textContent=''
     if(row.sid===active)return stop()
     if(row.local)return run(row,k)
     stop();picked={row,k};chooser.click()
   }
 }
}
