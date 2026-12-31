import {translations} from './en.js'

const key='Coach4K.Pulse.language'
export const locale=()=>globalThis.document?.documentElement?.lang==='en'?'en':'zh-CN'
export function readLanguage(){
 try{return localStorage.getItem(key)==='en'?'en':'zh-CN'}catch{return 'zh-CN'}
}
const phrases={
 '星数':'Stars','标题':'Title','作曲家':'Artist','谱师':'Mapper','每页数量':'Charts per page',
 '歌名、ID 或条件，如 status=ranked bpm>180 mode=mania':'Title, ID or filters, e.g. status=ranked bpm>180 mode=mania',
 '最近加入':'Recently added','详细键型':'Detailed patterns','返回目录':'Back to catalog','从 osu!.db 补齐 BPM':'Read BPM from osu!.db','加载更多':'Load more',
 '教练选项':'Coaching options','教练选项说明':'About coaching options','专项练习':'Targeted practice',
 '选择本机音频':'Choose local audio','试听':'Preview','停止':'Stop','还原元素':'Restore element','知道了':'Got it',
 '图片无法读取，请换一张。':'Choose another image. This file could not be read.','请选择更小的图片。':'Choose a smaller image.','图片导入失败':'Image import failed','更换图片':'Change image',
 '谱面格式无效':'Invalid chart format','谱包参数无效。':'Invalid pack settings.','练习谱为空。':'Empty practice chart.','回放已更新，请重新读取。':'The replay has changed. Read it again.',
 '停止试听':'Stop preview','试听本机音频':'Preview local audio','从本机选择音频':'Choose local audio','音频读取失败':'Could not read audio','请选择可播放的音频。':'Choose a playable audio file.','打歌结束后可试听':'Preview after the song ends','请选择本机音频。':'Choose a local audio file.','正在准备试听':'Preparing preview','请选择可播放的本机音频。':'Choose a playable local audio file.',
 '请重新搜索':'Search again','搜索频繁，请稍后再试。':'Please wait before searching again.','镜像暂时无法访问，可以使用内置目录。':'Mirror unavailable. Browse the built-in catalog instead.','联网结果':'Online results',
 '已安装':'Installed','已复制面板网址':'Panel URL copied','已更新':'Updated','正在生成':'Generating','保存更改后切换键数':'Save changes to switch key modes','请在选歌时更新曲库。':'Update the library during song selection.',
 '更换音频':'Change audio','谱面读取超时，请检查曲库连接。':'Reading the chart timed out. Check the library connection.','请先切换到对应键数。':'Switch to the matching key mode first.','快捷倍速请选 0.50–2.00 之间的非原速。':'Choose a rate between 0.50× and 2.00× other than 1.00×.',
 '单谱评级结果缺失':'Missing chart rating','请打开训练面板。':'Open the training panel.','相对弱项':'Needs work','近期回落':'Recent drop','未提交':'Unsubmitted','日期':'Date','推荐':'Suggested','评级':'Rating','失败':'Failed','占比':'Share','专项':'Drill',
 '谱面来源':'Chart source',
 '搜索结果':'Search results','训练范围外':'Outside training scope','评级待重试':'Retry rating','计划未选用':'Outside this plan','请更新曲库':'Refresh the library','音符不足':'Too few notes',
 '条结果':'entries','LN 抽取比例 %':'LN share (%)',
 '新谱计算':'New charts','计算内容':'Analysis','计算范围':'Scope','段位和主键型':'Dan and primary pattern','段位、主键型和六维':'Dan, primary pattern and skills',
 '全库计算':'Analyze library','全部计算':'Full analysis','全部计算（含六维和详细键型）':'Full analysis with skills and patterns','全部计算（含详细键型）':'Full analysis with patterns',
 '段位、主键型、六维和详细键型':'Dan, primary pattern, skills and detailed patterns','段位、主键型和详细键型':'Dan, primary pattern and detailed patterns',
 '全部键数':'All key modes','全部计算（4K 含六维）':'Everything (skill profile in 4K)','已收录谱面':'Training pool','全部谱面':'Entire library','张谱面':'charts','待计算':'Pending','已全部计算':'All charts complete',
 '只补齐缺少的结果，保留训练名单和已有段位。':'Fills gaps and keeps existing grades and training choices.',
 '详细键型为实验性功能，混合排列可能误判。':'Detailed patterns are experimental. Mixed patterns can be misclassified.',
 '请选择计算内容。':'Choose the analysis to run.',
 '最高星数 ↓':'Max stars ↓','练习分类':'Practice groups',
 '六维':'Skills','计算六维':'Calculate skills','训练分组':'Training group','原速分布':'NM mix',
 '整谱键型与六维':'Chart patterns & skills','正在计算整谱键型与六维':'Analyzing chart patterns and skills…',
 '补算整谱键型与六维':'Fill missing chart profiles','更新整谱主键型和六维，保留段位、训练记录和设置。':'Update chart groups and skills. Dan ratings, sessions and settings stay in place.',
 '请重新选择谱面':'Select the chart again','六维计算失败':'Could not calculate skills','MinaCalc 未返回完整分项':'MinaCalc returned incomplete results',
 '缺少原速分项':'Missing NM skills','未识别到 4K 主键型':'No 4K group returned','请选择原生 4K 谱面':'Choose a native 4K chart',
 '多键数训练说明':'About multi-key training','下载曲包':'Download packs','每页曲包数':'Packs per page',
 '细分键型说明':'About detailed patterns','读取 osu!.db':'Read osu!.db','暂无谱面':'No charts','读取键数和 BPM':'Load key modes and BPM','无法显示图片？在 PulseBridge 托盘菜单选「关联本机曲库」，指定 osu!.db。':'Missing images? Open the PulseBridge tray menu, link your library and choose osu!.db.', '重新加载背景':'Reload backgrounds','连接本机曲库':'Connect local library','打开 osu! 或连接本机曲库。':'Open osu! or connect your library.','启动游戏或连接本机曲库':'Start osu! or connect your library', '关闭提示':'Dismiss notice',
 '联动回放':'Linked replay','跟随游戏':'Follow game','取消联动':'Unlink',
 '练上局同类':'Train similar','结束专项':'End drill','已结束专项':'Drill ended','先完成一局计划训练。':'Complete a planned chart first.','请先在训练计划中启用此键型。':'Enable this pattern in your plan first.','暂时没有同类谱，按计划继续':'No match in range. Continuing plan.',
 '版本更新':'Updates','检查更新':'Check for updates','自动检查':'Check automatically','有新版':'Update','跳过此版本':'Skip version','下载 ZIP ↗':'Download ZIP ↗',
 '请先保存布局，再继续添加图片。':'Save the layout before adding more images.','图片备份无效。':'Invalid image backup.',
 '更多':'More','一键训练':'Quick start','双击启动 tosu、Coach 和 osu!':'Launch tosu, Coach and osu! together',
 '快捷倍速':'Practice rate','生成启动 CMD':'Create launcher','生成启动文件':'Create launcher','已生成启动文件，双击即可训练。':'Launcher saved. Double-click to train.',
 '面板可在后台运行':'The panel can run in the background','开发区使用模拟按键':'Test inputs','警告':'Warning','奖杯':'Trophy',
 '交换位置':'Swap positions','选择交换元素':'Select element to swap','交换':'Swap','替换为图片':'Replace with image','字体':'Font','默认字体':'Default font',
 '启用':'Enable','难度走向':'Difficulty curve','列表':'List','界面与提示':'Display and tips','每万判定 Miss':'Misses per 10k judgments','已隐藏 1 项':'1 item hidden','1 份回放':'1 replay','1 张谱':'1 chart','联网封面':'Online covers','联网搜索':'Search online','取消搜索':'Cancel search','正在搜索':'Searching',
 '快捷键菜单':'Key menu','倍速警告':'Rate warning','回放判定':'Replay hits','操作提示':'Notice','训练完成':'Session complete',
 '导出计划':'Export plan','导入计划':'Import plan','计划已载入，保存后生效':'Plan loaded. Save to apply.','请使用 Coach 导出的训练计划。':'Choose a Coach plan file.',
 '将替换当前训练草稿。':'Replace the current draft?','复制独立菜单网址':'Copy menu URL','已复制独立菜单网址':'Menu URL copied',
 '打开训练面板':'Open panel','打开训练面板 ↗':'Open panel ↗','快捷操作':'Quick actions','收起菜单':'Collapse menu','展开菜单':'Show menu','复制推荐歌名':'Copy pick title','当前选曲':'Selected chart',
 '返回计划':'Back to plan','再练三首':'Three more','继续三首':'Three more','今天收工':'Finish','今日训练完成':'Session complete',
 '片段练习':'Section','起点（秒）':'Start (s)','终点（秒）':'End (s)','重复次数':'Repeats','每档变化':'Rate step','等待接续':'Waiting for session','已接续训练':'Session resumed',
 '请返回原训练面板':'Return to Coach','训练已在原面板运行。':'Training is active in the first panel.','请返回原训练面板继续。':'Return to the first Coach panel.',
 '请选择 1 至 120 秒的片段，重复 1 至 5 次。':'Choose 1–120 seconds and 1–5 repeats.','所选片段没有音符。':'No notes in this section.',
 '音频短于练习片段，请检查谱面。':'The selected section starts after the audio ends.','请缩短练习片段或减少重复次数。':'Shorten the section or use fewer repeats.',
 '长条跨越目标片段，请扩大选区。':'Expand the section to include the entire hold.','该节拍需要单次练习。':'Use one repeat for this tempo.',
 '倍速谱正在生成。':'Already preparing a chart.','请先收录选中的谱面。':'Add the selected chart to your pool first.','选曲已变化，请重试。':'The selection changed. Try again.',
 '按回车搜索':'Press Enter to search','这批没有匹配难度':'No matching difficulties on this page','已显示全部':'All results shown','新增':'Added','个谱集':'sets',
 '，':', ','。':'. ','切换 RC / LN':'Switch RC / LN','只练一种键型':'One skill',
 '由 tosu 读取 Songs':'Songs via tosu','导入 .osr':'Import .osr','回放':'Replay',
 '分别比较 RC 和 LN。两期各有至少 3 张时，取相同数量的最高分。换歌后依旧可比较。':'RC and LN are separate. Compare equal numbers of top scores when each period has at least three charts. The charts can differ.',
 '按键':'Keys','样本少':'Few charts','同谱 ACC 新高':'New ACC bests','训练类型　只练 RC':'Training focus　RC only',
 '偏米 HB':'Rice HB','偏面 HB':'LN HB','新分组':'New group',

 'RC 和 LN':'RC + LN','只练 RC':'RC only','只练 LN':'LN only','只练':'Include only',
 '游戏目录含谱面和回放。单选 osu!.db 时由 tosu 读取谱面。':'Link your game folder for charts and replays, or choose osu!.db and let tosu read charts.',
 '在 tosu 游戏内布局添加 Coach Pulse，建议尺寸 480 × 282。':'Add Coach Pulse in the tosu layout editor at 480 × 282.',
 '在游戏内布局添加 Coach Pulse，建议 480 × 282。':'Add Coach Pulse to the in-game layout at 480 × 282.',
 '按 Ctrl + Alt 组合键，或点击下方任意键。':'Try a Ctrl + Alt shortcut or click a button below.',
 '复制 ID，在游戏中搜索。':'Copy the ID and search for it in osu!.',
 '查看总 KPS、分轨 KPS 或 ACC。':'View total KPS, per-key KPS or ACC.',
 '在「设置」切换 6 种样式，点击预览编辑。':'Choose from six styles in Settings. Click the preview to edit.',
 '选择 osu!.db，由 tosu 读取谱面。':'Choose osu!.db to read charts via tosu.',
 
 '打开 PulseBridge 自动读取，或导入 .osr。':'Open PulseBridge to read replays automatically, or import .osr files.',
 '请在「成绩 → 成绩补录」导入 .osr。':'Import .osr files in Results → Recovery.',
 '选择 Data/r':'Select Data/r',
 '补录分轨数据':'Recover lane data',
 '没有可补齐的成绩。':'No matching results to update.',
 '已连接回放，点击「找回漏记」补录。':'Replays connected. Choose Recover plays to import missing results.',
 '未找到当前玩家与曲库匹配的成绩。':'No replays matched your player and library.',
 '导入 .osr 可补齐分轨偏移。':'Import .osr files for per-key offsets.',
 '加歌后重新选择 osu!.db。':'Select osu!.db again after adding songs.',
 '重新选择 osu!.db 可读取其他键数，已有评级保留。':'Select osu!.db again for more key modes. Existing ratings stay intact.',
 '每局调整当前类型。Miss 超限或失败优先降档。':'Adjust this skill after each play. A fail or excessive misses lowers the tier.',
 '单曲时长按变速后计算。参考键数填 0 关闭。':'Length uses playback speed. Set the note target to 0 to disable it.',
 '权重为 0 时停用':'Set to 0 to disable','分轨 ACC 统计范围':'ACC window per key',
 'KPS 取近 1 秒实际按键。分轨偏移和 ACC 由按键与判定估算。':'KPS counts keypresses in the last second. Lane timing and ACC use keypresses and judgments.',
 '选歌或结算后 5 秒内按键拉黑，再按恢复。自由练习保留成绩，暂停推荐与调档。':'Block at song select or within 5 seconds of results. Press again to restore. Free play saves scores and pauses recommendations and tier changes.',
 '负值偏早，正值偏晚。长条头尾按实际速度配对，重按、缺少松开帧或松开偏差超过 300 ms 的尾部单独排除。':'Negative is early, positive is late. Timing uses the playback rate. Release stats exclude re-presses, missing releases and offsets over 300 ms.',
 
 '最近 10 局，每首至少 3 次':'Last 10 plays, at least 3 per song',
 '两期各至少 3 张谱时，优先看段位分下降 0.2 或 Etterna 下降 0.5。分数不足时参考同档 ACC，至少 2 组且下降 0.5 个百分点。手动加入后生效。':'With 3 or more charts in each period, look for a drop of 0.2 Dan or 0.5 Etterna. Otherwise, look for a 0.5 percentage point ACC drop in at least 2 matched groups. Add a suggestion to use it.',
 '同谱 ACC':'Same-chart ACC','同档 ACC':'Same-tier ACC','同档 Δ':'Tier Δ','相对平时的 ACC 变化':'ACC vs. usual',
 '段位分':'Dan score','当前段位':'Current tier','平均偏移':'Mean offset','分轨平均 KPS':'KPS by key','分轨平均 ACC':'ACC by key',
 '总 KPS':'Total KPS','分轨 KPS':'Key KPS','分轨 ACC':'Key ACC','等待 PulseBridge':'Waiting for PulseBridge',
 'Miss 超限或失败优先降档':'A fail or excessive misses lowers the tier','分轨偏移':'Key offset',
 '按键数':'Keypresses','参考键数':'Target keys','本机':'Local','当前模式':'Mode','只练一种':'One skill',
 '当日概览':'Overview','今日训练':'Today','当天':'Selected day','已暂停记录':'Paused','本阶段剩余':'Phase left',
 '键数设置':'Key mode','训练计划':'Plan','段位挑战':'Courses','成绩':'Results','弱项':'Weak spots',
 '手指':'Finger','偏移 ms':'Offset ms','平均 KPS':'Avg KPS','峰值 KPS':'Peak KPS','标准差':'SD',
 '选下一首':'Pick next','移出黑名单':'Unblock','收藏谱面':'Favorite',
 '偏好':'Prefer','抽取权重':'Weight','调整档数':'Shift','恢复默认键位':'Reset hotkeys',
 '只收录勾选':'Selected only','排除已勾选':'Exclude selected','数值':'Value','曲后总结':'Results overlay',
 '打开训练面板':'Open training panel','手选队列':'Queue','自由选曲':'Free play','选歌':'Select',
 '计算详细键型':'Analyze patterns','还剩':'left','已断开':'Disconnected','训练阶段':'Phase',
 '请输入':'Enter','等级':'Level','难度名':'Difficulty','·':'·'
}
const dict={...translations,...phrases}
let words
const han=/[\u3400-\u9fff]/
function split(s){
 if(!words)words=new RegExp(Object.keys(dict).filter(k=>han.test(k)).sort((a,b)=>b.length-a.length).map(k=>k.replace(/[.*+?^\x24{}()|[\]\\]/g,'\\$&')).join('|'),'g')
 return s.replace(words,k=>' '+dict[k]+' ')
}
function translate(s){
 if(Object.hasOwn(dict,s))return dict[s]
 if(/^加入缺少的 [\d,]+ 卷$/.test(s))return 'Queue '+s.split(' ')[1]+' missing'
 if(/^[\d,]+ 卷$/.test(s))return s.slice(0,-2)+(s.startsWith('1 ')?' volume':' volumes')
 if(s.startsWith('雷达图按每个键型'))return 'Each axis uses its own tier scale. Empty axes need more plays. 4K prioritizes Dan scores, with chart difficulty and ACC as a fallback. Dan and Etterna use the median of the top five chart bests. Comparisons use equal sample sizes and require three charts per period. Tier Δ compares average ACC for matching skills, tiers and mods against the previous period in percentage points. All time shows trends only.'
 if(s.startsWith('优先比较相同键型'))return 'Compare Dan or Etterna by skill using median bests and past variation. Each skill needs three previous charts and the day needs three comparable charts. For smaller score samples, compare ACC on the same chart and mod, or use three past plays with matching skill, tier and mod. Each difficulty gets one vote at its median. A difference under 0.5 percentage points counts as usual. Each half needs three comparable charts. Compare RC and LN scores separately using equal-sized halves. Other metrics use per-play medians.'
 if(s.startsWith('同档有偏好谱时'))return 'When a preferred chart fits the tier, this chance gives it priority. Other picks follow the regular plan.'
 if(s.startsWith('已拉黑 ')||s.startsWith('已恢复 '))return (s.startsWith('已拉黑')?'Blocked ':'Restored ')+s.slice(4).replace('　再按一次恢复','　Press again to restore')
 return split(s.replace(/已连接 ([\d,]+) 张 (\d+K) 谱(，数据已保存在本机)?。?/g,(_,n,c,local)=>'Connected '+n+' '+c+' charts'+(local?'. Saved locally.':''))
   .replace(/今日还剩 (约 )?([\d,]+) 首/g,(_,a,n)=>(a?'~':'')+n+(n==='1'?' song':' songs')+' left today')
   .replace(/本阶段还剩 (约 )?([\d,]+) 首/g,(_,a,n)=>(a?'~':'')+n+' left in phase')
   .replace(/近 (\d+) 次平均偏移/g,'Last $1 hits')
   .replace(/近 (\d+) 次偏移/g,'Last $1 hits')
   .replace(/第 (\d+) 首/g,'Song $1').replace(/第 (\d+) 阶段/g,'Phase $1 ')
   .replace(/最近?(\d+)天/g,'Last $1 days')
   .replace(/(\b1) (次|首|局|张|个阶段)(?![\u3400-\u9fff])/g,(_,n,u)=>n+' '+({次:'hit',首:'song',局:'play',张:'chart',个阶段:'phase'})[u])
   .replace(/(\d{4})年(\d{1,2})月/g,(_,y,m)=>y+'-'+m.padStart(2,'0')))
   .replace(/（/g,' (').replace(/）/g,')').replace(/[，、]/g,', ').replace(/。/g,'. ').replace(/？/g,'?').replace(/：/g,' — ').replace(/「/g,'“').replace(/」/g,'”')
   .replace(/[ \t]+/g,' ').replace(/ ([,.?)]|　)/g,'$1').replace(/([“(　]) /g,'$1').replace(/\.(?: *\.)+(?= |$)/g,'.').replace(/ ([%”])/g,'$1').trim()
}
Object.assign(dict,{
 '重新读取':'Retry','下载并安装':'Download & install','读取本机曲库':'Read local library',
 '打开 PulseBridge.exe ↗':'Open PulseBridge.exe ↗','打开 PulseBridge.exe 或启动 osu!，然后重试。':'Start PulseBridge.exe or osu!, then retry.',
 '已放入 Songs':'Added to Songs','Songs 中已有这份练习谱':'This practice set is already in Songs',
 '正在写入 Songs':'Saving to Songs','生成并安装':'Create & install','读取音频中':'Reading audio',
 '读取超时，请重试。':'Read timed out. Try again.','请在 PulseBridge 托盘菜单中关联 osu!.db。':'Link osu!.db from the PulseBridge tray menu.',
 '请打开 PulseBridge.exe，或选择 osu!.db。':'Open PulseBridge.exe or select osu!.db.',
 '请打开 PulseBridge.exe。':'Open PulseBridge.exe.',
 '打开 PulseBridge':'Open PulseBridge'
})
export function tr(value,language=locale()){
 if(language!=='en'||typeof value!=='string')return value
 if(!han.test(value))return value==='，'||value==='。'?dict[value]:value
 const s=value.trim()
 if(/^已隐藏 \d+ 项$/.test(s)){const n=Number(s.match(/\d+/)[0]);return n+' '+(n===1?'item':'items')+' hidden'}
 if(/^\d+ 份回放$/.test(s)){const n=parseInt(s,10);return n+' '+(n===1?'replay':'replays')}
 if(/^第 \d+ 组名称$/.test(s))return 'Group '+s.match(/\d+/)[0]+' name'
 if(/^已补齐 \d+ 局数据。$/.test(s))return 'Updated '+s.match(/\d+/)[0]+' results.'
 if(/^\d+ \/ 页$/.test(s))return value.replace('页','page')
 if(/^生成并安装 \d+ 张$/.test(s))return 'Create & install '+s.match(/\d+/)[0]+' charts'
 if(s.startsWith('写入 Songs 失败，已另存为 '))return s.replace('写入 Songs 失败，已另存为 ','Could not write to Songs. Saved as ')
 return value.replace(s,()=>translate(s))
}

const compactLabels={danLabel:'Dan',previousLabel:'Last ACC',missLabel:'Miss %'}
export function layoutText(style,spec){
 if(style==='all'&&locale()==='en'&&Object.hasOwn(compactLabels,spec.key))return compactLabels[spec.key]
 return tr(spec.text)
}

const userFields=new WeakMap()
export function setName(field,value){
 const raw=String(value),display=tr(raw)
 if(/^(偏米 HB|偏面 HB|新分组|热手|主练|起步|收尾|冲极限|练习|阶段 ?\d+)$/.test(raw)&&display!==raw){
   field.value=display;userFields.set(field,{display,raw})
 }else{field.value=raw;userFields.delete(field)}
}
export function getName(field){
 const saved=userFields.get(field)
 return saved&&field.value===saved.display?saved.raw:field.value
}

export function localizePanel(onChange){
 const sources=new WeakMap(),attrs=['placeholder','title','aria-label','alt','label']
 const root=document.documentElement
 function field(node,k,current,update){
   if(!current)return
   const prev=sources.get(node)?.[k]
   const raw=prev?.shown===current?prev.raw:current
   if(!han.test(raw)&&!prev&&raw!=='，'&&raw!=='。')return
   const shown=tr(raw)
   if(shown===current&&prev?.shown===current)return
   let all=sources.get(node)
   if(!all){all={};sources.set(node,all)}
   all[k]={raw,shown}
   if(shown!==current)update(shown)
 }
 function visit(el){
   if(el.nodeType===3){
     const p=el.parentElement
     if(!p||p.closest('script,style,textarea,[translate="no"]'))return
     if(p.localName==='option'&&!p.hasAttribute('value')&&han.test(el.data))p.value=p.value
     field(el,'text',el.data,v=>el.data=v)
   }else if(el.nodeType===1){
     if(el.matches('script,style,textarea'))return
     for(const k of attrs)if(el.hasAttribute(k)&&!(k==='title'&&el.matches('td.name,[translate="no"]')))field(el,k,el.getAttribute(k),v=>el.setAttribute(k,v))
     if(el.getAttribute('translate')==='no')return
     for(let c=el.firstChild;c;c=c.nextSibling)visit(c)
   }
 }
 const observer=new MutationObserver(changes=>{
   const pending=new Set()
   for(const r of changes){
     if(r.type==='childList'){for(const c of r.addedNodes)pending.add(c)}
     else pending.add(r.target)
   }
   for(const node of pending)if(node.isConnected&&!pending.has(node.parentNode))visit(node)
 })
 const controls=[document.getElementById('language'),document.getElementById('guideLang')]
 function apply(language,notify){
   observer.disconnect()
   root.lang=language==='en'?'en':'zh-CN'
   for(const el of controls)el.value=root.lang
   for(const el of document.querySelectorAll('.stageName,[data-ln=label]'))setName(el,getName(el))
   visit(root)
   if(root.lang==='en')observer.observe(root,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:attrs})
   if(notify)onChange?.(root.lang)
 }
 for(const el of controls)el.addEventListener('change',()=>{
   try{localStorage.setItem(key,el.value)}catch{}
   apply(el.value,true)
 })
 apply(readLanguage(),false)
}
export function listenLanguage(fn){addEventListener('storage',e=>{if(e.key===key)fn(readLanguage())})}
