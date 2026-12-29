import {readReplay} from './replay.js?v=240'
self.onmessage=async e=>{
 try{postMessage({result:await readReplay(e.data.bytes,e.data.raw)})}
 catch(err){postMessage({error:String(err.message||err).slice(0,140)})}
}
