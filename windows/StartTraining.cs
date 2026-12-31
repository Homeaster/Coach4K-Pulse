using System;
using System.IO;
using System.Diagnostics;
using System.Net;
using System.Threading;
using System.Windows.Forms;

internal static class StartTraining {
  static string PreferredBrowser(){
    try{
      using(var key=Microsoft.Win32.Registry.CurrentUser.OpenSubKey(@"Software\Microsoft\Windows\Shell\Associations\UrlAssociations\http\UserChoice")){
        string id=key==null?"":Convert.ToString(key.GetValue("ProgId")).ToLowerInvariant();
        if(id.StartsWith("firefoxurl"))return "firefox";
        if(id.StartsWith("chromehtml"))return "chrome";
        if(id.StartsWith("msedgehtm"))return "msedge";
        if(id.StartsWith("bravehtml"))return "brave";
        if(id.StartsWith("operastable"))return "opera";
      }
    }catch(System.Security.SecurityException){}catch(UnauthorizedAccessException){}catch(IOException){}
    return "default";
  }
  static bool english=System.Globalization.CultureInfo.CurrentUICulture.TwoLetterISOLanguageName!="zh";
  static string L(string zh,string en){return english?en:zh;}
  internal const string Panel="http://127.0.0.1:24050/Coach4K-Pulse/control.html";
  static readonly string Local=Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
  internal static bool GameFile(string file){
    if(String.IsNullOrWhiteSpace(file)||!Path.IsPathRooted(file)||file.StartsWith(@"\\")||
       !String.Equals(Path.GetFileName(file),"osu!.exe",StringComparison.OrdinalIgnoreCase)||!File.Exists(file))return false;
    var root=Path.GetDirectoryName(file);
    return File.Exists(Path.Combine(root,"osu!.db"))&&(File.GetAttributes(file)&FileAttributes.ReparsePoint)==0;
  }
  internal static string Nearby(string tosu,string local,string saved){
    if(GameFile(saved))return saved;
    var dir=Directory.GetParent(tosu);
    for(int i=0;i<3&&dir!=null;i++,dir=dir.Parent){
      string candidate=Path.Combine(dir.FullName,"osu!.exe");
      if(GameFile(candidate))return candidate;
    }
    var normal=Path.Combine(local,"osu!","osu!.exe");
    return GameFile(normal)?normal:null;
  }
  static string SelectGame(string tosu){
    string save=Path.Combine(Local,"Coach4K-Pulse","stable.txt"),previous=null;
    try{if(File.Exists(save))previous=File.ReadAllText(save).Trim();}catch(IOException){}
    string path=Nearby(tosu,Local,previous);
    if(path!=null)return path;
    using(var pick=new OpenFileDialog{Title=L("选择 osu!stable","Select osu!stable"),Filter="osu!stable|osu!.exe",CheckFileExists=true,RestoreDirectory=true}){
      while(pick.ShowDialog()==DialogResult.OK){
        if(!GameFile(pick.FileName)){
          MessageBox.Show(L("请选择与 osu!.db 同目录的 osu!.exe。","Select osu!.exe in the same folder as osu!.db."),"Coach Pulse");
          continue;
        }
        try{Directory.CreateDirectory(Path.GetDirectoryName(save));File.WriteAllText(save,pick.FileName);}catch(IOException){}catch(UnauthorizedAccessException){}
        return pick.FileName;
      }
    }
    return null;
  }
  internal static bool Ready(string url){
    try{
      var req=(HttpWebRequest)WebRequest.Create(url);
      req.Proxy=null;req.AllowAutoRedirect=false;req.Timeout=650;req.ReadWriteTimeout=650;
      req.AutomaticDecompression=DecompressionMethods.GZip|DecompressionMethods.Deflate;
      using(var response=(HttpWebResponse)req.GetResponse())
      using(var input=new StreamReader(response.GetResponseStream())){
        char[] header=new char[2048];
        string html=new string(header,0,input.ReadBlock(header,0,header.Length));
        return response.StatusCode==HttpStatusCode.OK&&html.Contains("dashboard.js")&&html.Contains("Pulse");
      }
    }catch(WebException){return false;}catch(IOException){return false;}
  }
  internal sealed class Instance:IDisposable {
    readonly Process process;
    internal readonly bool owned;
    internal Instance(Process p,bool launched){process=p;owned=launched;}
    internal bool Gone{get{return process.HasExited;}}
    internal bool Wait(int delay){return process.WaitForExit(delay);}
    public void Dispose(){process.Dispose();}
    internal void StopOwned(){
      if(!owned)return;
      try{
        if(process.HasExited)return;
        if(process.CloseMainWindow()&&process.WaitForExit(2600))return;
        if(!process.HasExited){process.Kill();process.WaitForExit(1500);}
      }catch(InvalidOperationException){}catch(System.ComponentModel.Win32Exception){}
    }
  }
  static readonly int SessionId=Process.GetCurrentProcess().SessionId;
  static Instance Running(string name,string required){
    var list=Process.GetProcessesByName(name);
    Process selected=null;
    try{
      foreach(var p in list){
        try{
          if(p.HasExited||p.SessionId!=SessionId)continue;
          string file=p.MainModule.FileName;
          if(required==null?!GameFile(file):!String.Equals(Path.GetFullPath(file),required,StringComparison.OrdinalIgnoreCase))continue;
          selected=p;return new Instance(p,false);
        }catch(InvalidOperationException){}catch(System.ComponentModel.Win32Exception){}
      }
      if(required!=null&&list.Length>0)throw new IOException(L("请先退出另一份 "+name+"，再打开当前版本。","Close the other copy of "+name+" and try again."));
      return null;
    }finally{foreach(var p in list)if(p!=selected)p.Dispose();}
  }
  internal static Instance Start(string file,bool helper,string args){
    var options=new ProcessStartInfo(file,args){WorkingDirectory=Path.GetDirectoryName(file),UseShellExecute=false,
      CreateNoWindow=helper,WindowStyle=helper?ProcessWindowStyle.Hidden:ProcessWindowStyle.Normal};
    return new Instance(Process.Start(options),true);
  }
  internal static void Link(Instance game,Instance host,Func<bool> ready,Func<string,Instance> keys,Action panel,int timeout){
    string token=Guid.NewGuid().ToString("N");
    using(var end=new EventWaitHandle(false,EventResetMode.ManualReset,@"Local\Coach4K.Session."+token)){
    Instance meter=null;
    try{
      var clock=Stopwatch.StartNew();
      while(!ready()){
        if(game.Gone)return;
        if(host.Gone||clock.ElapsedMilliseconds>timeout)throw new IOException(L("请检查当前 tosu 的 24050 端口和插件目录。","Check the tosu plugin folder and port 24050."));
        Thread.Sleep(200);
      }
      if(game.Gone||host.Gone)return;
      try{meter=keys(token);}
      catch(IOException){}catch(UnauthorizedAccessException){}catch(System.ComponentModel.Win32Exception){}
      panel();
      if(!host.owned&&(meter==null||!meter.owned))return;
      while(!game.Wait(700)&&!host.Gone){
        if(!host.owned&&(meter==null||meter.Gone))break;
      }
    }finally{
      if(meter!=null){
        if(meter.owned&&!meter.Gone){
          end.Set();
          if(!meter.Wait(1700))meter.StopOwned();
        }
        meter.Dispose();
      }
      host.StopOwned();
    }
    }
  }
  [STAThread] static void Main(string[] args){
    bool localized=args.Length==4&&(args[3]=="zh"||args[3]=="en");
    bool quick=(args.Length==3||localized)&&args[0]=="--quick"&&PulseLink.Browser(args[1])&&(args[2]=="localhost"||args[2]=="127.0.0.1");
    if(quick&&localized)english=args[3]=="en";
    string browser=quick?(args[1]=="default"?PreferredBrowser():args[1]):"default";
    bool first;
    using(var mutex=new Mutex(true,@"Local\Coach4K.Training",out first)){
      if(!first)return;
      Application.EnableVisualStyles();
      try{
        var dir=new DirectoryInfo(AppDomain.CurrentDomain.BaseDirectory);
        var keys=Path.Combine(dir.FullName,"PulseBridge.exe");
        if(dir.Parent==null||dir.Parent.Parent==null||
           !String.Equals(dir.Name,"Coach4K-Pulse",StringComparison.OrdinalIgnoreCase)||
           !String.Equals(dir.Parent.Name,"static",StringComparison.OrdinalIgnoreCase)||
           (dir.Attributes&FileAttributes.ReparsePoint)!=0||dir.FullName.StartsWith(@"\\",StringComparison.Ordinal))
          throw new IOException(L("请从 tosu 的 static 目录启动 Coach。","Start Coach from the static folder inside tosu."));
        var tosu=Path.Combine(dir.Parent.Parent.FullName,"tosu.exe");
        var game=Running("osu!",null);
        if(game==null){
          string gameFile=SelectGame(tosu);
          if(gameFile==null)return;
          game=Start(gameFile,false,"");
        }
        using(game)
        using(var host=Running("tosu",tosu)??Start(tosu,true,"")){
          Link(game,host,()=>Ready(Panel),token=>{
            if(!File.Exists(keys))return null;
            PulseLink.Target(keys);
            return Running("PulseBridge",keys)??Start(keys,true,"--session "+token);
          },
            ()=>PulseLink.LaunchPanel(browser,quick?args[2]:"127.0.0.1",quick),30000);
        }
      }catch(Exception e){MessageBox.Show(e.Message,"Coach Pulse",MessageBoxButtons.OK,MessageBoxIcon.Information);}
    }
  }
}
