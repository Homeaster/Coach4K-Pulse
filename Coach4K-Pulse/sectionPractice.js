import {parseNotes} from './chart.js?v=250'

export function stampMs(n){
 const t=Math.max(0,Math.floor(n/1000))
 return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')
}
const finite=x=>Number.isFinite(+x)
const speedPoint=p=>+p[1]>0&&(p.length<7||+p[6]!==0)
const number=n=>Number(n.toFixed(8))

export function sectionWindow(notes,section){
 const {start,end,repeats=1}=section
 if(!Number.isInteger(start)||!Number.isInteger(end)||start<0||end-start<1000||end-start>120000||
   !Number.isInteger(repeats)||repeats<1||repeats>5)throw Error('请选择 1 至 120 秒的片段，重复 1 至 5 次。')
 let count=0,holds=0,first=start,last=end
 for(const [t,,finish] of notes){
   if(t>=end||Math.max(t,finish)<start)continue
   count++;if(finish>t)holds++
   first=Math.min(first,t);last=Math.max(last,finish)
 }
 if(!count)throw Error('所选片段没有音符。')
 if(last-first>180000)throw Error('长条跨越目标片段，请扩大选区。')
 const lead=2200,tail=1100,cut=first-lead,span=last-cut+tail
 return {first,last,lead,tail,cut,span,count,holds,repeats}
}

export function cutChart(raw,section){
 const {start,end}=section
 const {first,last,lead,tail,cut,span,count,repeats}=sectionWindow(parseNotes(raw).notes,section)
 const timeLabel=stampMs(start)+'–'+stampMs(end)+(repeats>1?' ×'+repeats:'')
 const groups=new Map(),timing=[],hits=[],breaks=[]
 let group=''
 for(let line of raw.replace(/^\uFEFF/,'').split(/\r?\n/)){
   line=line.trim()
   if(!line||line.startsWith('//'))continue
   if(/^\[.+\]$/.test(line)){group=line.slice(1,-1);continue}
   if(!group)continue
   if(!groups.has(group))groups.set(group,[])
   const p=line.split(',')
   if(group==='TimingPoints'){
     if(!finite(p[0])||!finite(p[1])||+p[1]===0)throw Error('节奏点无效。')
     timing.push(p)
   }else if(group==='HitObjects'){
     const t=+p[2],hold=+p[3]&128,finish=hold?+p[5].split(':')[0]:t
     if(t<end&&finish>=start)hits.push({p,t,hold,finish})
   }else if(group==='Events'){
     if((p[0]==='2'||p[0]==='Break')&&+p[1]>=first&&+p[2]<=last)breaks.push([+p[1],+p[2]])
   }else if(['General','Editor','Metadata','Difficulty'].includes(group)){
     if(/^(AudioLeadIn|PreviewTime|Bookmarks)\s*:/i.test(line))continue
     if(/^Version\s*:/i.test(line))line+=' ['+timeLabel+']'
     groups.get(group).push(line)
   }
 }
 if(!groups.has('General')||!groups.has('Metadata')||hits.length!==count)throw Error('谱面内容不完整。')
 timing.sort((a,b)=>+a[0]-b[0])
 const base=timing.findLast(p=>+p[0]<=first&&speedPoint(p))||timing.find(speedPoint)
 if(!base)throw Error('节奏点无效。')
 const inherited=timing.findLast(p=>+p[0]<=first)
 const points=timing.filter(p=>+p[0]>first&&+p[0]<=last)
 const offset=lead-((first-Number(base[0]))%+base[1]+ +base[1])%+base[1]
 if(repeats>1&&offset<0)throw Error('该节拍需要单次练习。')
 const times=[],objects=[],events=[],bookmarks=[]
 for(let i=0;i<repeats;i++){
   const turn=i*span,shift=turn-cut
   bookmarks.push(start+shift)
   times.push([number(turn+offset),...base.slice(1)].join(','))
   if(inherited&&!speedPoint(inherited))times.push([number(turn+offset),...inherited.slice(1)].join(','))
   for(const p of points)times.push([number(+p[0]+shift),...p.slice(1)].join(','))
   for(const [a,b] of breaks)events.push('2,'+(a+shift)+','+(b+shift))
   for(const {p,t,hold,finish} of hits){
     const v=[...p]
     v[2]=t+shift
     if(hold)v[5]=[finish+shift,...v[5].split(':').slice(1)].join(':')
     objects.push(v.join(','))
   }
 }
 groups.set('HitObjects',objects);groups.set('TimingPoints',times);groups.set('Events',events)
 groups.get('General').push('AudioLeadIn:0','PreviewTime:'+lead)
 groups.set('Editor',[...groups.get('Editor')||[],'Bookmarks:'+bookmarks.join(',')])
 const lines=['osu file format v14']
 for(const name of ['General','Editor','Metadata','Difficulty','Events','TimingPoints','HitObjects'])if(groups.has(name))lines.push('','['+name+']',...groups.get(name))
 return {raw:lines.join('\r\n')+'\r\n',cut,span,repeats,timeLabel,lead,tail}
}

export function cutAudio(decoded,part){
 const hz=decoded.sampleRate,channels=decoded.numberOfChannels
 const frame=n=>Math.round(n*hz/1000)
 const total=frame(part.span*part.repeats)
 const source=frame(part.cut)
 if(source+frame(part.lead)>=decoded.length)throw Error('音频短于练习片段，请检查谱面。')
 if(total*channels*4>360*1024*1024)throw Error('请缩短练习片段或减少重复次数。')
 const audio=new AudioBuffer({sampleRate:hz,numberOfChannels:channels,length:total})
 const ramp=Math.round(hz*.015)
 for(let i=0;i<part.repeats;i++){
   const dest=frame(part.span*i)+Math.max(0,-source),start=Math.max(0,source)
   const n=Math.min(decoded.length-start,frame((i+1)*part.span)-dest)
   const edge=Math.min(Math.floor(n/2),ramp)
   if(n<=0)continue
   for(let c=0;c<channels;c++){
     const result=audio.getChannelData(c)
     result.set(decoded.getChannelData(c).subarray(start,start+n),dest)
     for(let j=0;j<edge;j++){
       result[dest+j]*=j/edge
       result[dest+n-1-j]*=j/edge
     }
   }
 }
 return audio
}