// Stable ids are persisted with each speed and with the per-key-mode training plan.
export const patternVersion=3
export const patternGroups=[
 ['Jack',[
  ['mini','Mini Jack','同轨快速两连，前后都断开'],
  ['triple','三连叠','同轨连续三次'],
  ['long','Long Jack','同轨连续四次或更多'],
  ['chord','Chord Jack','相邻多押重复部分轨道',3],
  ['full','Full Jack','三押、四押主导的连续密叠',4,4],
  ['lightJack','轻叠','多押叠中穿插单点',4,4],
  ['midJack','中叠','双押和三押交替成叠',4,4],
  ['denseJack','密叠','双押、三押、四押混合成叠',4,4],
  ['quadJack','四押叠','连续四押',4,4],
  ['anchor','轴叠','固定轨道反复出现，其他轨道变化',3],
  ['glut','Glut','连续叠键在不同轨道接力',3],
  ['rhythmJack','节奏叠','叠键连续变换节奏',2],
  ['vibro','Vibro','同轨至少六连，每个间隔达到 180 BPM 的十六分音符速度']
 ]],
 ['Stream',[
  ['stream','单点切','至少五次单轨起手，连续换轨，可穿插长条头',2],
  ['js','JS','Jumpstream，连续切换中反复穿插双押',3],
  ['hs','HS','Handstream，三押与单点、多押连续切换',4],
  ['qs','QS','Quadstream，切换中插入四押',4],
  ['doubleJS','双连 JS','双押连续两次后接单点',4],
  ['tripleJS','三连 JS','双押连续三次后接单点',4],
  ['doubleStream','双押流','连续双押换轨',4],
  ['denseStream','重切','连续多押换轨，含三押或更高',5]
 ]],
 ['交互与移动',[
  ['trill','交互','两轨交替至少四次',2],
  ['miniTrill','短交互','两轨往返一次后切换',2],
  ['oneHand','单手交互','同侧两轨连续交替',4],
  ['jumpTrill','对拍','左手双押和右手双押轮流出现',4],
  ['split','对切','双手同时处理两组交互',4],
  ['roll','楼梯','连续单点按轨道顺序移动',3],
  ['zigzag','折返楼梯','阶梯到达转折点后原路返回',3],
  ['burst','爆发','短串快速换轨，前后明显降速',2],
  ['grace','滑键','相邻短间隔的异轨单点',2],
  ['gallop','跳拍','长短两种间隔交替出现']
 ]],
 ['多键配置',[
  ['bracket','衩','相邻三轨以上交错，7K 也识别密集多押交互',5],
  ['wideBracket','大衩','至少五条相邻轨交错，例如 1357 和 246',5],
  ['capsule','胶囊','连续出现相邻双押',5],
  ['chordRoll','多押楼梯','连续三组多押向同一侧移动',5],
  ['middle','中轴','中间轨定期出现，两侧持续换键',5,9,'odd'],
  ['oneRoll','单手楼梯','同一侧连续三轨依次按下',6],
  ['chordTrill','多押交互','两组多押反复交替，至少一组三押或以上',5]
 ]],
 ['分轨配置',[
  ['crossTrill','跨手交互','左右各一轨，连续交替至少四次',5],
  ['centerTrill','中键交互','中间轨和另一轨连续交替至少四次',5,9,'odd'],
  ['centerHold','中键长按','按住中键时，其他轨连续点按',5,9,'odd'],
  ['centerPair','中间双押','五个连续拍点中至少三次同时击打中间两轨',6,10,'even'],
  ['mirrored','镜像双押','双押沿左右对称位置连续移动',5],
  ['bothRoll','双手楼梯','两侧各一轨，同时连续移动至少三步',6],
  ['side3','单手三押','同一侧同时击打三轨',6],
  ['side4','单手四押','同一侧同时击打四轨',8],
  ['side5','单手五押','同一侧同时击打五轨',10,10],
  ['allKeys','全押','所有轨道同时起手',5],
  ['specialStyle','N+1','谱面声明最左轨为独立轨',5]
 ]],
 ['LN',[
  ['sea','面海','长条主导的连续段落，多轨持续重叠',2],
  ['lock','锁手','按住长条时，同手相邻轨快速击打至少三次',4],
  ['crossLock','跨手锁','一侧长按，另一侧连续点按',2],
  ['hybrid','米面混合','长条持续期间穿插单点',2],
  ['shield','盾','同轨单点接长条，间隔在四分之一拍内'],
  ['reverse','反盾','同轨长条尾接单点，间隔在四分之一拍内'],
  ['inverse','反键','多轨长按，仅留短空隙重新按下',2],
  ['density','短面密度','快速连续的短长条'],
  ['release','错尾放手','同时按下的长条分开松手',2],
  ['syncRelease','齐尾放手','分开按下的长条同时松手',2],
  ['overlap','交错面','先后按下、依次松开的重叠长条',2],
  ['lnJack','长条叠','同轨长条连续短间隔重按']
 ]]
]
export const patternInfo=new Map(patternGroups.flatMap(([group,items])=>items.map(([id,name,hint,min=1,max=10,parity])=>
 [id,{id,group,name,hint,min,max,parity}])))
const adapted=new Set('mini vibro chord full lightJack midJack denseJack stream js hs doubleJS tripleJS qs doubleStream denseStream trill miniTrill lock shield reverse'.split(' '))
function usesMatcher(id,k){
 return adapted.has(id)||k===4&&['glut','jumpTrill','split'].includes(id)||
   k===7&&id==='bracket'||k>=5&&id==='chordRoll'||k>=4&&id==='inverse'
}
export const patternHint=(id,k)=>id==='qs'&&k>4?'切换中穿插四押':patternInfo.get(id)?.hint||''
export function patternsFor(columns){
 const parity=columns%2?'odd':'even'
 return [...patternInfo.values()].filter(x=>columns>=x.min&&columns<=x.max&&(!x.parity||x.parity===parity))
   .map(x=>x.id==='qs'&&columns>4?{...x,name:'四押切',hint:'切换中穿插四押'}:x)
}
export const patternName=(id,k)=>id==='qs'&&k>4?'四押切':patternInfo.get(id)?.name||''
export const patternActions=['prefer','include','exclude']
export const patternActionName={prefer:'偏好',include:'只练',exclude:'不打'}
export const defaultPatterns=()=>({include:[],exclude:[],prefer:[],min:5,preferMin:5,excludeMin:0,priority:50})
export function upgradePatterns(p){
 if(!p)return defaultPatterns()
 p.prefer??=[]
 p.priority??=50
 p.preferMin??=5
 p.excludeMin??=p.exclude?.length?p.min:0
 return p
}
export const usesPatterns=p=>patternActions.some(key=>p?.[key]?.length)
export const restrictsPatterns=p=>!!(p?.include?.length||p?.exclude?.length)
export function validPatterns(p,columns){
 if(!p||!Array.isArray(p.include)||!Array.isArray(p.exclude)||!Array.isArray(p.prefer??[]))return false
 if(![p.min,p.preferMin??5,p.excludeMin??p.min].every(n=>Number.isInteger(n)&&n>=0&&n<=100)||![25,50,75].includes(p.priority??50))return false
 const allow=new Set(patternsFor(columns).map(x=>x.id)),ids=[...p.include,...p.exclude,...(p.prefer||[])]
 return new Set(ids).size===ids.length&&ids.every(id=>allow.has(id))
}
export const indexed=a=>(a?.patternVersion===patternVersion||a?.patternVersion===2||a?.patternVersion===1)&&a.patterns!=null&&typeof a.patterns==='object'&&!Array.isArray(a.patterns)
export const needsPatternUpdate=a=>indexed(a)&&a.patternVersion<patternVersion
export function patternReady(a,id){
 if(!indexed(a))return false
 if(a.patternVersion===patternVersion)return true
 if(a.patternVersion===1&&a.columns>=5&&patternInfo.get(id)?.group==='分轨配置')return false
 return !usesMatcher(id,a.columns??4)
}
export function patternHits(a,min=0){
 if(!indexed(a))return []
 return Object.keys(a.patterns).filter(id=>patternInfo.has(id)&&patternReady(a,id)&&a.patterns[id]?.[0]>0&&a.patterns[id][0]>=min)
   .sort((x,y)=>a.patterns[y][0]-a.patterns[x][0])
}
export function acceptsPattern(a,p){
 if(!restrictsPatterns(p))return true
 if(!indexed(a))return false
 if(needsPatternUpdate(a)&&p.exclude.some(id=>!patternReady(a,id)))return false
 const matches=(id,min)=>patternReady(a,id)&&a.patterns[id]?.[0]>0&&a.patterns[id][0]>=min
 return !p.exclude.some(id=>matches(id,p.excludeMin??p.min))&&(!p.include.length||p.include.some(id=>matches(id,p.min)))
}
function strongest(a,ids,min){
 if(!ids?.length||!indexed(a))return
 let top,percent=-1
 for(const id of ids){
   if(!patternReady(a,id))continue
   const v=a.patterns[id]?.[0]
   if(v>0&&v>=min&&v>percent){top=id;percent=v}
 }
 return top
}
export const preferredPattern=(a,p)=>strongest(a,p?.prefer,p?.preferMin??5)
export const focusPattern=(a,p)=>preferredPattern(a,p)||strongest(a,p?.include,p?.min)
export const preferred=(a,p)=>!!(a.pattern&&p?.prefer?.includes(a.pattern))
