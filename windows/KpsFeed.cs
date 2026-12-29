using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Globalization;
using System.Linq;
using System.Net;
using System.Net.Sockets;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;
using Map=System.Collections.Generic.Dictionary<string,object>;

internal sealed partial class PulseKeys {
  internal sealed class Binding {
    internal int[] Codes;
    internal string[] Labels;
    internal static Binding Parse(string line,int index){
      var layouts=Regex.Split(line.Trim(),@"\s*[,;|]+\s*");
      if(index<0||index>=layouts.Length)return null;
      var fields=Regex.Split(layouts[index].Trim(),@"\s+");
      if(fields.Length!=4)return null;
      var codes=new int[4];var labels=new string[4];
      for(int i=0;i<4;i++){
        Keys k;
        string token=fields[i];
        if(token.Length==1&&char.IsDigit(token[0]))token="D"+token;
        if(!Regex.IsMatch(token,@"^[A-Za-z][A-Za-z0-9]{0,24}$")||!Enum.TryParse<Keys>(token,true,out k))return null;
        int v=(int)k;
        if(!(v>=48&&v<=90||v>=96&&v<=111||v>=186&&v<=192||v>=219&&v<=223||v==226||v==32||v==13||v==9||v==8||v==20||v>=37&&v<=40||v>=160&&v<=165))return null;
        codes[i]=v;
        switch(v){
          case 219:labels[i]="[";break;case 221:labels[i]="]";break;case 220:labels[i]="\\";break;
          case 188:labels[i]=",";break;case 190:labels[i]=".";break;case 191:labels[i]="/";break;
          case 186:labels[i]=";";break;case 222:labels[i]="'";break;case 187:labels[i]="=";break;
          case 189:labels[i]="-";break;case 32:labels[i]="SP";break;
          default:labels[i]=v>=48&&v<=90?((char)v).ToString():token.Length>6?token.Substring(0,6):token;break;
        }
      }
      if(codes.Distinct().Count()!=4)return null;
      return new Binding{Codes=codes,Labels=labels};
    }
    internal static Binding Config(string dir,string user){
      if(String.IsNullOrEmpty(dir)||dir.StartsWith(@"\\")||user.IndexOfAny(Path.GetInvalidFileNameChars())>=0)return null;
      var path=Path.Combine(dir,"osu!."+user+".cfg");
      if(!File.Exists(path))return null;
      var f=new FileInfo(path);
      if(f.Length>2097152||(f.Attributes&FileAttributes.ReparsePoint)!=0)return null;
      string layouts="";int chosen=0;
      using(var file=new FileStream(path,FileMode.Open,FileAccess.Read,FileShare.ReadWrite))
      using(var input=new StreamReader(file,Encoding.UTF8,true)){
        string line;
        while((line=input.ReadLine())!=null){
          if(!line.StartsWith("ManiaLayout",StringComparison.Ordinal))continue;
          int eq=line.IndexOf('=');
          if(eq<=0)continue;
          var field=line.Substring(0,eq).Trim();
          if(field=="ManiaLayouts4K")layouts=line.Substring(eq+1).Trim();
          if(field=="ManiaLayoutSelected4K")int.TryParse(line.Substring(eq+1),out chosen);
        }
      }
      return Parse(layouts,chosen);
    }
    internal static Binding ForWindow(IntPtr window){
      try{
        uint pid;GetWindowThreadProcessId(window,out pid);
        using(var p=Process.GetProcessById((int)pid)){
          string path=p.MainModule.FileName;
          if(!String.Equals(Path.GetFileName(path),"osu!.exe",StringComparison.OrdinalIgnoreCase))return null;
          return Config(Path.GetDirectoryName(path),Environment.UserName);
        }
      }catch{return null;}
    }
  }
  internal static bool IsLive4K(Map frame){
    var game=Obj(frame,"game");var b=Obj(frame,"beatmap");var play=Obj(frame,"play");
    var settings=Obj(frame,"settings");var chat=Obj(settings,"chatVisibilityStatus");
    var cs=Obj(Obj(b,"stats"),"cs");
    string mode=Text(Obj(play,"mode"),"number");
    if(mode=="")mode=Text(Obj(b,"mode"),"number");
    string columns=Text(cs,"converted");
    if(columns=="")columns=Text(cs,"original");
    int flags;
    if(!int.TryParse(Text(Obj(play,"mods"),"number"),out flags)||(flags&(2048|8192))!=0)return false;
    foreach(var source in new[]{frame,play,settings})
      foreach(var k in new[]{"isReplay","isSpectating","isWatchingReplay","watchingReplay"})if(Text(source,k)=="True")return false;
    return Text(frame,"client")=="stable"&&Text(Obj(frame,"state"),"number")=="2"&&mode=="3"&&columns=="4"&&Text(b,"isConvert")!="True"&&
      Text(game,"focused")!="False"&&Text(game,"paused")!="True"&&Text(play,"failed")!="True"&&
      !Text(chat,"name").StartsWith("visible",StringComparison.OrdinalIgnoreCase)&&
      !Regex.IsMatch(Text(play,"playerName"),@"^auto(play)?$",RegexOptions.IgnoreCase)&&
      !Regex.IsMatch(Text(Obj(Obj(frame,"profile"),"banchoStatus"),"name"),"spectat|watching",RegexOptions.IgnoreCase);
  }
  internal sealed class OneSecond {
    readonly Queue<long>[] taps={new Queue<long>(),new Queue<long>(),new Queue<long>(),new Queue<long>()};
    readonly long[] start={0,0,0,0};
    internal int Mask,Peak;
    internal int[] Counts=new int[4];
    internal readonly int[] Totals=new int[4];
    readonly long batch=Now;
    internal OneSecond(int initial){Mask=initial;}
    internal bool Advance(int nowMask,long at){
      bool changed=nowMask!=Mask;
      int total=0;
      for(int i=0;i<4;i++){
        var q=taps[i];
        while(q.Count>0&&at-q.Peek()>=1000){q.Dequeue();changed=true;}
        if((nowMask&~Mask&(1<<i))!=0){q.Enqueue(at);start[i]=at;Totals[i]++;}
        Counts[i]=q.Count;total+=q.Count;
      }
      Peak=Math.Max(Peak,total);Mask=nowMask;return changed;
    }
    internal string Packet(string[] names,long now){
      return Json().Serialize(new {at=now,mask=Mask,k=Counts,down=start,labels=names,peak=Peak,totals=Totals,batch=batch});
    }
  }
  internal sealed class KeyFeed:IDisposable {
    internal const int Port=24058;
    readonly TcpListener listener=new TcpListener(IPAddress.Loopback,Port);
    readonly object sync=new object();
    readonly List<TcpClient> subscribers=new List<TcpClient>();
    volatile bool closed;
    int connections;
    internal volatile string Status="idle";
    internal bool InUse{get{lock(sync)return subscribers.Count>0;}}
    internal void Start(){
      listener.ExclusiveAddressUse=true;listener.Start(6);
      new Thread(Accept){IsBackground=true,Name="Pulse local display"}.Start();
    }
    void Accept(){
      while(!closed){
        try{
          var c=listener.AcceptTcpClient();
          if(Interlocked.Increment(ref connections)>10){c.Close();Interlocked.Decrement(ref connections);continue;}
          ThreadPool.QueueUserWorkItem(x=>Handle(c));
        }catch{if(!closed)Thread.Sleep(100);}
      }
    }
    void Handle(TcpClient c){
      bool keep=false;
      try{
        c.NoDelay=true;c.ReceiveTimeout=1000;c.SendTimeout=100;
        var net=c.GetStream();byte[] buffer=new byte[4096];int count=0;
        string request="";
        while(count<buffer.Length){
          int n=net.Read(buffer,count,buffer.Length-count);
          if(n==0)return;count+=n;
          request=Encoding.ASCII.GetString(buffer,0,count);
          if(request.Contains("\r\n\r\n"))break;
        }
        if(!request.Contains("\r\n\r\n"))return;
        var lines=request.Split(new[]{"\r\n"},StringSplitOptions.None);
        if(lines[0]!="GET /ready HTTP/1.1"&&lines[0]!="GET /live HTTP/1.1")return;
        string origin="",host="";
        foreach(var line in lines){
          if(line.StartsWith("Origin:",StringComparison.OrdinalIgnoreCase))origin=line.Substring(7).Trim();
          if(line.StartsWith("Host:",StringComparison.OrdinalIgnoreCase))host=line.Substring(5).Trim();
        }
        if(host!="127.0.0.1:"+Port||!(origin==Root||origin=="http://localhost:24050"))return;
        string header="HTTP/1.1 200 OK\r\nAccess-Control-Allow-Origin: "+origin+"\r\nVary: Origin\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\nConnection: close\r\n";
        if(lines[0].StartsWith("GET /ready ")){
          string json=Json().Serialize(new{service="PulseKeys",version=3,status=Status});
          byte[] response=Encoding.UTF8.GetBytes(header+"Content-Type: application/json\r\n\r\n"+json);
          net.Write(response,0,response.Length);
        }else{
          lock(sync){
            if(closed||subscribers.Count>=6)return;
            var response=Encoding.ASCII.GetBytes(header+"Content-Type: text/event-stream\r\n\r\nretry: 2200\n\n");
            net.Write(response,0,response.Length);
            subscribers.Add(c);keep=true;
          }
        }
      }catch{}finally{
        if(!keep)c.Close();
        Interlocked.Decrement(ref connections);
      }
    }
    internal void Push(string payload){
      var bytes=Encoding.UTF8.GetBytes("data: "+payload+"\n\n");
      lock(sync){
        for(int i=subscribers.Count-1;i>=0;i--){
          var client=subscribers[i];
          try{
            if(client.Client.Poll(0,SelectMode.SelectRead))throw new IOException();
            client.GetStream().Write(bytes,0,bytes.Length);
          }catch{client.Close();subscribers.RemoveAt(i);}
        }
      }
    }
    public void Dispose(){
      closed=true;listener.Stop();
      lock(sync){foreach(var c in subscribers)c.Close();subscribers.Clear();}
    }
  }

  [DllImport("kernel32.dll",EntryPoint="CreateWaitableTimerExW")]static extern IntPtr CreateWaitableTimerEx(IntPtr attr,IntPtr name,uint flags,uint access);
  [DllImport("kernel32.dll")]static extern bool SetWaitableTimer(IntPtr handle,ref long due,int period,IntPtr completion,IntPtr state,bool resume);
  [DllImport("kernel32.dll")]static extern uint WaitForSingleObject(IntPtr handle,uint ms);
  [DllImport("kernel32.dll")]static extern bool CloseHandle(IntPtr handle);
  sealed class Capture {
    internal readonly IntPtr Window;
    internal readonly Binding Bind;
    internal readonly string Map;
    internal long Until;
    internal Capture(IntPtr h,Binding b,string md){Window=h;Bind=b;Map=md;Until=Now+480;}
  }
  readonly KeyFeed stream=new KeyFeed();
  volatile Capture capture;
  volatile bool stopReader;
  string gameMap="";
  Binding layout;
  long nextConfig;
  void StartMeter(){
    try{
      stream.Start();
      new Thread(Sample){IsBackground=true,Name="Pulse active 4K"}.Start();
    }catch{Status("实时计数端口占用");}
  }
  void StopMeter(){
    capture=null;gameMap="";nextConfig=0;layout=null;
  }
  void Sample(){
    Capture session=null;
    OneSecond counter=null;
    long refresh=0;
    IntPtr tick=IntPtr.Zero;
    try{tick=CreateWaitableTimerEx(IntPtr.Zero,IntPtr.Zero,2,0x1f0003);}catch{}
    try{
      while(!stopReader){
        var op=capture;
        long now=Now;
        if(op==null||now>=Interlocked.Read(ref op.Until)||op.Window!=GetForegroundWindow()||!stream.InUse){
          session=null;counter=null;
          if(now>=refresh&&stream.InUse){stream.Push("{}");refresh=now+260;}
          Thread.Sleep(42);continue;
        }
        int mask=0;
        for(int i=0;i<4;i++)if(GetAsyncKeyState(op.Bind.Codes[i])<0)mask|=1<<i;
        if(session!=op){counter=new OneSecond(mask);session=op;refresh=0;}
        if(counter.Advance(mask,now)||now>=refresh){
          stream.Push(counter.Packet(op.Bind.Labels,now));refresh=now+170;
        }
        long delay=-10000;
        if(tick!=IntPtr.Zero&&SetWaitableTimer(tick,ref delay,0,IntPtr.Zero,IntPtr.Zero,false))WaitForSingleObject(tick,20);
        else Thread.Sleep(1);
      }
    }finally{if(tick!=IntPtr.Zero)CloseHandle(tick);}
  }
  static bool MeterAllowed(Map p){
    var s=Obj(p,"state");var c=Obj(p,"cfg");
    return Text(s,"active")=="True"&&Text(s,"paused")!="True"&&
      Text(s,"date")==DateTime.Now.ToString("yyyy-MM-dd",CultureInfo.InvariantCulture)&&
      ((Text(c,"showDuring")=="True"&&(Text(c,"localKeys")=="True"||Text(c,"playStyle")=="accuracy"||
        (Text(c,"playStyle")=="lanes"&&Text(c,"liveOffsets")=="True")))||
       (Text(c,"localKeys")=="True"&&Text(c,"showResults")=="True"&&
        (Text(c,"resultStyle")=="fingerKps"||Text(c,"resultStyle")=="fingerAcc"||Text(c,"resultStyle")=="all")));
  }
  async Task RefreshMeter(IntPtr window,Map data,Map plan){
    string md=Text(Obj(data,"beatmap"),"checksum").ToLowerInvariant();
    if(!IsLive4K(data)||!stream.InUse||md.Length!=32||!MeterAllowed(plan)){StopMeter();stream.Status="idle";return;}
    if(gameMap!=md||Now>=nextConfig){
      bool changed=md!=gameMap;
      if(changed)StopMeter();
      var updated=await Task.Run(()=>Binding.ForWindow(window));
      if(updated!=null&&(layout==null||!layout.Codes.SequenceEqual(updated.Codes))){
        layout=updated;capture=null;
      }
      gameMap=md;nextConfig=Now+3200;
    }
    if(!enabled||exiting||window!=GetForegroundWindow()){StopMeter();return;}
    if(layout==null){capture=null;stream.Status="unbound";Status("未读取到游戏内 4K 键位");return;}
    var current=capture;
    if(current==null||current.Window!=window||current.Map!=md)capture=new Capture(window,layout,md);
    else Interlocked.Exchange(ref current.Until,Now+480);
    stream.Status="live";Status("4K 实时按键已连接");
  }
}
