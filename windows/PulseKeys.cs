using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Globalization;
using System.IO;
using System.Net;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Map = System.Collections.Generic.Dictionary<string, object>;

internal sealed partial class PulseKeys : ApplicationContext {
  internal const string Root = "http://127.0.0.1:24050";
  internal const string Endpoint = "/api/counters/settings/Coach4K-Pulse";
  internal static readonly string[] Styles = {"Jack", "Stream", "Speed", "Tech", "Stamina", "LN"};
  internal static readonly string[] Actions = {"copy","title","skip","back","free","block","focus","help","quit","panel","favorite","practice","drill"};
  static long Now { get { return (DateTime.UtcNow.Ticks-621355968000000000L)/10000; } }
  static string Text(Map m, string n) {
    object v; return m!=null&&m.TryGetValue(n,out v)?Convert.ToString(v,CultureInfo.InvariantCulture):"";
  }
  static Map Obj(Map m, string n) {
    object v; return m!=null&&m.TryGetValue(n,out v)?v as Map:null;
  }
  static JavaScriptSerializer Json() { return new JavaScriptSerializer { MaxJsonLength=4194304 }; }
  static Map Request(string url, object body=null) {
    var req=(HttpWebRequest)WebRequest.Create(Root+url);
    req.Proxy=null;req.AllowAutoRedirect=false;req.Timeout=2400;req.ReadWriteTimeout=2400;
    req.AutomaticDecompression=DecompressionMethods.GZip|DecompressionMethods.Deflate;
    if(body!=null){
      var bytes=Encoding.UTF8.GetBytes(Json().Serialize(body));
      req.Method="POST";req.ContentType="application/json";req.ContentLength=bytes.Length;
      using(var stream=req.GetRequestStream())stream.Write(bytes,0,bytes.Length);
    }
    using(var response=(HttpWebResponse)req.GetResponse())
    using(var reader=new StreamReader(response.GetResponseStream(),Encoding.UTF8)){
      if(response.StatusCode!=HttpStatusCode.OK||response.ContentLength>4194304)throw new IOException("tosu response");
      return Json().Deserialize<Map>(reader.ReadToEnd());
    }
  }
  internal static Map ReadPlan() {
    var raw=Text(Obj(Request(Endpoint),"values"),"plan");
    if(string.IsNullOrEmpty(raw))return null;
    return Json().Deserialize<Map>(raw);
  }
  internal static bool Eligible(Map p) {return ActiveTraining(p)&&Obj(p,"hot")!=null;}
  static bool ActiveTraining(Map p) {
    Map state=Obj(p,"state");
    return Text(state,"date")==DateTime.Now.ToString("yyyy-MM-dd",CultureInfo.InvariantCulture)&&
      Text(state,"active")=="True"&&!string.IsNullOrEmpty(Text(state,"startedAt"));
  }
  internal static int Scene(out string md) {
    var data=Request("/json/v2");
    md=Text(Obj(data,"beatmap"),"checksum").ToLowerInvariant();
    int scene;
    return Text(data,"client")=="stable"&&int.TryParse(Text(Obj(data,"state"),"number"),out scene)?scene:-1;
  }
  internal static bool Selection(int scene){return scene==5||scene==13;}
  internal static string Song(Map plan,bool title,bool idOnly=false) {
    var s=Obj(plan,"state");
    if(Text(s,"free")=="True"||s==null||!plan.ContainsKey("songs"))return "";
    string id=Text(s,"current");
    foreach(object entry in plan["songs"] as System.Collections.IList??new object[0]){
      var arr=entry as System.Collections.IList;
      if(arr==null||arr.Count<5||(arr[0]+":"+arr[1])!=id)continue;
      int n;
      if(!title&&int.TryParse(Convert.ToString(arr[4]),out n)&&n>0)return n.ToString(CultureInfo.InvariantCulture);
      if(idOnly)return "";
      var name=Convert.ToString(arr[2]).Replace("\r"," ").Replace("\n"," ").Replace("\0","").Trim();
      return name.Length>110?name.Substring(0,110):name;
    }
    return "";
  }
  internal sealed class NextIdCopy {
    readonly long started;
    long handled;
    internal NextIdCopy(long at){started=at;}
    internal bool Apply(Map plan,long now,Action<string> write){
      var request=Obj(plan,"copyNext");
      long at;
      if(request==null||!ActiveTraining(plan)||!long.TryParse(Text(request,"at"),out at)||
         at<started||at<=handled||at>now||now-at>=12000)return false;
      var state=Obj(plan,"state");
      if(Text(state,"paused")=="True"||Text(state,"free")=="True"||
         Text(request,"id")!=Text(state,"current"))return false;
      string id=Song(plan,false,true);
      if(id.Length==0)return false;
      try{write(id);}catch(ExternalException){return false;}
      handled=at;return true;
    }
  }
  readonly NextIdCopy nextCopy=new NextIdCopy(Now);
  internal static Dictionary<int,string> Keymap(Map plan) {
    var hot=Obj(plan,"hot");
    var actions=new Dictionary<int,string>();
    for(int j=0;j<Styles.Length;j++){actions[49+j]=Styles[j];actions[97+j]=Styles[j];}
    foreach(var action in Actions) {
      string key=Text(hot,action).ToUpperInvariant();
      if(key.Length==1&&((key[0]>='A'&&key[0]<='Z')||(key[0]>='0'&&key[0]<='9')))actions[(int)key[0]]=action=="quit"?"stop":action;
    }
    actions[187]=actions[107]="harder";actions[189]=actions[109]="easier";
    return actions;
  }
  static readonly List<Map> queue=new List<Map>();
  internal static void Publish(Map plan,string action,string md="",long pressed=0) {
    long at=Now;
    queue.RemoveAll(item=>at-Convert.ToInt64(item["at"])>=5500||Text(item,"owner")!=Text(plan,"owner"));
    if(queue.Count>8)queue.RemoveAt(0);
    var msg=new Map{{"at",pressed>0?pressed:at},{"owner",Text(plan,"owner")},{"start",Obj(plan,"state")["startedAt"]},{"op",action}};
    if((action=="block"||action=="favorite"||action=="practice")&&md.Length==32)msg.Add("md",md);
    queue.Add(msg);
    var result=Request(Endpoint,new[]{new{uniqueID="keyRelay",value=Json().Serialize(queue)}});
    if(Text(result,"result")!="success"){queue.Remove(msg);throw new IOException("tosu command");}
  }

  [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h,out uint id);
  [DllImport("user32.dll",SetLastError=true)] static extern bool RegisterHotKey(IntPtr h,int id,uint modifiers,uint vk);
  [DllImport("user32.dll")] static extern bool UnregisterHotKey(IntPtr h,int id);
  [DllImport("user32.dll")] static extern short GetAsyncKeyState(int key);
  [DllImport("user32.dll")] static extern bool PostMessage(IntPtr h,int msg,IntPtr key,IntPtr data);
  [DllImport("user32.dll",SetLastError=true)] static extern IntPtr SetWindowsHookEx(int kind,KeyProc proc,IntPtr mod,int thread);
  [DllImport("user32.dll")] static extern IntPtr CallNextHookEx(IntPtr h,int n,IntPtr w,IntPtr l);
  [DllImport("user32.dll")] static extern bool UnhookWindowsHookEx(IntPtr h);
  [DllImport("kernel32.dll",CharSet=CharSet.Unicode)] static extern IntPtr GetModuleHandle(string mod);
  delegate IntPtr KeyProc(int n,IntPtr w,IntPtr l);
  sealed class HotWindow:NativeWindow {
    internal Action<int> action;
    internal HotWindow(){CreateHandle(new CreateParams{Parent=new IntPtr(-3),Caption="PulseBridge"});}
    protected override void WndProc(ref Message m) {
      if(m.Msg==0x312||m.Msg==0x8054){if(action!=null)action(m.WParam.ToInt32());return;}
      base.WndProc(ref m);
    }
  }
  readonly HotWindow window=new HotWindow();
  readonly HashSet<int> registered=new HashSet<int>(), conflicts=new HashSet<int>(), held=new HashSet<int>();
  readonly KeyProc combo;
  readonly NotifyIcon icon=new NotifyIcon();
  readonly System.Windows.Forms.Timer timer=new System.Windows.Forms.Timer();
  Dictionary<int,string> actions=new Dictionary<int,string>();
  IntPtr lastWindow=IntPtr.Zero,active=IntPtr.Zero,handler=IntPtr.Zero;
  long nextCheck=0,validUntil=0,nextHostCheck=0,missingSince=0;
  bool hostReady=false,checkingHost=false;
  bool refreshing=false,sending=false,exiting=false,osu=false,enabled=true;
  string mapId="";
  static bool OsuWindow(IntPtr win) {
    try{
      uint id;GetWindowThreadProcessId(win,out id);
      using(var p=Process.GetProcessById((int)id))return string.Equals(p.ProcessName,"osu!",StringComparison.OrdinalIgnoreCase);
    }catch{return false;}
  }
  void Release() {
    active=IntPtr.Zero;
    if(handler!=IntPtr.Zero){UnhookWindowsHookEx(handler);handler=IntPtr.Zero;}
    foreach(var id in registered)UnregisterHotKey(window.Handle,id);
    registered.Clear();conflicts.Clear();held.Clear();mapId="";
  }
  internal static Dictionary<int,string> SceneKeys(Map plan,bool result,bool helpOnly,bool panelOnly=false){
    var keys=Keymap(plan);
    if(panelOnly){
      foreach(var key in new List<int>(keys.Keys))if(keys[key]!="panel")keys.Remove(key);
      return keys;
    }
    if(helpOnly||result)foreach(var key in new List<int>(keys.Keys))
      if(keys[key]!="help"&&(!result||keys[key]!="block"&&keys[key]!="panel"))keys.Remove(key);
    return keys;
  }
  void Bind(IntPtr h,Map plan,bool result,bool helpOnly=false,bool panelOnly=false) {
    var id=Json().Serialize(Obj(plan,"hot"))+(panelOnly?"panel":result?"result":helpOnly?"help":"menu");
    validUntil=Now+2500;
    if(active==h&&id==mapId)return;
    Release();active=h;mapId=id;actions=SceneKeys(plan,result,helpOnly,panelOnly);
    foreach(var key in actions.Keys) {
      if(RegisterHotKey(window.Handle,key,0x4003,(uint)key))registered.Add(key);
      else if(Marshal.GetLastWin32Error()==1409)conflicts.Add(key);
    }
    if(!panelOnly&&!result&&!helpOnly){
      if(RegisterHotKey(window.Handle,0x200+187,0x4007,187))registered.Add(0x200+187);
      else if(Marshal.GetLastWin32Error()==1409)conflicts.Add(0x200+187);
    }
    if(conflicts.Count>0)handler=SetWindowsHookEx(13,combo,GetModuleHandle(null),0);
    Status(handler==IntPtr.Zero&&conflicts.Count>0?"部分组合键已被占用":result?"结算后 5 秒可拉黑":helpOnly?"快捷键速查可用":panelOnly?"可打开训练面板":"已连接选歌界面");
  }
  // Only resolve collisions for declared Ctrl+Alt actions in the active osu! menu.
  IntPtr Conflict(int n,IntPtr w,IntPtr l) {
    if(n>=0&&active!=IntPtr.Zero&&active==GetForegroundWindow()&&Now<validUntil) {
      int msg=w.ToInt32();
      if((msg==0x101||msg==0x105)&&held.Count>0)held.Remove(Marshal.ReadInt32(l));
      if((msg==0x100||msg==0x104)&&GetAsyncKeyState(17)<0&&GetAsyncKeyState(18)<0&&GetAsyncKeyState(0x5b)>=0&&GetAsyncKeyState(0x5c)>=0){
        int key=Marshal.ReadInt32(l);
        int id=key+(GetAsyncKeyState(16)<0?0x200:0);
        if(conflicts.Contains(id)){
          if(held.Add(key))PostMessage(window.Handle,0x8054,new IntPtr(id),IntPtr.Zero);
          return new IntPtr(1);
        }
      }
    }
    return CallNextHookEx(IntPtr.Zero,n,w,l);
  }
  string trayMessage="";
  void Status(string text) {
    if(exiting)return;
    text=TrayStatus(text);
    if(trayMessage==text)return;
    trayMessage=text;
    icon.Text="Pulse  "+text;
  }
  int lastScene=-1;
  long resultUntil=0,refreshPlayPlan=0;
  Map playPlan;
  static EventWaitHandle sessionEnd;
  async void Tick(object sender,EventArgs ev) {
    if(exiting)return;
    if(sessionEnd!=null&&sessionEnd.WaitOne(0)){ExitThread();return;}
    if(!checkingHost&&Now>=nextHostCheck)CheckHost();
    if(exiting||!hostReady)return;
    var current=GetForegroundWindow();
    if(current!=lastWindow){
      lastWindow=current;StopMeter();stream.Status=enabled?"idle":"paused";Release();osu=OsuWindow(current);nextCheck=0;refreshPlayPlan=0;
      Status("等待 osu! 选歌");
    }
    if(!enabled||exiting)return;
    if(active!=IntPtr.Zero&&Now>=validUntil)Release();
    bool requested=osu&&stream.InUse;
    if(refreshing||Now<nextCheck&&!(requested&&lastScene!=2&&Now+720>=nextCheck))return;
    nextCheck=Now+(osu?(requested?160:650):10000);refreshing=true;
    try{
      if(!osu)return;
      var data=await Task.Run(()=>Request("/json/v2"));
      int scene;
      if(Text(data,"client")!="stable"||!int.TryParse(Text(Obj(data,"state"),"number"),out scene))scene=-1;
      if(scene==2){
        if(lastScene!=2){Release();refreshPlayPlan=0;}
        lastScene=scene;
        if(Now>=refreshPlayPlan){playPlan=await Task.Run(()=>ReadPlan());refreshPlayPlan=Now+1800;}
        if(exiting||!hostReady||!enabled||current!=GetForegroundWindow()){StopMeter();Release();return;}
        if(Eligible(playPlan))Bind(current,playPlan,false,true);else Release();
        if(requested)await RefreshMeter(current,data,playPlan);
        else StopMeter();
        return;
      }
      StopMeter();stream.Status=enabled?"idle":"paused";
      if(scene==7&&lastScene!=7)resultUntil=Now+5000;
      lastScene=scene;
      var p=Selection(scene)||scene==7?await Task.Run(()=>ReadPlan()):null;
      if(exiting||!hostReady||current!=GetForegroundWindow()||!enabled)return;
      if(p!=null&&!sending)nextCopy.Apply(p,Now,Clipboard.SetText);
      if(!Eligible(p)){
        if(Selection(scene)&&Obj(p,"hot")!=null&&SceneKeys(p,false,false,true).Count==1)Bind(current,p,false,false,true);
        else{Release();Status("等待训练面板与选歌");}
        return;
      }
      Bind(current,p,scene==7&&Now<resultUntil,scene==7&&Now>=resultUntil);
    }catch{
      StopMeter();stream.Status="idle";Release();Status("等待本机 tosu");
    }finally{refreshing=false;}
  }
  static bool Listening(){
    int port=new Uri(Root).Port;
    foreach(var endpoint in System.Net.NetworkInformation.IPGlobalProperties.GetIPGlobalProperties().GetActiveTcpListeners()){
      if(endpoint.Port==port&&(IPAddress.IsLoopback(endpoint.Address)||endpoint.Address.Equals(IPAddress.Any)||endpoint.Address.Equals(IPAddress.IPv6Any)))return true;
    }
    return false;
  }
  async void CheckHost(){
    checkingHost=true;
    try{
      bool up=await Task.Run(()=>Listening());
      if(exiting)return;
      if(up){
        hostReady=true;missingSince=0;nextHostCheck=Now+700;return;
      }
      if(missingSince==0){
        missingSince=Now;
        if(hostReady){StopMeter();Release();playPlan=null;lastWindow=IntPtr.Zero;hostReady=false;}
        Status("等待本机 tosu");
      }
      nextHostCheck=Now+220;
      if(Now-missingSince>=1200)ExitThread();
    }catch{
      nextHostCheck=Now+1000;
      if(!exiting)hostReady=true;
    }finally{checkingHost=false;}
  }
  async void Press(int id){
    if(exiting||sending||active==IntPtr.Zero||active!=GetForegroundWindow()||Now>=validUntil)return;
    string op;
    if(!actions.TryGetValue(id&0xff,out op))return;
    sending=true;
    try{
      if(op=="panel"){if(!PulseLink.OpenPanel())Status("请从 tosu 打开训练面板");return;}
      string selected="";
      long pressed=Now;
      var p=await Task.Run(()=>{
        int scene=Scene(out selected);
        return Selection(scene)||(op=="help"&&(scene==2||scene==7))||(op=="block"&&scene==7&&pressed<=resultUntil)?ReadPlan():null;
      });
      if(!Eligible(p)||exiting||active!=GetForegroundWindow())return;
      if(op=="copy"||op=="title"){
        var text=Song(p,op=="title");
        if(text.Length==0){Status("暂无可复制的推荐");return;}
        Clipboard.SetText(text);
      }
      await Task.Run(()=>Publish(p,op,selected,pressed));nextCheck=0;
    }catch{Status("操作未完成，请检查 Coach 面板");}
    finally{sending=false;}
  }
  static readonly bool englishTray=CultureInfo.CurrentUICulture.TwoLetterISOLanguageName!="zh";
  static string TrayStatus(string text){
    if(!englishTray)return text;
    switch(text){
      case "部分组合键已被占用":return "Some shortcuts are in use";
      case "结算后 5 秒可拉黑":return "Block the last song within 5s";
      case "快捷键速查可用":return "Shortcut menu ready";
      case "可打开训练面板":return "Panel ready";
      case "已连接选歌界面":return "Song select connected";
      case "等待 osu! 选歌":case "等待选歌":return "Waiting for song select";
      case "等待训练面板与选歌":return "Waiting for panel and song select";
      case "等待本机 tosu":return "Waiting for tosu";
      case "请从 tosu 打开训练面板":return "Open Coach from tosu";
      case "暂无可复制的推荐":return "No suggested map";
      case "操作未完成，请检查 Coach 面板":return "Check the training panel";
      case "实时计数端口占用":return "Input port in use";
      case "已暂停":return "Paused";
    }
    if(text.EndsWith("K 实时按键已连接"))return text.Split(' ')[0]+" input connected";
    if(text.StartsWith("未读取到游戏内 "))return "Check "+text.Split(' ')[1]+" bindings";
    return "PulseBridge";
  }
  sealed class TrayColors:ProfessionalColorTable{
    public override Color ToolStripDropDownBackground{get{return Color.FromArgb(22,25,33);}}
    public override Color MenuBorder{get{return Color.FromArgb(61,68,80);}}
    public override Color MenuItemSelected{get{return Color.FromArgb(46,60,44);}}
    public override Color MenuItemBorder{get{return Color.FromArgb(69,93,54);}}
    public override Color SeparatorLight{get{return ToolStripDropDownBackground;}}
    public override Color SeparatorDark{get{return MenuBorder;}}
  }
  static ContextMenuStrip BuildTray(bool en,Icon logo,Action panel,Action library,Action pause,Action quit){
    var menu=new ContextMenuStrip{ShowImageMargin=false,ShowCheckMargin=false,Padding=new Padding(7,7,7,7)};
    var title=new ToolStripLabel("Coach Pulse   2.5 Beta");
    var strong=new Font(menu.Font,FontStyle.Bold);
    title.Font=strong;
    var mark=logo.ToBitmap();title.Image=mark;
    title.Padding=new Padding(9,5,18,2);
    var status=new ToolStripLabel{Padding=new Padding(10,1,22,7),Name="status"};
    var trainer=new ToolStripMenuItem(en?"Open training panel":"打开训练面板",null,(s,e)=>panel());
    var songs=new ToolStripMenuItem(en?"Link library (osu!.db)":"关联本机曲库 (osu!.db)",null,(s,e)=>library());
    var toggle=new ToolStripMenuItem{ Name="toggle" };
    toggle.Click+=(s,e)=>pause();
    var close=new ToolStripMenuItem(en?"Exit PulseBridge":"退出 PulseBridge",null,(s,e)=>quit());
    menu.Items.AddRange(new ToolStripItem[]{title,status,new ToolStripSeparator(),trainer,songs,toggle,new ToolStripSeparator(),close});
    foreach(ToolStripMenuItem item in new[]{trainer,songs,toggle,close})item.Padding=new Padding(10,6,22,6);
    if(!SystemInformation.HighContrast){
      menu.Renderer=new ToolStripProfessionalRenderer(new TrayColors()){RoundedEdges=false};
      menu.BackColor=Color.FromArgb(22,25,33);
      menu.ForeColor=Color.FromArgb(240,243,250);
      title.ForeColor=Color.FromArgb(192,254,100);
      status.ForeColor=Color.FromArgb(180,196,215);
    }
    menu.Disposed+=(s,e)=>{strong.Dispose();mark.Dispose();};
    return menu;
  }
  static void TrayLabels(ContextMenuStrip menu,bool en,bool active,string status){
    menu.Items["status"].Text=status;
    menu.Items["toggle"].Text=active?(en?"Pause shortcuts and KPS":"暂停快捷键与计数"):(en?"Resume shortcuts and KPS":"恢复快捷键与计数");
  }
  void ToggleShortcuts(){
    enabled=!enabled;
    if(!enabled){StopMeter();Release();}
    nextCheck=0;
    stream.Status=enabled?"idle":"paused";
    Status(enabled?"等待选歌":"已暂停");
  }
  PulseKeys(){
    combo=Conflict;window.action=Press;
    icon.Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath)??SystemIcons.Application;
    var menu=BuildTray(englishTray,icon.Icon,()=>PulseLink.OpenPanel(),()=>KeyFeed.LocalSongs.Choose(),ToggleShortcuts,()=>ExitThread());
    menu.Opening+=(s,e)=>TrayLabels(menu,englishTray,enabled,enabled?trayMessage:TrayStatus("已暂停"));
    icon.ContextMenuStrip=menu;Status("等待选歌");icon.Visible=true;
    StartMeter();
    timer.Interval=65;timer.Tick+=Tick;timer.Start();
  }
  protected override void ExitThreadCore(){
    if(exiting)return;
    exiting=true;timer.Stop();stopReader=true;StopMeter();resumeReader.Set();stream.Dispose();Release();window.DestroyHandle();
    icon.Visible=false;var menu=icon.ContextMenuStrip;icon.ContextMenuStrip=null;icon.Dispose();if(menu!=null)menu.Dispose();timer.Dispose();
    base.ExitThreadCore();
  }
  [STAThread] static void Main(string[] args) {
    bool first;
    using(var mutex=new Mutex(true,@"Local\Coach4KPulseKeys",out first)){
      if(!first)return;
      if(args.Length==2&&args[0]=="--session"){
        Guid token;
        if(!Guid.TryParseExact(args[1],"N",out token)||!EventWaitHandle.TryOpenExisting(@"Local\Coach4K.Session."+token.ToString("N"),out sessionEnd)||sessionEnd.WaitOne(0))return;
      }
      try{PulseLink.Register(Application.ExecutablePath);}catch{}
      ServicePointManager.Expect100Continue=false;
      Application.EnableVisualStyles();
      try{Application.Run(new PulseKeys());}finally{if(sessionEnd!=null)sessionEnd.Dispose();}
      GC.KeepAlive(mutex);
    }
  }
}
