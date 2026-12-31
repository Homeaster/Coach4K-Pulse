import {tr} from './i18n.js'
export const trophy='<svg viewBox="0 0 56 44" width="52" height="40" aria-hidden="true"><path d="M15 5h26v8c0 11-5 16-13 16S15 24 15 13zM15 9H6c0 8 3 12 10 12M41 9h9c0 8-3 12-10 12M28 30v9M18 39h20" fill="none" stroke="currentColor" stroke-width="3.3" stroke-linejoin="round" stroke-linecap="round"/><path d="m21 15 5 5 9-10" stroke="currentColor" fill="none" stroke-width="3"/></svg>'
const number=n=>Number(n||0).toLocaleString('en-US')
export function celebration(el,command){
 const title=document.createElement('h2'),figures=document.createElement('p'),ops=document.createElement('div')
 const status=document.createElement('small')
 const flag=document.createElement('div')
 flag.className='finishFlag'
 flag.innerHTML=trophy
 const buttons=['more','stop'].map(op=>{
   const b=document.createElement('button')
   b.type='button';b.dataset.finish=op
   b.addEventListener('click',async e=>{
     e.stopPropagation()
     if(b.disabled)return
     for(const x of buttons)x.disabled=true
     try{status.textContent='';await command(op)}
     catch(error){status.textContent=tr(error.message)}
     finally{for(const x of buttons)x.disabled=false}
   })
   ops.append(b);return b
 })
 status.setAttribute('role','status')
 ops.className='finishOps'
 el.append(flag,title,figures,ops,status)
 let previous=''
 return (r,hot,feedback)=>{
   el.hidden=!r?.celebrate
   if(el.hidden)return
   const stamp=[document.documentElement.lang,r.songs,r.totalKeys,hot?.skip,hot?.quit].join('/')
   if(previous!==stamp){
     previous=stamp
     title.textContent=tr('今日训练完成')
     figures.textContent=number(r.songs)+' '+tr('局')+'　'+number(r.totalKeys)+' '+tr('键')
     for(let i=0;i<2;i++){
       const key=i?hot?.quit:hot?.skip
       buttons[i].textContent=tr(i?'今天收工':'继续三首')
       if(key){
         const small=document.createElement('span')
         small.textContent='Ctrl + Alt + '+key
         buttons[i].append(small)
       }
     }
   }
   const note=feedback?.message&&feedback.message.includes('加练')&&Date.now()-feedback.at<5000?tr(feedback.message):''
   if(note!==status.textContent)status.textContent=note
 }
}
