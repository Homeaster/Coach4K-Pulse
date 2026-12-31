// Mania Tracker 4K calibration and dan credit. See ManiaTracker-LICENSE.txt.
const coefs=[
 [0,0.050247794049979096,1.264233544541497,0,0.6317048565874952,0.30548645288251525,0,1.225791272555796,0,0,1.2753112289388633,0,0,0.8596977308958633,0.96776115873626],
 [0,0,1.1316439490802241,0,0.5540730862569688,0.6683164154727246,0,1.1561319081000552,0,0.027890851778104853,1.3960738736773892,0,0,0.9008530157687407,0],
 [0,0,0.5723830507261511,0.014344834516994564,0.3760564379267943,0,0,1.2653226438055325,0.052975283523916436,0.004577263902649142,2.028947245579928,0.04905766771082638,0,1.7489390247772831,0.03754948284624609],
 [0,0,0,0,0.578050681327452,0.4163375724923789,0.015206929531733452,2.076457517399107,0.056320189985333065,0.08097167870339518,0.8092082998466467,0.015938763877839674,0.002341499993050107,1.2236780007250316,0.01563595947303541],
 [0,0.48705888888245796,0.6441172541880972,0,0.40280933695370735,1.0530972946638641,0,1.290610322067805,0,0,0.05346352053866863,0,0,1.8860647757492528,0],
 [0,0,1.5991550424798797,0,0.4183378898226519,1.5248113212604628,0,0,0,0,3.2243388328198836,0,0,1.8949058567018169,0],
 [0,0,2.5274580581644916,0,0,0.4172837903598115,0,2.3772506473364827,0.2573691409125347,0,2.2882104722341876,0.11635886314936042,0,1.5132620024910572,0.11231000895494887]
]
const sum=a=>a.reduce((x,y)=>x+y,0)
const valid=h=>Array.isArray(h)&&h.length===6&&h.every(n=>Number.isSafeInteger(n)&&n>=0)&&sum(h)>0
const fixed=n=>Number(n.toFixed(2))

function wife(t){
 if(t<=5)return 1
 if(t>=180)return -2.75
 if(t>65)return -2.75*(t-65)/115
 const x=(65-t)/22.7,k=1/(1+.3275911*x)
 return 1-k*(.254829592+k*(-.284496736+k*(1.421413741+k*(-1.453152027+1.061405429*k))))*Math.exp(-x*x)
}
export function wifeGoal(hits,od,rate,ratio,flags=0,columns=4){
 if(!valid(hits)||!(rate>0)||!Number.isFinite(od)||!(ratio>=0&&ratio<=1))return null
 od=Math.max(0,Math.min(10,od))
 const v2=Boolean(flags&536870912),scale=(flags&2?1.4:1)/(flags&16?1.4:1)
 const max=v2?19.4-(od-5)*(od>5?1.1:.6):16
 const edge=[max,64-3*od,97-3*od,127-3*od,151-3*od].map(x=>(Math.floor(x*rate*scale)+.5)/rate)
 const weight=edge.map((hi,i)=>{
    const lo=edge[i-1]||0
    let total=0
    for(let j=0;j<96;j++)total+=wife(lo+(hi-lo)*(j+.5)/96)
    return total/96
 })
 weight.push(-2.75)
 if(columns!==4){
   if(columns!==6&&columns!==7)return null
   const mean=hits.reduce((s,n,i)=>s+n*weight[5-i],0)/sum(hits)
   const goal=Math.round(1e4*Math.min(mean,.9975))/1e4
   return goal>.8?goal:null
 }
 const anchors=[0,.15,.5,1],i=ratio<=.15?0:ratio<=.5?1:2
 const f=(ratio-anchors[i])/(anchors[i+1]-anchors[i])
 const counts=hits.slice().reverse(),n=sum(counts),b=i+(v2?3:0)
 const left=coefs[i?b:0],right=coefs[b+1]
 let loss=0,low=-2.75*hits[0],high=low
 for(let j=0;j<5;j++){
   const x=sum(counts.slice(j+1))/n,idx=j*3
   const factor=p=>left[idx+p]*(1-f)+right[idx+p]*f
   loss+=Math.max(0,weight[j]-weight[j+1])*(factor(0)*Math.sqrt(x)+factor(1)*x+factor(2)*x*x)
   low+=counts[j]*wife(edge[j]);high+=counts[j]*wife(edge[j-1]||0)
 }
 const prediction=weight[0]-loss
 const y=ratio?prediction:Math.min(high/n,Math.max(low/n,prediction))
 const goal=Math.round(1e4*Math.min(y,.9975))/1e4
 return goal>.8?goal:null
}
export async function etternaScore(goal,at){
 if(!(goal>.8))return null
 const high=await at(Math.min(.965,goal))
 if(!Number.isFinite(high)||high<=0)return null
 if(goal<=.965)return fixed(high)
 const base=await at(.93)
 return fixed(base>0&&base<high?high*Math.pow(Math.min(1.2,high/base),(goal-.965)/.035):high)
}
function interpolate(x,anchors){
 for(let j=1;j<anchors.length;j++){
   const [lo,a]=anchors[j-1],[hi,b]=anchors[j]
   if(x<=hi)return a+(b-a)*Math.max(0,x-lo)/(hi-lo)
 }
 return anchors.at(-1)[1]
}
const highRC=[[0,0],[1,0],[2.7,.2],[3,.7],[3.5,1.1],[4,1.5]]
const highLN=[[0,0],[1,0],[1.5,.15],[2,.3],[2.5,.5],[2.7,.7]]
const lowRC=[[0,0],[1,-.5075],[4,-1.25],[5,-1.5]]
const lowLN=[...lowRC,[6,-1.75]]
export function danCredit(row){
 if((row.columns??4)!==4||!row.complete||!valid(row.hits))return null
 const ln=row.tag==='LN'
 const rank=ln?(row.lnGrade>0?row.lnGrade/5:null):Number.isFinite(row.rawDan)?row.rawDan:row.grade>0?row.grade/5:null
 if(!(rank>0))return null
 const weights=[0,50,100,200,300,ln?305:300]
 const accuracy=100*sum(row.hits.map((n,j)=>n*weights[j]))/(sum(row.hits)*weights[5])
 const delta=accuracy-(ln?97:96)
 if(delta<-(ln?6:5)-1e-7)return null
 const amount=delta<0?interpolate(-delta,ln?lowLN:lowRC):
   interpolate(delta,ln?highLN:highRC)*(row.tag==='Jack'?.5:1)
 return fixed(Math.max(.5,Math.min(ln?17.5:Infinity,rank+amount)))
}

