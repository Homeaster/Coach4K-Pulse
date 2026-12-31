using System;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Net;
using System.Reflection;
using System.Diagnostics;
using System.Text;
using System.Security.Cryptography;
using System.Collections.Generic;
using System.Text.RegularExpressions;
using System.ComponentModel;
using System.Windows.Forms;
using System.Web.Script.Serialization;
using System.Drawing;
using Map=System.Collections.Generic.Dictionary<string,object>;

internal static class OnlineUpdate {
  internal const string Repo="Homeaster/Coach4K-Pulse";
  internal const string Api="https://api.github.com/repos/"+Repo+"/releases/latest";
  const int Limit=64*1024*1024;
  internal sealed class Package{
    internal string Url,Hash,Number;
    internal Version Version;
    internal int Size;
  }
  internal static Version Semver(string s){
    if(s==null||!Regex.IsMatch(s,@"\A2\.(0|[1-9]\d{0,2})(?:\.(0|[1-9]\d{0,2}))?\z"))throw new InvalidDataException("版本号无效。");
    return new Version(s.Split('.').Length==2?s+".0":s);
  }
  static string Value(Map data,string k){
    object v;
    return data!=null&&data.TryGetValue(k,out v)?v as string:null;
  }
  internal static Package Latest(string json,string number){
    var target=Semver(number);
    if(target<=new Version(2,5,0))throw new InvalidDataException("当前已有此版本。");
    var release=new JavaScriptSerializer{MaxJsonLength=1024*1024,RecursionLimit=32}.DeserializeObject(json) as Map;
    var tag=Value(release,"tag_name");
    if((tag!="v"+number&&tag!=number)||!Object.Equals(release["prerelease"],false)||!Object.Equals(release["draft"],false))
      throw new InvalidDataException("最新版本已变化，请重新检查。");
    foreach(var a in ((object[])release["assets"]).OfType<Map>()){
      var name=Value(a,"name")??"";
      var m=Regex.Match(name,@"\ACoach(?:4K)?-Pulse-(2\.\d{1,3}(?:\.\d{1,3})?)\.zip\z");
      if(!m.Success||Semver(m.Groups[1].Value)!=target||Value(a,"state")!="uploaded")continue;
      string hash=Value(a,"digest")??"";
      var url="https://github.com/"+Repo+"/releases/download/"+tag+"/"+name;
      if(!Regex.IsMatch(hash,@"\Asha256:[0-9a-f]{64}\z")||Value(a,"browser_download_url")!=url||!(a["size"] is int))continue;
      int length=(int)a["size"];
      if(length>0&&length<=Limit)return new Package{Url=url,Hash=hash.Substring(7),Number=number,Version=target,Size=length};
    }
    throw new InvalidDataException("安装包尚未就绪。");
  }
  internal static bool TrustedRedirect(Uri url){
    return url.IsAbsoluteUri&&url.Scheme=="https"&&url.Port==443&&url.UserInfo.Length==0&&
      (url.Host=="release-assets.githubusercontent.com"||url.Host=="objects.githubusercontent.com"||url.Host=="github-releases.githubusercontent.com");
  }
  static byte[] Fetch(string url,int limit,bool asset){
    var uri=new Uri(url);
    for(int step=0;step<4;step++){
      var request=(HttpWebRequest)WebRequest.Create(uri);
      request.UserAgent="Coach4K-Pulse/2.5";
      request.Accept=asset?"application/octet-stream":"application/vnd.github+json";
      request.AllowAutoRedirect=false;
      request.UseDefaultCredentials=false;
      request.Timeout=20000;request.ReadWriteTimeout=20000;
      using(var r=(HttpWebResponse)request.GetResponse()){
        var code=(int)r.StatusCode;
        if(asset&&new[]{301,302,303,307,308}.Contains(code)){
          var redirect=new Uri(uri,r.Headers["Location"]);
          if(!TrustedRedirect(redirect))throw new InvalidDataException("下载地址无效。");
          uri=redirect;continue;
        }
        if(code!=200||r.ContentLength>limit)throw new IOException("下载失败。");
        using(var source=r.GetResponseStream())
        using(var dst=new MemoryStream()){
          var buffer=new byte[65536];
          int n;
          while((n=source.Read(buffer,0,buffer.Length))>0){
            if(dst.Length+n>limit)throw new InvalidDataException("下载超出大小限制。");
            dst.Write(buffer,0,n);
          }
          return dst.ToArray();
        }
      }
    }
    throw new IOException("下载重定向过多。");
  }
  internal static string Digest(Stream stream){
    using(var sha=SHA256.Create())return BitConverter.ToString(sha.ComputeHash(stream)).Replace("-","").ToLowerInvariant();
  }
  static string CheckedFile(string dir,string name){
    if(name.Length>205||name.Contains("\\")||name.StartsWith("/")||
       name.Split('/').Any(s=>s.Length==0||s=="."||s==".."||s.EndsWith(" ")||s.EndsWith(".")||
         s.IndexOfAny(Path.GetInvalidFileNameChars())>=0||Regex.IsMatch(s,@"^(CON|NUL|PRN|AUX|COM\d|LPT\d)(\.|$)",RegexOptions.IgnoreCase)))
        throw new InvalidDataException("安装包路径无效。");
    var full=Path.GetFullPath(Path.Combine(dir,name.Replace('/','\\')));
    if(!full.StartsWith(dir+"\\",StringComparison.OrdinalIgnoreCase))throw new InvalidDataException("安装包路径无效。");
    return full;
  }
  internal static void Extract(Package expected,byte[] bytes,string dir){
    dir=Path.GetFullPath(dir);
    if(bytes.Length!=expected.Size||bytes.Length>Limit||Digest(new MemoryStream(bytes))!=expected.Hash)
      throw new InvalidDataException("安装包校验失败。");
    if(Directory.Exists(dir)||File.Exists(dir))throw new IOException("暂存目录已存在。");
    var hashes=new Dictionary<string,string>(StringComparer.OrdinalIgnoreCase);
    const string prefix=Upgrade.Package+"/";
    using(var input=new ZipArchive(new MemoryStream(bytes),ZipArchiveMode.Read,false,Encoding.UTF8)){
      if(input.Entries.Count>4096)throw new InvalidDataException("安装包文件过多。");
      long total=0;
      var jobs=new Dictionary<string,ZipArchiveEntry>(StringComparer.OrdinalIgnoreCase);
      foreach(var e in input.Entries){
        if(!e.FullName.StartsWith(prefix,StringComparison.Ordinal)||e.FullName.EndsWith("/"))continue;
        string relative=e.FullName.Substring(prefix.Length);
        CheckedFile(dir,relative);
        if(e.Length<0||e.Length>Limit||(total+=e.Length)>160L*1024*1024||jobs.ContainsKey(relative))
          throw new InvalidDataException("安装包目录无效。");
        jobs.Add(relative,e);
      }
      foreach(string item in new[]{"metadata.txt","index.html","storage.js","control.html","PulseBridge.exe","PulseKeys.exe","PulseUpdate.exe","启动训练.exe","companion/index.html","companion/settings.json","companion/metadata.txt"})
        if(!jobs.ContainsKey(item))throw new InvalidDataException("安装包缺少 "+item);
      Directory.CreateDirectory(dir);
      foreach(var pair in jobs){
        string file=CheckedFile(dir,pair.Key);
        Directory.CreateDirectory(Path.GetDirectoryName(file));
        for(string cur=Path.GetDirectoryName(file);cur!=null;cur=Path.GetDirectoryName(cur)){
          if((File.GetAttributes(cur)&FileAttributes.ReparsePoint)!=0)throw new InvalidDataException("暂存目录包含链接。");
          if(String.Equals(cur,dir,StringComparison.OrdinalIgnoreCase))break;
        }
        using(var src=pair.Value.Open())
        using(var dst=new FileStream(file,FileMode.CreateNew,FileAccess.ReadWrite,FileShare.None)){
          var buf=new byte[65536];int n;
          while((n=src.Read(buf,0,buf.Length))>0){
            if(dst.Length+n>pair.Value.Length)throw new InvalidDataException("文件解压失败。");
            dst.Write(buf,0,n);
          }
          if(dst.Length!=pair.Value.Length)throw new InvalidDataException("文件解压失败。");
          dst.Position=0;hashes.Add(pair.Key.Replace('/','\\'),Digest(dst));
        }
      }
    }
    var meta=Path.Combine(dir,"metadata.txt");
    if(new FileInfo(meta).Length>8192)throw new InvalidDataException("安装包信息无效。");
    var text=File.ReadAllText(meta);
    var parsed=Regex.Match(text,@"(?im)^Version:[ \t]*([0-9.]+)[ \t]*\r?$");
    if(!Regex.IsMatch(text,@"(?im)^Author:[ \t]*Homeaster[ \t]*\r?$")||
       !Regex.IsMatch(text,@"(?im)^Name:[ \t]*Coach(?:4K)? Pulse[ \t]*\r?$")||!parsed.Success||
       Semver(parsed.Groups[1].Value)!=expected.Version||!File.ReadAllText(Path.Combine(dir,"storage.js")).Contains("Coach4K.Pulse.2"))
      throw new InvalidDataException("插件版本与发布信息不符。");
    Upgrade.Prepare(expected.Version,hashes);
  }
  internal static string FetchPackage(string number,string work){
    ServicePointManager.SecurityProtocol|=SecurityProtocolType.Tls12;
    var info=Latest(Encoding.UTF8.GetString(Fetch(Api,1024*1024,false)),number);
    string next=Path.Combine(work,Upgrade.Package);
    Extract(info,Fetch(info.Url,info.Size,true),next);
    return next;
  }
  static bool Running(string name,string directory){
    foreach(var process in Process.GetProcessesByName(name))using(process){
      try{
        if(!process.HasExited&&String.Equals(directory,Path.GetDirectoryName(process.MainModule.FileName),StringComparison.OrdinalIgnoreCase))return true;
      }catch(InvalidOperationException){}catch(Win32Exception){}
    }
    return false;
  }
  static string Txt(string cn,string en){return System.Globalization.CultureInfo.CurrentUICulture.TwoLetterISOLanguageName=="zh"?cn:en;}
  [STAThread] static void Main(string[] args){
    Application.EnableVisualStyles();
    if(args.Length!=2)return;
    string caption="Coach Pulse";
    try{
      var number=args[0];
      var root=Upgrade.Resolve(args[1]);
      var main=Path.Combine(root,"static",Upgrade.Package);
      var me=Assembly.GetExecutingAssembly().Location;
      var work=Path.GetDirectoryName(me);
      var bundled=Path.Combine(main,"PulseUpdate.exe");
      if(!Regex.IsMatch(Path.GetFileName(work),@"^CoachUpdate-[a-f0-9]{32}$")||!File.Exists(bundled)||Semver(number)<=new Version(2,5,0))return;
      using(var a=File.OpenRead(bundled))using(var b=File.OpenRead(me))if(Digest(a)!=Digest(b))return;
      bool acquired;
      using(var ready=new System.Threading.Mutex(true,@"Local\Coach4K.Pulse.Updater",out acquired)){
        if(!acquired)return;
        if(MessageBox.Show(Txt("从 GitHub 下载 "+number+"？\r\n关闭 tosu 后安装，旧版保留在 Coach4K备份。","Download "+number+" from GitHub?\r\nInstallation starts after tosu closes. The old version is kept in Coach4K备份."),
           caption,MessageBoxButtons.OKCancel,MessageBoxIcon.Information)!=DialogResult.OK)return;
        var form=new Form{Text=caption+"   "+number,ClientSize=new Size(440,120),StartPosition=FormStartPosition.CenterScreen,MaximizeBox=false,FormBorderStyle=FormBorderStyle.FixedDialog};
        var text=new Label{Dock=DockStyle.Fill,TextAlign=ContentAlignment.MiddleCenter,Text=Txt("正在下载并验证更新","Downloading and verifying the update")};
        form.Controls.Add(text);
        var timer=new Timer{Interval=800};
        var worker=new BackgroundWorker();
        string dir=null;
        bool copying=false;
        var until=DateTime.MaxValue;
        form.FormClosing+=(s,e)=>{if(copying||worker.IsBusy)e.Cancel=true;};
        worker.DoWork+=(s,e)=>e.Result=FetchPackage(number,work);
        worker.RunWorkerCompleted+=(s,e)=>{
          if(e.Error!=null){
            text.Text=Txt("更新失败。当前版本已保留。","The update failed. Your version is intact.");
            return;
          }
          dir=(string)e.Result;
          until=DateTime.UtcNow.AddMinutes(5);
          text.Text=Txt("请退出 tosu 和 PulseBridge。关闭本窗口取消更新。","Exit tosu and PulseBridge. Close this window to cancel.");
          timer.Start();
        };
        timer.Tick+=(s,e)=>{
          if(DateTime.UtcNow>until){timer.Stop();form.Close();return;}
          if(Running("tosu",root)||Running("PulseKeys",main)||Running("PulseBridge",main)||Running("启动训练",main))return;
          timer.Stop();copying=true;
          try{
            var plan=Upgrade.Preview(dir,root);
            if(plan.Old==null||plan.Old>=Upgrade.Release)throw new IOException("当前版本已更新。");
            Upgrade.Install(plan);
            text.Text=Txt("已更新。下次启动将继续使用当前训练记录。","Updated. Your training records will be available next time.");
          }catch(Exception ex){text.Text=Txt("更新未完成。","Update incomplete.")+"\r\n"+ex.Message;}
          finally{copying=false;}
        };
        form.Shown+=(s,e)=>worker.RunWorkerAsync();
        Application.Run(form);
        timer.Dispose();worker.Dispose();form.Dispose();
      }
    }catch(Exception e){MessageBox.Show(e.Message,caption,MessageBoxButtons.OK,MessageBoxIcon.Warning);}
  }
}
