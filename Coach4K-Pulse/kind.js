import {colorLabel} from './libraryColors.js'
import {kindVersion} from './skillData.js'
export const rcKinds=['Jack','Stream','Speed','Tech']
export function lnPercent(c){
 if(c.focus==='ln')return 100
 if(c.focus==='rc'||c.staminaShare===100)return 0
 return c.lnShare??20
}
export function enabledFocus(c,k){
 const share=lnPercent(c)
 return k==='LN'?share>0:rcKinds.includes(k)&&share<100&&(c.weights?.[k]??1)>0
}
export const hasStamina=a=>a?.tag==='Stamina'||!!(a?.sustain&&a.tag&&a.tag!=='LN')
export function restoreKind(row,v){
 if(row.tag==='LN')return
 if(v?.kindVersion===kindVersion&&rcKinds.includes(v.style)){
   row.tag=row.quota=v.style
   row.sustain=!!v.sustain
   return
 }
 const old=row.tag==='Stamina'
 if(old&&rcKinds.includes(v?.style))row.tag=v.style
 if(old||row.quota==='Stamina')row.sustain=true
 if(rcKinds.includes(row.tag)){
   if(row.sustain==null&&v?.sustain!=null)row.sustain=!!v.sustain
   if(row.quota==='Stamina')row.quota=row.tag
 }
}
export const hasKind=(a,k)=>a?.tag===k||k==='Stamina'&&hasStamina(a)
export const kindLabel=a=>hasStamina(a)&&a.tag!=='Stamina'?a.tag+' stamina':a.tag
export const paidKind=r=>r.tag==='Stamina'?(rcKinds.includes(r.style)?r.style:null):r.tag
export function kindMarkup(a,escape,paint=false){
 const primary=paidKind(a),label=escape(primary||a.tag)
 return (paint?colorLabel(primary||a.tag,label):label)+(primary&&hasStamina(a)?'<small class="staminaBadge" translate="no">stamina</small>':'')
}
export function mainKind(v,isLN){
 return isLN?'LN':v.style
}
