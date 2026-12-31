import {axes,hasSkills,supportsSkills} from './skillData.js'
import {patternMix,PATTERN_LABEL} from './lib/trackerMix.js'
import {kindMarkup} from './kind.js'
import {tr} from './i18n.js'

const chartData=a=>({keyCount:4,patterns:a.strengths,primaryPattern:a.primaryPattern,lnShare:a.ln})
const pct=v=>(100*v).toFixed(1).replace(/\.0$/,'')+'%'
const partName=key=>Object.hasOwn(PATTERN_LABEL,key)?PATTERN_LABEL[key]:''
function strip(mix){
 return '<span class="skillStrip" aria-hidden="true">'+mix.map(p=>'<i style="flex:'+p.share+';background:'+p.color+'"></i>').join('')+'</span>'
}
export function miniMix(a,esc){
 if(!supportsSkills(a))return ''
 if(!hasSkills(a))return '<small class="skillLink">'+tr('计算六维')+'</small>'
 const mix=patternMix(chartData(a))
 const title=tr('原速分布')+' '+mix.map(p=>partName(p.pattern)+' '+pct(p.share)).join(' / ')
 return '<span class="skillLink" title="'+esc(title)+'">'+strip(mix)+tr('六维')+'</span>'
}
function radar(msd){
 const max=Math.max(...axes.map(k=>msd[k]))
 const scale=Math.max(1,Math.ceil(max/5)*5)
 const p=(i,v)=>[136+v*Math.sin(i*Math.PI/3),116-v*Math.cos(i*Math.PI/3)].map(n=>n.toFixed(2)).join(',')
 const points=f=>axes.map((k,i)=>p(i,99*f(k))).join(' ')
 const grid=[.25,.5,.75,1].map(f=>'<polygon points="'+points(()=>f)+'"/>').join('')
 const spokes=axes.map((k,i)=>'<path d="M136 116L'+p(i,99)+'"/>').join('')
 const dots=axes.map((k,i)=>{
   const [x,y]=p(i,99*msd[k]/scale).split(',')
   const [tx,ty]=p(i,112).split(',')
   return '<circle cx="'+x+'" cy="'+y+'" r="3.6"/><text x="'+tx+'" y="'+ty+'" dy="4">'+['Stream','JS','HS','Jack','CJ','Tech'][i]+'</text>'
 }).join('')
 return '<svg class="msdRadar" viewBox="0 -9 272 250" aria-hidden="true"><g fill="none" stroke="var(--line)">'+grid+spokes+'</g><polygon class="msdArea" points="'+points(k=>msd[k]/scale)+'"/>'+dots+'</svg>'
}
export function skillsHTML(a,esc){
 if(!hasSkills(a))return ''
 const data=chartData(a),mix=patternMix(data)
 const v=a.msd,top=Math.max(...axes.map(k=>v[k]))
 const rows=axes.map(k=>'<div class="msdRow'+(v[k]===top?' high':'')+'"><span translate="no">'+k+'</span><span class="msdBar"><i style="width:'+((v[k]/top||0)*100).toFixed(3)+'%"></i></span><b>'+v[k].toFixed(2)+'</b></div>').join('')
 return '<section class="chartSkills"><header><div><strong translate="no">'+esc(a.title)+'</strong><span translate="no">'+esc(a.diff)+'</span></div><b translate="no">'+esc(a.mode)+'</b></header>'+
   '<div class="skillHeading"><span>'+tr('训练分组')+'</span><b translate="no">'+kindMarkup(a,esc,true)+'</b>'+
   (a.secondary&&a.tag!=='LN'?'<span class="skillSub" translate="no">'+esc(a.secondary)+'</span>':'')+
   (a.mark?'<b class="skillGrade">'+esc(a.tag==='LN'&&a.lnMark?a.lnMark:a.mark)+'</b>':'')+'</div>'+
   (mix.length?'<div class="skillMix">'+strip(mix)+'<div translate="no"><small>'+tr('原速分布')+'</small>'+mix.map(p=>'<span><i style="background:'+p.color+'"></i>'+esc(partName(p.pattern))+' <b>'+pct(p.share)+'</b></span>').join('')+'</div></div>':'')+
   '<div class="msdHead" translate="no"><strong>MinaCalc'+(a.msdEngine==='0.68.0-Unofficial'?' 0.68.0-Unofficial':'')+'</strong><span>Overall <b>'+v.Overall.toFixed(2)+'</b></span><span>Stamina <b>'+v.Stamina.toFixed(2)+'</b></span></div>'+
   '<div class="msdBody">'+radar(v)+'<div>'+rows+'</div></div></section>'
}
