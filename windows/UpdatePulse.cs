using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using System.Windows.Forms;

[assembly: AssemblyVersion("2.5.0.0")]
[assembly: AssemblyFileVersion("2.5.0.0")]
[assembly: AssemblyProduct("Coach Pulse")]
[assembly: AssemblyCompany("Homeaster")]
[assembly: AssemblyDescription("Coach Pulse 2.5 Beta 安装与更新")]
internal static class Upgrade {
  internal const string Package="Coach4K-Pulse";
#if ONLINE
  internal static Version Release=new Version(2,5,0);
#else
  internal static readonly Version Release=new Version(2,5,0);
#endif
  internal static readonly string Source=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,Package);
  static readonly StringComparer Match=StringComparer.OrdinalIgnoreCase;
#if ONLINE
  static Dictionary<string,string> Files=new Dictionary<string,string>(StringComparer.OrdinalIgnoreCase);
  internal static void Prepare(Version next,Dictionary<string,string> hashes){
    if(next<=new Version(2,5,0)||next.Major!=2||hashes.Count<5)throw new InvalidDataException("新版本无效。");
    Release=next;
    Files=new Dictionary<string,string>(hashes,Match);
  }
#else
  static readonly Dictionary<string,string> Files=Manifest();
#endif
  static Dictionary<string,string> Manifest(){
    var data=new Dictionary<string,string>(StringComparer.OrdinalIgnoreCase);
    using(var reader=new StreamReader(Assembly.GetExecutingAssembly().GetManifestResourceStream("Package.files"),Encoding.UTF8)){
      string line;
      while((line=reader.ReadLine())!=null){
        var entry=line.Split('\t');
        if(entry.Length!=2||entry[0].Length!=64)throw new InvalidDataException("文件清单损坏。");
        data.Add(entry[1].Replace('/','\\'),entry[0]);
      }
    }
    return data;
  }
#if TEST_ROLLBACK
  internal static bool SimulateFailure=false;
#endif
  static string Dir(string path){
    var full=Path.GetFullPath(path);
    if(full.StartsWith(@"\\",StringComparison.Ordinal)||Path.GetPathRoot(full)==full)throw new IOException("请选择本机的 tosu 文件夹。");
    return full.TrimEnd(Path.DirectorySeparatorChar);
  }
  static void Safe(string item){
    if((File.GetAttributes(item)&FileAttributes.ReparsePoint)!=0)throw new IOException("路径含链接，已保留原目录。请直接选择实际路径。");
  }
  static string Sub(string parent,string name){
    string start=Dir(parent),child=Path.GetFullPath(Path.Combine(start,name));
    if(!child.StartsWith(start+"\\",StringComparison.OrdinalIgnoreCase)||name.Contains(":")||Path.IsPathRooted(name)||name.Split('\\','/').Any(n=>n=="."||n==".."||n.Length==0))
      throw new IOException("目录范围异常。");
    return child;
  }
  internal static string Resolve(string path){
    var dir=Dir(path.Trim().Trim('"'));
    if(String.Equals(Path.GetFileName(dir),"static",StringComparison.OrdinalIgnoreCase))dir=Dir(Path.GetDirectoryName(dir));
    if(!File.Exists(Sub(dir,"tosu.exe")))throw new IOException("请选择含 tosu.exe 的文件夹。");
    Safe(dir);
    var plugins=Sub(dir,"static");
    if(Directory.Exists(plugins))Safe(plugins);
    return dir;
  }
  static string Sum(string p){
    using(var file=File.OpenRead(p))
    using(var sha=SHA256.Create())return BitConverter.ToString(sha.ComputeHash(file)).Replace("-","").ToLowerInvariant();
  }
  static IEnumerable<string> Walk(string root){
    var list=new Stack<string>();list.Push(root);
    while(list.Count>0){
      var d=list.Pop();Safe(d);
      foreach(string path in Directory.EnumerateFileSystemEntries(d)){
        Safe(path);
        if(Directory.Exists(path))list.Push(path);
        else yield return path.Substring(root.Length+1);
      }
    }
  }
  static bool Verified(string folder){
    if(!Directory.Exists(folder))return false;
    Safe(folder);
    foreach(var f in Files){
      var path=Sub(folder,f.Key);
      if(!File.Exists(path))return false;
      for(string t=path;t!=null&&!Match.Equals(t,folder);t=Path.GetDirectoryName(t))Safe(t);
      if(Sum(path)!=f.Value)return false;
    }
    return true;
  }
  static Version Identify(string folder){
    Safe(folder);
    string meta=Sub(folder,"metadata.txt"),store=Sub(folder,"storage.js");
    if(!File.Exists(meta)||!File.Exists(store)||!File.Exists(Sub(folder,"control.html")))return null;
    Safe(meta);Safe(store);
    if(new FileInfo(meta).Length>8192||new FileInfo(store).Length>1024*1024)return null;
    string content=File.ReadAllText(meta);
    var version=Regex.Match(content,@"(?im)^Version:[ \t]*([0-9.]+)[ \t]*\r?$");
    Version parsed;
    if(!Regex.IsMatch(content,@"(?im)^Name:[ \t]*Coach(?:4K)? Pulse[ \t]*\r?$")||!Regex.IsMatch(content,@"(?im)^Author:[ \t]*(?:Coach4K|Homeaster)[ \t]*\r?$")||
       !Version.TryParse(version.Groups[1].Value,out parsed)||parsed.Major!=Release.Major||
       !File.ReadAllText(store).Contains("Coach4K.Pulse.2"))return null;
    return parsed;
  }
  static readonly string[] MenuFiles={"index.html","metadata.txt","settings.json"};
  static bool MenuValid(string dir){
    if(!Directory.Exists(dir))return false;
    Safe(dir);
    foreach(string name in MenuFiles){
      var path=Sub(dir,name);
      if(!File.Exists(path))return false;
      Safe(path);
      if(Sum(path)!=Files[@"companion\"+name])return false;
    }
    return true;
  }
  static bool MenuOwned(string dir){
    Safe(dir);
    string path=Sub(dir,"metadata.txt");
    if(!File.Exists(path))return false;
    Safe(path);
    if(new FileInfo(path).Length>8192)return false;
    string content=File.ReadAllText(path);
    Version ver;
    return Regex.IsMatch(content,@"(?im)^Name:[ \t]*Coach(?:4K)? Pulse Menu[ \t]*\r?$")&&
        Regex.IsMatch(content,@"(?im)^Author:[ \t]*Homeaster[ \t]*\r?$")&&
        Version.TryParse(Regex.Match(content,@"(?im)^Version:[ \t]*([0-9.]+)[ \t]*\r?$").Groups[1].Value,out ver)&&ver<=Release;
  }
  internal sealed class Plan{
    internal string Root,Plugins,Main,From,Menu;
    internal bool NeedMenu;
    internal bool Ready;
    internal List<string> Retire=new List<string>();
    internal Version Old;
  }
  internal static Plan Preview(string source,string root){
    var p=new Plan();
    p.From=Dir(source);p.Root=Resolve(root);p.Plugins=Sub(p.Root,"static");p.Main=Sub(p.Plugins,Package);
    if(!Verified(p.From))throw new IOException("请将安装程序和 Coach4K-Pulse 整个文件夹一起解压。安装包缺少文件或校验失败。");
    if(Directory.Exists(p.Main)){
      p.Old=Identify(p.Main);
      if(p.Old==null)throw new IOException("同名目录不属于可识别的 Pulse 2.x，已保留。");
      if(p.Old>Release)throw new IOException("当前版本更新，已保留。");
      p.Ready=Verified(p.Main);
      if(!p.Ready)p.Retire.Add(p.Main);
    }else if(File.Exists(p.Main))throw new IOException("有同名文件，请检查安装位置。");
    p.Menu=Sub(p.Plugins,Package+"-Menu");
    p.NeedMenu=Files.ContainsKey(@"companion\metadata.txt")&&!MenuValid(p.Menu);
    if(p.NeedMenu){
      if(File.Exists(p.Menu)||Directory.Exists(p.Menu)&&!MenuOwned(p.Menu))
        throw new IOException("快捷菜单的同名目录含有其他文件，请先保留该目录并改名。");
      if(Directory.Exists(p.Menu))p.Retire.Add(p.Menu);
    }
#if !ONLINE
    if(Directory.Exists(p.Plugins)){
      foreach(string peer in Directory.EnumerateDirectories(p.Plugins)){
        if(!Regex.IsMatch(Path.GetFileName(peer),@"^Coach4K-Pulse(?: \([1-9]\d?\)|[ _-](?:old|旧版|v?2\.\d+(?:\.\d+)?))$",RegexOptions.IgnoreCase))continue;
        if(Match.Equals(peer,p.From)||((File.GetAttributes(peer)&FileAttributes.ReparsePoint)!=0))continue;
        Version version=Identify(peer);
        if(version!=null&&version<Release)p.Retire.Add(peer);
      }
    }
#endif
    foreach(var path in p.Retire){
      if(!Match.Equals(Path.GetDirectoryName(path),p.Plugins)||Match.Equals(path,p.From)||p.From.StartsWith(path+"\\",StringComparison.OrdinalIgnoreCase))throw new IOException("请把新版解压到单独的文件夹。");
      foreach(var file in Walk(path))Sub(path,file);
    }
    return p;
  }
  static void CopySet(string src,string dst){
    foreach(string name in Files.Keys){
      var target=Sub(dst,name);
      Directory.CreateDirectory(Path.GetDirectoryName(target));
      File.Copy(Sub(src,name),target,false);
    }
    if(!Verified(dst))throw new IOException("文件复制未通过校验。");
  }
  static void ClearStage(string stage){
    if(!Directory.Exists(stage))return;
    Safe(stage);
    var folders=new HashSet<string>(Match);
    foreach(string name in Files.Keys){
      string path=Sub(stage,name);
      for(string d=Path.GetDirectoryName(path);!Match.Equals(d,stage);d=Path.GetDirectoryName(d)){
        if(Directory.Exists(d)){Safe(d);folders.Add(d);}
      }
      if(!File.Exists(path))continue;
      Safe(path);
      if(Sum(path)==Files[name])File.Delete(path);
    }
    foreach(string d in folders.OrderByDescending(x=>x.Length)){
      if(!Directory.EnumerateFileSystemEntries(d).Any())Directory.Delete(d);
    }
    if(!Directory.EnumerateFileSystemEntries(stage).Any())Directory.Delete(stage);
  }
  internal static string Install(Plan preview){
    var p=Preview(preview.From,preview.Root);
    if(!p.Retire.SequenceEqual(preview.Retire,Match)||preview.Ready!=p.Ready||preview.NeedMenu!=p.NeedMenu||!Object.Equals(p.Old,preview.Old))
      throw new IOException("目录已变化，请重新选择。");
    if(p.Ready&&!p.NeedMenu&&p.Retire.Count==0)return "";
    if(p.Retire.Count>0){
      foreach(var app in Process.GetProcessesByName("PulseBridge").Concat(Process.GetProcessesByName("PulseKeys")))using(app){
        string exe=null;
        try{exe=app.MainModule.FileName;}catch{}
        if(exe!=null&&p.Retire.Any(d=>Match.Equals(Path.GetDirectoryName(exe),d)))throw new IOException("先在托盘退出旧版助手，再点更新。");
      }
    }
    var stash=Sub(p.Root,"Coach4K备份");
    Directory.CreateDirectory(p.Plugins);Safe(p.Plugins);
    if(p.Retire.Count>0){Directory.CreateDirectory(stash);Safe(stash);}
    var id=DateTime.Now.ToString("yyyyMMdd-HHmmss",CultureInfo.InvariantCulture)+"-"+Guid.NewGuid().ToString("N").Substring(0,6);
    var backup=Sub(stash,id);
    if(p.Retire.Count>0){Directory.CreateDirectory(backup);Safe(backup);}
    var stage=Sub(p.Root,".Pulse-"+id);
    if(Directory.Exists(stage)||File.Exists(stage))throw new IOException("临时目录被占用，请重试。");
    var moved=new List<string>();
    var menuStage=stage+"-Menu";
    if(p.NeedMenu&&(Directory.Exists(menuStage)||File.Exists(menuStage)))throw new IOException("快捷菜单临时目录被占用。");
    bool installed=false,installedMenu=false;
    try{
      if(!p.Ready){Directory.CreateDirectory(stage);Safe(stage);CopySet(p.From,stage);}
      if(p.NeedMenu){
        Directory.CreateDirectory(menuStage);Safe(menuStage);
        foreach(string file in MenuFiles)File.Copy(Sub(Sub(p.From,"companion"),file),Sub(menuStage,file),false);
        if(!MenuValid(menuStage))throw new IOException("快捷菜单文件校验失败。");
      }
      foreach(string old in p.Retire){
        Safe(old);
        string to=Sub(backup,Path.GetFileName(old));
        if(!Match.Equals(Dir(Path.GetDirectoryName(old)),p.Plugins)||(Match.Equals(old,p.Menu)?!MenuOwned(old):Identify(old)==null))throw new IOException("旧版目录发生变化。");
        Directory.Move(old,to);moved.Add(old);
      }
      if(!p.Ready){Directory.Move(stage,p.Main);installed=true;}
      if(p.NeedMenu){Directory.Move(menuStage,p.Menu);installedMenu=true;}
      if(!Verified(p.Main)||p.NeedMenu&&!MenuValid(p.Menu))throw new IOException("安装后校验失败。");
#if TEST_ROLLBACK
      if(SimulateFailure)throw new IOException("模拟验证失败");
#endif
    }catch{
      if(installedMenu&&Directory.Exists(p.Menu)&&!Directory.Exists(menuStage))Directory.Move(p.Menu,menuStage);
      if(installed&&Directory.Exists(p.Main)&&!Directory.Exists(stage))Directory.Move(p.Main,stage);
      moved.Reverse();
      foreach(string old in moved){
        string saved=Sub(backup,Path.GetFileName(old));
        if(Directory.Exists(saved)&&!Directory.Exists(old))Directory.Move(saved,old);
      }
      throw;
    }finally{
      try{
        if(!p.Ready)ClearStage(stage);
        if(p.NeedMenu&&Directory.Exists(menuStage)){
          Safe(menuStage);
          foreach(string name in MenuFiles){
            string path=Sub(menuStage,name);
            if(!File.Exists(path))continue;
            Safe(path);
            if(Sum(path)==Files[@"companion\"+name])File.Delete(path);
          }
          if(!Directory.EnumerateFileSystemEntries(menuStage).Any())Directory.Delete(menuStage);
        }
        if(Directory.Exists(backup)){
          Safe(backup);
          if(!Directory.EnumerateFileSystemEntries(backup).Any())Directory.Delete(backup);
        }
      }catch(IOException){}catch(UnauthorizedAccessException){}
    }
    return p.Retire.Count>0?backup:"";
  }
}

#if !ONLINE
internal static class TrainingCommand {
  internal static string Name(bool english){return english?"Coach Pulse Start Training":"Coach Pulse 启动训练";}
  static string Script(bool english){
    return String.Join("\r\n",new[]{
      "@echo off","setlocal DisableDelayedExpansion","chcp 65001 >nul",
      "set \"coach=%~dp0static\\"+Upgrade.Package+"\\启动训练.exe\"",
      "if not exist \"%coach%\" goto missing",
      "start \"\" \"%coach%\" --quick default 127.0.0.1 "+(english?"en":"zh"),"exit /b %errorlevel%",
      ":missing",english?"echo Keep this CMD next to tosu.exe or create it again in the Coach installer.":"echo 请把此 CMD 放回 tosu.exe 旁，或使用 Coach 安装器重新生成。","pause","exit /b 1",""
    });
  }
  internal static string Create(string root,bool english){
    string folder=Upgrade.Resolve(root);
    string launcher=Path.Combine(folder,"static",Upgrade.Package,"启动训练.exe");
    if(!File.Exists(launcher)||(File.GetAttributes(launcher)&FileAttributes.ReparsePoint)!=0)
      throw new IOException("Launcher unavailable.");
    var bytes=new UTF8Encoding(false).GetBytes(Script(english));
    for(int i=1;i<=99;i++){
      string path=Path.Combine(folder,Name(english)+(i==1?"":" ("+i+")")+".cmd");
      if(Directory.Exists(path))continue;
      if(File.Exists(path)){
        try{
          var item=new FileInfo(path);
          if((item.Attributes&FileAttributes.ReparsePoint)==0&&item.Length==bytes.Length&&File.ReadAllBytes(path).SequenceEqual(bytes))return path;
        }catch(IOException){}catch(UnauthorizedAccessException){}
        continue;
      }
      var tmp=Path.Combine(folder,".coach-"+Guid.NewGuid().ToString("N")+".tmp");
      var output=new FileStream(tmp,FileMode.CreateNew,FileAccess.Write,FileShare.None);
      bool saved=false;
      try{
        using(output){
          output.Write(bytes,0,bytes.Length);
        }
        try{File.Move(tmp,path);saved=true;return path;}
        catch(IOException){if(!File.Exists(path))throw;}
      }finally{if(!saved)File.Delete(tmp);}
    }
    throw new IOException("No available file name.");
  }
}

internal sealed class UpdateWindow:Form{
  static readonly Color ink=Color.FromArgb(241,245,249), muted=Color.FromArgb(169,179,194);
  static readonly Color accent=Color.FromArgb(192,254,100), bg=Color.FromArgb(15,17,21);
  static readonly Color surface=Color.FromArgb(26,29,35), line=Color.FromArgb(53,58,68);
  static readonly Color blue=Color.FromArgb(106,206,255), warn=Color.FromArgb(255,203,99);
  readonly TextBox path=new TextBox();
  readonly CheckBox makeCmd=new CheckBox{Checked=true,Cursor=Cursors.Hand,AutoSize=false,UseMnemonic=false,TextAlign=ContentAlignment.MiddleLeft};
  readonly Label cmdStatus=new Label();
  string cmdFile="";
  bool cmdFailed;
  readonly Label location=new Label(),state=new Label(),detail=new Label(),note=new Label(),badge=new Label();
  readonly PulseButton browse=new PulseButton(),apply=new PulseButton(),open=new PulseButton(),language=new PulseButton(),dismiss=new PulseButton();
  readonly ToolTip tips=new ToolTip{AutoPopDelay=15000,InitialDelay=350,ReshowDelay=100};
  Upgrade.Plan plan;
  bool checking,installing,complete;
  bool english=CultureInfo.CurrentUICulture.TwoLetterISOLanguageName!="zh";
  string lastError="",savedPath="";
  Color indicator=blue;
  string L(string cn,string en){return english?en:cn;}
  static System.Drawing.Drawing2D.GraphicsPath Round(int x,int y,int w,int h,int r){
    var p=new System.Drawing.Drawing2D.GraphicsPath();
    int d=2*r;
    p.AddArc(x,y,d,d,180,90);
    p.AddArc(x+w-d,y,d,d,270,90);
    p.AddArc(x+w-d,y+h-d,d,d,0,90);
    p.AddArc(x,y+h-d,d,d,90,90);
    p.CloseFigure();
    return p;
  }
  static void Box(Graphics g,int x,int y,int w,int h,int r,Color fill,Color stroke){
    using(var p=Round(x,y,w,h,r))
    using(var brush=new SolidBrush(fill))
    using(var pen=new Pen(stroke)){
      g.FillPath(brush,p);g.DrawPath(pen,p);
    }
  }
  sealed class PulseButton:Button{
    internal bool Primary;
    bool over,down;
    internal PulseButton(){
      FlatStyle=FlatStyle.Flat;FlatAppearance.BorderSize=0;
      Cursor=Cursors.Hand;DoubleBuffered=true;
      SetStyle(ControlStyles.Selectable|ControlStyles.UserPaint|ControlStyles.OptimizedDoubleBuffer,true);
    }
    protected override void OnMouseEnter(EventArgs e){base.OnMouseEnter(e);over=true;Invalidate();}
    protected override void OnMouseLeave(EventArgs e){base.OnMouseLeave(e);over=down=false;Invalidate();}
    protected override void OnMouseDown(MouseEventArgs e){base.OnMouseDown(e);down=true;Invalidate();}
    protected override void OnMouseUp(MouseEventArgs e){base.OnMouseUp(e);down=false;Invalidate();}
    protected override void OnPaint(PaintEventArgs e){
      var g=e.Graphics;
      g.SmoothingMode=System.Drawing.Drawing2D.SmoothingMode.AntiAlias;
      g.Clear(BackColor);
      Color body=!Enabled?Color.FromArgb(38,43,49):Primary?down?Color.FromArgb(164,218,85):over?Color.FromArgb(211,255,143):accent:
        down?Color.FromArgb(38,43,51):over?Color.FromArgb(55,61,72):Color.FromArgb(37,41,49);
      Box(g,1,1,Width-3,Height-3,Math.Max(6,Height/5),body,Focused&&ShowFocusCues?blue:Primary&&Enabled?body:line);
      TextRenderer.DrawText(g,Text,Font,ClientRectangle,!Enabled?Color.FromArgb(141,150,163):Primary?bg:ink,
        TextFormatFlags.HorizontalCenter|TextFormatFlags.VerticalCenter|TextFormatFlags.SingleLine|TextFormatFlags.NoPrefix);
    }
  }
  void Caption(Label c,int x,int y,int w,int h,float size,Color color,bool bold=false){
    c.SetBounds(x,y,w,h);
    c.BackColor=surface;c.ForeColor=color;c.AutoEllipsis=true;c.UseMnemonic=false;
    c.Font=new Font("Microsoft YaHei UI",size,bold?FontStyle.Bold:FontStyle.Regular);
    c.TextAlign=ContentAlignment.MiddleLeft;
    Controls.Add(c);
  }
  void Place(PulseButton b,int x,int y,int w,int h,int order,bool primary=false){
    b.SetBounds(x,y,w,h);b.TabIndex=order;b.Primary=primary;
    b.BackColor=b==browse?surface:bg;
    b.Font=new Font("Microsoft YaHei UI",primary?10.5f:9.5f,FontStyle.Bold);
    Controls.Add(b);
  }
  protected override void OnPaint(PaintEventArgs e){
    base.OnPaint(e);
    var g=e.Graphics;
    var save=g.Save();
    g.ScaleTransform(ClientSize.Width/692f,ClientSize.Height/520f);
    g.SmoothingMode=System.Drawing.Drawing2D.SmoothingMode.AntiAlias;
    using(var wave=new Pen(accent,4.5f)){
      wave.LineJoin=System.Drawing.Drawing2D.LineJoin.Bevel;
      g.DrawLines(wave,new PointF[]{new PointF(31,44),new PointF(39,44),new PointF(48,27),new PointF(53,58),new PointF(63,29),new PointF(68,55),new PointF(75,41),new PointF(84,41)});
    }
    using(var title=new Font("Segoe UI",29f,FontStyle.Bold,GraphicsUnit.Pixel))
    using(var b=new SolidBrush(ink))g.DrawString("Coach Pulse",title,b,92,21);
    Box(g,274,30,83,28,8,Color.FromArgb(37,50,32),Color.FromArgb(68,92,48));
    using(var type=new Font("Segoe UI",14.5f,FontStyle.Bold,GraphicsUnit.Pixel))
    using(var b=new SolidBrush(accent))
    using(var fmt=new StringFormat{Alignment=StringAlignment.Center,LineAlignment=StringAlignment.Center})
      g.DrawString("2.5 Beta",type,b,new RectangleF(274,29,83,28),fmt);
    Box(g,30,88,632,122,14,surface,line);
    Box(g,50,146,464,43,8,bg,line);
    Box(g,30,224,632,152,14,surface,line);
    using(var b=new SolidBrush(indicator))g.FillEllipse(b,52,250,10,10);
    using(var p=new Pen(line)){g.DrawLine(p,50,323,642,323);g.DrawLine(p,30,439,662,439);}
    g.Restore(save);
  }
  string Detect(){
    string here=AppDomain.CurrentDomain.BaseDirectory.TrimEnd('\\');
    if(String.Equals(Path.GetFileName(here),"static",StringComparison.OrdinalIgnoreCase)&&File.Exists(Path.Combine(here,@"..\tosu.exe")))return Path.GetDirectoryName(here);
    var near=Path.Combine(here,"tosu");
    if(File.Exists(Path.Combine(near,"tosu.exe")))return near;
    foreach(var proc in Process.GetProcessesByName("tosu"))using(proc){
      try{return Path.GetDirectoryName(proc.MainModule.FileName);}catch{}
    }
    return "";
  }
  UpdateWindow(){
    AutoScaleMode=AutoScaleMode.None;
    Font=new Font("Microsoft YaHei UI",10f);
    Text="Coach Pulse 2.5 Beta";BackColor=bg;ForeColor=ink;
    StartPosition=FormStartPosition.CenterScreen;FormBorderStyle=FormBorderStyle.FixedSingle;
    MaximizeBox=false;ClientSize=new Size(692,520);DoubleBuffered=true;
    try{Icon=Icon.ExtractAssociatedIcon(Assembly.GetExecutingAssembly().Location);}catch{}
    Caption(location,48,102,376,31,11.5f,ink,true);
    Caption(badge,425,103,220,29,9.5f,muted);badge.TextAlign=ContentAlignment.MiddleRight;
    path.SetBounds(64,157,437,25);path.BackColor=bg;path.ForeColor=ink;
    path.ReadOnly=true;path.BorderStyle=BorderStyle.None;path.Font=new Font("Segoe UI",11f);
    path.TabIndex=6;Controls.Add(path);
    Place(browse,526,145,118,46,0);
    Caption(state,70,237,566,35,11.5f,ink,true);
    Caption(detail,49,274,591,43,9.7f,muted);detail.TextAlign=ContentAlignment.TopLeft;
    Caption(note,49,331,593,35,9.3f,muted);
    makeCmd.SetBounds(33,389,374,37);makeCmd.Font=new Font("Microsoft YaHei UI",10f);
    makeCmd.BackColor=bg;makeCmd.ForeColor=ink;makeCmd.TabIndex=1;
    makeCmd.CheckedChanged+=(s,e)=>{cmdFailed=false;RenderState();};Controls.Add(makeCmd);
    Caption(cmdStatus,411,389,248,37,9.3f,muted);cmdStatus.BackColor=bg;cmdStatus.TextAlign=ContentAlignment.MiddleRight;
    Place(dismiss,310,452,105,46,5);dismiss.DialogResult=DialogResult.Cancel;CancelButton=dismiss;
    Place(apply,427,452,236,46,2,true);
    Place(open,29,452,171,46,3);
    Place(language,556,24,106,39,4);
    AcceptButton=browse;
    AutoScaleDimensions=new SizeF(96,96);AutoScaleMode=AutoScaleMode.Dpi;
    language.Click+=(s,e)=>{english=!english;RenderState();};
    browse.Click+=(s,e)=>{
      if(checking)return;
      using(var f=new FolderBrowserDialog{Description=L("选择含 tosu.exe 的文件夹","Select the folder containing tosu.exe"),ShowNewFolderButton=false}){
        if(Directory.Exists(path.Text))f.SelectedPath=path.Text;
        if(f.ShowDialog(this)==DialogResult.OK)Check(f.SelectedPath);
      }
    };
    open.Click+=(s,e)=>{
      if(plan==null||!Directory.Exists(plan.Main))return;
      try{
        if(!String.IsNullOrEmpty(cmdFile)&&File.Exists(cmdFile))
          Process.Start(new ProcessStartInfo(Path.Combine(Environment.SystemDirectory,"explorer.exe"),"/select,\""+cmdFile+"\""){UseShellExecute=false});
        else Process.Start(new ProcessStartInfo(plan.Main){UseShellExecute=true});
      }
      catch(Exception ex){MessageBox.Show(this,ex.Message,Text,MessageBoxButtons.OK,MessageBoxIcon.Information);}
    };
    apply.Click+=(s,e)=>Run();
    Shown+=(s,e)=>Check(Detect());
    RenderState();
  }
  bool Linked(){return plan!=null&&plan.Ready&&PulseLink.Installed(Path.Combine(plan.Main,"PulseBridge.exe"));}
  string Explain(string error){
    if(!english)return error;
    switch(error){
      case "请选择本机的 tosu 文件夹。":return "Choose a local tosu folder.";
      case "路径含链接，已保留原目录。请直接选择实际路径。":return "Select the original folder directly. The linked folder has been left intact.";
      case "目录范围异常。":return "The folder is outside the selected installation.";
      case "请选择含 tosu.exe 的文件夹。":return "Choose the folder containing tosu.exe.";
      case "请将安装程序和 Coach4K-Pulse 整个文件夹一起解压。安装包缺少文件或校验失败。":return "Extract the installer and the entire Coach4K-Pulse folder together. The package is incomplete or damaged.";
      case "同名目录不属于可识别的 Pulse 2.x，已保留。":return "The existing folder is not a supported Pulse 2.x installation. Rename it before installing.";
      case "当前版本更新，已保留。":return "A newer version is already installed.";
      case "有同名文件，请检查安装位置。":return "A file with this name already exists. Check the installation folder.";
      case "快捷菜单的同名目录含有其他文件，请先保留该目录并改名。":return "The menu folder contains other files. Keep the folder and rename it before installing.";
      case "请把新版解压到单独的文件夹。":return "Extract the new version to a separate folder.";
      case "文件复制未通过校验。":return "The copied files failed verification. Extract a fresh copy of the package.";
      case "目录已变化，请重新选择。":case "旧版目录发生变化。":return "The folder has changed. Select it again.";
      case "先在托盘退出旧版助手，再点更新。":return "Exit the old helper from the system tray, then try again.";
      case "临时目录被占用，请重试。":case "快捷菜单临时目录被占用。":return "A temporary folder is in use. Close other installers and retry.";
      case "快捷菜单文件校验失败。":case "安装后校验失败。":return "The installed files failed verification. Check the extracted package.";
      default:return error;
    }
  }
  void RenderState(){
    bool installed=plan!=null&&plan.Ready,old=plan!=null&&plan.Retire.Count>0;
    bool linked=installed&&Linked(),missingMenu=installed&&plan.NeedMenu;
    bool commandReady=cmdFile.Length>0;
    bool create=makeCmd.Checked&&!commandReady;
    bool canInstall=plan!=null&&(!installed||old||missingMenu||!linked||create);
    makeCmd.Text=L("在 tosu 目录生成启动 CMD","Create a launcher CMD in the tosu folder");
    makeCmd.Enabled=!checking&&!commandReady;
    cmdStatus.ForeColor=cmdFailed?warn:commandReady?accent:muted;
    cmdStatus.Text=cmdFailed?L("生成失败，可重试","Creation failed. Retry."):commandReady?Path.GetFileName(cmdFile):
      create?TrainingCommand.Name(english)+".cmd":"";
    tips.SetToolTip(cmdStatus,commandReady?cmdFile:cmdStatus.Text);
    location.Text=L("tosu 安装目录","tosu folder");
    language.Text=L("English","简体中文");
    browse.Text=L("选择目录","Browse");
    open.Text=commandReady?L("定位启动文件","Show launcher"):L("打开插件目录","Open folder");
    path.AccessibleName=location.Text;
    tips.SetToolTip(path,path.Text);
    apply.Text=old?L("更新并清理旧版","Update and back up"):!installed?L("安装","Install"):
      missingMenu?L("补装菜单","Install menu"):!linked?L("启用启动链接","Enable launch link"):create?L("生成启动 CMD","Create launcher CMD"):L("已安装 2.5 Beta","2.5 Beta installed");
    badge.Text=plan!=null?L("已找到 tosu.exe","tosu.exe found"):L("选择包含 tosu.exe 的目录","Select the folder with tosu.exe");
    badge.ForeColor=plan==null?muted:accent;
    browse.Enabled=language.Enabled=!checking;apply.Enabled=!checking&&canInstall;
    open.Visible=installed;open.Enabled=installed&&!checking;
    AcceptButton=checking?null:apply.Enabled?(IButtonControl)apply:installed?open:browse;
    dismiss.Enabled=!checking;dismiss.Text=installed&&!old?L("关闭","Close"):L("取消","Cancel");
    note.Text=L("保留原浏览器和面板地址，即可沿用原设置、评级和训练记录。","Use the same browser profile and panel URL to keep your ratings, settings and history.");
    indicator=accent;
    if(checking){
      indicator=blue;
      state.Text=installing?L("正在安装","Installing"):L("正在检查安装目录","Checking the installation");
      detail.Text=installing?L("正在复制并校验文件。","Copying and verifying the files."):L("正在核对插件版本和文件。","Checking the plugin version and package files.");
      apply.Text=installing?L("安装中…","Installing…"):L("检查中…","Checking…");
      if(!installing&&plan!=null&&create){
        state.Text=L("生成启动 CMD","Creating the launcher CMD");
        detail.Text=L("正在核对插件和启动文件。","Checking the installed files.");
        apply.Text=L("生成中…","Creating…");
      }
    }else if(lastError.Length>0){
      indicator=warn;state.Text=L("需要处理","Action needed");detail.Text=Explain(lastError);
    }else if(plan==null){
      indicator=blue;
      state.Text=L("选择安装位置","Choose an installation folder");
      detail.Text=L("安装器将检查插件版本并列出可用操作。","The installer checks the plugin version and shows the available actions.");
      note.Text=L("已安装过 Coach 的玩家，升级前请先在原面板导出备份。","Before upgrading, export a backup from your current panel.");
    }else if(old){
      indicator=warn;
      state.Text=L("可以更新","Update available");
      if(plan.Old!=null)state.Text+="     "+plan.Old.ToString()+"  →  2.5 Beta";
      detail.Text=L("保存面板设置并退出 tosu 和 PulseBridge。安装器会把识别出的旧目录移至 Coach4K备份。","Exit tosu and PulseBridge. The current plugin folders will be backed up.");
    }else if(!installed){
      state.Text=L("可以安装","Ready to install");
      detail.Text=L("安装训练插件和快捷菜单，并为当前 Windows 账户启用 PulseBridge 启动链接。","Install the training overlay and shortcuts menu. Enable the PulseBridge launch link for this Windows account.");
      note.Text=L("插件目录","Plugin folder")+"    static\\Coach4K-Pulse";
    }else if(missingMenu){
      state.Text=L("补装快捷菜单","Install the shortcuts menu");
      detail.Text=L("当前插件已就绪，可单独补装 tosu 快捷菜单。","The plugin is ready. Install its separate tosu shortcuts menu.");
    }else{
      state.Text=complete?L("安装完成","Installation complete"):L("已安装 Coach Pulse","Coach Pulse is installed");
      detail.Text=linked?L("启动 tosu 和 osu!，在 tosu 的 Coach Pulse 设置中打开训练面板。","Start tosu and osu!, then open the training panel in the Coach Pulse settings in tosu."):L("启用启动链接后，可在训练面板打开 PulseBridge。也可以从插件目录直接启动。","Enable the launch link to open PulseBridge from the panel, or run it from the plugin folder.");
      if(cmdFailed){
        indicator=warn;
        detail.Text=L("插件已安装。检查 tosu 目录写入权限，或在面板的「设置 → 一键训练」中生成 CMD。","Coach is installed. Check write access to the tosu folder, or create the CMD in Settings.");
      }else if(commandReady){
        detail.Text=L("双击 tosu 目录中的 CMD 即可启动 osu!、tosu、PulseBridge 和训练面板。","Double-click the CMD in the tosu folder to start osu!, tosu, PulseBridge and the training panel.");
      }else if(linked&&create){
        detail.Text=L("可在 tosu.exe 旁生成启动文件，保留已安装的插件和训练数据。","Create a launcher beside tosu.exe for the existing installation.");
      }
      if(savedPath.Length>0)note.Text=L("旧版备份    ","Backup    ")+savedPath;
    }
    tips.SetToolTip(detail,detail.Text);
    tips.SetToolTip(note,note.Text);
    Invalidate();
  }
  async void Check(string root){
    if(checking)return;
    checking=true;complete=false;installing=cmdFailed=false;plan=null;lastError=savedPath=cmdFile="";
    path.Text=root;RenderState();
    try{
      if(!String.IsNullOrEmpty(root)){
        plan=await System.Threading.Tasks.Task.Run(()=>Upgrade.Preview(Upgrade.Source,root));
        path.Text=plan.Root;
        path.SelectionStart=path.Text.Length;
        path.ScrollToCaret();
      }
    }catch(Exception ex){lastError=ex.Message;}
    finally{checking=false;RenderState();}
  }
  async void Run(){
    if(plan==null||checking||!apply.Enabled)return;
    bool create=makeCmd.Checked&&cmdFile.Length==0;
    bool link=plan.Retire.Count!=0||!Linked();
    checking=true;installing=link||plan.NeedMenu;cmdFailed=false;lastError="";RenderState();
    try{
      var saved=await System.Threading.Tasks.Task.Run(()=>Upgrade.Install(plan));
      if(saved.Length>0)savedPath=saved;
      plan.Ready=true;plan.NeedMenu=false;plan.Old=Upgrade.Release;plan.Retire.Clear();
      string target=Path.Combine(plan.Main,"PulseBridge.exe");
      complete=true;
      if(link)try{PulseLink.Register(target);}catch(Exception ex){
        lastError=L("安装完成。从插件目录启动 PulseBridge.exe。","Installed. Start PulseBridge.exe from the plugin folder.");
        if(!english)lastError+=" "+ex.Message;
      }
      if(create){
        try{
          cmdFile=await System.Threading.Tasks.Task.Run(()=>TrainingCommand.Create(plan.Root,english));
        }catch(IOException){cmdFailed=true;}catch(UnauthorizedAccessException){cmdFailed=true;}
        catch(System.Security.SecurityException){cmdFailed=true;}
      }
    }catch(Exception ex){lastError=ex.Message;}
    finally{checking=installing=false;RenderState();}
  }
  protected override void OnFormClosing(FormClosingEventArgs e){if(checking)e.Cancel=true;base.OnFormClosing(e);}
  protected override void Dispose(bool disposing){if(disposing)tips.Dispose();base.Dispose(disposing);}
  [STAThread] static void Main(){
    Application.EnableVisualStyles();
    Application.SetCompatibleTextRenderingDefault(false);
    Application.Run(new UpdateWindow());
  }
}
#endif
