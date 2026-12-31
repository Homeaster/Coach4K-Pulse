// Mount the existing form controls so draft edits and validators stay in sync.
export function advancedPrefs({page,ready,showPlan,showLibrary,showCounts}){
 const get=id=>document.getElementById(id)
 const box=get('allSettings'),plan=document.querySelector('[data-view=plan]')
 const top=document.querySelector('.prefsTop'),blocks=document.querySelector('.prefsBlocks')
 const columns=Array.from(blocks.children)
 const tabs=[...box.querySelectorAll('[data-settings-tab]')]
 const homes=[]
 let key='library',shown=''
 const at=name=>shown===name
 function move(node,into){
   const slot=document.createComment('settings slot')
   node.before(slot);homes.push([node,slot]);into.append(node)
 }
 function restore(){
   for(const [child,slot] of homes)slot.replaceWith(child)
   homes.length=0
   shown=''
   for(const n of [top,blocks,...columns])n.hidden=false
   for(const panel of box.querySelectorAll('[data-settings-panel]'))panel.hidden=true
 }
 function sync(){
   const open=box.open&&page()==='prefs'
   const linked=ready()
   for(const b of tabs)b.disabled=!linked&&['plan','library','rate'].includes(b.dataset.settingsTab)
   if(open&&!linked&&['plan','library','rate'].includes(key))key='overlay'
   if(!open){restore();return}
   if(shown===key)return
   restore()
   shown=key
   top.hidden=key!=='overlay'
   blocks.hidden=!['general','shortcuts'].includes(key)
   columns[0].hidden=key!=='general'
   columns[1].hidden=key!=='shortcuts'
   for(const b of tabs){
     const active=key===b.dataset.settingsTab
     b.classList.toggle('active',active)
     b.setAttribute('aria-pressed',String(active))
   }
   const host=box.querySelector('[data-settings-panel="'+key+'"]')
   if(!host)return
   host.hidden=false
   if(key==='plan'){
     for(const n of [...plan.children])move(n,host)
     showPlan()
   }else if(key==='library'){
     move(document.querySelector('#rangepane .libManage'),get('detailScan'))
     const range=document.querySelector('#rangepane > article')
     for(const n of range.querySelectorAll(':scope > .head,:scope > .choices'))move(n,get('detailRange'))
   showCounts()
   }else if(key==='rate'){
     for(const n of document.querySelectorAll('#quickRateFields label'))move(n,get('detailRate'))
     move(get('packCovers').closest('label'),get('detailCovers'))
   }
 }
 function reveal(node){
   if(!shown)return
   if(top.contains(node))key='overlay'
   else if(columns[0].contains(node))key='general'
   else if(columns[1].contains(node))key='shortcuts'
   else if(plan.contains(node))key='plan'
   else if(node.closest('#rangepane'))key='library'
   else if(node.closest('#quickRateFields'))key='rate'
   sync()
 }
 box.addEventListener('toggle',sync)
 for(const b of tabs)b.onclick=()=>{
   key=b.dataset.settingsTab
   sync()
 }
 get('openSongScope').onclick=showLibrary
 return {sync,at,reveal,restore}
}
