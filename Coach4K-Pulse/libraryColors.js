export const typeColors=Object.freeze({Jack:'#39f570',Stream:'#ff77bc',Speed:'#ffea26',Tech:'#295de0',Stamina:'#bb1f35',LN:'#56dafa'})
export const kpsColors=Object.freeze({
 k0:'#ffffff',k1:'#7ef596',k2:'#54efff',k3:'#639eff',k4:'#ff5968',k5:'#ffcf3a',
 r0:'#5df5ff',r1:'#709eff',r2:'#cb88ff',r3:'#ff73bb',r4:'#ffcf3a',r5:'#7afd86',r6:'#53f1fc'
})
export const accPoints=Object.freeze([60,70,80,90,94,96,99,99.99])
export const accColors=Object.freeze({
 a0:'#000000',a1:'#ff3a45',a2:'#ff8f28',a3:'#ffdc50',a4:'#baed4f',a5:'#72ec76',a6:'#34f3c2',a7:'#55efff',
 perfect300:'#ffda41',p0:'#74f5ff',p1:'#719cff',p2:'#be88ff',p3:'#ff719d',p4:'#ffda52',p5:'#a5fa70',p6:'#55f9df'
})
const paletteDefaults={...typeColors,...kpsColors,...accColors}
const fields=Object.keys(paletteDefaults)
export function cleanPalette(raw){
 const value={...paletteDefaults}
 if(raw&&typeof raw==='object')for(const k of fields){
   if(typeof raw[k]==='string'&&/^#[a-f0-9]{6}$/i.test(raw[k]))value[k]=raw[k].toLowerCase()
 }
 return value
}
export let activePalette=paletteDefaults
export function setPalette(raw){
 const next=cleanPalette(raw)
 if(fields.some(k=>next[k]!==activePalette[k]))activePalette=next
 const root=globalThis.document?.documentElement
 if(!root?.style)return
 const spectrum='linear-gradient(115deg,'+[3,21,38,54,71,86,100].map((n,i)=>next['p'+i]+' '+n+'%').join(',')+')'
 for(const [name,val] of [['--acc-perfect',spectrum],['--acc-300',next.perfect300]]){
   if(root.style.getPropertyValue(name)!==val)root.style.setProperty(name,val)
 }
 for(const k of Object.keys(typeColors)){
   const name='--pulse-'+k
   if(root.style.getPropertyValue(name)!==next[k])root.style.setProperty(name,next[k])
 }
}
export const typeInk=k=>Object.hasOwn(typeColors,k)?'var(--pulse-'+k+','+typeColors[k]+')':''
export function toneLabel(node,kind){
 if(!node)return
 const tone=typeInk(kind)
 if(tone)node.style.setProperty('--kind-ink',tone)
 else node.style.removeProperty('--kind-ink')
 node.classList.toggle('tintedKind',!!tone)
}
export const colorLabel=(kind,text)=>typeInk(kind)?'<span class="tintedKind" style="--kind-ink:'+typeInk(kind)+'">'+text+'</span>':text
const colors=['#a4b6ce','#85baff','#66ceff','#54d9d1','#54dbab','#44d878','#8ee367','#c2e459','#f1da5e','#ffbf56','#ffa043','#ff8048','#ff5c49','#ff3949','#d51e55','#8c215a','#000000','#482266','#643899','#987cdb','#e4d3ff']
const named=['alpha','beta','gamma','delta','epsilon','zeta','eta','theta','iota','kappa']
const others={terra:11,celestial:12,mystery:13,nihility:14,finish:15,azimuth:14,zenith:15,stellium:16,xi:11,v:12}
// osu.Game/Graphics/OsuColour.cs — STAR_DIFFICULTY_SPECTRUM for star-only scales.
const spectrum=[[.1,0x4290fb],[1.25,0x4fc0ff],[2,0x4fffd5],[2.5,0x7cff4f],[3.3,0xf6f05c],[4.2,0xff8068],[4.9,0xff4e6f],[5.8,0xc645b8],[6.7,0x6563de],[7.7,0x18158e],[9,0]]
function starInk(n){
 if(n<.1)return '#aaaaaa'
 for(let i=1;i<spectrum.length;i++){
   const [hi,b]=spectrum[i]
   if(n>hi)continue
   const [lo,a]=spectrum[i-1],t=(n-lo)/(hi-lo)
   return '#'+[16,8,0].map(shift=>Math.round(((a>>shift)&255)*(1-t)+((b>>shift)&255)*t).toString(16).padStart(2,'0')).join('')
 }
 return '#000000'
}
export function gradeInk(mark){
 const name=String(mark??'').normalize('NFKC').trim().toLowerCase()
   .replace(/^(?:[<>]\s*)?(?:ln\s*)?[<>]?\s*/,'').replace(/^(?:level\s+|r(?=\d))/,'').replace(/[-+−]+$/,'').trim()
 if(!name)return
 if(/^intro(?:\s*[123])?$/.test(name))return colors[0]
 const sr=name.match(/^★\s*(\d+(?:\.\d+)?)$/)
 if(sr)return starInk(+sr[1])
 const n=name.match(/^(\d{1,2})(?:\s*(?:dan|段|st|nd|rd|th))?$/)
 if(n)return colors[Number(n[1])]
 const greek=name.length===1?'αβγδεζηθικ'.indexOf(name):named.indexOf(name)
 if(greek>=0)return colors[11+greek]
 if(Object.hasOwn(others,name))return colors[others[name]]
}
export function libraryInk(a){
 if(!a||!Object.hasOwn(typeColors,a.tag))return ''
 const rc=gradeInk(a.mark),ln=gradeInk(a.lnMark),main=a.tag==='LN'?ln:rc
 const vars=['--type-ink:'+typeInk(a.tag)]
 for(const [key,value] of [['rc',rc],['ln',ln],['grade',main]])if(value){
   vars.push('--'+key+'-ink:'+value)
   if(['#8c215a','#482266','#643899'].includes(value))vars.push('--'+key+'-text:color-mix(in srgb,'+value+',white 55%)')
   if(value==='#000000')vars.push('--'+key+'-text:#fff','--'+key+'-fill:#000','--'+key+'-edge:#7e8699')
 }
 return ' data-chart-tone="'+a.tag+'"'+(main==='#000000'?' data-black-grade':'')+' style="'+vars.join(';')+'"'
}
