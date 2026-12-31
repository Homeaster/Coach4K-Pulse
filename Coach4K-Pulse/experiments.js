import {locale} from './i18n.js'

const notes={
 keys:{
   zh:['多键数训练','4K 是默认的正式模式。1K–3K、5K–10K 处于实验阶段。每种键数可单独选谱、保存计划和查看分轨成绩。','其他键数的难度标尺和键型识别仍在验证。不同键数的档位不能直接比较，回放和键位配置也会影响分轨统计。'],
   en:['Multi-key training','4K is the stable default. 1K–3K and 5K–10K are experimental. Each mode has its own charts, plans and lane results.','Ratings and patterns outside 4K are still being tested. Grades vary by key count. Replay data and key bindings affect lane results.']
 },
 coach:{
   zh:['教练选项','训练建议根据近期成绩提示偏移和失分位置。专项练习可安排同类谱面，周期计划按天调整重点。','可比成绩少、谱面难度变化大时，建议容易偏离实际状态。缺少逐键数据时，部分失分段无法定位。'],
   en:['Coaching options','Training cues highlight timing and difficult sections. Drills suggest similar charts. Cycles adjust the focus by day.','Few comparable plays or large difficulty changes can skew suggestions. Some sections need per-note timing data.']
 },
 patterns:{
   zh:['细分键型','按音符排列识别细分键型，用于筛选谱面、设置偏好和查看成长。首次评级可同时计算，之后可批量补齐。','混合排列和短段可能误判或漏判。覆盖率表示识别到的占比，不能直接代表难度。'],
   en:['Detailed patterns','Analyze note sequences to filter charts, set preferences and review progress. Include this in the first scan or fill in missing results later.','Short or mixed patterns can be missed or misclassified. Coverage measures how much of the chart matches a pattern, not its difficulty.']
 }
}
document.addEventListener('click',e=>{
 const opener=e.target.closest('button[data-explain]')
 if(!opener)return
 const copy=notes[opener.dataset.explain]
 if(!copy)return
 e.preventDefault()
 e.stopPropagation()
 const english=locale()==='en'
 const [title,use,limits]=copy[english?'en':'zh']
 const el=id=>document.getElementById(id)
 el('experimentTitle').textContent=title+(english?' (experimental)':'（实验性）')
 el('experimentWhat').textContent=english?'What it does':'功能'
 el('experimentUse').textContent=use
 el('experimentLimitTitle').textContent=english?'Limitations':'局限'
 el('experimentLimits').textContent=limits
 el('closeExperiment').textContent=english?'Got it':'知道了'
 el('experimentInfo').showModal()
},true)

if(!CSS.supports('(overlay:auto) and (transition-behavior:allow-discrete)')){
 const info=document.getElementById('experimentInfo')
 function dismiss(e){
   if(e.defaultPrevented||matchMedia('(prefers-reduced-motion:reduce)').matches||document.body.classList.contains('noMotion'))return
   e.preventDefault()
   if(info.classList.contains('leaving'))return
   info.classList.add('leaving')
   const exit=info.getAnimations().find(a=>a.animationName==='popupOut')
   const done=()=>{
     info.classList.remove('leaving')
     if(info.open)info.close()
   }
   if(exit)exit.finished.then(done,done)
   else done()
 }
 info.addEventListener('submit',dismiss)
 info.addEventListener('cancel',dismiss)
}
