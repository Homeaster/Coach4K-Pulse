// WSOLA with a shared shift for both channels. Position is anchored to the source clock.
const hop=512,span=2*hop,search=256
const fade=Float32Array.from({length:hop},(_,i)=>.5-.5*Math.cos(Math.PI*(i+.5)/hop))
function align(previous,reference,start,limit){
 const low=Math.max(-search,-start),high=Math.min(search,limit-start)
 let best=0,score=-Infinity,energy=0
 for(let q=0;q<hop;q+=4)energy+=previous[q]*previous[q]
 if(energy<1e-9)return 0
 const metric=(shift,stride)=>{
   let dot=0,sum=0
   for(let q=0;q<hop;q+=stride){
      const value=reference[start+shift+q]
      dot+=previous[q]*value
      sum+=value*value
   }
   return dot/Math.sqrt(Math.max(1e-16,energy*sum*4/stride))-.025*Math.abs(shift)/search
 }
 for(let i=low;i<=high;i+=4){
   const v=metric(i,4)
   if(v>score){score=v;best=i}
 }
 const center=best
 score=-Infinity
 for(let i=Math.max(low,center-4);i<=Math.min(high,center+4);i++){
   const v=metric(i,1)
   if(v>score){score=v;best=i}
 }
 return best
}
function transient(data,start,end){
 let peak=0,sum=0,pos=-1
 for(let i=Math.max(0,start);i<Math.min(end,data.length);i++){
   const level=data[i]*data[i]
   sum+=level
   if(level>peak){peak=level;pos=i}
 }
 return peak>.0004&&peak>sum/16?pos:-1
}
export async function preservePitch(decoded,rate,notify=()=>{},signal){
 signal?.throwIfAborted()
 const {sampleRate,numberOfChannels:n,length:total}=decoded
 if(!(rate>=.5&&rate<=2)||![1,2].includes(n)||!total)throw Error('音频参数无效。')
 const length=Math.round(total/rate)
 const src=Array.from({length:n},(_,j)=>decoded.getChannelData(j))
 const result=Array.from({length:n},()=>new Float32Array(length))
 const previous=Array.from({length:n},()=>new Float32Array(hop))
 const blocks=Math.ceil(length/hop)
 for(let part=0;part<blocks;part++){
   if(part%48===0){
     signal?.throwIfAborted();notify(part/blocks)
     await new Promise(ok=>setTimeout(ok,0))
   }
   const dst=part*hop,pos=Math.round((dst+hop)*rate)-hop
   let ref=0
   if(n===2){
      let left=0,right=0
      for(let j=0;j<hop;j+=4){left+=Math.abs(previous[0][j]);right+=Math.abs(previous[1][j])}
      if(right>left)ref=1
   }
   const leftEdge=Math.min(pos-search,Math.floor(dst*rate)),rightEdge=Math.max(pos+span+search,Math.ceil((dst+span)*rate))
   let peak=transient(src[ref],leftEdge,rightEdge)
   if(peak<0&&n===2)peak=transient(src[1-ref],leftEdge,rightEdge)
   let begin
   if(peak>=0)begin=peak-Math.round(peak/rate)+dst
   else if(!part)begin=0
   else if(pos<search||pos+span+search>=total)begin=pos
   else begin=pos+align(previous[ref],src[ref],pos,total-span)
   for(let j=0;j<n;j++){
     const samples=src[j],out=result[j],last=previous[j]
     for(let i=0;i<hop;i++){
       const at=begin+i,v=at>=0&&at<total?samples[at]:0
       if(dst+i<length)out[dst+i]=part?last[i]+(v-last[i])*fade[i]:v
       last[i]=at+hop>=0&&at+hop<total?samples[at+hop]:0
     }
   }
 }
 signal?.throwIfAborted();notify(1)
 return {numberOfChannels:n,length,sampleRate,getChannelData:j=>result[j]}
}
