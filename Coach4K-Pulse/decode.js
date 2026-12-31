import {readReplay} from './replay.js?v=250'
self.onmessage=async e=>{
 try{postMessage({result:await readReplay(e.data.bytes,e.data.raw,e.data.view===true,e.data.practiceTarget,e.data.lnSplit)})}
 catch(err){postMessage({error:String(err.message||err).slice(0,140)})}
}
