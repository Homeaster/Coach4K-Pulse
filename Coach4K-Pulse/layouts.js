import {actionNames,quickStyles} from './plan.js?v=250'
import {laneNames,laneOrderFor,laneCell} from './keymode.js'
import {patternName} from './patterns.js'
export const chartLabel=r=>[patternName(r.pattern,r.columns)||r.tag,r.tag==='LN'?r.lnMark?.replace(/^LN\s+/i,''):r.mark].filter(Boolean).join(' ')

export const styleNames={select:'选歌',total:'总 KPS',lanes:'分轨 KPS',accuracy:'分轨 ACC',
 summary:'综合成绩',compare:'分轨对比',judges:'判定分布',fingerKps:'分轨平均 KPS',fingerAcc:'分轨平均 ACC',all:'综合详情',keys:'快捷键菜单',brief:'操作提示',finish:'训练完成',warning:'倍速警告',replay:'回放判定'}
export const grades=['MAX','300','200','100','50','MISS']
export const tones=['#6ff4f0','#b1fa70','#83b8ff','#ffe174','#ffa16b','#ff658b']
export const results=['summary','compare','judges','fingerKps','fingerAcc','all']
export function sceneFor(style){
 return results.includes(style)?'results':['total','lanes','accuracy'].includes(style)?'play':style
}
const rects={replay:[474,226],select:[474,242],total:[322,164],lanes:[472,199],accuracy:[472,190],
 summary:[474,221],compare:[474,264],judges:[474,244],fingerKps:[474,247],fingerAcc:[474,247],all:[474,278],keys:[474,240],brief:[474,62],finish:[474,242]}
function build(style,columns,order){
 if(style==='warning'){
   const items=build('select',columns,order)
   items.find(x=>x.key==='hot').label='倍速警告'
   return items
 }
 const items=[],scene=sceneFor(style),[w,baseHeight]=rects[style]
 const fingers=laneNames(columns),dense=order==='stagger',slim=!dense&&columns>=6
 const sizes=dense?{replay:278,summary:276,lanes:274,accuracy:274,fingerAcc:278,fingerKps:278}:slim?{summary:244,lanes:214,accuracy:214,fingerAcc:263,fingerKps:263}:{}
 const h=style==='compare'&&columns>5?278:sizes[style]||baseHeight
 const cells=fingers.map((_,i)=>laneCell(columns,order,i))
 const step=Math.min(188,440/cells[0].tracks),tile=step*cells[0].span-(slim?4:7),side=tile/2-(columns>=9?5:9)
 const center=i=>w/2+(cells[i].col-(columns-1)/2)*step
 const ox=(480-w)/2,oy=(282-h)/2
 function part(key,label,x,y,type='label',align='left',text=null,width=0,height=0,z=5){
   const p={key,label,x:x+ox,y:y+oy,type,align,text,width,height,z}
   items.push(p)
   return p
 }
 const fixed=(key,text,x,y,type='label',align='left',label=text)=>part(key,label,x,y,type,align,text)
 const shape=(key,label,x,y,width,height,type='rule',z=2)=>part(key,label,x,y,type,'center',null,width,height,z)
 shape('panel','卡片底色',w/2,h/2,w,h,'panel',0)
 shape('scan','顶部滑动条',73,2,108,3,'scan',3)
 shape('stripes','右下斜纹',w-40,h-3,73,5,'stripes')
 if(style==='replay'){
   shape('logo','图标',32,24,28,16,'logo',5)
   fixed('scene','REPLAY',56,24,'scene')
   part('bias','平均偏移',237,24,'reviewSummary','right')
   part('acc','准确率',346,24,'reviewSummary','right')
   part('watchRate','总 KPS',456,24,'reviewRate','right')
   part('watchState','回放状态',237,h/2,'reviewState','center')
   const block=dense?87:121,span=440/cells[0].tracks
   fingers.forEach((name,i)=>{
     const x=w/2+(cells[i].col-(columns-1)/2)*span,y=46+cells[i].row*(block+5)
     shape('tile'+i,name+'卡片',x,y+block/2,Math.min(195,span*cells[i].span-(slim?3:7)),block,'tile')
     fixed('finger'+i,name,x,y+(dense?12:16),'finger','center')
     part('delay'+i,name+'偏移 ms',x,y+(dense?30:42),'reviewDelay','center')
     part('accuracy'+i,name+' ACC',x,y+(dense?50:71),'reviewAcc','center')
     part('kps'+i,name+' KPS',x,y+(dense?72:102),'reviewKps','center')
   })
   shape('judgeLine','判定分布条',237,h-44,434,5,'judgeLine')
   grades.forEach((name,i)=>{
     const x=55+i*73
     fixed('grade'+i,name,x,h-30,'grade','center',name+' 判定名')
     part('hits'+i,name+' 数量',x,h-14,'count','center')
   })
   return items
 }
 if(style==='finish'){
   shape('trophy','奖杯',237,40,50,40,'finishFlag',6)
   fixed('finishTitle','今日训练完成',237,87,'finishTitle','center')
   part('figures','完成局数与键数',237,121,'finishCount','center')
   fixed('more','继续三首',159,175,'finishButton','center')
   fixed('stop','今天收工',315,175,'finishButton','center')
   part('finishNote','加练提示',237,221,'finishNote','center')
   return items
 }
 if(scene!=='play'&&scene!=='brief'){
   const y=style==='all'?20:29
   shape('logo','左上角图标',38,y,36,20,'logo',5)
   fixed('brand','PULSE',62,y,'brand')
   fixed('scene',scene==='results'?'RESULT':style==='keys'?'CTRL + ALT':'UP NEXT',141,y,'scene')
   shape('dot','发光圆点',451,y,7,7,'dot',6)
   if(scene==='results'){
     if([4,6,7].includes(columns)){
       fixed('ettLabel','Etterna',203,y+1,'scoreLabel')
       part('ett','Etterna 分数',249,y,'score')
     }
     if(columns===4){
       fixed('danLabel','段位分',307,y+1,'scoreLabel')
       part('dan','段位分数',348,y,'score')
       part('tier','对应段位',415,y,'tier','center')
     }else{
       fixed('modeLabel',columns+'K',313,y,'scoreLabel')
       part('chartGrade','谱面难度',437,y,'tier','right')
     }
   }else part('tag','当前状态',439,y,'tag','right')
 }
 if(style==='select'){
   part('step','训练阶段',20,66,'label')
   part('kind','键型',20,101,'kind')
   shape('stageSplit','段位分隔线',245,93,1,73)
   part('rankType','段位体系',269,66,'label')
   part('rank','谱面段位',269,101,'rank')
   part('ln','副段位',453,66,'ln','right')
   part('mod','速度',20,153,'mod')
   part('title','曲名',70,153,'title')
   part('bid','谱面 ID',453,153,'bid','right')
   part('diff','难度名',20,180,'diff')
   part('duration','时长',356,180,'detail','right')
   part('noteCount','键数',453,180,'detail','right')
   shape('sectionLine','底部分隔线',237,201,434,1)
   part('hot','阶段范围与提示',20,220,'hot')
   part('phase','本阶段剩余',453,220,'phase','right')
 }else if(style==='total'){
   part('window','偏移统计范围',153,37,'window','right')
   part('hit','实时偏移',166,35,'hit')
   shape('sectionLine','分隔线',161,59,278,1)
   part('rate','总 KPS 数值',124,104,'rate','center')
   fixed('kpsUnit','KPS',189,128,'kpsUnit')
 }else if(scene==='play'){
   const accuracy=style==='accuracy'
   fixed('metric',accuracy?'分轨 ACC':'分轨 KPS',18,26,'metric')
   part('laneLegend','统计范围',453,26,'legend','right')
   fingers.forEach((name,i)=>{
     const x=columns===4?69+i*111:center(i),y=dense?45+cells[i].row*111:49
     if(slim){
       shape('tile'+i,name+'卡片',x,122,tile,148,'tile')
       fixed('finger'+i,name,x,64,'finger','center')
       part('key'+i,name+'键位',x,88,'key','center')
       part('delay'+i,name+'偏移',x,116,'delay','center')
       part('value'+i,name+(accuracy?' ACC':' KPS'),x,152,accuracy?'percent':'number','center')
       shape('fill'+i,name+'进度条',x,184,tile-14,4,'fill')
       return
     }
     const edge=columns===4?43:side
     shape('tile'+i,name+'卡片',x,dense?y+51:(h+30)/2,columns===4?104:tile,dense?103:h-64,'tile')
     fixed('finger'+i,name,x-edge,y+(dense?16:20),'finger')
     part('key'+i,name+'键位',x+edge,y+(dense?16:19),'key','right')
     part('delay'+i,name+'偏移',x,y+(dense?42:49),'delay','center')
     part('value'+i,name+(accuracy?' ACC':' KPS'),x,dense?y+70:accuracy?130:135,accuracy?'percent':'number','center')
     shape('fill'+i,name+'进度条',x,dense?y+92:h-30,columns===4?86:tile-16,4,'fill')
   })
 }else if(scene==='results'){
   const full=style==='all'
   if(full){
     const firstStat=items.length
     part('songName','曲名',19,45,'songName')
     part('songType','谱面键型与段位',303,45,'songType','right')
     part('songMod','速度',352,45,'mini','right')
     part('songTime','时长',403,45,'mini','right')
     part('songKeys','总键数',456,45,'mini','right')
     ;[['bias','偏移 ms'],['sigma','标准差'],['acc','准确率'],['avg','平均 KPS'],['peak','峰值 KPS'],['rainbow','彩率']].forEach(([key,t],i)=>{
       const x=52+i*74
       fixed(key+'Label',t,x,67,'hint','center')
       part(key,t+'数值',x,84,'miniScore','center')
     })
     shape('sectionLine','统计分隔线',237,99,438,1)
     ;[['finger','轨道',20],['press','按键',115],['offset','偏移 ms',200],['spread','标准差',277],['kps','平均 KPS',360],['accCol','ACC',452]].forEach(([key,t,x],i)=>fixed(key+'Head',t,x,111,'hint',i?'right':'left'))
     if(columns>4)for(const p of items.slice(firstStat))p.y-=Math.round((p.y-oy-25)*.23)
     fingers.forEach((name,i)=>{
       const y=columns===4?131+i*19:columns<4?127+i*22:106+i*Math.min(20,106/(columns-1))
       fixed('finger'+i,name,20,y,'finger')
       for(const [key,t,x] of [['press','按键数',115],['offset','偏移',200],['spread','标准差',277],['kps','平均 KPS',360],['accuracy','ACC',452]])
         part(key+i,name+' '+t,x,y,'cell','right')
     })
     fixed('previousLabel','上次 ACC',19,262,'hint')
     part('previous','上次准确率',79,262,'smallStat')
     fixed('missLabel','失误率',167,262,'hint')
     part('missPct','失误率数值',211,262,'smallStat')
     fixed('scoreLabel','得分',318,262,'hint')
     part('score','游戏得分',453,262,'smallStat','right')
   }else{
     part('bias','平均偏移',20,84,'bias')
     fixed('biasUnit','ms',127,95,'biasUnit','left','偏移单位')
     fixed('sigmaLabel','标准差',274,67,'label')
     part('sigma','标准差数值',274,93,'largeStat')
     fixed('accLabel','准确率',371,67,'label')
     part('acc','准确率数值',371,93,'largeStat')
     if(style!=='summary')shape('sectionLine','统计分隔线',237,122,434,1)
   }
   if(style==='summary'){
     fixed('earlyLabel','早',20,128,'hint')
     fixed('onTime','正好',237,128,'hint','center')
     fixed('lateLabel','晚',454,128,'hint','right')
     shape('axis','偏移色带',237,143,434,4,'axis')
     shape('pin','偏移指针',237,143,3,12,'pin',6)
     fingers.forEach((name,i)=>{
       const x=columns===4?71+i*110:center(i),y=180+cells[i].row*57
       if(slim){
         shape('tile'+i,name+'卡片',x,191,tile,74,'tile')
         fixed('finger'+i,name,x,167,'finger','center')
         part('samples'+i,name+'样本数',x,213,'samples','center')
         part('offset'+i,name+'平均偏移',x,190,'padNumber','center')
         return
       }
       shape('tile'+i,name+'卡片',x,y,tile,53,'tile')
       fixed('finger'+i,name,x-side,y-11,'finger')
       part('samples'+i,name+'样本数',x+side+1,y-11,'samples','right')
       part('offset'+i,name+'平均偏移',x-side,y+9,'padNumber')
     })
   }
   if(style==='compare'){
     const tall=columns>5
     if(tall)for(const p of items)if(p.y-oy>50&&p.y-oy<=122)p.y-=p.type==='rule'?17:10
     for(const [key,t,x] of [['fingerHead','轨道',20],['earlyLabel','早',77],['zero','0',222],['lateLabel','晚',367],['offsetHead','偏移 ms',454]])
       fixed(key,t,x,tall?117:139,'hint',x===222?'center':x>222?'right':'left')
     fingers.forEach((name,i)=>{
       const y=tall?134+i*(130/(columns-1)):columns===5?158+i*21:162+i*25
       fixed('finger'+i,name,20,y,'rowLabel')
       shape('bar'+i,name+'偏移条',222,y,290,tall?6:9,'bar')
       part('offset'+i,name+'偏移',454,y,'barValue','right')
     })
   }
   if(style==='judges'||full){
     const compact=full&&columns>4
     shape('judgeLine','判定分布条',237,compact?222:full?204:139,434,full?5:8,'judgeLine')
     grades.forEach((name,i)=>{
       const x=full?53+i*74:90+(i%3)*147,y=compact?241:full?229:170+Math.floor(i/3)*42
       shape('judgeBox'+i,name+'底框',x,y,full?68:139,compact?28:36,'judgeBox')
       fixed('grade'+i,name,full?x:x-59,compact?y-6:full?y-8:y,'grade',full?'center':'left',name+' 判定名')
       part('hits'+i,name+' 数量',full?x:x+59,compact?y+6:full?y+7:y,'count',full?'center':'right')
     })
   }
   if(style==='fingerKps'||style==='fingerAcc'){
     const k=style==='fingerKps'
     fixed('groupLabel',k?'分轨平均 KPS':'分轨平均 ACC',20,140,'metric')
     fixed('groupUnit',k?'按键次数':'判定次数',454,140,'hint','right')
     fingers.forEach((name,i)=>{
       const x=columns===4?71+i*110:center(i),y=dense?181+cells[i].row*59:194
       if(slim){
         shape('tile'+i,name+'卡片',x,201,tile,92,'tile')
         fixed('finger'+i,name,x,169,'finger','center')
         part('samples'+i,name+'次数',x,221,'samples','center')
         part('value'+i,name+(k?' 平均 KPS':' ACC'),x,194,k?'keyMean':'accMean','center')
         shape('fill'+i,name+'进度条',x,237,tile-14,3,'fill')
         return
       }
       shape('tile'+i,name+'卡片',x,y,tile,dense?54:78,'tile')
       fixed('finger'+i,name,x-side+1,y-(dense?16:24),'finger')
       part('samples'+i,name+'次数',x+side,y-(dense?16:24),'samples','right')
       part('value'+i,name+(k?' 平均 KPS':' ACC'),x,y+(dense?4:5),k?'keyMean':'accMean','center')
       shape('fill'+i,name+'进度条',x,y+(dense?20:28),tile-19,dense?3:4,'fill')
     })
   }
 }else if(style==='keys'){
   Object.keys(actionNames).forEach((op,i)=>{
     const x=35+i%3*147,y=61+Math.floor(i/3)*28
     part('bind'+i,actionNames[op]+'键',x,y,'key','center')
     fixed('op'+i,actionNames[op],x+20,y,'action')
   })
   shape('sectionLine','分隔线',237,195,434,1)
   quickStyles.forEach((t,i)=>fixed('quick'+i,(i+1)+' '+t,54+73*i,216,'quick','center'))
 }else part('brief','操作消息',20,31,'message')
 return items
}
const layoutCache=new Map()
export function layoutsFor(columns=4,preferred){
 const order=laneOrderFor(columns,preferred),key=columns+'-'+order
 if(!layoutCache.has(key))layoutCache.set(key,Object.fromEntries(Object.keys(styleNames).map(k=>[k,build(k,columns,order)])))
 return layoutCache.get(key)
}

const within=(x,a,b)=>Math.max(a,Math.min(b,x))
const bounds={x:[0,480],y:[0,282],s:[25,300],a:[0,100],z:[0,300]}
const panelBounds={...bounds,width:[2,480],height:[2,282]}
export function cleanPiece(spec,p){
 const o={}
 if(!p||typeof p!=='object')return o
 if(typeof p.picture==='string'&&/^[0-9a-f]{64}$/.test(p.picture))o.picture=p.picture
 if(typeof p.font==='string'&&/^[\p{L}0-9 _-]{1,64}$/u.test(p.font)&&p.font.trim())o.font=p.font.trim()
 const limits=spec.key==='panel'||o.picture?panelBounds:bounds
 for(const k of Object.keys(limits)){
   if(Number.isFinite(p[k])){
     const value=k==='width'||k==='height'?Math.round(p[k]):Math.round(p[k]*10)/10
     const n=within(value,...limits[k])
     if(n!==(spec[k]??100)||o.picture&&(k==='width'||k==='height'))o[k]=n
   }
 }
 if(p.hide===true)o.hide=true
 if(p.still===true&&spec.key==='scan')o.still=true
 if(typeof p.color==='string'&&/^#[a-f0-9]{6}$/i.test(p.color))o.color=p.color
 if(spec.text!==null&&typeof p.text==='string'){
   const t=p.text.replace(/[\u0000-\u001f\u007f]/g,'').slice(0,48)
   if(t.trim()&&t!==spec.text)o.text=t
 }
 return o
}
export function cleanLayouts(value,columns=4,order){
 const data={}
 for(const [style,specs] of Object.entries(layoutsFor(columns,order))){
   if(!value?.[style])continue
   for(const spec of specs){
     const e=cleanPiece(spec,value[style][spec.key])
     if(Object.keys(e).length)(data[style]??={})[spec.key]=e
   }
 }
 return data
}
