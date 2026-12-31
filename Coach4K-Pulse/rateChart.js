import {parseNotes,safe} from './chart.js?v=250'
export const rateTag=r=>Number(r.toFixed(3))+'x'
export function songName(raw){
 const m=raw.match(/^AudioFilename[ \t]*:[ \t]*([^\r\n]+)$/mi)
 const name=m?.[1].trim().replace(/^"(.*)"$/,'$1')
 if(!safe(name)||!/\.(?:mp3|ogg|wav|m4a|aac|flac|opus)$/i.test(name))throw Error('请检查谱面的本地音频文件名。')
 return name
}
export function rateChart(raw,rate){
 if(!Number.isFinite(rate)||rate<.5||rate>2)throw Error('倍速范围为 0.50–2.00。')
 const {notes,columns}=parseNotes(raw)
 const ends=Array(columns).fill(null)
 const scale=(s,round=true)=>{
  const n=Number(s)/rate
  if(!Number.isFinite(n))throw Error('谱面时间无效。')
  return round?Math.round(n):Number(n.toFixed(9))
 }
 const groups=new Map()
 let section=''
 for(let line of raw.replace(/^\uFEFF/,'').split(/\r?\n/)){
   line=line.trim()
   if(!line||line.startsWith('//'))continue
   if(line.startsWith('[')){section=line.slice(1,-1);continue}
   if(!['General','Editor','Metadata','Difficulty','TimingPoints','Events','HitObjects'].includes(section))continue
   if(!groups.has(section))groups.set(section,[])
   const out=groups.get(section)
   if(section==='TimingPoints'){
    const p=line.split(',')
    if(p.length<2||!Number.isFinite(+p[1])||+p[1]===0)throw Error('节奏点无效。')
    p[0]=scale(p[0],false)
    if(+p[1]>0&&(p.length<7||+p[6]!==0))p[1]=scale(p[1],false)
    if(p.length>=5)p[4]=0
    out.push(p.slice(0,8).join(','))
   }else if(section==='Events'){
    const [kind,start,end]=line.split(',')
    if((kind==='2'||kind==='Break')&&Number(end)>Number(start))out.push('2,'+scale(start)+','+scale(end))
   }else if(section==='HitObjects'){
    const [x,y,t,type,sound,data]=line.split(',')
    if(![x,y,t,type,sound].every(v=>Number.isInteger(Number(v)))||!(Number(type)&129))throw Error('仅支持原生 osu!mania 物件。')
    const when=scale(t),ln=Number(type)&128
    const finish=ln?Number(data?.split(':')[0]):Number(t)
    const scaledEnd=scale(finish)
    const lane=Math.max(0,Math.min(columns-1,Math.floor(Number(x)*columns/512)))
    const prev=ends[lane]
    if((ln&&scaledEnd<=when)||(prev&&prev.end<Number(t)&&prev.at>=when))throw Error('该倍速会重叠同轨音符，请降低倍速。')
    ends[lane]={end:finish,at:scaledEnd}
    const tail=ln?scaledEnd+':':''
    const samples=(data||'').split(':').slice(ln?1:0)
    const keep=(value,max)=>Number.isInteger(+value)&&+value>=0&&+value<=max?Number(value):0
    out.push([x,y,when,type,sound,tail+[keep(samples[0],3),keep(samples[1],3),0,keep(samples[3],100),''].join(':')].join(','))
   }else{
    const i=line.indexOf(':')
    if(i<=0)continue
    const key=line.slice(0,i).trim()
    let value=line.slice(i+1).trim()
    if(/^(?:AudioFilename|AudioHash|BeatmapID|BeatmapSetID|Version|SkinPreference)$/i.test(key))continue
    if(key==='PreviewTime'&&+value>=0||key==='AudioLeadIn')value=scale(value)
    if(key==='Bookmarks'&&value)value=value.split(',').filter(Boolean).map(v=>scale(v)).join(',')
    out.push(key+':'+value)
   }
 }
 if(groups.get('HitObjects')?.length!==notes.length||!groups.has('Metadata')||!groups.has('General'))throw Error('谱面内容不完整。')
 if(!groups.has('Events'))groups.set('Events',[])
 const version=raw.match(/^Version[ \t]*:[ \t]*([^\r\n]+)$/mi)?.[1].trim()||'Practice'
 groups.get('General').unshift('AudioFilename: practice.ogg')
 groups.get('Metadata').push('Version:'+version+' ('+rateTag(rate)+')','BeatmapID:-1','BeatmapSetID:-1')
 const lines=['osu file format v14']
 for(const k of ['General','Editor','Metadata','Difficulty','Events','TimingPoints','HitObjects']){
  if(groups.has(k))lines.push('','['+k+']',groups.get(k).join('\r\n'))
 }
 return lines.join('\r\n')+'\r\n'
}
export function cleanName(label){
 return label.replace(/[\x00-\x1f\\/:*?"<>|]/g,'_').slice(0,105).trim().replace(/[. ]+$/,'')||'Training'
}
