using System;
using System.IO;
using Microsoft.Win32;
using System.Diagnostics;
using System.Runtime.InteropServices;
internal static class PulseLink {
  const string Protocol="coach4kpulse";
  const string Label="URL:Coach Pulse Keys";
  const string Key=@"Software\Classes\"+Protocol;
  public static string Target(string exe) {
    string file=Path.GetFullPath(exe);
    var plugin=Directory.GetParent(file);
    if(!File.Exists(file)||(!String.Equals(Path.GetFileName(file),"PulseKeys.exe",StringComparison.OrdinalIgnoreCase)&&!String.Equals(Path.GetFileName(file),"PulseBridge.exe",StringComparison.OrdinalIgnoreCase))||
      plugin==null||plugin.Parent==null||plugin.Parent.Parent==null||
      !String.Equals(plugin.Name,"Coach4K-Pulse",StringComparison.OrdinalIgnoreCase)||
      !String.Equals(plugin.Parent.Name,"static",StringComparison.OrdinalIgnoreCase)||
      !File.Exists(Path.Combine(plugin.Parent.Parent.FullName,"tosu.exe"))||
      (File.GetAttributes(file)&FileAttributes.ReparsePoint)!=0||
      (plugin.Attributes&FileAttributes.ReparsePoint)!=0||
      file.StartsWith(@"\\",StringComparison.Ordinal)||file.IndexOfAny(new[]{'"','%','\r','\n'})>=0)
      throw new IOException("请使用 tosu 的 static 目录中安装的 PulseBridge。");
    return "\""+file+"\" --activate";
  }
  static readonly object UpdateLock=new object();
  static Process update;
  internal static bool OpenUpdate(string version){
    if(!System.Text.RegularExpressions.Regex.IsMatch(version,@"\A2\.(0|[1-9]\d{0,2})(?:\.(0|[1-9]\d{0,2}))?\z"))return false;
    lock(UpdateLock){
      if(update!=null&&!update.HasExited)return true;
      if(update!=null){update.Dispose();update=null;}
      try{
        var app=System.Reflection.Assembly.GetExecutingAssembly();
        string installed=app.Location;
        Target(installed);
        var home=Path.GetDirectoryName(installed);
        var root=Directory.GetParent(home).Parent.FullName;
        string file=Path.Combine(home,"PulseUpdate.exe");
        if(!File.Exists(file)||(File.GetAttributes(file)&FileAttributes.ReparsePoint)!=0||new FileInfo(file).Length>2*1024*1024)return false;
        string expected;
        using(var stream=app.GetManifestResourceStream("PulseUpdate.sha256")){
          if(stream==null)return false;
          using(var reader=new StreamReader(stream))expected=reader.ReadToEnd().Trim();
        }
        byte[] content=File.ReadAllBytes(file);
        using(var hash=System.Security.Cryptography.SHA256.Create()){
          if(BitConverter.ToString(hash.ComputeHash(content)).Replace("-","").ToLowerInvariant()!=expected)return false;
        }
        string folder=Path.Combine(Path.GetTempPath(),"CoachUpdate-"+Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(folder);
        if((File.GetAttributes(folder)&FileAttributes.ReparsePoint)!=0)return false;
        string copy=Path.Combine(folder,"PulseUpdate.exe");
        using(var target=new FileStream(copy,FileMode.CreateNew,FileAccess.Write,FileShare.None))target.Write(content,0,content.Length);
        update=Process.Start(new ProcessStartInfo(copy,version+" \""+root+"\""){UseShellExecute=false,WorkingDirectory=folder});
        return update!=null;
      }catch{return false;}
    }
  }
  internal static bool Installed(string exe){
    try{
      string command=Target(exe);
      using(var key=Registry.CurrentUser.OpenSubKey(Key+@"\shell\open\command"))
        using(var hub=Registry.CurrentUser.OpenSubKey(Key)){
          if(key==null||hub==null||!String.Equals(key.GetValue("") as string,command,StringComparison.OrdinalIgnoreCase))return false;
          var launcher=Path.Combine(Path.GetDirectoryName(exe),"启动训练.exe");
          return !File.Exists(launcher)||String.Equals(hub.GetValue("Launcher") as string,launcher,StringComparison.OrdinalIgnoreCase);
        }
    }catch{return false;}
  }

  static readonly object PanelLock=new object();
  static string ownerWindow="",ownerApp="default",ownerHost="127.0.0.1";
  static DateTime lastOpen=DateTime.MinValue;
  internal static bool Browser(string name){
    return name=="chrome"||name=="firefox"||name=="msedge"||name=="brave"||name=="opera"||name=="default";
  }
  internal static string BasePanel(string host){
    return "http://"+(host=="localhost"?"localhost":"127.0.0.1")+":24050/Coach4K-Pulse/control.html";
  }
  internal static string ApplicationPath(string app){
    if(!Browser(app)||app=="default")return null;
    foreach(var root in new[]{Registry.CurrentUser,Registry.LocalMachine}){
      try{
        using(var k=root.OpenSubKey(@"SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\"+app+".exe")){
          var path=k==null?null:(k.GetValue("") as string??"").Trim('"');
          if(path!=null&&Path.IsPathRooted(path)&&!path.StartsWith(@"\\")&&
             String.Equals(Path.GetFileName(path),app+".exe",StringComparison.OrdinalIgnoreCase)&&File.Exists(path))return path;
        }
      }catch{}
    }
    string relative=app=="firefox"?@"Mozilla Firefox\firefox.exe":app=="msedge"?@"Microsoft\Edge\Application\msedge.exe":
      app=="chrome"?@"Google\Chrome\Application\chrome.exe":app=="brave"?@"BraveSoftware\Brave-Browser\Application\brave.exe":@"Programs\Opera\opera.exe";
    foreach(var home in new[]{Environment.SpecialFolder.ProgramFiles,Environment.SpecialFolder.ProgramFilesX86,Environment.SpecialFolder.LocalApplicationData}){
      var path=Path.Combine(Environment.GetFolderPath(home),relative);
      if(Path.IsPathRooted(path)&&File.Exists(path))return path;
    }
    return null;
  }
  internal static ProcessStartInfo BrowserStart(string app,string host,string token){
    string link=BasePanel(host);
    Guid id;
    bool quick=Guid.TryParseExact(token,"N",out id);
    if(quick)link+="?quick="+id.ToString("N");
    string browser=ApplicationPath(app);
    if(browser==null)return new ProcessStartInfo(link){UseShellExecute=true};
    string args=(app=="firefox"?"-new-window ":quick?"--app=":"")+"\""+link+"\"";
    return new ProcessStartInfo(browser,args){UseShellExecute=false,WorkingDirectory=Path.GetDirectoryName(browser)};
  }
  delegate bool WindowProc(IntPtr window,IntPtr data);
  [DllImport("user32.dll")] static extern bool EnumWindows(WindowProc callback,IntPtr data);
  [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern int GetWindowText(IntPtr window,System.Text.StringBuilder text,int max);
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr window,out uint pid);
  [DllImport("user32.dll")] static extern bool ShowWindowAsync(IntPtr window,int action);
  [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr window);
  [DllImport("user32.dll")] static extern bool IsIconic(IntPtr window);
  internal static bool FindPanel(string label,string browser,bool minimize){
    Guid token;
    if(!Guid.TryParseExact(label,"N",out token)||!Browser(browser))return false;
    string title="Coach Pulse • "+label.Substring(0,10);
    var text=new System.Text.StringBuilder(512);
    bool found=false;
    EnumWindows((window,unused)=>{
      if(GetWindowText(window,text,text.Capacity)<=0||text.ToString().IndexOf(title,StringComparison.Ordinal)<0)return true;
      try{
        uint id;GetWindowThreadProcessId(window,out id);
        using(var proc=Process.GetProcessById((int)id)){
          var current=proc.ProcessName.ToLowerInvariant();
          if(!Browser(current)||current=="default"||(browser!="default"&&browser!=current))return true;
        }
        if(minimize)ShowWindowAsync(window,7);
        else{
          if(IsIconic(window))ShowWindowAsync(window,9);
          SetForegroundWindow(window);
        }
        found=true;return false;
      }catch{return true;}
    },IntPtr.Zero);
    return found;
  }
  internal static void Remember(string app,string host,string token){
    Guid id;
    if(!Browser(app)||!Guid.TryParseExact(token,"N",out id))return;
    lock(PanelLock){ownerWindow=token;ownerApp=app;ownerHost=host=="localhost"?"localhost":"127.0.0.1";}
  }
  internal static bool OpenPanel(){
    lock(PanelLock){
      if((DateTime.UtcNow-lastOpen).TotalSeconds<1.5)return true;
      lastOpen=DateTime.UtcNow;
      try{
        if(FindPanel(ownerWindow,ownerApp,false))return true;
        using(var p=Process.Start(BrowserStart(ownerApp,ownerHost,""))){}
        return true;
      }catch{return false;}
    }
  }
  internal static void LaunchPanel(string browser,string host,bool quick){
    var token=quick?Guid.NewGuid().ToString("N"):"";
    var options=BrowserStart(browser,host,token);
    using(var p=Process.Start(options)){}
    if(quick&&!options.UseShellExecute){
      var minimize=new System.Threading.Thread(()=>{
        for(int i=0;i<120;i++){
          System.Threading.Thread.Sleep(250);
          if(FindPanel(token,browser,true))return;
        }
      });
      minimize.IsBackground=false;minimize.Start();
    }
  }
  internal static void Register(string exe){
    var command=Target(exe);
    using(var old=Registry.ClassesRoot.OpenSubKey(Protocol)){
      var previous=old==null?null:old.GetValue("") as string;
      if(old!=null&&((previous!=Label&&previous!="URL:Coach4K Pulse Keys")||(old.GetValue("CoachOwner") as string)!="PulseKeys"))
        throw new IOException("该网址协议已被占用，请手动启动 PulseBridge。");
    }
    var launcher=Path.Combine(Path.GetDirectoryName(exe),"启动训练.exe");
    using(var top=Registry.CurrentUser.CreateSubKey(Key)){
      top.SetValue("",Label);
      top.SetValue("CoachOwner","PulseKeys");
      top.SetValue("URL Protocol","");
      if(File.Exists(launcher)&&(File.GetAttributes(launcher)&FileAttributes.ReparsePoint)==0)top.SetValue("Launcher",launcher,RegistryValueKind.String);
      using(var shell=top.CreateSubKey(@"shell\open\command"))shell.SetValue("",command);
    }
  }
}
