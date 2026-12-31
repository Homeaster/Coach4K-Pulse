import {patternsFor,patternVersion} from './patterns.js'
import {validColumns} from './keymode.js'
import {tapMatchers,holdMatchers,shield} from './patternMatchers.js'
import {patternTiming} from './patternMatchers.js'
export {patternTiming}

const size=new Uint8Array(1024)
for(let n=1;n<size.length;n++)size[n]=size[n>>1]+(n&1)
const single=bits=>size[bits]===1
const close=(a,b)=>Math.abs(a-b)<=Math.max(4,.20*Math.min(a,b))
const step=(a,b)=>a<<1===b?1:b<<1===a?-1:0
const adjacent=mask=>size[mask]===2&&!!(mask&(mask>>1))

export function hasSpecialStyle(raw,columns){
 if(columns<5)return false
 const start=raw.indexOf('[General]')
 if(start<0)return false
 const end=raw.indexOf('\n[',start)
 return /^SpecialStyle[ \t]*:[ \t]*1[ \t]*\r?$/mi.test(raw.slice(start,end<0?undefined:end))
}

export function patternReader(raw,notes,columns){
 const special=hasSpecialStyle(raw,columns),timing=patternTiming(raw)
 return rate=>analysePatterns(notes,rate,columns,special,timing)
}

// A row is one onset time. Releases never create rows or repeated taps.
export function analysePatterns(notes,rate,columns,specialStyle=false,timing=[]){
 if(!validColumns(columns)||!Number.isFinite(rate)||rate<=0)throw Error('键数或速度无效。')
 if(notes.some((v,i)=>i&&notes[i-1][0]>v[0]))notes=notes.slice().sort((a,b)=>a[0]-b[0])
 const time=[],taps=[],heads=[],tails=[],lengths=[],endings=new Map()
 for(const [ms,lane,end] of notes){
   if(lane<0||lane>=columns||!Number.isInteger(lane)||!Number.isFinite(ms+end))throw Error('音符位置无效。')
   if(time.at(-1)!==ms){time.push(ms);taps.push(0);heads.push(0);tails.push(null);lengths.push(0)}
   const i=time.length-1,bit=1<<lane
   if(end>ms){
     heads[i]|=bit
     ;(tails[i]??=new Float64Array(columns))[lane]=end
     lengths[i]=Math.max(lengths[i],(end-ms)/rate)
     const old=endings.get(end)
     if(old!=null&&old!==i)(tails[i].shared??=[]).push(old)
     else endings.set(end,i)
   }else taps[i]|=bit
 }
 const count=time.length,marks=Object.create(null)
 const allowed=new Set(patternsFor(columns).map(p=>p.id))
 const mark=(id,start,end=start)=>{
   if(!allowed.has(id)||start<0||end>=count)return
   const rows=marks[id]??=new Uint8Array(count)
   rows.fill(1,start,end+1)
 }
 const gap=time.map((v,i)=>i?(v-time[i-1])/rate:Infinity)
 const offset=+(columns>=5&&specialStyle),width=columns-offset
 const left=((1<<(width>>1))-1)<<offset,right=left<<Math.ceil(width/2)
 const center=columns%2&&!offset?1<<(columns>>1):0,inner=columns%2||offset?0:3<<((columns>>1)-1)
 const full=(1<<columns)-1
 const mirrorPairs=new Set()
 for(let i=0;i<(width>>1);i++)mirrorPairs.add((1<<(offset+i))|(1<<(columns-i-1)))
 if(offset&&count)mark('specialStyle',0,count-1)
 const sameSide=mask=>!(mask&~left)||!(mask&~right)
 const span=(i,k)=>i>=k-1&&(time[i]-time[i-k+1])/rate
 const quick=i=>gap[i]>=20&&gap[i]<=235
 const regular=(i,n)=>{
   if(i<n-1||i>=count)return false
   const mean=span(i,n)/(n-1)
   for(let k=i-n+2;k<=i;k++)if(!quick(k)||!close(gap[k],mean))return false
   return true
 }
 const matches=tapMatchers(taps,heads,gap,quick,regular,columns,mark)
 let point=0
 const repeats=Array(columns).fill(-1),lastHead=Array(columns).fill(-1)
 const held=Array(columns).fill(0),sameHits=Array(columns).fill(0),otherHits=Array(columns).fill(0)
 const overlap=new Uint8Array(count),nearHold=new Uint8Array(count)
 const previousHold=Array(columns).fill(-1)
 const finishJack=(l,end)=>{
   const start=repeats[l],n=end-start+1
   if(start<0||n<2)return
   if(n===2){
     if(gap[end]<=155&&matches.mini(end)&&(single(taps[start])||single(taps[end])||taps[start]===taps[end]))mark('mini',start,end)
   }else{
     mark(n===3?'triple':'long',start,end)
     let changed=false,others=0
     for(let j=start;j<=end;j++){
       if(j>start&&taps[j]!==taps[j-1])changed=true
       others+=+(size[taps[j]]>=2)
     }
     if(n>=4&&changed&&others>=2)mark('anchor',start,end)
   }
 }
 for(let i=0;i<count;i++){
   const m=taps[i],p=taps[i-1]||0,a=taps[i-2]||0,b=taps[i-3]||0,t=time[i]
   while(point+1<timing.length&&timing[point+1][0]<=t)point++
   const beat=timing[point]?.[1]??500
   let active=0
   for(let l=0;l<columns;l++){
     const bit=1<<l
     if(repeats[l]>=0&&(!(m&bit)||!quick(i))){finishJack(l,i-1);repeats[l]=-1}
     if(m&bit&&repeats[l]<0)repeats[l]=i
     if(held[l]>t){
       active|=bit
       if(bit===center&&columns>=5&&m&~center){
         sameHits[l]++
         if(sameHits[l]===2)mark('centerHold',lastHead[l],i)
         else if(sameHits[l]>2)mark('centerHold',i)
       }
       const home=bit&left?left:bit&right?right:0
       if(home){
         if(m&(home===left?right:left))otherHits[l]++
         const start=lastHead[l]
         if(otherHits[l]===3&&m&(home===left?right:left))mark('crossLock',start,i)
         else if(otherHits[l]>3&&m&(home===left?right:left))mark('crossLock',i)
       }
       if(m)mark('hybrid',i)
     }
     if(!((m|heads[i])&bit))continue
     const last=lastHead[l],end=tails[i]?.[l]||0
     let chain=-1
     if(last>=0){
       const dt=t-(held[l]||time[last])
       if(!!held[l]!==!!end&&shield(l,dt,beat,!!held[l])){
         const id=end?'shield':'reverse'
         mark(id,last);mark(id,i)
       }
       if(held[l]&&end&&dt>=0&&dt/rate<=135){
         nearHold[i]=1
         chain=last
         if(previousHold[l]>=0){
           mark('lnJack',previousHold[l]);mark('lnJack',last);mark('lnJack',i)
         }
       }
     }
     previousHold[l]=chain
     if(end){
       if(tails[i].shared)for(const head of tails[i].shared){mark('syncRelease',head);mark('syncRelease',i)}
       for(let r=0;r<columns;r++)if(r!==l){
         if(tails[i][r]&&Math.abs(tails[i][r]-end)/rate>=40)mark('release',i)
         if(held[r]>t&&held[r]<end&&lastHead[r]<i){
           mark('overlap',lastHead[r]);mark('overlap',i)
         }
       }
     }
     sameHits[l]=otherHits[l]=0;held[l]=end;lastHead[l]=i
   }
   overlap[i]=+(size[active|heads[i]]>1)
   if(columns>=5){
     const down=m|heads[i]
     if(down===full)mark('allKeys',i)
     else if(sameSide(down)&&size[down]>=3)mark('side'+size[down],i)
   }
   if(i>=4&&span(i,5)<=2400){
     let ln=0,rice=0,joint=0,near=0,short=0
     for(let j=i-4;j<=i;j++){
       ln+=size[heads[j]];rice+=size[taps[j]];joint+=overlap[j];near+=nearHold[j]
       if(lengths[j]>0&&lengths[j]<=190)short++
     }
     if(ln>=4&&ln>=rice*3&&joint>=3)mark('sea',i-4,i)
     if(columns<4&&ln>=4&&near>=3&&joint>=3&&rice<=1)mark('inverse',i-4,i)
     if(short>=4&&span(i,5)<=680)mark('density',i-4,i)
   }
   if(!m||!p||!quick(i))continue
   if(gap[i]<=48&&single(m)&&single(p)&&p!==m)mark('grace',i-1,i)
   if(regular(i,3)&&a){
     const move=step(p,m)
     if(move&&move===step(a,p)){
       if(single(m)){
         mark('roll',i-2,i)
         if(sameSide(a|p|m))mark('oneRoll',i-2,i)
       }else mark('chordRoll',i-2,i)
     }
     if(columns!==4&&(m&p)&&(p&a)&&!(m&p&a)&&m!==a)mark('glut',i-2,i)
     if(columns===4&&a===15&&p===15&&m===15)mark('quadJack',i-2,i)
     if(columns>=5){
       if(a!==p&&p!==m&&mirrorPairs.has(a)&&mirrorPairs.has(p)&&mirrorPairs.has(m))mark('mirrored',i-2,i)
       if(columns>=6&&size[m]===2&&size[p]===2&&size[a]===2&&single(m&left)&&single(m&right)){
         const climb=side=>step(a&side,p&side)&&step(a&side,p&side)===step(p&side,m&side)
         if(climb(left)&&climb(right))mark('bothRoll',i-2,i)
       }
       const alt=a&m&~p,mid=p&~(a|m)
       let run=0,wide=0
       for(let lane=0;lane<columns;lane++){
         const bit=1<<lane
         if(!((alt|mid)&bit))run=0
         else if(run&&!!(alt&bit)!==!!(alt&(bit>>1)))run++
         else run=1
         wide=Math.max(run,wide)
       }
       if(wide>=3)mark('bracket',i-2,i)
       if(wide>=5)mark('wideBracket',i-2,i)
     }
   }
   if(!b||!a||!quick(i-1)||!quick(i-2))continue
   if(taps[i-4]&&close(gap[i-2],gap[i])&&!close(gap[i],gap[i-1])&&
       Math.max(gap[i],gap[i-1])>=1.5*Math.min(gap[i],gap[i-1])&&quick(i-3)&&close(gap[i-3],gap[i-1]))mark('gallop',i-4,i)
   if((m&p)&&(p&a)&&(a&b)&&!close(gap[i],gap[i-1])&&!close(gap[i-1],gap[i-2]))mark('rhythmJack',i-3,i)
   if(regular(i,4)){
     if(m===a&&p===b&&!(m&p)){
       if(single(m)&&single(p)){
         if(sameSide(m|p))mark('oneHand',i-3,i)
         if((m|p)&center)mark('centerTrill',i-3,i)
         if((m|p)&left&&(m|p)&right)mark('crossTrill',i-3,i)
       }else if(size[m]===2&&size[p]===2){
         if(columns!==4&&sameSide(m)&&sameSide(p)&&!!(m&left)!==!!(p&left))mark('jumpTrill',i-3,i)
         if(columns!==4&&m&left&&m&right&&p&left&&p&right)mark('split',i-3,i)
       }else if(size[m]>=2&&size[p]>=2)mark('chordTrill',i-3,i)
     }
     if([m,p,a,b].every(adjacent)&&m!==p&&p!==a&&a!==b)mark('capsule',i-3,i)
     if(matches.dense[i-3]&&matches.dense[i-2]&&matches.dense[i-1]){
       if([m,p,a,b].every(v=>size[v]===2))mark('doubleStream',i-3,i)
       else mark('denseStream',i-3,i)
     }
     if(span(i,4)<=255&&gap[i-3]>gap[i]*1.55&&!(m&p||p&a||a&b)){
       let end=i
       while(end+1<count&&end<i+5&&close(gap[end+1],gap[i])&&taps[end+1]&&!(taps[end+1]&taps[end]))end++
       if(end+1===count||gap[end+1]>gap[i]*1.55)mark('burst',i-3,end)
     }
   }
   if(i<4||!taps[i-4])continue
   const c=taps[i-4]
   if(inner&&columns>=6&&quick(i-3)){
     let pairs=0
     for(let j=i-4;j<=i;j++)if(taps[j]===inner)pairs++
     if(pairs>=3)mark('centerPair',i-4,i)
   }
   if(regular(i,5)){
     if(single(m)&&m===c&&p===b&&step(m,p)&&step(m,p)===step(p,a))mark('zigzag',i-4,i)
     const axis=c&a&m&~(p|b)
     if(axis&&(m!==c||p!==b||c!==a)){
       mark('anchor',i-4,i)
       if(axis&center)mark('middle',i-4,i)
     }
     if([m,p,a,b,c].every(single)&&!((m&p)|(p&a)|(a&b)|(b&c)))mark('stream',i-4,i)
   }
   if(!quick(i-3))continue
   let linked=0,chords=0,dense=0,quads=0,keys=0,vary=false
   for(let j=i-4;j<=i;j++){
     const x=taps[j],n=size[x]
     keys+=n;chords+=+(n>=2);dense+=+(n>=3);quads+=+(n===4)
     if(j>i-4&&x&taps[j-1]){
       linked++
       if(x!==taps[j-1])vary=true
     }
   }
   const pair=matches.chord[i-4]||matches.chord[i-3]||matches.chord[i-2]||matches.chord[i-1]
   if(chords>=3&&(linked>=3&&(vary||dense>=4)||linked>=2&&pair)){
     mark('chord',i-4,i)
     if(columns===4){
       if(dense>=4&&keys>=15)mark('full',i-4,i)
       else if(quads&&keys>=12)mark('denseJack',i-4,i)
       else if(!quads&&dense&&chords===5)mark('midJack',i-4,i)
       else if(chords<5)mark('lightJack',i-4,i)
     }
   }
 }
 for(let l=0;l<columns;l++)finishJack(l,count-1)
 holdMatchers({time,taps,heads,tails,rate,columns,left,right,nearHold,mark})
 const patterns={}
 for(const [id,rows] of Object.entries(marks)){
   let total=0,best=0,start=0,from=0,to=0,run=0
   for(let i=0;i<count;i++){
     if(!rows[i]){run=0;continue}
     if(!run||gap[i]>650){start=i;run=0}
     total++;run++
     if(run>best){best=run;from=start;to=i}
   }
   const pct=100*total/count
   const minimum=pct>=5&&['js','hs','doubleJS','tripleJS'].includes(id)?4:5
   if(id!=='lock'&&(total<Math.min(minimum,Math.ceil(count*.20))||pct<.5))continue
   patterns[id]=[pct<.5?+pct.toPrecision(2):Math.round(pct*10)/10,time[from],time[to]]
 }
 return {patternVersion,patterns}
}
