import {stampMs,sectionWindow} from './sectionPractice.js'
import {bridgeCan,installSong,resetSongReader,localClient} from './nativeSongs.js'
import {readChart} from './chart.js?v=250'
import {openFile,download} from './storage.js?v=250'
import {cleanName,songName,rateTag} from './rateChart.js'
import {byBpm,speedSteps,chartOverview,chartInfo,checkAudio,localAudio,renderPractice} from './ratePractice.js'
async function savePractice(file,filename,chart,signal,install){
 signal?.throwIfAborted()
 if(install){
   let state
   try{
     const timeout=AbortSignal.timeout(90000)
     const r=await installSong('practice',0,+chart.columns,file,signal?AbortSignal.any([signal,timeout]):timeout)
     state=r.state
   }catch{signal?.throwIfAborted()}
   if(state==='installed')return '已放入 Songs'
   if(state==='present')return 'Songs 中已有这份练习谱'
 }
 signal?.throwIfAborted()
 download(file,filename)
 return install?'写入 Songs 失败，已另存为 '+filename:'已生成 '+filename
}
export async function generatePractice(t,chart,{rate,keepPitch,signal:outer}){
 const owner=t.identity,job=new AbortController(),signal=outer?AbortSignal.any([job.signal,outer]):job.signal
 const scope=t.s,start=scope?.startedAt,training=scope?.active
 const stale=()=>signal.aborted||t.playing||t.sleeping||t.closed||t.identity!==owner||t.s!==scope||start!==t.s?.startedAt||training&&!t.s?.active
 const stop=setInterval(()=>{if(stale())job.abort()},150)
 try{
   const read=()=>AbortSignal.any([signal,AbortSignal.timeout(12000)])
   const source=await readChart(chart,t.chartSource(chart),read())
   const audio=await localAudio(t,chart,source,read())
   if(!audio)throw Error('请启动 PulseBridge 或选择原音频。')
   const file=await renderPractice(source,checkAudio(audio,source),[rate],{keepPitch,signal})
   if(stale())throw Error('已取消生成')
   const filename=cleanName(chart.title+' ['+chart.diff+']')+' '+rateTag(rate)+'.osz'
   const install=await bridgeCan('install')
   if(stale())throw Error('已取消生成')
   const message=await savePractice(file,filename,chart,signal,install)
   if(install&&message.includes('失败'))throw Error(message)
   return filename
 }catch(e){
   if(stale())throw Error('已取消生成')
   if(e.name==='TimeoutError')throw Error('谱面读取超时，请检查曲库连接。')
   throw e
 }finally{clearInterval(stop)}
}
export function rateTool(t){
 const el=id=>document.getElementById(id)
 const modal=el('rateDialog'),value=el('rateNumber'),msg=el('rateMessage'),make=el('rateMake'),choose=el('rateFile')
 const bar=el('rateProgress'),multi=el('rateMulti'),pitch=el('ratePitch'),end=el('rateEnd'),step=el('rateStep')
 const cut=el('rateCut'),start=el('rateStart'),stop=el('rateStop'),loops=el('rateLoops')
 const section=()=>{
   if(!cut.checked)return null
   const a=Math.round(+start.value*1000),b=Math.round(+stop.value*1000)
   if(![start,stop,loops].every(e=>e.checkValidity())||b-a<1000||b-a>120000)throw Error('请选择 1 至 120 秒的片段，重复 1 至 5 次。')
   return {start:a,end:b,repeats:+loops.value}
 }
 const list=el('rateList'),info=el('rateInfo'),cancel=el('rateCancel')
 const bpm=el('rateBpm'),less=el('rateLess'),more=el('rateMore')
 const presets=[...modal.querySelectorAll('[data-rate]')]
 const retry=el('rateRetry'),connect=el('rateConnect')
 let chart,source,local,stats,controller,opening,owner,job=0,automatic=false
 const canRetry=()=>{retry.hidden=false;connect.hidden=!localClient||automatic}
 const active=version=>version===job&&modal.open&&owner===t.identity
 const read=()=>{
  if(!value.value&&bpm.value&&stats?.base)throw Error('目标 BPM 超出倍速范围。')
  if(!value.checkValidity())throw Error('倍速范围为 0.50–2.00。')
  if(cut.checked)section()
  if(!multi.checked)return +value.value===1&&!cut.checked?[]:[+value.value]
  if(!end.checkValidity()||!step.checkValidity())throw Error('请检查结束倍速和步长。')
  const speeds=speedSteps(+value.value,+end.value,+step.value)
  return speeds.length>1?speeds:[]
 }
 function enable(keepInput=false){
   const working=!!controller
   el('rateSlots').hidden=!multi.checked
   el('rateSection').hidden=!cut.checked
   el('ratePreviewTime').textContent=cut.checked?stampMs(+start.value*1000)+'–'+stampMs(+stop.value*1000):''
   cancel.hidden=bar.hidden=!working
   for(const b of [value,multi,pitch,end,step,cut,start,stop,loops,...presets])b.disabled=working
   choose.disabled=working||!source
   less.disabled=working||+value.value<=.5
   more.disabled=working||+value.value>=2
   bpm.disabled=working||!stats?.base
   el('rateBpmGroup').hidden=!stats?.base
   el('rateOriginal').textContent=stats?.base?'1.00×  '+Number(stats.base.toFixed(2))+' BPM':''
   el('rateBpmName').textContent=stats&&stats.high-stats.low>.01?'主 BPM':'目标 BPM'
   if(!keepInput)bpm.value=stats?.base&&value.checkValidity()?String(Number((stats.base*(+value.value)).toFixed(2))):''
   bpm.setAttribute('aria-invalid',String(!!keepInput&&!value.value))
   for(const b of presets)b.setAttribute('aria-pressed',String(+b.dataset.rate===+value.value))
   let rates=[]
   info.textContent=''
   try{
     const part=cut.checked&&stats?sectionWindow(stats.notes,section()):null
     rates=read()
     if(stats&&rates.length){
       if(!part)info.textContent=chartOverview(stats,rates[0])
       else{
         const duration=r=>(part.span*part.repeats/1000/r).toFixed(1)
         const length=rates.length===1?duration(rates[0]):duration(Math.max(...rates))+'–'+duration(Math.min(...rates))
         info.textContent=stats.columns+'K　'+part.count*part.repeats+' notes　LN '+part.holds*part.repeats+'　'+length+' s'
       }
     }
     list.textContent=multi.checked?rates.map(r=>rateTag(r).replace('x','×')).join(' / '):''
     if(!rates.length)list.textContent=multi.checked?'起止倍速请设为不同值。':'请选择原速以外的倍速。'
   }catch(e){list.textContent=e.message}
   make.disabled=working||!local||!source||!rates.length
   choose.textContent=local?'更换音频':'选择本地音频'
   make.textContent=working?'正在生成':automatic?(rates.length>1?'生成并安装 '+rates.length+' 张':'生成并安装'):rates.length>1?'生成 '+rates.length+' 张':'生成练习谱'
 }
 function close(){
   job++;controller?.abort();opening?.abort()
   controller=opening=local=source=chart=stats=null
   automatic=false;retry.hidden=connect.hidden=true
 }
 function setFile(f){
   local=checkAudio(f,source)
   retry.hidden=connect.hidden=true
   msg.textContent=''
   choose.title=f.name
   msg.setAttribute('translate','no')
   enable()
 }
 function message(s){
   msg.removeAttribute('translate')
   msg.textContent=s
 }
 modal.addEventListener('close',close)
 modal.addEventListener('cancel',()=>controller?.abort())
 el('rateClose').onclick=()=>modal.close()
 cancel.onclick=()=>{controller?.abort();controller=null;job++;message('已取消');enable()}
 for(const node of [value,multi,end,step,cut,start,stop,loops])node.oninput=()=>enable()
 const shift=delta=>{value.value=String(Math.max(.5,Math.min(2,((+value.value||1)*1000+delta)/1000)).toFixed(3)*1);enable()}
 less.onclick=()=>shift(-50);more.onclick=()=>shift(50)
 bpm.oninput=()=>{value.value=String(byBpm(stats,bpm.valueAsNumber)??'');enable(true)}
 bpm.onchange=()=>{if(value.value)enable()}
 for(const b of presets)b.onclick=()=>{value.value=b.dataset.rate;enable()}
 choose.onclick=async()=>{
   const version=job
   try{
     const f=await openFile('.mp3,.ogg,.wav,.flac,.opus,.m4a,.aac')
     if(active(version)){opening?.abort();local=null;setFile(f)}
   }catch(e){if(e.name!=='AbortError'&&active(version)){message(e.message);enable()}}
 }
 make.onclick=async()=>{
   if(controller||!local||!source||!chart||!active(job))return
   if(t.ratePending||controller){message('倍速谱正在生成。');return}
   if(t.playing){message('请在这局结束后生成。');return}
   let rates
   try{rates=read()}catch{enable();return}
   if(!rates.length)return
   controller=new AbortController()
   const {signal}=controller,version=job
   bar.value=0;bar.dataset.stage='';enable()
   const scope=t.s,training=scope?.active,watch=setInterval(()=>{if(t.playing||t.sleeping||t.closed||t.identity!==owner||scope!==t.s||training&&!t.s?.active)working.abort()},125)
   const working=controller;t.ratePending=working
   try{
     message('正在处理本地音频')
     const file=await renderPractice(source,local,rates,{keepPitch:pitch.checked,section:section(),signal,onProgress:(fraction,at)=>{
       if(!signal.aborted&&active(version)){
          bar.value=fraction
          const tag=at+' / '+rates.length
          if(bar.dataset.stage!==tag){bar.dataset.stage=tag;message('正在处理本地音频　'+tag)}
       }
     }})
     if(!active(version)||signal.aborted||t.playing)return
     const tag=(cut.checked?start.value+'-'+stop.value+'s-'+loops.value+'x ':'')+rateTag(rates[0])+(rates.length>1?'-'+rateTag(rates.at(-1)):'')
     const filename=cleanName(chart.title+' ['+chart.diff+']')+' '+tag+'.osz'
     if(automatic)message('正在写入 Songs')
     const result=await savePractice(file,filename,chart,signal,automatic)
     if(active(version)&&!signal.aborted)message(result)
   }catch(e){if(active(version)&&!signal.aborted)message(e.message||'生成失败，请检查音频和谱面。')}
   finally{
     clearInterval(watch)
     if(t.ratePending===working)t.ratePending=false
     if(version===job){if(signal.aborted)message('已取消生成');controller=null;enable()}
   }
 }
 return async(md,suggest,part,keepPitch)=>{
   const a=t.catalog.get(md)
   if(!a)throw Error('请先连接原谱。')
   close()
   let version=job
   chart=a;owner=t.identity;choose.title=''
   const speed=Number.isFinite(suggest)?suggest:{DT:1.5,NC:1.5,HT:.75,DC:.75}[suggest]
   value.value=speed??t.config?.practiceRate??1.1
   multi.checked=false;pitch.checked=keepPitch??!!t.config?.practicePitch
   cut.checked=!!part;start.value=(part?.start||0)/1000;stop.value=(part?.end||15000)/1000;loops.value=part?3:1
   opening=new AbortController()
   const signal=opening.signal
   el('rateTitle').textContent=a.title+' ['+a.diff+']'
   message('读取谱面中')
   retry.onclick=()=>{
     if(!active(version)||controller||retry.hidden)return
     resetSongReader()
     opening?.abort();local=source=stats=null
     opening=new AbortController()
     version=++job
     load(opening.signal,version)
   }
   modal.showModal()
   await load(signal,version)
   async function load(signal,version){
    retry.hidden=connect.hidden=true
    message('读取谱面中');enable()
    try{
     const install=await bridgeCan('install',true)
     if(!active(version)||signal.aborted)return
     automatic=install
     const raw=await readChart(a,t.chartSource(a),AbortSignal.any([signal,AbortSignal.timeout(12000)]))
     if(!active(version))return
     const filename=songName(raw)
     stats=chartInfo(raw)
     if(!part){
       start.value=Math.max(0,Math.floor(stats.start/1000))
       stop.value=Math.max(+start.value+1,Math.min(+start.value+15,Math.ceil(stats.end/1000)+1))
     }
     source=raw
     message('读取音频中')
     enable()
     const audio=await localAudio(t,a,raw,AbortSignal.any([signal,AbortSignal.timeout(12000)])).catch(()=>null)
     if(!active(version)||signal.aborted)return
     if(audio)setFile(audio)
     else{message('选择原音频　'+filename);canRetry()}
    }catch(e){if(active(version)&&!signal.aborted){message(e.name==='TimeoutError'?'读取超时，请重试。':e.message);canRetry()}}
   }
 }
}
