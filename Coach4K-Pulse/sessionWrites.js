const status='进度待保存，页面保留期间自动重试。'

export class SessionWrites{
 constructor(t){
   this.trainer=t
   this.pending=new Map()
 }
 get dirty(){return this.pending.size>0}
 async put(store,key,record,attempt=0){
   const id=store+'|'+key
   const entry={store,key,record,attempt,after:Infinity}
   this.pending.set(id,entry)
   try{
     await this.trainer.cache.put(store,key,record)
     if(this.pending.get(id)===entry)this.pending.delete(id)
   }catch(error){
     if(this.pending.get(id)!==entry)return
     entry.after=Date.now()+(error?.name==='QuotaExceededError'?60000:[2000,5000,15000,60000][Math.min(3,attempt)])
     entry.failed=true
     this.trainer.storageError=status
     this.trainer.onSaveFault?.(error)
   }
   if(!this.pending.size&&this.trainer.storageError===status){
     this.trainer.storageError=''
     this.trainer.onSaveRecovered?.()
   }
 }
 retry(now=Date.now(),force=false){
   const jobs=[]
   for(const item of [...this.pending.values()]){
     if(!item.failed||!force&&item.after>now)continue
     jobs.push(this.put(item.store,item.key,item.store==='local'?this.trainer.options():item.record,item.attempt+1))
   }
   return Promise.all(jobs)
 }
}
