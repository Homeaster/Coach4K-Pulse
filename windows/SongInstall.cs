using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;

internal sealed partial class PulseKeys {
  internal sealed partial class SongInstall : IDisposable {
    internal const long MaxFile=600L*1024*1024;
    const long MaxExpanded=1024L*1024*1024;
    static readonly Regex types=new Regex(@"^\.(?:osu|osb|mp3|ogg|wav|flac|aac|m4a|opus|jpg|jpeg|bmp|png|webp|gif|avi|mp4|flv|mkv|wmv|webm|mov|mpg|mpeg|m4v|txt|ini|json)$",RegexOptions.IgnoreCase|RegexOptions.CultureInvariant);
    static readonly Regex practiceName=new Regex(@"^Practice(?:-(?:0\.\d{1,3}|1(?:\.\d{1,3})?|2)x)?\.(?:osu|ogg)$",RegexOptions.IgnoreCase|RegexOptions.CultureInvariant);
    static readonly Regex reserved=new Regex(@"^(?:aux|prn|con|nul|conin\$|conout\$|com[0-9¹²³]|lpt[0-9¹²³]) *(?:\.|$)",RegexOptions.IgnoreCase|RegexOptions.CultureInvariant);
    static bool Folder(string path){
      if(String.IsNullOrWhiteSpace(path)||!Regex.IsMatch(path,@"^[a-zA-Z]:\\")||!Directory.Exists(path))return false;
      for(var dir=new DirectoryInfo(path);dir!=null;dir=dir.Parent)
        if((dir.Attributes&FileAttributes.ReparsePoint)!=0)return false;
      return true;
    }
    static bool SafePart(string x){
      return !String.IsNullOrWhiteSpace(x)&&x.Length<=200&&!x.EndsWith(".")&&!x.EndsWith(" ")&&
        !reserved.IsMatch(x)&&x.IndexOfAny(Path.GetInvalidFileNameChars())<0;
    }
    static string EntryPath(string raw){
      string path=raw.Replace('\\','/');
      if(path.Length>235||path.StartsWith("/")||path.Split('/').Length>10||!path.Split('/').All(SafePart))throw new InvalidDataException();
      return path;
    }
    static string Label(string text){
      string value=Regex.Replace(text??"",@"[\x00-\x1F\\/:*?""<>|]","_").Trim();
      if(value.Length>116)value=value.Substring(0,116);
      if(value.Length>0&&Char.IsHighSurrogate(value[value.Length-1]))value=value.Substring(0,value.Length-1);
      return value.TrimEnd('.',' ');
    }
    sealed class Chart {
      internal int set,mode=-1;
      internal double keys;
      internal string title,artist,diff,file,name;
      internal bool notes;
    }
    static Chart Header(ZipArchiveEntry e){
      if(e.Length>48L*1024*1024)throw new InvalidDataException();
      var chart=new Chart{name=e.FullName};
      string section="",line;
      using(var file=e.Open())
      using(var reader=new StreamReader(file,Encoding.UTF8,true,4096)){
        if(!(reader.ReadLine()??"").Trim().StartsWith("osu file format v",StringComparison.OrdinalIgnoreCase))throw new InvalidDataException();
        int size=0;
        while((line=reader.ReadLine())!=null){
          if((size+=line.Length+1)>48L*1024*1024)throw new InvalidDataException();
          line=line.Trim();
          if(line.Length==0||line.StartsWith("//"))continue;
          if(line.StartsWith("[")){section=line;continue;}
          if(section=="[HitObjects]"&&Char.IsDigit(line[0])&&line.Contains(",")){chart.notes=true;break;}
          if(section!="[Metadata]"&&section!="[General]"&&section!="[Difficulty]")continue;
          int i=line.IndexOf(':');
          if(i<1)continue;
          string name=line.Substring(0,i).Trim(),value=line.Substring(i+1).Trim();
          if(section=="[General]"){
            if(name=="Mode")Int32.TryParse(value,out chart.mode);
            if(name=="AudioFilename")chart.file=EntryPath(value.Trim('"'));
          }else if(section=="[Difficulty]"&&name=="CircleSize")Double.TryParse(value,NumberStyles.Float,CultureInfo.InvariantCulture,out chart.keys);
          else if(section=="[Metadata]"){
            if(name=="BeatmapSetID")Int32.TryParse(value,out chart.set);
            if(name=="Title")chart.title=value;
            if(name=="Artist")chart.artist=value;
            if(name=="Version")chart.diff=value;
          }
        }
      }
      return chart;
    }
    static string Validate(Stream source,int id,int keys,string root,out string title,out string suffix){
      title=null;suffix="";
      if(source.Length<32||source.Length>MaxFile)return "invalid";
      source.Position=0;
      var paths=new HashSet<string>(StringComparer.OrdinalIgnoreCase);
      var charts=new List<Chart>();
      bool practice=id==0;
      long total=0;
      using(var zip=new ZipArchive(source,ZipArchiveMode.Read,true)){
        if(zip.Entries.Count>(practice?32:8000))return "invalid";
        foreach(var e in zip.Entries){
          int flags=e.ExternalAttributes;
          if((flags&0x400)!=0||((flags>>16)&0xf000)==0xa000)return "invalid";
          if(e.Length<0||e.Length>MaxFile||(total+=e.Length)>MaxExpanded)return "invalid";
          if(e.FullName.EndsWith("/")||e.FullName.EndsWith(@"\")){
            if(practice||e.Length!=0)return "invalid";
            EntryPath(e.FullName.Substring(0,e.FullName.Length-1));continue;
          }
          string path=EntryPath(e.FullName),ext=Path.GetExtension(path);
          if(!paths.Add(path)||!types.IsMatch(ext)||practice&&!practiceName.IsMatch(path))return "invalid";
          if(ext.Equals(".osu",StringComparison.OrdinalIgnoreCase)){
            if(path.Contains("/")||charts.Count>=512)return "invalid";
            var chart=Header(e);
            if(practice?chart.set!=-1||chart.mode!=3||chart.keys!=keys||!chart.notes:chart.set>0&&chart.set!=id)return "mismatch";
            charts.Add(chart);
          }else if(practice){
            using(var audio=e.Open()){
              if(audio.ReadByte()!=79||audio.ReadByte()!=103||audio.ReadByte()!=103||audio.ReadByte()!=83)return "invalid";
            }
          }
        }
      }
      var good=charts.Where(c=>c.set==(practice?-1:id)&&c.mode==3&&c.keys==keys&&c.notes).ToList();
      if(good.Count==0)return "mismatch";
      if(good.Any(c=>c.file==null||!paths.Contains(c.file)||!Regex.IsMatch(c.file,@"\.(?:mp3|ogg|wav|opus|flac|m4a|aac)$",RegexOptions.IgnoreCase)))return "audio";
      if(practice&&(paths.Count!=2*charts.Count||charts.Select(c=>c.file).Distinct(StringComparer.OrdinalIgnoreCase).Count()!=charts.Count||charts.Count>16))return "invalid";
      if(!practice){
        string key=id.ToString(CultureInfo.InvariantCulture);
        foreach(string dir in Directory.EnumerateDirectories(root,key+" *",SearchOption.TopDirectoryOnly))
          if(Folder(dir)&&charts.All(c=>File.Exists(Path.Combine(dir,c.name)))&&good.All(c=>File.Exists(Path.Combine(dir,c.file))))return "present";
      }
      var first=good[0];
      string name=Label(first.artist+" - "+first.title);
      if(practice){
        if(!String.IsNullOrEmpty(first.diff))name=name.Substring(0,Math.Min(66,name.Length))+" ["+Label(first.diff)+"]";
        if(good.Count>1)name+=" "+good.Count+"x";
        source.Position=0;
        using(var hash=System.Security.Cryptography.SHA256.Create())
        using(var zip=new ZipArchive(source,ZipArchiveMode.Read,true)){
          foreach(var entry in zip.Entries.OrderBy(x=>x.FullName,StringComparer.OrdinalIgnoreCase)){
            byte[] bytes=Encoding.UTF8.GetBytes(entry.FullName+"|"+entry.Length.ToString(CultureInfo.InvariantCulture)+"|");
            hash.TransformBlock(bytes,0,bytes.Length,bytes,0);
            if(!entry.FullName.EndsWith(".osu",StringComparison.OrdinalIgnoreCase))continue;
            using(var chart=entry.Open()){
              var buffer=new byte[16384];int count;
              while((count=chart.Read(buffer,0,buffer.Length))>0)hash.TransformBlock(buffer,0,count,buffer,0);
            }
          }
          hash.TransformFinalBlock(new byte[0],0,0);
          suffix=" "+BitConverter.ToString(hash.Hash,0,6).Replace("-","").ToLowerInvariant();
        }
      }
      title=(practice?"Pulse ":id.ToString(CultureInfo.InvariantCulture)+" ")+Label(name);
      return "ready";
    }
    string InstallFolder(Stream source,string root,string name,string suffix=""){
      source.Position=0;
      using(var zip=new ZipArchive(source,ZipArchiveMode.Read,true)){
        var files=zip.Entries.Where(e=>!e.FullName.EndsWith("/")&&!e.FullName.EndsWith(@"\")).ToArray();
        int longest=files.Max(e=>e.FullName.Length);
        int room=248-root.Length-longest-10;
        if(room<12+suffix.Length)return "path";
        if(name.Length+suffix.Length>room)name=Label(name.Substring(0,room-suffix.Length));
        name+=suffix;
        if(suffix.Length>0){
          string match=Path.Combine(root,name);
          for(int i=2;Directory.Exists(match)||File.Exists(match);i++){
            if(Folder(match)&&files.All(e=>{
              var prior=new FileInfo(Path.Combine(match,e.FullName));
              return prior.Exists&&(prior.Attributes&FileAttributes.ReparsePoint)==0&&prior.Length==e.Length;
            }))return "present";
            if(i>999)return "io";
            match=Path.Combine(root,name+" ("+i.ToString(CultureInfo.InvariantCulture)+")");
          }
        }
        string stage=Path.Combine(root,".pulse-"+Guid.NewGuid().ToString("N")+".tmp");
        string content=Path.Combine(stage,"content");
        if(content.Length+longest+1>257||Directory.Exists(stage)||File.Exists(stage))return "path";
        var written=new List<string>();
        var dirs=new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        try{
          Directory.CreateDirectory(stage);
          if(!Folder(stage))return "access";
          Directory.CreateDirectory(content);
          if(!Folder(content))return "access";
          byte[] buffer=new byte[65536];
          foreach(var e in files){
            if(closed)return "cancelled";
            string relative=EntryPath(e.FullName);
            string full=Path.GetFullPath(Path.Combine(content,relative));
            if(!full.StartsWith(content+Path.DirectorySeparatorChar,StringComparison.OrdinalIgnoreCase))return "invalid";
            string parent=Path.GetDirectoryName(full);
            if(parent!=content&&!dirs.Contains(parent)){
              if(File.Exists(parent))return "invalid";
              Directory.CreateDirectory(parent);
              if(!Folder(parent))return "access";
              for(var d=parent;d!=content;d=Path.GetDirectoryName(d))dirs.Add(d);
            }
            if(Directory.Exists(full)||File.Exists(full))return "invalid";
            using(var input=e.Open())
            using(var output=new FileStream(full,FileMode.CreateNew,FileAccess.Write,FileShare.None,buffer.Length)){
              written.Add(full);
              long remaining=e.Length;
              while(remaining>0){
                if(closed)return "cancelled";
                int n=input.Read(buffer,0,(int)Math.Min(buffer.Length,remaining));
                if(n==0)return "incomplete";
                output.Write(buffer,0,n);remaining-=n;
              }
              if(input.ReadByte()!=-1)return "invalid";
            }
          }
          if(closed)return "cancelled";
          if(!Folder(root)||!String.Equals(root,library(),StringComparison.OrdinalIgnoreCase))return "songs";
          string target=Path.Combine(root,name);
          for(int n=2;Directory.Exists(target)||File.Exists(target);n++){
            if(n>999)return "io";
            target=Path.Combine(root,name+" ("+n.ToString(CultureInfo.InvariantCulture)+")");
          }
          Directory.Move(content,target);
          written.Clear();dirs.Clear();
          return "installed";
        }finally{
          foreach(var path in written)try{File.Delete(path);}catch{}
          foreach(var dir in dirs.OrderByDescending(d=>d.Length))try{Directory.Delete(dir);}catch{}
          try{Directory.Delete(content);}catch{}
          try{Directory.Delete(stage);}catch{}
        }
      }
    }
    internal string Accept(Stream input,long size,int sid,int keys,string root,byte[] prefixBytes=null,int start=0,int used=0){
      if(closed||size<32||size>MaxFile||sid<0||keys<1||keys>10)return "invalid";
      if(!Folder(root))return "songs";
      if(!String.Equals(root,library(),StringComparison.OrdinalIgnoreCase))return "songs";
      if(Interlocked.CompareExchange(ref busy,1,0)!=0)return "busy";
      string temp=Path.Combine(root,".pulse-"+Guid.NewGuid().ToString("N")+".tmp");
      try{
        string name,suffix;
        if(sid>0&&used==0&&input.CanSeek&&input.Position==0&&input.Length==size){
          string state=Validate(input,sid,keys,root,out name,out suffix);
          return state=="ready"?InstallFolder(input,root,name):state;
        }
        using(var f=new FileStream(temp,FileMode.CreateNew,FileAccess.ReadWrite,FileShare.None,65536,FileOptions.DeleteOnClose)){
            if(used>0){if(used>size)return "invalid";f.Write(prefixBytes,start,used);size-=used;}
          byte[] buffer=new byte[65536];
          while(size>0&&!closed){
            int n=input.Read(buffer,0,(int)Math.Min(size,buffer.Length));
            if(n<=0)return "incomplete";
            f.Write(buffer,0,n);size-=n;
          }
          if(closed)return "cancelled";
          f.Flush();
          string state=Validate(f,sid,keys,root,out name,out suffix);
          if(state!="ready")return state;
          return InstallFolder(f,root,name,suffix);
        }
      }catch(InvalidDataException){return "invalid";}
       catch(PathTooLongException){return "path";}
       catch(UnauthorizedAccessException){return "access";}
       catch(IOException){return "io";}
       catch{ return "invalid"; }
       finally{
          Interlocked.Exchange(ref busy,0);
       }
    }
  }
}