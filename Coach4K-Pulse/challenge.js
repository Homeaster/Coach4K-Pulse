import {Job} from './storage.js'
import {courseFamily,localCourses,savedCourses,courseResults,courseSummary,weights,solveCourse} from './course.js'
import {courseHistory,bindCourseHistory} from './courseHistory.js'
import {saveNotes} from './notebook.js'
import {readChart} from './chart.js?v=250'
import {cachedText} from './lanes.js?v=250'
import {kinds} from './plan.js?v=250'
import {kindMarkup} from './kind.js'
import {mod,playMode} from './plan.js?v=250'
import {tr} from './i18n.js'
const title=a=>a.title+' ['+a.diff+']'
const clock=v=>Math.floor(v/60000)+':'+String(Math.floor(v/1000)%60).padStart(2,'0')
export function courseView(ctx,state){
 const {all,root,text,trainer:t,draw,fmt,tile,pct,notify,empty}=ctx
 const courses=savedCourses(t),saved=state.md?courses.find(c=>c.md===state.md):courses[0]
 const c=state.draft||saved,edit=!!state.draft
 let selected,activeFlags
 const $=id=>root.querySelector('#'+id)
 const form=`<div class="jTitle"><h3>分曲成绩</h3>${courses.length?`<div class="actions"><select class="courseSaved" aria-label="已保存段位" id="courseSaved" translate="no">${!saved?`<option value="" selected disabled>已保存段位</option>`:''}${courses.map(v=>`<option value="${v.md}" ${v===saved?'selected':''}>${text(v.title)}</option>`).join('')}</select><button class="small" id="courseEdit">编辑</button><button class="small" id="courseRemove">移除</button></div>`:''}</div>
 <div class="courseTop"><input id="courseQuery" placeholder="搜索曲名、难度或 ID" value="${text(state.q)}"><select id="courseChart" aria-label="段位谱面" translate="no"></select>
 <select id="courseSize" aria-label="分曲数量"><option value="0">自动分曲</option>${Array.from({length:11},(_,i)=>`<option value="${i+2}" ${i+2===state.size?'selected':''}>${i+2} 首</option>`).join('')}</select><button class="primary" id="courseSplit">读取分曲</button></div>`
 let body=''
 if(edit){
  body=`<div class="jTitle"><strong translate="no">${text(c.title)}</strong><div class="actions"><label class="jInline">目标 ACC <input id="courseGoal" class="courseGoal" type="number" step=".01" min="0.01" max="100" value="${c.goal}"> %</label><button id="courseCancel">取消</button><button class="primary" id="courseSave">保存挑战</button></div></div>
   <table><thead><tr><th>开始</th><th>曲名</th><th>键型</th><th>物件数</th><th>长条数</th></tr></thead><tbody>${c.parts.map((p,i)=>`<tr><td>${clock(p.start)}</td><td><input class="courseName" maxlength="90" placeholder="第 ${i+1} 首" value="${text(p.name)}"></td><td><select class="courseTag" aria-label="键型 ${i+1}">${(p.tag==='Stamina'?[...kinds,p.tag]:kinds).map(k=>`<option ${p.tag===k?'selected':''}>${k}</option>`).join('')}</select></td><td>${p.count}</td><td>${p.holds}</td></tr>`).join('')}</tbody></table>`
 }else if(c){
  const versions=[...new Set([...all.filter(r=>r.md===c.md).reverse().map(r=>r.flags||0),0,1<<29])]
  const flags=versions.includes(state.flags)?state.flags:versions[0]
  const {attempts,parts,prediction,weak,passed}=courseSummary(c,all,flags)
  selected=attempts.find(r=>r.at===state.at)||attempts[0];activeFlags=flags
  const actual=selected?courseResults(c,selected):[]
  const w=weights(c,flags)
  const name=(p,i)=>p.name||'第 '+(i+1)+' 首'
  const need=v=>v>100?'已超出':pct(v)
  const calc=()=>{
    const values=Array.from(root.querySelectorAll('.courseScore'),el=>el.valueAsNumber)
    const results=solveCourse(w,values,c.goal)
    root.querySelectorAll('[data-calc]').forEach((el,i)=>{
      el.textContent=results[i].invalid?'请核对':pct(results[i].value)
      $('courseInput'+i).setAttribute('aria-invalid',String(results[i].invalid))
      $('courseNeed'+i).textContent=need(results[i].need)
    })
  }
  state.calc=calc
  body=`<div class="jTitle"><strong translate="no">${text(c.title)}</strong><div class="actions"><button id="coursePlan" class="small">设为今日目标</button><select aria-label="计分与模组" id="courseFlags">${versions.map(v=>`<option value="${v}" ${v===flags?'selected':''}>${text(playMode(mod(v)||'NM',v))}</option>`).join('')}</select>${attempts.length?`<select aria-label="挑战成绩" id="courseAttempt">${attempts.map(r=>`<option value="${r.at}" ${r===selected?'selected':''}>${text(r.date+' '+r.time)}　${pct(r.acc)}</option>`).join('')}</select>`:''}</div></div>
    <div class="jGrid">${tile('目标 ACC',pct(c.goal))}${tile('达标次数',passed+' / '+attempts.length)}${tile('预测 ACC',pct(prediction),'最近 10 局，每首至少 3 次')}${tile('优先练习',weak?.tag||'—',weak?name(weak,parts.indexOf(weak))+'　损失 '+fmt(weak.loss)+'%':'')}</div>
    <div class="jTitle"><h3>分曲表现</h3><small>${attempts.length?'按判定数加权':'开始训练后记录完整成绩'}</small></div>
    <div class="tablewrap"><table><thead><tr><th>曲目</th><th>键型</th><th>判定数</th><th>单曲 ACC</th><th>累计 ACC</th><th>剩余需达</th><th>近期中位数</th></tr></thead><tbody>${parts.map((p,i)=>`<tr><td translate="no">${text(name(p,i))}</td><td>${kindMarkup(p,text)}</td><td>${w[i]}</td><td>${pct(actual[i]?.value)}</td><td>${pct(actual[i]?.cumulative)}</td><td>${need(actual[i]?.need)}</td><td>${pct(p.value)}</td></tr>`).join('')}</tbody></table></div>
    ${courseHistory(ctx,c,state,attempts)}
    <details class="jInfo" ${selected?'':'open'}><summary>输入累计 ACC 反算单曲</summary>
     <table><thead><tr><th>曲目</th><th>累计 ACC %</th><th>单曲 ACC</th><th>剩余需达</th></tr></thead><tbody>${parts.map((p,i)=>`<tr><td translate="no">${text(name(p,i))}</td><td><input id="courseInput${i}" class="courseScore" type="number" min="0" max="100" step="any" value="${actual[i]?.cumulative??''}"></td><td data-calc>—</td><td id="courseNeed${i}">—</td></tr>`).join('')}</tbody></table>
     根据本页判定数换算，保留更多小数可减小误差。</details>`
 }
 root.innerHTML=form+body
 const search=()=>{
  state.q=$('courseQuery').value
  const words=state.q.trim().toLowerCase().split(/\s+/)
  const list=localCourses(t).filter(a=>{
    const key=[title(a),a.bid,a.sid,courseFamily(a),a.mapper].join(' ').toLowerCase()
    return words.every(w=>key.includes(w))
  })
  $('courseChart').innerHTML=list.map(a=>`<option value="${a.md}" ${a.md===(state.chart||saved?.md)?'selected':''}>${text(title(a))}</option>`).join('')||'<option value="">没有匹配的谱面</option>'
  $('courseSplit').disabled=!list.length
 }
 search()
 $('courseQuery').oninput=search
 $('courseSize').onchange=e=>{state.size=+e.target.value}
 if($('courseSaved'))$('courseSaved').onchange=e=>{Object.assign(state,{md:e.target.value,chart:e.target.value,q:'',draft:null,flags:null,at:null,part:-1});draw()}
 if(!edit&&c){
   bindCourseHistory(root,state,draw,selected)
   $('courseFlags').onchange=e=>{state.flags=+e.target.value;state.at=null;draw()}
   if($('courseAttempt'))$('courseAttempt').onchange=e=>{state.at=+e.target.value;draw()}
   root.querySelectorAll('.courseScore').forEach(el=>el.oninput=state.calc);state.calc()
 }
 ctx.click=async b=>{
  const id=b.id
  if(!id.startsWith('course'))return
  const owner=t.identity
  try{
    if(id==='coursePlan'&&c&&!edit){
      await ctx.command('intent','dan/'+c.md+'/'+activeFlags)
      return
    }
    if(id==='courseSplit'){
      const a=t.catalog.get($('courseChart').value)
      if(!courseFamily(a))return
      state.chart=a.md;b.disabled=true
      const raw=cachedText(a.md)||await readChart(a,t.chartSource(a))
      if(!b.isConnected||owner!==t.identity)return
      const worker=new Job('calculate.js?v=250')
      let parts
      try{parts=await worker.run({task:'course',text:raw,columns:t.config.columns,size:state.size})}
      finally{worker.cancel()}
      if(!b.isConnected||owner!==t.identity||state.chart!==a.md)return
      if(a.count&&a.count!==parts.reduce((s,p)=>s+p.count,0))throw Error('谱面已变化，请更新曲库。')
      const old=courses.find(v=>v.md===a.md)
      if(old)parts.forEach(p=>{const prev=old.parts.find(v=>v.start===p.start);if(prev){p.tag=prev.tag;p.name=prev.name}})
      state.draft={md:a.md,title:title(a).slice(0,300),parts,goal:old?.goal??96}
    }else if(id==='courseCancel')state.draft=null
    else if(id==='courseEdit'&&saved)state.draft=structuredClone(saved)
    else if(id==='courseRemove'&&saved){
      if(!confirm(tr('移除该段位设置？历史成绩将保留。')))return
      await saveNotes(t,({courses=[]})=>({courses:courses.filter(x=>x.md!==saved.md)}))
      Object.assign(state,{md:null,draft:null,flags:null,at:null})
    }else if(id==='courseSave'&&courseFamily(t.catalog.get(c?.md))){
      if(!$('courseGoal').reportValidity()||!$('courseGoal').value)return
      const v={...c,goal:$('courseGoal').valueAsNumber,parts:c.parts.map((p,i)=>({...p,name:root.querySelectorAll('.courseName')[i].value.trim(),tag:root.querySelectorAll('.courseTag')[i].value}))}
      await saveNotes(t,({courses=[]})=>({courses:[v,...courses.filter(x=>x.md!==v.md)]}))
      Object.assign(state,{md:c.md,draft:null,flags:null,at:null,part:-1})
    }else return
    if(owner===t.identity&&b.isConnected)draw()
  }catch(e){notify(e.message)}finally{if(b.isConnected)b.disabled=false}
 }
}
