import {pageControls} from './pageJump.js'
import {packInstall} from './packInstall.js'
import {keyModes,keyModeLabel,experimentalMode} from './keymode.js'
import {coverControls} from './packCovers.js'
import {onlineSearch,packPlayer} from './packExplore.js'
import {setsFromApi,installed,setPage,packPage} from './packIndex.js'
import {cachedList,cleanIndex,indexOnline,loadOnline,validPack} from './packOnline.js'
import {catalogue,catalogueDate} from './packData.js'
import {download,openFile} from './storage.js?v=250'
import {categories,loadShelf,selectPacks,recommended,needs} from './packShelf.js'
import {seriesGroups,topicOf} from './packSeries.js'
import {renderGuides,orderSeries,showSeries,featureMarkup,tableMarkup,topicName} from './packViews.js'
import {planFiles,batchControl} from './packBatch.js'
import {officialGroups} from './officialGroups.js'
import {locale} from './i18n.js'
const names={mirror:'联网结果',all:'全部练习包',verified:'官网核对',series:'系列精选',loved:'Loved 练习包',monthly:'Loved 精选',numbered:'官方编号包',...categories,other:'其他',custom:'导入清单',online:'官网曲包',top:'Loved 热门',basket:'待下载'}
for(let i=0;i<12;i++)names['LR'+(117-i*4)]='2026-'+String(12-i).padStart(2,'0')
names.L33='2025 年度精选'
const cacheKey='officialPacks:1'
const shortDate=at=>new Date(at).toLocaleDateString('sv-SE')
const count=n=>n.toLocaleString('en-US')
export function packControl(t,{esc,openLocal,fail,clipboard,tips,modal}){
 const el=id=>document.getElementById(id)
 const g=el('packKind'),k=el('packMode'),only=el('packMissing'),link=el('packLink'),target=el('packRows')
 const period=el('packPeriod'),notice=el('packOnlineStatus'),meter=el('packLoading'),search=el('packQuery'),picks=el('packPicks')
 const feedback=el('packNotice'),sort=el('packSort'),filter=el('packStatus'),pager=el('packPager')
 let current=[],group='all',landing=true,profile,custom=[],customTag='',index,cached,task,initial=false
 let page=0,shelf,shelfKey=0,loading=false,expanded=false,path='',ticket=0,queue=[],featured=[],visible=[]
 const player=packPlayer(t,target,feedback,el('packAudio'))
 const hit=el('packHit'),perPage=el('packSize')
 const covers=coverControls([picks,target])
 const parseSize=v=>[20,40,80,200].includes(+v)?+v:40
 try{perPage.value=String(parseSize(localStorage.getItem('pulsePackLimit')))}catch{}
 perPage.onchange=()=>{
   page=0
   try{localStorage.setItem('pulsePackLimit',perPage.value)}catch{}
   if(pageData)displayPage(...pageData)
 }
 let mirror=null,remoteJob=null,layout='cards'
 const stale=()=>!!mirror&&(search.value.trim()!==mirror.text||filter.value!==mirror.status||sort.value!==mirror.sort)
 function cancelSearch(){
   remoteJob?.abort();remoteJob=null
   el('packSearch').textContent='联网搜索';el('packMore').disabled=stale();hit.textContent=''
 }
 try{
   layout=localStorage.getItem('pulseShelfLayout')==='list'?'list':'cards'
 }catch{}
 const setLayout=value=>{
   layout=value
   for(const b of document.querySelectorAll('[data-grid]'))b.setAttribute('aria-pressed',String(b.dataset.grid===value))
   target.classList.toggle('cards',value==='cards')
 }
 setLayout(layout)
 let shownSeries=[]
 let activeTag=''
 const groups=officialGroups({open:entry=>{activeTag=entry.tag;goTo('numbered')},add:list=>add(list),fail})
 let renderStamp='',backGroup='all'
 const basket=batchControl(t,()=>draw(),()=>{feedback.textContent='清单暂存在本页'})
 const renderIndex=()=>{
   if(!index)return
   const items=index.packs.map(row=>new Option(row.name,row.tag))
   if(index.api)items.unshift(new Option('Loved Top 50','top'))
   period.replaceChildren(...items)
   if(cached&&items.some(o=>o.value===cached.tag))period.value=cached.tag
   el('packLive').hidden=false
 }
 const restore=async()=>{
   const previous=await t.cache.get('local',cacheKey).catch(()=>null)
   if(!previous||task||index)return
   try{index=cleanIndex(previous.index)}catch{return}
   cached=cachedList(previous.cached)
   renderIndex()
   draw()
 }
 const save=async()=>{
   try{await t.cache.put('local',cacheKey,{index,cached})}
   catch{notice.textContent='已载入，本次目录仅在当前页面有效。'}
 }
 const topics=el('packTopics')
 const setOptions=(mode,byMode)=>{
   if(landing&&!path)group=!search.value.trim()&&shelf?.series.length?'series':'all'
   const tags=new Set(shelf?.items.flatMap(a=>a.labels)||[])
   if(shelf?.items.some(a=>a.other))tags.add('other')
   const groups=seriesGroups.filter(key=>key==='LN'||key===group||tags.has(key))
   for(const key of groups)tags.add(key)
   const values=Object.keys(names).filter(key=>key==='mirror'&&mirror||key==='all'||key==='verified'&&shelf?.verified.length||key==='basket'&&queue.length||key==='series'&&shelf?.series.length||
     key==='numbered'&&activeTag||key==='monthly'&&byMode.some(a=>a.status==='loved')||key==='custom'&&custom.length||key==='loved'&&shelf?.items.some(v=>v.status==='loved')||
     tags.has(key)||byMode.some(x=>x.groups.includes(key)&&key!=='loved')||
     cached&&(key==='top'&&cached.tag==='top'||key==='online'&&cached.tag!=='top'))
   if(!values.includes(group))group='all'
   const token=mode+'|'+locale()+'|'+values.join(',')
   if(renderStamp!==token){
     renderStamp=token
     g.replaceChildren(...values.map(key=>new Option(names[key],key)))
   }
   g.value=group
   const stamp=locale()+'|'+groups.join(',')
   if(topics.dataset.list!==stamp){
     topics.dataset.list=stamp
     topics.replaceChildren(...groups.map(key=>{
       const b=document.createElement('button')
       b.type='button';b.className='small';b.dataset.topic=key;b.textContent=topicName(key)
       return b
     }))
   }
   topics.hidden=!groups.length
   const currentTopic=groups.includes(group)?group:''
   for(const b of topics.children)b.setAttribute('aria-pressed',String(b.dataset.topic===currentTopic))
   return currentTopic
 }
 function clearFilters(){
    search.value='';filter.value='';sort.value='maxStars';only.checked=false;page=0
 }
 const directLink=el('packQuickDownload')
 const installs=packInstall({pane:el('packPane'),mode:k,tips,modal,
   queued:()=>queue.map(x=>x.sid),titleOf:sid=>shelf?.index.get(sid)?.title||queue.find(v=>v.sid===sid)?.title,
   onDone(ids){
     const found=ids.filter(sid=>basket.has(sid))
     if(found.length)basket.remove(found)
     if(!ids.length)installation=null
     draw()
   }
 })
 function quickLink(){
   const first=queue[0]
   directLink.hidden=!first
   if(!first){delete directLink.dataset.download;return}
   directLink.dataset.download=String(first.sid);directLink.title=first.title
   directLink.dataset.count=String(queue.length)
 }
 let pageData,installation
 function displayPage(local,monthly,matches){
   pageData=[local,monthly,matches]
   const size=parseSize(perPage.value)
   const pages=Math.max(1,Math.ceil(current.length/size))
   page=Math.max(0,Math.min(page,pages-1))
   visible=current.slice(page*size,page*size+size)
   const active=visible.filter(needs)
   const canReset=!loading&&group!=='mirror'&&(search.value.trim()||filter.value||only.checked)
   const blank=loading?'正在读取曲包':matches&&only.checked?'当前范围已收录':'该键数暂无匹配曲包'
   const markup=current.length?tableMarkup(visible,+k.value,esc,t.config.columns===+k.value,monthly,local):
     '<div class="jBlank">'+blank+(canReset?'　<button class="link" data-clear-pack-filters>清空筛选</button>':'')+'</div>'
   if(target._view!==markup){
     const opened=Array.from(target.querySelectorAll('details[open]'),e=>e.closest('tr').dataset.packId)
     target._view=markup
     target.innerHTML=markup
     for(const id of opened){const d=target.querySelector('tr[data-pack-id="'+id+'"] details');if(d)d.open=true}
   }
   for(const input of target.querySelectorAll('[data-basket]')){
     const selected=!input.disabled&&basket.has(+input.dataset.basket)
     if(input.checked!==selected)input.checked=selected
   }
   installs.paint()
   covers.paint()
   player.refresh()
   const check=el('packPageCheck')
   if(check){
     check.disabled=!active.length
     check.checked=active.length>0&&active.every(x=>basket.has(x.sid))
     check.indeterminate=!check.checked&&active.some(x=>basket.has(x.sid))
   }
   pageControls(pager,page,current.length,size,true)
 }
 function draw(){
   const mode=+k.value
   if(!mode||shelfKey!==mode)return
   el('packModeInfo').hidden=!experimentalMode(mode)
   const library=t.libraries.get(mode),exclusion=t.excluded
   if(!installation||installation.library!==library||installation.size!==library?.size||installation.exclusion!==exclusion||installation.choices!==t.choices||installation.columns!==t.config.columns){
     installation={library,size:library?.size,exclusion,choices:t.choices,columns:t.config.columns,data:installed(t,mode)}
   }
   const local=installation.data
   for(const sid of installs.installed()){
     const old=local.get(sid)
     if(!old?.blocked&&!old?.downloaded)local.set(sid,{...old,downloaded:true})
   }
   const official=groups(mode,local,activeTag)
   const byMode=catalogue.filter(x=>x.keys.includes(mode))
   const series=shelf?.series||[]
   const curated=new Set(series.flatMap(s=>s.entries.map(a=>a.sid)))
   const saved=selectPacks(basket.rows(shelf?.index),mode,local,{sort:'order'})
   queue=saved.filter(x=>needs(x)&&!installs.done(x.sid))
   quickLink()
   if(!loading&&shelf&&queue.length<saved.length)basket.remove(saved.filter(v=>!needs(v)).map(v=>v.sid))
   const topic=setOptions(mode,byMode)
   const ranked=shelf?recommended(t,mode,shelf,local):[]
   shownSeries=[...series,...ranked.filter(p=>p.single)]
   const available=expanded?orderSeries(topic?series.filter(p=>topicOf(p)===topic):series,mode):orderSeries(ranked.slice(0,4),mode,false)
   const focus=path&&shownSeries.find(p=>p.id===path)
   el('packHeadline').textContent=!expanded?'推荐练习包':available.length?'系列精选':'练习包目录'
   el('packMeta').textContent=loading?'正在读取曲包':available.length+' 个系列'
   el('packMeta').hidden=(!expanded||!available.length)&&!loading
   el('packExpand').hidden=!series.length&&!expanded
   link.hidden=group==='numbered'&&el('packOfficial').open
   el('packExpand').textContent=expanded?'回到推荐':'全部系列'
   el('packExpand').setAttribute('aria-expanded',String(expanded))
   picks.hidden=!available.length
   const tiles=showSeries(available,null,esc,expanded&&!topic,mode)
   if(picks._tiles!==tiles){
      const view=mode+'/'+(expanded?topic||'all':'recommended')
      const offset=picks.dataset.view===view?picks.scrollTop:0
      picks._tiles=tiles;picks.dataset.view=view;picks.innerHTML=tiles;picks.scrollTop=offset
   }
   const activeTile=picks.querySelector('[aria-pressed="true"]')
   if(activeTile?.dataset.practicePack!==focus?.id){
     activeTile?.setAttribute('aria-pressed','false')
     if(focus)picks.querySelector('[data-practice-pack="'+CSS.escape(focus.id)+'"]')?.setAttribute('aria-pressed','true')
   }
   covers.paint()
   const feature=el('packFeature')
   featured=focus?selectPacks(focus.entries,mode,local,{sort:'maxStars'}):[]
   feature.hidden=!focus
   feature.innerHTML=focus?featureMarkup(focus,featured,esc):''
   el('packGuides').innerHTML=renderGuides(mode,new Set(series.map(x=>x.id)),esc)
   el('packPosts').hidden=!el('packGuides').childElementCount
   const remote=group==='online'||group==='top',monthly=/^LR?\d+$/.test(group)
   const category=group==='numbered'?official?.tag:group==='custom'?customTag:remote?cached?.tag:group
   const direct=path?focus:null
   const fallback=byMode.filter(a=>a.groups.includes('practice')&&(group==='all'||a.groups.includes(group)))
   const live=group==='mirror'&&!!mirror
   el('packBack').hidden=!live&&!path
   el('packMore').hidden=!live||!mirror.more
   el('packMore').disabled=!!remoteJob||live&&stale()
   if(!live&&!remoteJob)hit.textContent=''
   const list=live?mirror.sets:direct?direct.entries:group==='numbered'?official?.sets||[]:group==='monthly'?byMode.filter(x=>x.status==='loved'):group==='basket'?queue:group==='custom'?custom.map(a=>shelf?.index.get(a.sid)||a):remote?cached?.sets||[]:monthly?byMode.filter(x=>x.groups.includes(group)):
       !shelf?fallback:group==='verified'?shelf.verified:group==='loved'?shelf.items.filter(a=>a.status==='loved'):group==='series'?shelf.items.filter(a=>curated.has(a.sid)):
       shelf.items
   const order=group==='basket'?'order':sort.value
   const items=selectPacks(list,mode,local,{category:!direct&&shelf&&(group==='other'||Object.hasOwn(categories,group))?group:'',status:filter.value,query:live?'':search.value,sort:order})
   const missing=items.filter(needs)
   current=only.checked?missing:items
   const singles=live||monthly||remote||['monthly','custom','numbered'].includes(group)
   const totalMaps=current.every(x=>x.available)?count(current.reduce((n,x)=>n+x.available,0))+' 个难度　':''
   el('packSummary').textContent=count(current.length)+(singles?' 个谱集':' 个包')+'　'+totalMaps+'缺 '+count(missing.length)+' 个'
   el('packListTitle').textContent=live?(mirror.text||'osu!mania')+' / '+mode+'K':direct?direct.title:group==='numbered'?'osu!mania '+official?.tag:group==='basket'?'待下载':singles?'曲包内容':'练习包目录'
   el('packCount').textContent=count(queue.length)
   el('packQueue').setAttribute('aria-pressed',String(group==='basket'))
   el('packQueue').disabled=!queue.length
   el('packAdd').hidden=group==='basket'
   const notQueued=missing.reduce((n,x)=>n+Number(!basket.has(x.sid)),0)
   el('packAdd').disabled=!notQueued
   el('packAdd').textContent=notQueued?(locale()==='en'?'Add all missing ':'加入全部缺包 ')+count(notQueued):(locale()==='en'?'Add all missing':'加入全部缺包')
   el('packSave').disabled=!missing.length
   for(const id of ['packClear','packCopy','packExport'])el(id).hidden=!queue.length
   sort.disabled=order==='order'
   if(live)link.hidden=true
   link.href=packPage(category)
   link.textContent=/^(?:LR?|SM)\d+$/.test(category)?'官网整包下载 ↗':'全部 Loved 曲包 ↗'
   el('packDate').textContent=live?'Hinamizawa':group==='custom'?'已载入清单':remote?(category==='top'?'Loved':category)+'　'+shortDate(cached.at):'目录更新　'+(shelf?.date||catalogueDate)
   displayPage(local,singles,items.length)
 }
 function redraw(){
   if(t.identity!==profile||!initial){
     cancelSearch();mirror=null
     profile=t.identity;landing=true;group='all';path='';k.value=String(t.config.columns);clearFilters()
     if(!initial){initial=true;restore().catch(fail)}
   }
   const mode=+k.value
   installs.start()
   if(shelfKey!==mode){
     pageData=null
     shelf=undefined;shelfKey=mode;activeTag='';loading=true;expanded=seriesGroups.includes(group);path='';page=0
     const id=++ticket
     basket.select(profile,mode)
     loadShelf(mode).then(v=>{
       if(id!==ticket)return
       shelf=v;loading=false;draw()
     }).catch(()=>{if(id!==ticket)return;loading=false;feedback.textContent='曲包目录读取失败。';draw()})
   }else basket.select(profile,mode)
   draw()
 }
 k.replaceChildren(...keyModes.map(n=>new Option(keyModeLabel(n),String(n))))
 const goTo=(value,reset=true,initialList=false)=>{
   landing=initialList
   cancelSearch()
   if(reset)clearFilters()
   if(seriesGroups.includes(value))expanded=true
   group=value;path='';feedback.textContent='';page=0;redraw()
 }
 const show=(id)=>{
   if(!shownSeries.some(p=>p.id===id))return
   const selected=shownSeries.find(p=>p.id===id)
   if(id===path)return goTo(group,true,landing)
   cancelSearch();path=id
   if(!expanded||topicOf(selected)!==group)group='series'
   clearFilters();draw()
   const panel=el('packFeature')
   const box=panel.getBoundingClientRect()
   if(!panel.hidden&&(box.top<0||box.bottom>innerHeight))panel.scrollIntoView({block:'start'})
 }
 const add=list=>{
   const n=basket.add(list)
   feedback.textContent=n?'已加入 '+count(n)+' 个包':'已在清单中'
   draw()
 }
 const explore=async more=>{
   if(remoteJob)cancelSearch()
   if(more&&stale())return
   const query=more?mirror:{text:search.value.trim(),status:filter.value,sort:sort.value,page:-1,sets:[]}
   if(!query||more&&!query.more)return
   const owner=t.identity,key=+k.value
   const ctrl=remoteJob=new AbortController()
   el('packSearch').textContent='取消搜索';el('packMore').disabled=true;hit.textContent='正在搜索'
   try{
     const rows=new Map(query.sets.map(a=>[a.sid,a]))
     let cursor=query.page,hasMore=true,found=0
     do{
       const result=await onlineSearch({...query,page:++cursor},ctrl.signal)
       if(ctrl.signal.aborted||owner!==t.identity||key!==+k.value)return
       const before=rows.size
       for(const a of result.sets){
         if(rows.has(a.sid))continue
         rows.set(a.sid,a)
         if(a.keys.includes(key)&&(query.status!=='unranked'||!['ranked','approved'].includes(a.status)))found++
       }
       hasMore=result.more&&(!result.sets.length||rows.size>before)
     }while(!found&&hasMore&&cursor<query.page+3)
     mirror={...query,page:cursor,more:hasMore,sets:[...rows.values()]}
     landing=false;group='mirror';path='';page=0
     draw()
     hit.textContent=found?'新增 '+found+' 个谱集':hasMore?'这批没有匹配难度':'已显示全部'
     const size=parseSize(perPage.value)
     if(more&&current.length>size){page=Math.max(0,Math.floor((current.length-found)/size));draw()}
   }catch(e){if(!ctrl.signal.aborted)hit.textContent=e.message}
   finally{
     if(remoteJob!==ctrl)return
     remoteJob=null
     if(ctrl.signal.aborted)hit.textContent=''
     el('packSearch').textContent='联网搜索';el('packMore').disabled=stale()
   }
 }
 el('packSearch').onclick=()=>remoteJob?cancelSearch():explore(false)
 el('packMore').onclick=()=>explore(true)
 el('packBack').onclick=()=>{if(path)return goTo(group,true,landing);goTo('all');mirror=null;redraw()}
 search.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();if(group==='mirror')explore(false);else{page=0;draw()}}}
 for(const b of document.querySelectorAll('[data-grid]'))b.onclick=()=>{
   setLayout(b.dataset.grid);try{localStorage.setItem('pulseShelfLayout',layout)}catch{}
 }
 g.onchange=()=>goTo(g.value)
 k.onchange=()=>{
   const live=group==='mirror'
   goTo(live||seriesGroups.includes(group)?group:'all',false,landing)
   if(live&&stale())hit.textContent='按回车搜索'
 }
 only.onchange=()=>{page=0;draw()}
 filter.onchange=sort.onchange=()=>{if(group==='mirror')return explore(false);page=0;draw()}
 search.oninput=()=>{cancelSearch();if(group==='mirror'){hit.textContent='按回车搜索';return}page=0;draw()}
 topics.onclick=e=>{
   const key=e.target.closest('button')?.dataset.topic
   if(!key)return
   expanded=true;goTo(group===key&&!path?'all':key)
 }
 el('packExpand').onclick=()=>{expanded=!expanded;goTo('series',true,true)}
 picks.onclick=el('packGuides').onclick=e=>{
   const id=e.target.closest('[data-practice-pack]')?.dataset.practicePack
   if(id)show(id)
 }
 el('packFeature').onclick=e=>{if(e.target.closest('[data-series-add]'))add(featured)}
 el('packQueue').onclick=()=>{if(group==='basket')goTo(backGroup);else{backGroup=group;goTo('basket')}}
 el('packAdd').onclick=()=>add(current)
 el('packClear').onclick=()=>{basket.clear();goTo('all')}
 el('packCopy').onclick=()=>clipboard(planFiles(queue).links(),'已复制曲包链接')
 el('packExport').onclick=()=>download(planFiles(queue).json(),'Pulse-'+k.value+'K-packs.json')
 el('packSave').onclick=()=>download(planFiles(current).csv(),'Pulse-'+k.value+'K-'+group+'.csv')
 target.onchange=e=>{
   const id=+e.target.dataset.basket
   const chosen=e.target.id==='packPageCheck'?visible.filter(needs):visible.filter(v=>v.sid===id)
   if(e.target.checked)basket.add(chosen)
   else basket.remove(chosen.map(x=>x.sid))
   draw()
 }
 target.onclick=e=>{
   if(e.target.closest('[data-clear-pack-filters]')){clearFilters();draw();search.focus();return}
   const sid=e.target.closest('[data-preview]')?.dataset.preview
   if(sid){const row=visible.find(x=>x.sid===+sid);if(row)player.play(row,+k.value);return}
   const b=e.target.closest('[data-pack-local]');if(b)openLocal(setPage(+b.dataset.packLocal))
 }
 pager.onclick=e=>{
   const b=e.target.closest('[data-packs-page]')
   if(!b)return
   page=Number(b.dataset.packsPage);if(pageData)displayPage(...pageData)
   el('packListTitle').scrollIntoView({block:'start'})
 }
 const load=async catalogueOnly=>{
   if(task)return
   task=new AbortController()
   const owner=t.identity,signal=task.signal
   const controls=['packFetch','packRefresh','packImport','packPeriod']
   for(const id of controls)el(id).disabled=true
   el('packCancel').hidden=false;meter.hidden=false;meter.removeAttribute('value')
   notice.textContent=catalogueOnly?'正在读取官网目录':'正在读取曲包'
   try{
     if(catalogueOnly){
       index=await indexOnline(signal)
       renderIndex()
       notice.textContent=index.packs.length+' 期可选'
     }else{
       const target=period.value
       const result=await loadOnline(target,signal,(done,total)=>{
         meter.max=total;meter.value=done
         notice.textContent='正在读取曲包　'+done+' / '+total
       })
       if(signal.aborted)return
       cached={...result,at:Date.now()}
       if(owner===t.identity){
         goTo(target==='top'?'top':'online')
       }
       notice.textContent='已载入清单　'+result.sets.length+' 个谱集'
     }
     await save()
   }catch(e){
     notice.textContent=signal.aborted?'已取消':e.message
   }finally{
     task=null
     for(const id of controls)el(id).disabled=false
     meter.hidden=true;el('packCancel').hidden=true
   }
 }
 el('packRefresh').onclick=()=>load(true)
 el('packFetch').onclick=()=>load(false)
 el('packCancel').onclick=()=>task?.abort()
 el('packImport').onclick=async()=>{
   try{
     const f=await openFile('.json')
     if(f.size>12*1024*1024)throw Error('请使用 12 MB 以内的 API 清单。')
     let data
     try{data=JSON.parse(await f.text())}catch{throw Error('请检查 JSON 文件。')}
     custom=setsFromApi(data);customTag=validPack(data.tag)?data.tag:'';search.value=''
     cancelSearch();clearFilters();path='';landing=false;group='custom'
     if(!custom.some(x=>x.keys.includes(+k.value)))k.value=String(custom[0].keys[0])
     redraw()
   }catch(e){fail(e)}
 }
 redraw.startCovers=covers.start
 redraw.leave=()=>{installs.leave();if(remoteJob)cancelSearch();task?.abort();player.stop()}
 return redraw
}
