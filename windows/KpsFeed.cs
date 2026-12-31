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
    internal static Binding Parse(string line,int index,int columns=4){
      if(columns<1||columns>10||String.IsNullOrWhiteSpace(line))return null;
      var layouts=Regex.Split(line.Trim(),@"\s*[,;|]+\s*");
      if(index<0||index>=layouts.Length)return null;
      var fields=Regex.Split(layouts[index].Trim(),@"\s+");
      if(fields.Length!=columns)return null;
      var codes=new int[columns];var labels=new string[columns];
      for(int i=0;i<columns;i++){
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
          case 160:labels[i]="LS";break;case 161:labels[i]="RS";break;
          case 162:labels[i]="LC";break;case 163:labels[i]="RC";break;
          case 164:labels[i]="LA";break;case 165:labels[i]="RA";break;
          case 192:labels[i]="\u0060";break;case 226:labels[i]="<>";break;
          case 106:labels[i]="N*";break;case 107:labels[i]="N+";break;
          case 109:labels[i]="N-";break;case 110:labels[i]="N.";break;case 111:labels[i]="N/";break;
          default:labels[i]=v>=96&&v<=105?"N"+(v-96).ToString(CultureInfo.InvariantCulture):
            v>=48&&v<=90?((char)v).ToString():token.Length>6?token.Substring(0,6):token;break;
        }
      }
      if(codes.Distinct().Count()!=columns)return null;
      return new Binding{Codes=codes,Labels=labels};
    }
    internal static Binding Config(string dir,string user,int columns=4){
      if(columns<1||columns>10||String.IsNullOrWhiteSpace(user))return null;
      string suffix=columns.ToString(CultureInfo.InvariantCulture)+"K";
      if(String.IsNullOrEmpty(dir)||dir.StartsWith(@"\\")||user.IndexOfAny(Path.GetInvalidFileNameChars())>=0)return null;
      var path=Path.Combine(dir,"osu!."+user+".cfg");
      if(!File.Exists(path))return null;
      var f=new FileInfo(path);
      if(f.Length>2097152||(f.Attributes&FileAttributes.ReparsePoint)!=0)return null;
      string layouts=null;int chosen=0;
      using(var file=new FileStream(path,FileMode.Open,FileAccess.Read,FileShare.ReadWrite))
      using(var input=new StreamReader(file,Encoding.UTF8,true)){
        string line;
        while((line=input.ReadLine())!=null){
          if(!line.StartsWith("ManiaLayout",StringComparison.Ordinal))continue;
          int eq=line.IndexOf('=');
          if(eq<=0)continue;
          var field=line.Substring(0,eq).Trim();
          if(field=="ManiaLayouts"+suffix)layouts=line.Substring(eq+1).Trim();
          if(field=="ManiaLayoutSelected"+suffix&&!int.TryParse(line.Substring(eq+1),out chosen))return null;
        }
      }
      if(layouts==null&&columns<=3)layouts=new[]{"","Space","F J","F Space J"}[columns];
      return Parse(layouts,chosen,columns);
    }
    internal static Binding ForWindow(IntPtr window,int columns){
      try{
        uint pid;GetWindowThreadProcessId(window,out pid);
        using(var p=Process.GetProcessById((int)pid)){
          string path=p.MainModule.FileName;
          if(!String.Equals(Path.GetFileName(path),"osu!.exe",StringComparison.OrdinalIgnoreCase))return null;
          return Config(Path.GetDirectoryName(path),Environment.UserName,columns);
        }
      }catch{return null;}
    }
  }
  internal static bool IsLiveMania(Map frame,out int columns){
    columns=0;
    var game=Obj(frame,"game");var b=Obj(frame,"beatmap");var play=Obj(frame,"play");
    var settings=Obj(frame,"settings");var chat=Obj(settings,"chatVisibilityStatus");
    var cs=Obj(Obj(b,"stats"),"cs");
    string mode=Text(Obj(play,"mode"),"number");
    if(mode=="")mode=Text(Obj(b,"mode"),"number");
    string count=Text(cs,"converted");
    if(count==""||count=="0")count=Text(cs,"original");
    if(!int.TryParse(count,NumberStyles.None,CultureInfo.InvariantCulture,out columns)||columns<0||columns>10)return false;
    if(columns==0)columns=10;
    int flags;
    if(!int.TryParse(Text(Obj(play,"mods"),"number"),out flags)||(flags&(2048|8192))!=0)return false;
    foreach(var source in new[]{frame,play,settings})
      foreach(var k in new[]{"isReplay","isSpectating","isWatchingReplay","watchingReplay"})if(Text(source,k)=="True")return false;
    return Text(frame,"client")=="stable"&&Text(Obj(frame,"state"),"number")=="2"&&mode=="3"&&Text(b,"isConvert")!="True"&&
      Text(game,"focused")!="False"&&Text(game,"paused")!="True"&&Text(play,"failed")!="True"&&
      !Text(chat,"name").StartsWith("visible",StringComparison.OrdinalIgnoreCase)&&
      !Regex.IsMatch(Text(play,"playerName"),@"^auto(play)?$",RegexOptions.IgnoreCase)&&
      !Regex.IsMatch(Text(Obj(Obj(frame,"profile"),"banchoStatus"),"name"),"spectat|watching",RegexOptions.IgnoreCase);
  }
  internal sealed class OneSecond {
    readonly Queue<long>[] taps;
    readonly long[] start,release;
    internal int Mask,Peak;
    internal readonly int[] Counts,Totals,Peaks;
    readonly long batch=Now;
    internal OneSecond(int initial,int columns=4){
      if(columns<1||columns>10)throw new ArgumentOutOfRangeException("columns");
      Mask=initial&((1<<columns)-1);
      start=new long[columns];release=new long[columns];Counts=new int[columns];Totals=new int[columns];Peaks=new int[columns];
      taps=new Queue<long>[columns];
      for(int i=0;i<columns;i++)taps[i]=new Queue<long>();
    }
    internal bool Advance(int nowMask,long at){
      nowMask&=(1<<taps.Length)-1;
      bool changed=nowMask!=Mask;
      int total=0;
      for(int i=0;i<taps.Length;i++){
        var q=taps[i];
        while(q.Count>0&&at-q.Peek()>=1000){q.Dequeue();changed=true;}
        if((nowMask&~Mask&(1<<i))!=0){q.Enqueue(at);start[i]=at;Totals[i]++;}
                if((Mask&~nowMask&(1<<i))!=0)release[i]=at;
        Counts[i]=q.Count;Peaks[i]=Math.Max(Peaks[i],q.Count);total+=q.Count;
      }
      Peak=Math.Max(Peak,total);Mask=nowMask;return changed;
    }
    internal string Packet(string[] names,long now,string md=""){
      return Json().Serialize(new {at=now,md=md,columns=Counts.Length,mask=Mask,k=Counts,down=start,up=release,labels=names,peak=Peak,totals=Totals,peaks=Peaks,batch=batch});
    }
  }
  internal sealed class KeyFeed:IDisposable {
    internal const int Port=24058;
    readonly TcpListener listener;
    readonly OfficialPacks packs;
    internal readonly SongInstall Installer;
    readonly Func<string> songsFolder;
    
    internal KeyFeed(int port=Port,OfficialPacks catalogue=null,Func<string> library=null,Func<int,string> mirror=null,Func<int,bool,Stream> localPack=null){
      listener=new TcpListener(IPAddress.Loopback,port);packs=catalogue??new OfficialPacks();
      songsFolder=library??LocalSongs.Folder;
      Installer=new SongInstall(songsFolder,mirror,localPack);
    }
    internal int BoundPort{get{return ((IPEndPoint)listener.LocalEndpoint).Port;}}
    readonly object sync=new object();
    readonly List<TcpClient> subscribers=new List<TcpClient>(),reviewers=new List<TcpClient>();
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
          if(Interlocked.Increment(ref connections)>48){c.Close();Interlocked.Decrement(ref connections);continue;}
          ThreadPool.QueueUserWorkItem(x=>Handle(c));
        }catch{if(!closed)Thread.Sleep(100);}
      }
    }
    readonly Dictionary<string,byte[]> pictures=new Dictionary<string,byte[]>();
    readonly Queue<string> picOrder=new Queue<string>();
    readonly string artToken=Guid.NewGuid().ToString("N"),instance=Guid.NewGuid().ToString("N");
    void Artwork(NetworkStream net,Match match,string[] lines,string request,byte[] buffer,int count,string header){
      var id=match.Groups[2].Value;
      bool create=match.Groups[1].Value=="POST";
      byte[] body=null;string type="text/plain";
      if(id=="ready"&&!create)body=Encoding.ASCII.GetBytes(artToken);
      else if(id.Length==64&&create){
        int length;
        string size=lines.FirstOrDefault(x=>x.StartsWith("Content-Length:",StringComparison.OrdinalIgnoreCase));
        if(size==null||!Int32.TryParse(size.Substring(15).Trim(),out length)||length<18||length>262144)return;
        int begin=request.IndexOf("\r\n\r\n",StringComparison.Ordinal)+4;
        int offset=Math.Min(length,count-begin);
        var pic=new byte[length];
        Buffer.BlockCopy(buffer,begin,pic,0,offset);
        while(offset<length){
          int n=net.Read(pic,offset,length-offset);
          if(n<=0)return;offset+=n;
        }
        if(Encoding.ASCII.GetString(pic,0,4)!="RIFF"||Encoding.ASCII.GetString(pic,8,4)!="WEBP")return;
        using(var sha=System.Security.Cryptography.SHA256.Create()){
          if(BitConverter.ToString(sha.ComputeHash(pic)).Replace("-","").ToLowerInvariant()!=id)return;
        }
        lock(pictures){
          if(!pictures.ContainsKey(id)){
            while(picOrder.Count>=256)pictures.Remove(picOrder.Dequeue());
            pictures.Add(id,pic);picOrder.Enqueue(id);
          }
        }
        body=new byte[0];
      }else if(id.Length==64){
        type="image/webp";
        lock(pictures)pictures.TryGetValue(id,out body);
      }
      if(body==null){header=header.Replace("200 OK","404 Not Found");body=new byte[0];}
      var h=Encoding.ASCII.GetBytes(header+"Content-Type: "+type+"\r\nContent-Length: "+body.Length+"\r\n\r\n");
      net.Write(h,0,h.Length);net.Write(body,0,body.Length);
    }
    // Resolve one chart by its two osu!.db components. No folder listings or absolute paths from web clients.
    internal static class LocalSongs {
      static readonly object gate=new object();
      static readonly string appData=Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
      static readonly string choice=Path.Combine(appData,"Coach4K-Pulse","songs-root.txt");
      static string songs;
      static long tried;
      static bool Plain(string path){
        return (File.GetAttributes(path)&FileAttributes.ReparsePoint)==0;
      }
      internal static string RootFor(string path){
        try{
          if(String.IsNullOrEmpty(path)||!Regex.IsMatch(path,@"^[a-zA-Z]:\\")||path.Length>240)return null;
          string dir=Path.GetFullPath(path);
          if(!File.Exists(Path.Combine(dir,"osu!.db"))||!File.Exists(Path.Combine(dir,"osu!.exe")))return null;
          string folder=Path.Combine(dir,"Songs");
          if(!Directory.Exists(folder))return null;
          for(var d=new DirectoryInfo(folder);d!=null;d=d.Parent)if(!Plain(d.FullName))return null;
          return folder;
        }catch{return null;}
      }
      static string Discover(){
        string found;
        foreach(string item in new[]{choice,Path.Combine(appData,"Coach4K-Pulse","stable.txt")}){
          try{
            if(!File.Exists(item)||!Plain(item)||new FileInfo(item).Length>1024)continue;
            string p=File.ReadAllText(item).Trim();
            found=RootFor(item==choice?p:Path.GetDirectoryName(p));
            if(found!=null)return found;
          }catch{}
        }
        foreach(var p in Process.GetProcessesByName("osu!"))using(p){
          try{
            if(p.SessionId!=Process.GetCurrentProcess().SessionId)continue;
            found=RootFor(Path.GetDirectoryName(p.MainModule.FileName));
            if(found!=null)return found;
          }catch{}
        }
        for(var d=new DirectoryInfo(AppDomain.CurrentDomain.BaseDirectory);d!=null&&d.Parent!=null;d=d.Parent){
          found=RootFor(d.FullName);
          if(found!=null)return found;
        }
        return RootFor(Path.Combine(appData,"osu!"));
      }
      internal static string Folder(){
        lock(gate){
          if(songs==null&&Now-tried>10000){tried=Now;songs=Discover();}
          return songs;
        }
      }
      internal static void Choose(){
        using(var d=new OpenFileDialog{Title="选择 Songs 同目录的 osu!.db",Filter="osu!.db|osu!.db",FileName="osu!.db",RestoreDirectory=true,CheckFileExists=true}){
          if(d.ShowDialog()!=DialogResult.OK)return;
          string root=Path.GetDirectoryName(d.FileName);
          string dir=RootFor(root);
          if(dir==null||!String.Equals(Path.GetFileName(d.FileName),"osu!.db",StringComparison.OrdinalIgnoreCase)){
            MessageBox.Show("请选择与 osu!.exe、Songs 同目录的 osu!.db。","Coach Pulse");return;
          }
          lock(gate){songs=dir;}
          try{Directory.CreateDirectory(Path.GetDirectoryName(choice));File.WriteAllText(choice,root);}
          catch{MessageBox.Show("已连接 Songs。本次选择仅在当前会话生效。","Coach Pulse");}
        }
      }
      static bool Part(string s){
        return !String.IsNullOrWhiteSpace(s)&&s.Length<=255&&!s.EndsWith(".")&&!s.EndsWith(" ")&&s.IndexOfAny(Path.GetInvalidFileNameChars())<0&&
          !Regex.IsMatch(s,@"^(?:aux|prn|con|nul|com[0-9]|lpt[0-9]) *(?:\.|$)",RegexOptions.IgnoreCase);
      }
      static string Child(string parent,string part){
        if(!Part(part))throw new InvalidDataException();
        string path=Path.Combine(parent,part);
        if(!Plain(path))throw new InvalidDataException();
        return path;
      }
      static readonly Regex Bg=new Regex(@"^(?:0|Background)\s*,\s*-?\d+\s*,\s*(?:""([^""]+)""|([^,]+))\s*(?:,|$)",RegexOptions.IgnoreCase|RegexOptions.CultureInvariant);
      static string Wallpaper(FileStream data){
        var buf=new byte[Math.Min(65536L,data.Length)];
        int n=0,read;
        while(n<buf.Length&&(read=data.Read(buf,n,buf.Length-n))>0)n+=read;
        bool events=false;
        using(var r=new StringReader(Encoding.UTF8.GetString(buf,0,n))){
          string line;
          while((line=r.ReadLine())!=null){
            line=line.Trim();
            if(line.StartsWith("[")){
              if(events||line=="[HitObjects]")break;
              events=line.Equals("[Events]",StringComparison.OrdinalIgnoreCase);continue;
            }
            if(!events||line.Length>2048)continue;
            var match=Bg.Match(line);
            if(match.Success)return (match.Groups[1].Value+match.Groups[2].Value).Trim().Replace('\\','/');
          }
        }
        return null;
      }
      static readonly Regex replayName=new Regex(@"\A([0-9a-f]{32})-([0-9]{18,19})\.osr\z",RegexOptions.IgnoreCase|RegexOptions.CultureInvariant);
      static string ReplayRoot(string root){
        if(!Plain(root))throw new InvalidDataException();
        return Child(Child(Directory.GetParent(root).FullName,"Data"),"r");
      }
      internal static bool CanReplay(string root){
        try{return root!=null&&Directory.Exists(ReplayRoot(root));}catch{return false;}
      }
      internal static FileStream Replay(string root,string name){
        if(!replayName.IsMatch(name))throw new InvalidDataException();
        var f=new FileStream(Child(ReplayRoot(root),name),FileMode.Open,FileAccess.Read,FileShare.Read|FileShare.Delete);
        try{
          var prefix=new byte[39];
          if(f.Length<80||f.Length>10000000||f.Read(prefix,0,prefix.Length)!=prefix.Length||prefix[0]!=3||
             prefix[5]!=11||prefix[6]!=32||!String.Equals(Encoding.ASCII.GetString(prefix,7,32),name.Substring(0,32),StringComparison.OrdinalIgnoreCase))
            throw new InvalidDataException();
          f.Position=0;return f;
        }catch{f.Dispose();throw;}
      }
      internal static Stream ReplayIndex(string root,string[] parts){
        long from,to;int limit;
        if(parts.Length!=4||!long.TryParse(parts[0],out from)||!long.TryParse(parts[1],out to)||!Int32.TryParse(parts[2],out limit)||
           from<0||to<from||to>253402300799999L||limit<1||limit>600)throw new InvalidDataException();
        var ids=parts[3].Split(new[]{','},StringSplitOptions.RemoveEmptyEntries).Distinct(StringComparer.OrdinalIgnoreCase).ToArray();
        if(ids.Length>40||ids.Any(md=>!Regex.IsMatch(md,@"\A[0-9a-f]{32}\z",RegexOptions.IgnoreCase))||
           (ids.Length==0&&to-from>26L*3600000))throw new InvalidDataException();
        string dir=ReplayRoot(root);
        var list=new List<KeyValuePair<long,string>>();
        foreach(string id in ids.Length==0?new[]{""}:ids){
          string pattern=id.Length>0?id+"-*.osr":"*.osr";
          foreach(string path in Directory.EnumerateFiles(dir,pattern,SearchOption.TopDirectoryOnly)){
            string name=Path.GetFileName(path);var m=replayName.Match(name);long ticks;
            if(!m.Success||!long.TryParse(m.Groups[2].Value,out ticks))continue;
            long t=(ticks-(ticks>=504911232000000000L?621355968000000000L:116444736000000000L))/10000;
            if(t<from-3600000||t>to+3600000)continue;
            list.Add(new KeyValuePair<long,string>(t,name));
          }
        }
        var rows=new List<object>();
        foreach(var row in list.OrderByDescending(r=>r.Key)){
          try{
            using(var f=Replay(root,row.Value)){
              var data=new byte[Math.Min(f.Length,4096L)];
              int count=f.Read(data,0,data.Length);
              rows.Add(new{name=row.Value,size=f.Length,head=Convert.ToBase64String(data,0,count)});
            }
          }catch(IOException){continue;}catch(UnauthorizedAccessException){continue;}catch(InvalidDataException){continue;}
          if(rows.Count>limit)break;
        }
        return new MemoryStream(Encoding.UTF8.GetBytes(Json().Serialize(rows)),false);
      }
      internal static FileStream Database(string root){
        if(!Plain(root))throw new InvalidDataException();
        var path=Child(Directory.GetParent(root).FullName,"osu!.db");
        var f=new FileStream(path,FileMode.Open,FileAccess.Read,FileShare.ReadWrite|FileShare.Delete);
        if(f.Length>0&&f.Length<=768L*1024*1024)return f;
        f.Dispose();throw new InvalidDataException();
      }
      internal static FileStream Audio(string root,string folder,string chart,out string type){
        type="application/octet-stream";
        if(!Plain(root)||!chart.EndsWith(".osu",StringComparison.OrdinalIgnoreCase))throw new InvalidDataException();
        string dir=Child(root,folder),name=null;
        using(var data=new FileStream(Child(dir,chart),FileMode.Open,FileAccess.Read,FileShare.ReadWrite|FileShare.Delete)){
          byte[] buf=new byte[Math.Min(data.Length,65536L)];
          int n=0,read;
          while(n<buf.Length&&(read=data.Read(buf,n,buf.Length-n))>0)n+=read;
          using(var r=new StringReader(Encoding.UTF8.GetString(buf,0,n))){
            string line;bool general=false;
            while((line=r.ReadLine())!=null){
              line=line.Trim();
              if(line.StartsWith("[")){general=line.Equals("[General]",StringComparison.OrdinalIgnoreCase);continue;}
              if(!general)continue;
              int i=line.IndexOf(':');
              if(i>0&&line.Substring(0,i).Trim().Equals("AudioFilename",StringComparison.OrdinalIgnoreCase)){
                name=line.Substring(i+1).Trim().Trim('"');break;
              }
            }
          }
        }
        if(!Part(name))return null;
        switch(Path.GetExtension(name).ToLowerInvariant()){
          case ".mp3":type="audio/mpeg";break;
          case ".opus":case ".ogg":type="audio/ogg";break;
          case ".wav":type="audio/wav";break;
          case ".m4a":type="audio/mp4";break;
          case ".aac":type="audio/aac";break;
          case ".flac":type="audio/flac";break;
          default:return null;
        }
        var f=new FileStream(Child(dir,name),FileMode.Open,FileAccess.Read,FileShare.ReadWrite|FileShare.Delete);
        if(f.Length>0&&f.Length<=100L*1024*1024)return f;
        f.Dispose();return null;
      }
      internal static FileStream Open(string root,string folder,string chart,bool image,out string type){
        type="text/plain; charset=utf-8";
        if(!Plain(root)||!chart.EndsWith(".osu",StringComparison.OrdinalIgnoreCase))throw new InvalidDataException();
        string dir=Child(root,folder);
        var data=new FileStream(Child(dir,chart),FileMode.Open,FileAccess.Read,FileShare.ReadWrite|FileShare.Delete);
        if(!image){
          if(data.Length<=48L*1024*1024)return data;
          data.Dispose();throw new InvalidDataException();
        }
        string bg;
        using(data)bg=Wallpaper(data);
        if(String.IsNullOrEmpty(bg))return null;
        if(bg.StartsWith("./",StringComparison.Ordinal))bg=bg.Substring(2);
        var parts=bg.Split('/');
        if(parts.Length>6)throw new InvalidDataException();
        switch(Path.GetExtension(bg).ToLowerInvariant()){
          case ".jpeg":case ".jpg":type="image/jpeg";break;
          case ".png":type="image/png";break;
          case ".webp":type="image/webp";break;
          case ".bmp":type="image/bmp";break;
          default:return null;
        }
        string path=dir;
        foreach(string part in parts)path=Child(path,part);
        var pic=new FileStream(path,FileMode.Open,FileAccess.Read,FileShare.ReadWrite|FileShare.Delete);
        if(pic.Length>=12&&pic.Length<=16L*1024*1024)return pic;
        pic.Dispose();return null;
      }
    }
    static void FileReply(NetworkStream net,string header,string status,string type,Stream body){
      var h=Encoding.ASCII.GetBytes(header.Replace("200 OK",status)+"Content-Type: "+type+"\r\nContent-Length: "+(body==null?0:body.Length)+"\r\n\r\n");
      net.Write(h,0,h.Length);
      if(body!=null)body.CopyTo(net,65536);
    }
    void LocalFile(NetworkStream net,Match route,string[] lines,string request,byte[] buffer,int count,string header){
      if(route.Groups[2].Value!=artToken)return;
      string dir=songsFolder();
      if(dir==null){FileReply(net,header,"503 Unavailable","text/plain",null);return;}
      if(route.Groups[1].Value=="db"){
        FileStream f;
        try{f=LocalSongs.Database(dir);}catch{FileReply(net,header,"404 Not Found","text/plain",null);return;}
        using(f)FileReply(net,header,"200 OK","application/octet-stream",f);return;
      }
      var size=lines.FirstOrDefault(line=>line.StartsWith("Content-Length:",StringComparison.OrdinalIgnoreCase));
      int length;
      if(size==null||!Int32.TryParse(size.Substring(15).Trim(),out length)||length<3||length>2048)return;
      int start=request.IndexOf("\r\n\r\n",StringComparison.Ordinal)+4;
      if(start+length>buffer.Length)return;
      while(count<start+length){
        int n=net.Read(buffer,count,start+length-count);
        if(n==0)return;count+=n;
      }
      var parts=Encoding.UTF8.GetString(buffer,start,length).Split('\n');
      if(route.Groups[1].Value=="replays"||route.Groups[1].Value=="replay"){
        bool index=route.Groups[1].Value=="replays";
        Stream data;
        try{
          if(!index&&parts.Length!=1)throw new InvalidDataException();
          data=index?LocalSongs.ReplayIndex(dir,parts):LocalSongs.Replay(dir,parts[0]);
        }catch{FileReply(net,header,"404 Not Found","text/plain",null);return;}
        using(data)FileReply(net,header,"200 OK",index?"application/json":"application/octet-stream",data);
        return;
      }
      if(parts.Length!=2)return;
      FileStream input;
      string type;
      try{input=route.Groups[1].Value=="audio"?LocalSongs.Audio(dir,parts[0],parts[1],out type):LocalSongs.Open(dir,parts[0],parts[1],route.Groups[1].Value=="bg",out type);}
      catch{FileReply(net,header,"404 Not Found","text/plain",null);return;}
      using(input)FileReply(net,header,input==null?"204 No Content":"200 OK",type,input);
    }
    void Install(NetworkStream net,Match route,string[] lines,string request,byte[] buffer,int count,string header){
      if(route.Groups[4].Value!=artToken)return;
      string op=route.Groups[1].Value;
      int sid=Int32.Parse(route.Groups[2].Value),keys=Int32.Parse(route.Groups[3].Value);
      string data;
      if(op=="state")data=Installer.Status(sid);
      else{
        string value="invalid";
        if(op=="pause"||op=="resume"||op=="stop"||op=="cancel")value=Installer.Manage(op,sid);
        if(op=="queue"&&sid==0){
          var size=lines.FirstOrDefault(l=>l.StartsWith("Content-Length:",StringComparison.OrdinalIgnoreCase));
          int length;
          if(size==null||!Int32.TryParse(size.Substring(15).Trim(),out length)||length<1||length>500000)return;
          int start=request.IndexOf("\r\n\r\n",StringComparison.Ordinal)+4,used=count-start;
          if(used>length)return;
          var raw=new byte[length];
          Buffer.BlockCopy(buffer,start,raw,0,used);
          while(used<length){
            int n=net.Read(raw,used,length-used);
            if(n<=0)return;
            used+=n;
          }
          value=Installer.Enqueue(Encoding.ASCII.GetString(raw),keys);
        }
        if(op=="practice"&&sid==0){
          var size=lines.FirstOrDefault(l=>l.StartsWith("Content-Length:",StringComparison.OrdinalIgnoreCase));
          long length;
          if(size==null||!Int64.TryParse(size.Substring(15).Trim(),out length)||length<32||length>SongInstall.MaxFile)return;
          int start=request.IndexOf("\r\n\r\n",StringComparison.Ordinal)+4;
          value=Installer.Accept(net,length,0,keys,songsFolder(),buffer,start,count-start);
        }
        data=Json().Serialize(new{state=value});
      }
      var payload=Encoding.UTF8.GetBytes(data);
      var h=Encoding.ASCII.GetBytes(header+"Content-Type: application/json\r\nContent-Length: "+payload.Length+"\r\n\r\n");
      net.Write(h,0,h.Length);net.Write(payload,0,payload.Length);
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
        bool review=lines[0]=="GET /review HTTP/1.1",push=lines[0]=="POST /review HTTP/1.1";
        bool show=lines[0]=="POST /panel HTTP/1.1";
        var upgrade=Regex.Match(lines[0],@"^POST /update/(2\.[0-9]{1,3}(?:\.[0-9]{1,3})?) HTTP/1\.1$");
        var owner=Regex.Match(lines[0],@"^POST /owner/(chrome|msedge|firefox|brave|opera|default)/([a-f0-9]{32}) HTTP/1\.1$");
        var art=Regex.Match(lines[0],@"^(GET|POST) /art/(ready|[0-9a-f]{64}) HTTP/1\.1$");
        var file=Regex.Match(lines[0],@"^POST /songs/(bg|chart|audio|db|replays|replay)/([0-9a-f]{32}) HTTP/1\.1$");
        var install=Regex.Match(lines[0],@"^POST /install/(queue|state|practice|pause|resume|stop|cancel)/([0-9]{1,9})/(10|[1-9])/([0-9a-f]{32}) HTTP/1\.1$");
        string pack=OfficialPacks.MatchRoute(lines[0]);
        if(!install.Success&&!file.Success&&!upgrade.Success&&!art.Success&&pack==""&&!review&&!push&&!show&&!owner.Success&&lines[0]!="GET /ready HTTP/1.1"&&lines[0]!="GET /live HTTP/1.1")return;
        string origin="",host="";
        foreach(var line in lines){
          if(line.StartsWith("Origin:",StringComparison.OrdinalIgnoreCase))origin=line.Substring(7).Trim();
          if(line.StartsWith("Host:",StringComparison.OrdinalIgnoreCase))host=line.Substring(5).Trim();
        }
        if(host!="127.0.0.1:"+BoundPort||!(origin==Root||origin=="http://localhost:24050"))return;
        string header="HTTP/1.1 200 OK\r\nAccess-Control-Allow-Origin: "+origin+"\r\nVary: Origin\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\nConnection: close\r\n";
        if(upgrade.Success){
          if(!PulseLink.OpenUpdate(upgrade.Groups[1].Value))return;
          var response=Encoding.ASCII.GetBytes(header+"Content-Type: text/plain\r\nContent-Length: 2\r\n\r\nok");
          net.Write(response,0,response.Length);
        }else if(install.Success){
          c.ReceiveTimeout=12000;c.SendTimeout=5000;
          Install(net,install,lines,request,buffer,count,header);
        }else if(file.Success){
          c.SendTimeout=10000;
          LocalFile(net,file,lines,request,buffer,count,header);
        }else if(art.Success){
          c.SendTimeout=1500;
          Artwork(net,art,lines,request,buffer,count,header);
        }else if(show||owner.Success){
          if(show&&!PulseLink.OpenPanel())return;
          if(owner.Success)PulseLink.Remember(owner.Groups[1].Value,new Uri(origin).Host,owner.Groups[2].Value);
          byte[] ok=Encoding.ASCII.GetBytes(header+"Content-Length: 0\r\n\r\n");
          net.Write(ok,0,ok.Length);
        }else if(pack!=""){
          c.SendTimeout=2500;
          string data=packs.Load(pack);
          var payload=Encoding.UTF8.GetBytes(header+"Content-Type: application/json; charset=utf-8\r\n\r\n"+data);
          net.Write(payload,0,payload.Length);
        }else if(push){
          int length;
          string size=lines.FirstOrDefault(x=>x.StartsWith("Content-Length:",StringComparison.OrdinalIgnoreCase));
          if(size==null||!Int32.TryParse(size.Substring(15).Trim(),out length)||length<25||length>1600)return;
          int begin=request.IndexOf("\r\n\r\n",StringComparison.Ordinal)+4;
          if(begin+length>buffer.Length)return;
          while(count<begin+length){
            int n=net.Read(buffer,count,begin+length-count);
            if(n==0)return;count+=n;
          }
          string sample=Encoding.ASCII.GetString(buffer,begin,length);
          if(!Regex.IsMatch(sample,@"\A\[1,[0-9,\[\]\-]+\]\z"))return;
          Send(reviewers,sample);
          byte[] ok=Encoding.ASCII.GetBytes(header+"Content-Length: 0\r\n\r\n");
          net.Write(ok,0,ok.Length);
        }else if(lines[0].StartsWith("GET /ready ")){
          string json=Json().Serialize(new{service="PulseKeys",app="PulseBridge",instance=instance,version=6,status=Status,songs=true,install=true,packQueue=true,audio=true,db=true,replays=LocalSongs.CanReplay(songsFolder())});
          byte[] response=Encoding.UTF8.GetBytes(header+"Content-Type: application/json\r\n\r\n"+json);
          net.Write(response,0,response.Length);
        }else{
          lock(sync){
            var list=review?reviewers:subscribers;
            Prune(list);
            if(closed||list.Count>=6)return;
            var response=Encoding.ASCII.GetBytes(header+"Content-Type: text/event-stream\r\n\r\nretry: 2200\n\n");
            net.Write(response,0,response.Length);
            list.Add(c);keep=true;
          }
        }
      }catch{}finally{
        if(!keep)c.Close();
        Interlocked.Decrement(ref connections);
      }
    }
    void Prune(List<TcpClient> list){
      for(int i=list.Count-1;i>=0;i--){
        var c=list[i];
        try{if(!c.Client.Poll(0,SelectMode.SelectRead))continue;}catch{}
        c.Close();list.RemoveAt(i);
      }
    }
    internal void Push(string payload){Send(subscribers,payload);}
    void Send(List<TcpClient> list,string payload){
      var bytes=Encoding.UTF8.GetBytes("data: "+payload+"\n\n");
      lock(sync){
        for(int i=list.Count-1;i>=0;i--){
          var client=list[i];
          try{
            if(client.Client.Poll(0,SelectMode.SelectRead))throw new IOException();
            client.GetStream().Write(bytes,0,bytes.Length);
          }catch{client.Close();list.RemoveAt(i);}
        }
      }
    }
    public void Dispose(){
      closed=true;listener.Stop();Installer.Dispose();
      lock(sync){
        foreach(var c in subscribers)c.Close();subscribers.Clear();
        foreach(var c in reviewers)c.Close();reviewers.Clear();
      }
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
  readonly AutoResetEvent resumeReader=new AutoResetEvent(false);
  string gameMap="";
  Binding layout;
  long nextConfig;
  void StartMeter(){
    try{
      stream.Start();
      new Thread(Sample){IsBackground=true,Name="Pulse active lanes"}.Start();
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
          resumeReader.WaitOne(stream.InUse?260:Timeout.Infinite);continue;
        }
        int mask=0;
        for(int i=0;i<op.Bind.Codes.Length;i++)if(GetAsyncKeyState(op.Bind.Codes[i])<0)mask|=1<<i;
        if(session!=op){counter=new OneSecond(mask,op.Bind.Codes.Length);session=op;refresh=0;}
        if(counter.Advance(mask,now)||now>=refresh){
          stream.Push(counter.Packet(op.Bind.Labels,now,op.Map));refresh=now+170;
        }
        long delay=-10000;
        if(tick!=IntPtr.Zero&&SetWaitableTimer(tick,ref delay,0,IntPtr.Zero,IntPtr.Zero,false))WaitForSingleObject(tick,20);
        else Thread.Sleep(1);
      }
    }finally{if(tick!=IntPtr.Zero)CloseHandle(tick);}
  }
  internal static bool MeterAllowed(Map p,int columns){
    var s=Obj(p,"state");var c=Obj(p,"cfg");
    if(columns!=4&&Text(c,"multiKey")!="True")return false;
    return Text(s,"active")=="True"&&Text(s,"paused")!="True"&&
      Text(s,"date")==DateTime.Now.ToString("yyyy-MM-dd",CultureInfo.InvariantCulture)&&
      Text(c,"showDuring")=="True"&&(Text(c,"localKeys")=="True"||Text(c,"playStyle")=="accuracy"||
        (Text(c,"playStyle")=="lanes"&&Text(c,"liveOffsets")=="True"));
  }
  async Task RefreshMeter(IntPtr window,Map data,Map plan){
    string md=Text(Obj(data,"beatmap"),"checksum").ToLowerInvariant();
    int columns;
    if(!IsLiveMania(data,out columns)||!stream.InUse||md.Length!=32||!MeterAllowed(plan,columns)){StopMeter();stream.Status="idle";return;}
    bool changed=md!=gameMap||layout!=null&&layout.Codes.Length!=columns;
    if(changed||Now>=nextConfig){
      if(changed)StopMeter();
      var updated=await Task.Run(()=>Binding.ForWindow(window,columns));
      if(updated==null||layout==null||!layout.Codes.SequenceEqual(updated.Codes)){
        layout=updated;capture=null;
      }
      gameMap=md;nextConfig=Now+3200;
    }
    if(!enabled||exiting||window!=GetForegroundWindow()){StopMeter();return;}
    if(layout==null){capture=null;stream.Status="unbound";Status("未读取到游戏内 "+columns+"K 键位");return;}
    var current=capture;
    if(current==null||current.Window!=window||current.Map!=md)capture=new Capture(window,layout,md);
    else Interlocked.Exchange(ref current.Until,Now+480);
    resumeReader.Set();
    stream.Status="live";Status(columns+"K 实时按键已连接");
  }
}
