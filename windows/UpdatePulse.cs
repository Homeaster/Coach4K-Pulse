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

[assembly: AssemblyVersion("2.4.0.0")]
[assembly: AssemblyFileVersion("2.4.0.0")]
[assembly: AssemblyProduct("Coach4K Pulse")]
[assembly: AssemblyCompany("Homeaster")]
[assembly: AssemblyDescription("Coach4K Pulse 安装与更新")]
internal static class Upgrade {
  internal const string Package="Coach4K-Pulse";
  internal static readonly Version Release=new Version(2,4,0);
  internal static readonly string Source=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,Package);
  static readonly StringComparer Match=StringComparer.OrdinalIgnoreCase;
  static readonly Dictionary<string,string> Files=Manifest();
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
    if(!Regex.IsMatch(content,@"(?im)^Name:[ \t]*Coach4K Pulse[ \t]*\r?$")||!Regex.IsMatch(content,@"(?im)^Author:[ \t]*(?:Coach4K|Homeaster)[ \t]*\r?$")||
       !Version.TryParse(version.Groups[1].Value,out parsed)||parsed.Major!=Release.Major||
       !File.ReadAllText(store).Contains("Coach4K.Pulse.2"))return null;
    return parsed;
  }
  internal sealed class Plan{
    internal string Root,Plugins,Main,From;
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
    if(Directory.Exists(p.Plugins)){
      foreach(string peer in Directory.EnumerateDirectories(p.Plugins)){
        if(!Regex.IsMatch(Path.GetFileName(peer),@"^Coach4K-Pulse(?: \([1-9]\d?\)|[ _-](?:old|旧版|v?2\.\d+(?:\.\d+)?))$",RegexOptions.IgnoreCase))continue;
        if(Match.Equals(peer,p.From)||((File.GetAttributes(peer)&FileAttributes.ReparsePoint)!=0))continue;
        Version version=Identify(peer);
        if(version!=null&&version<Release)p.Retire.Add(peer);
      }
    }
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
    if(!p.Retire.SequenceEqual(preview.Retire,Match)||preview.Ready!=p.Ready||!Object.Equals(p.Old,preview.Old))
      throw new IOException("目录已变化，请重新选择。");
    if(p.Ready&&p.Retire.Count==0)return "";
    if(p.Retire.Count>0){
      foreach(var app in Process.GetProcessesByName("PulseKeys"))using(app){
        string exe=null;
        try{exe=app.MainModule.FileName;}catch{}
        if(exe!=null&&p.Retire.Any(d=>Match.Equals(Path.GetDirectoryName(exe),d)))throw new IOException("先在托盘退出旧版 PulseKeys，再点更新。");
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
    bool installed=false;
    try{
      if(!p.Ready){Directory.CreateDirectory(stage);Safe(stage);CopySet(p.From,stage);}
      foreach(string old in p.Retire){
        Safe(old);
        string to=Sub(backup,Path.GetFileName(old));
        if(!Match.Equals(Dir(Path.GetDirectoryName(old)),p.Plugins)||Identify(old)==null)throw new IOException("旧版目录发生变化。");
        Directory.Move(old,to);moved.Add(old);
      }
      if(!p.Ready){Directory.Move(stage,p.Main);installed=true;}
      if(!Verified(p.Main))throw new IOException("安装后校验失败。");
    }catch{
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
        if(Directory.Exists(backup)){
          Safe(backup);
          if(!Directory.EnumerateFileSystemEntries(backup).Any())Directory.Delete(backup);
        }
      }catch(IOException){}catch(UnauthorizedAccessException){}
    }
    return p.Retire.Count>0?backup:"";
  }
}

internal sealed class UpdateWindow:Form{
  readonly TextBox path=new TextBox();
  readonly Label detail=new Label(),note=new Label();
  readonly Button browse=new Button(),apply=new Button(),open=new Button();
  Upgrade.Plan plan;
  bool checking;
  static readonly Color ink=Color.FromArgb(245,245,255),muted=Color.FromArgb(183,186,205),accent=Color.FromArgb(192,254,100),bg=Color.FromArgb(17,19,29);
  T Add<T>(T control,string value,int x,int y,int w,int h) where T:Control{
    control.SetBounds(x,y,w,h);control.Text=value;control.ForeColor=ink;Controls.Add(control);return control;
  }
  Button Place(Button b,string caption,int x,int y,int w,bool primary=false){
    Add(b,caption,x,y,w,40);b.FlatStyle=FlatStyle.Flat;b.FlatAppearance.BorderSize=0;
    b.BackColor=primary?accent:Color.FromArgb(47,49,67);
    b.ForeColor=primary?bg:ink;b.Cursor=Cursors.Hand;
    return b;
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
    Font=new Font("Microsoft YaHei UI",10f);
    Text="Coach4K Pulse 2.4.0";BackColor=bg;
    StartPosition=FormStartPosition.CenterScreen;FormBorderStyle=FormBorderStyle.FixedDialog;
    AutoScaleMode=AutoScaleMode.Dpi;AutoScaleDimensions=new SizeF(96,96);
    MaximizeBox=false;ClientSize=new Size(620,406);
    var title=Add(new Label(),"PULSE    /    4K",27,20,400,32);
    title.Font=new Font("Segoe UI",16,FontStyle.Bold);title.ForeColor=accent;
    Add(new Label(),"2.4.0     Homeaster",429,26,172,24).ForeColor=muted;
    Add(new Label(),"选择含 tosu.exe 的文件夹",29,72,550,25);
    Add(path,"",31,108,439,30);path.BackColor=Color.FromArgb(37,39,54);
    path.ReadOnly=true;path.BorderStyle=BorderStyle.FixedSingle;
    Place(browse,"选择目录",486,100,103);
    Add(detail,"",29,163,562,71);
    Add(note,"更新会将旧版 Pulse 2.x 移到 Coach4K备份。继续用原浏览器和原网址打开面板，原设置、评级与成绩自动保留。",29,238,559,78).ForeColor=muted;
    Place(apply,"安装",29,335,260,true);apply.Enabled=false;
    Place(open,"打开插件目录",432,335,157);open.Enabled=false;
    browse.Click+=(s,e)=>{
      if(checking)return;
      using(var f=new FolderBrowserDialog{Description="选择含 tosu.exe 的文件夹",ShowNewFolderButton=false}){
        if(Directory.Exists(path.Text))f.SelectedPath=path.Text;
        if(f.ShowDialog(this)==DialogResult.OK)Check(f.SelectedPath);
      }
    };
    open.Click+=(s,e)=>{if(plan!=null&&Directory.Exists(plan.Main))Process.Start(new ProcessStartInfo(plan.Main){UseShellExecute=true});};
    apply.Click+=(s,e)=>Run();
    Shown+=(s,e)=>Check(Detect());
  }
  bool Linked(){return plan!=null&&plan.Ready&&PulseLink.Installed(Path.Combine(plan.Main,"PulseKeys.exe"));}
  void Toggle(bool value){
    checking=value;browse.Enabled=!value;
    apply.Enabled=!value&&plan!=null&&(!plan.Ready||plan.Retire.Count>0||!Linked());
    open.Enabled=!value&&plan!=null&&plan.Ready;
  }
  async void Check(string root){
    Toggle(true);plan=null;path.Text=root;
    detail.Text="正在校验安装包与旧版目录…";
    try{
      if(String.IsNullOrEmpty(root)){detail.Text="请选择 tosu 文件夹。";return;}
      plan=await System.Threading.Tasks.Task.Run(()=>Upgrade.Preview(Upgrade.Source,root));
      path.Text=plan.Root;
      apply.Text=plan.Retire.Count>0?"更新并清理旧版":!plan.Ready?"安装":Linked()?"已是最新版":"启用启动链接";
      detail.Text=plan.Retire.Count>0?"检测到 "+plan.Retire.Count+" 个旧版目录。请先保存设置，在托盘退出 PulseKeys。":plan.Ready?Linked()?"Coach 2.4.0 已安装，快捷键链接已启用。":"点击「启用启动链接」，即可从面板打开 PulseKeys。":"安装到 static\\Coach4K-Pulse，同时为当前 Windows 用户启用 PulseKeys 启动链接。";
    }catch(Exception ex){detail.Text=ex.Message;}
    finally{Toggle(false);}
  }
  async void Run(){
    if(plan==null||checking)return;
    Toggle(true);detail.Text="正在安装并核对文件…";
    try{
      var saved=await System.Threading.Tasks.Task.Run(()=>Upgrade.Install(plan));
      plan.Ready=true;plan.Old=Upgrade.Release;plan.Retire.Clear();
      string target=Path.Combine(plan.Main,"PulseKeys.exe");
      try{PulseLink.Register(target);}catch(Exception){ }
      apply.Text=Linked()?"已安装 2.4.0":"启用启动链接";
      detail.Text=Linked()?"安装完成。刷新训练面板，在「设置 → 训练快捷键」点击 PulseKeys.exe。":"安装完成。请从插件目录双击 PulseKeys.exe。";
      if(saved.Length>0)note.Text="旧版备份已保存在 "+saved;
    }catch(Exception ex){detail.Text=ex.Message;}
    finally{Toggle(false);}
  }
  protected override void OnFormClosing(FormClosingEventArgs e){if(checking)e.Cancel=true;base.OnFormClosing(e);}
  [STAThread] static void Main(){
    Application.EnableVisualStyles();
    Application.SetCompatibleTextRenderingDefault(false);
    Application.Run(new UpdateWindow());
  }
}
