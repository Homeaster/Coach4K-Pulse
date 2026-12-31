import {bridgeBase} from './bridge.js'
import {setsFromApi,setPage} from './packIndex.js'
const route=bridgeBase+'packs/'
const tagPattern=/^LR?[1-9]\d{0,5}$/
const codes={auth:'热门榜需要已授权的 osu! API，可查看内置 Loved 精选。',limited:'官网访问频繁，请稍后再试。',busy:'正在读取另一份曲包，请稍后再试。',connection:'连接官网失败，请稍后再试。',metadata:'官网曲包信息不完整，已保留原清单。'}
const invalid=()=>Error(codes.metadata)
export const setDownload=id=>setPage(id)+'/download'
export function validPack(tag){
 return typeof tag==='string'&&tagPattern.test(tag)
}
export function cleanIndex(data){
 if(!Array.isArray(data?.packs))throw invalid()
 const known=new Set()
 const packs=[]
 for(const row of data.packs.slice(0,32)){
    if(!validPack(row?.tag)||known.has(row.tag)||typeof row.name!=='string')continue
    known.add(row.tag)
    packs.push({tag:row.tag,name:row.name.slice(0,160).replace(/^Project Loved: /,'').replace(/ \(osu!mania\)$/,'')})
 }
 if(!packs.length)throw invalid()
 return {packs,api:data.api===true}
}
async function query(endpoint,signal,request){
 const timeout=AbortSignal.timeout(18000)
 const stop=new AbortController(),abort=()=>stop.abort()
 if(signal?.aborted)throw new DOMException('Cancelled','AbortError')
 signal?.addEventListener('abort',abort,{once:true})
 timeout.addEventListener('abort',abort,{once:true})
 let data
 try{
   const response=await request(route+endpoint,{redirect:'error',credentials:'omit',cache:'no-store',signal:stop.signal})
   if(!response.ok)throw invalid()
   data=await response.json()
 }catch(e){
   if(signal?.aborted)throw new DOMException('Cancelled','AbortError')
   throw Error(timeout.aborted?codes.connection:'请打开新版 PulseBridge，或使用内置曲包。')
 }finally{
   signal?.removeEventListener('abort',abort)
   timeout.removeEventListener('abort',abort)
 }
 if(signal?.aborted)throw new DOMException('Cancelled','AbortError')
 if(!data||data.error)throw Error(Object.hasOwn(codes,data?.error)?codes[data.error]:codes.metadata)
 return data
}
export async function indexOnline(signal,request=fetch){
 return cleanIndex(await query('index',signal,request))
}
export async function loadOnline(tag,signal,progress,request=fetch){
 if(tag==='top'){
    const data=await query('top',signal,request)
    const sets=setsFromApi(data).filter(a=>a.status==='loved')
    if(!sets.length||!data.api)throw invalid()
    return {tag,sets,api:true}
 }
 if(!validPack(tag))throw invalid()
 const pack=await query('pack/'+tag,signal,request)
 if(pack.tag!==tag||!Array.isArray(pack.ids)||!pack.ids.length||pack.ids.length>80||pack.ids.some(id=>!Number.isInteger(id)||id<=0||id>999999999))throw invalid()
 const ids=[...new Set(pack.ids)],sets=[]
 progress?.(0,ids.length)
 for(const [i,id] of ids.entries()){
   const data=await query('set/'+id,signal,request)
   if(data.set!==null){
     if(data.set?.sid!==id)throw invalid()
     sets.push(data.set)
   }
   progress?.(i+1,ids.length)
 }
 return {tag,sets:setsFromApi({sets}),api:pack.api===true}
}
export function cachedList(v){
 if(!v||!validPack(v.tag)&&v.tag!=='top'||!Number.isSafeInteger(v.at)||v.at<0||v.at>Date.now()+1000)return
 try{
   const sets=setsFromApi(v).filter(a=>v.tag!=='top'||a.status==='loved')
   if(sets.length)return {tag:v.tag,sets,at:v.at,api:v.api===true}
 }catch{}
}
