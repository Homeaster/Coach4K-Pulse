import {libraryInk} from './libraryColors.js'
import {entry} from './plan.js?v=250'
import {libraryArt} from './libraryArt.js'
import {pageSize,valueOfChart,resetSearchIndex} from './libraryQuery.js'
import {openFile,Job} from './storage.js?v=250'
import {tr} from './i18n.js'
const $=id=>document.getElementById(id)
const slotKey='pulseLibraryView25'
const fields=['bpm','hp','od','ar','totalMs','drain','localTitle','localArtist','source','tags']
const containers={list:'tracks',favorites:'favoriteRows',range:'picked',rate:'rateRows',blocked:'blockedRows'}
const defaultSort={list:'grade',rate:'original',range:'original',blocked:'original',favorites:'original'}
const extraFields=['grade','lnGrade','coverage','peak']
function readView(){
 try{const v=JSON.parse(localStorage.getItem(slotKey));return {limit:pageSize(v?.limit),layout:v?.layout==='rows'?'rows':'tiles'}}catch{return {limit:40,layout:'tiles'}}
}
export async function addDatabaseFields(t,file){
 if(!file||file.name.toLowerCase()!=='osu!.db')throw Error('请选择 osu!.db。')
 if(t.playing||t.dbWorker||t.switching||t.pendingDb)throw Error('请在选歌时更新曲库。')
 const job=new Job('calculate.js?v=250')
 const library=t.libraries
 t.dbWorker=job
 try{
   const data=await job.run({task:'database',file},90000)
   const db=await t.cache.get('local','catalog')
   if(!db?.rows?.length||library!==t.libraries||t.closed||t.sleeping||t.playing)throw Error('请在选歌时更新曲库。')
   const keyed=new Map(data.rows.map(a=>[a.md,a]))
   const updates=new Map()
   for(const row of db.rows){
     const info=keyed.get(row.md)
     if(!info||info.columns!==(row.columns??4))continue
     const metadata={}
     for(const k of fields)metadata[k]=info[k]
     Object.assign(row,metadata);updates.set(row.md,metadata)
   }
   if(!updates.size)throw Error('请选择当前曲库的 osu!.db。')
   const extras=[]
   if(!db.allKeys){
     for(const row of data.rows)if(!library.has(row.columns)&&!updates.has(row.md))extras.push(row)
     for(const row of extras)db.rows.push(row)
     db.allKeys=true
   }
   await t.cache.put('local','catalog',db)
   for(const row of extras){
     if(!library.has(row.columns))library.set(row.columns,new Map())
     library.get(row.columns).set(row.md,row)
   }
   t.allKeys=db.allKeys===true
   for(const map of [...library.values(),t.lookup])for(const row of map.values()){
     const change=updates.get(row.md)
     if(change)Object.assign(row,change)
   }
   t.searchCache=null;resetSearchIndex()
   return updates.size+extras.length
 }finally{job.cancel();if(t.dbWorker===job)t.dbWorker=null}
}
export function libraryView(trainer,{esc,favButton,onProblem=()=>{}}){
 const art=libraryArt(trainer,onProblem)
 const state=readView(),sorts={},labels={list:'默认排序',range:'默认排序',rate:'默认排序',favorites:'最近收藏',blocked:'最近加入'}
 let current,checked,priorFit,oldCatalog,mode=''
 const main=$('libraryResults')
 function layout(){
   main.dataset.layout=state.layout
   for(const button of $('libraryLayout').querySelectorAll('button'))button.setAttribute('aria-pressed',button.dataset.layout===state.layout)
   $('librarySize').value=state.limit
 }
 function store(){
   try{localStorage.setItem(slotKey,JSON.stringify(state))}catch{}
 }
 function select(kind){
   if(current===kind)return
   if(current&&current!=='packs')sorts[current]={by:$('sort').value,desc:$('order').dataset.down==='yes'}
   art.stop();current=kind
   const list=kind==='list'
   $('libraryTools').hidden=kind==='packs'
   if(kind==='packs')return false
   const o=$('sort')
   for(const entry of o.options){
     if(entry.value==='original'){entry.hidden=list;entry.textContent=tr(labels[kind]);continue}
     if(extraFields.includes(entry.value))entry.hidden=!list||entry.value==='coverage'&&!$('patternPick').value
   }
   o.value=sorts[kind]?.by||defaultSort[kind]
   if(o.selectedOptions[0]?.hidden)o.value=defaultSort[kind]
   return !!sorts[kind]?.desc
 }
 function choices(desc){return {limit:state.limit,by:$('sort').value,desc}}
 function changeSize(){
   state.limit=pageSize($('librarySize').value);store()
 }
 function changeLayout(next){
   state.layout=next==='rows'?'rows':'tiles'
   layout();store()
 }
 function adjustQuery(manual=false){
   const active=!!($('state').value||$('find').value.trim())
   if(!active){
     if(priorFit!=null)$('fit').checked=priorFit
     priorFit=undefined;checked=false
   }else if(manual)checked=true
   else if(!checked&&priorFit==null){priorFit=$('fit').checked;$('fit').checked=false}
 }
 function show(){
   const root=$(containers[current])
   if(!root)return
   if(trainer.catalog!==oldCatalog||mode!==trainer.config.columns){
     mode=trainer.config.columns;oldCatalog=trainer.catalog
     updateBpm()
   }
   art.show(root)
 }
 function updateBpm(){
   const rows=trainer.catalog.values()
   let missing=false
   for(const r of rows)if(!Object.hasOwn(r,'bpm')){missing=true;break}
   $('fillBpm').hidden=!missing&&trainer.allKeys
   $('fillBpm').textContent=tr(trainer.allKeys?'从 osu!.db 补齐 BPM':'读取键数和 BPM')
 }
 async function fill(){
   let file=trainer.currentDb
   if(!file){
     const {bridgeCan,bridgeDatabase}=await import('./nativeSongs.js')
     if(await bridgeCan('db'))file=await bridgeDatabase().catch(()=>null)
     if(!file)file=await openFile('.db')
   }
   const n=await addDatabaseFields(trainer,file)
   updateBpm()
   return n
 }
 function chartInfo(n){
   if(n.tag)return n
   const modes=n.versions?.length?n.versions.map(v=>v.mode):trainer.config.mods
   const preferred=modes.includes('NM')?'NM':modes[0]
   for(const mode of new Set([preferred,...modes])){
     const id=n.md+':'+mode,live=trainer.lookup.get(id)
     if(live)return live
     const rank=trainer.ranks.get(id)
     if(rank&&n.stars)return entry(n,rank,trainer.config)
   }
 }
 function row(n,selected){
   const info=chartInfo(n)
   const pick=selected!=null?' data-item="'+esc(n.md)+'" class="'+(selected?'picked':'')+'"':''
   const check=selected!=null?'<td><input type="checkbox" value="'+esc(n.md)+'" aria-label="选择 '+esc(n.title)+'" '+(selected?'checked':'')+'></td>':''
   const label=info?.tag==='LN'?info.lnMark?.replace(/^LN /,''):info?.mark
   const preview=info&&(!n.tag||n.outside)?'<span class="auxKind">'+esc(info.tag)+'</span>'+
     (label?'<span class="auxGrade">'+esc(label)+'</span>':'')+(info.mode&&info.mode!=='NM'?'<span>'+esc(info.mode)+'</span>':''):''
   return '<tr'+pick+libraryInk(info)+'>'+check+title(n,preview)
 }
 function title(n,preview){
   const sr=valueOfChart(n,'sr')
   const detail=[Number.isFinite(sr)&&sr>0?sr.toFixed(2)+' ★':'',n.bpm>0?n.bpm+' BPM':''].filter(Boolean)
   const name=[n.artist,n.title,n.diff,n.mapper].filter(Boolean).map(esc).join(' / ')
   const by=n.mapper?'<span class="chartMapper" title="'+esc(tr('谱师'))+'">'+esc(n.mapper)+'</span>':''
   const meta=detail.map(v=>'<span>'+esc(v)+'</span>').join('')+preview
   return '<td class="name mapName"><div class="mapLine">'+
     '<span class="mapArt" aria-hidden="true" data-art="'+esc(n.md)+'" translate="no">'+esc(Array.from(n.title?.trim()||'♪')[0].toUpperCase())+'</span>'+
     '<div class="mapTitle" translate="no" title="'+name+'"><b>'+esc(n.title)+'</b><small>'+esc(n.artist||'')+by+'</small><small>'+esc(n.diff)+'</small>'+
     (meta?'<div class="mapTags">'+meta+'</div>':'')+'</div>'+favButton(n.md)+'</div></td>'
 }
 layout()
 let online=false
 return {select,show,stop:art.stop,choices,changeSize,changeLayout,adjustQuery,fill,row,
   suspend(playing,available){
     art.suspend(playing||document.hidden)
     if(available&&!online&&!playing&&!trainer.songs){
       art.stop();show()
     }
     online=available&&!playing
   },
   retry:art.retry,
   get limit(){return state.limit},
   get all(){return !$('fit').checked&&!!($('state').value||$('find').value.trim())},
   reset(){priorFit=undefined;checked=false}
 }
}
