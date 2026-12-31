using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Net;
using System.Threading;

internal sealed partial class PulseKeys {
  internal sealed partial class SongInstall {
    const int MaxJobs=50000;
    internal sealed class Item {
      internal int sid,keys;
      internal string state,folder,origin;
      internal long received,total;
      internal volatile bool cancelled;
      internal HttpWebRequest request;
    }
    readonly object sync=new object();
    readonly Dictionary<int,Item> tasks=new Dictionary<int,Item>();
    readonly Queue<Item> waiting=new Queue<Item>();
    readonly Func<string> library;
    readonly Func<int,string> query;
    readonly Func<int,bool,Stream> fixture;
    Item active;
    Thread worker;
    bool paused;
    int revision=1;
    volatile bool closed;
    int busy;

    internal SongInstall(Func<string> songs,Func<int,string> mirror=null,Func<int,bool,Stream> localPack=null){
      library=songs;query=mirror;fixture=localPack;
    }
    static bool Pending(Item item){
      switch(item.state){
        case "queued":case "connecting":case "transferring":case "checking":return true;
        default:return false;
      }
    }
    static bool Done(Item item){return item.state=="installed"||item.state=="present";}
    void Change(){revision=revision>=999999999?1:revision+1;}
    internal string Enqueue(string ids,int keys){
      if(closed||keys<1||keys>10||String.IsNullOrEmpty(ids)||ids.Length>MaxJobs*10)return "invalid";
      var list=new List<int>();
      var unique=new HashSet<int>();
      foreach(string part in ids.Split(',')){
        int sid;
        if(part.Length<1||part.Length>9||part[0]=='0'||!int.TryParse(part,NumberStyles.None,CultureInfo.InvariantCulture,out sid)||sid<1||sid>999999999)return "invalid";
        if(unique.Add(sid))list.Add(sid);
      }
      string path=library();
      if(!Folder(path))return "songs";
      lock(sync){
        if(closed)return "cancelled";
        if(tasks.Count+list.Count(n=>!tasks.ContainsKey(n))>MaxJobs)return "busy";
        foreach(int sid in list){
          Item old;
          if(tasks.TryGetValue(sid,out old)&&(Pending(old)||Done(old)&&String.Equals(old.folder,path,StringComparison.OrdinalIgnoreCase)))continue;
          var job=new Item{sid=sid,keys=keys,state="queued",origin="sayo",folder=path};
          tasks[sid]=job;
          waiting.Enqueue(job);
        }
        Change();StartWork();
        return "accepted";
      }
    }
    internal string State(int id){
      lock(sync){Item item;return tasks.TryGetValue(id,out item)?item.state:"expired";}
    }
    internal string Status(int previous=0){
      object[] jobs=null;
      object progress=null;
      int current;bool hold;
      lock(sync){
        current=revision;hold=paused;
        if(previous!=revision){
          var next=waiting.Where(j=>!j.cancelled);
          jobs=next.Concat(tasks.Values.Where(j=>j.state!="queued"))
            .Select(j=>(object)new object[]{j.sid,j.keys,j.state,j.origin}).ToArray();
        }
        if(active!=null)progress=new{active.sid,active.keys,active.state,active.origin,active.received,active.total};
      }
      return Json().Serialize(new{revision=current,paused=hold,jobs=jobs,current=progress});
    }
    internal string Manage(string action,int sid){
      HttpWebRequest abort=null;
      lock(sync){
        if(action=="pause")paused=waiting.Any(j=>!j.cancelled);
        else if(action=="resume"){paused=false;StartWork();}
        else if(action=="stop"||action=="cancel"){
          if(action=="stop"){paused=false;waiting.Clear();}
          foreach(Item job in tasks.Values){
            if((action=="cancel"&&job.sid!=sid)||!Pending(job)||job.state=="checking")continue;
            job.cancelled=true;
            if(job==active)abort=job.request;
            else job.state="cancelled";
          }
          if(!waiting.Any(j=>!j.cancelled))paused=false;
        }else return "invalid";
        Change();
      }
      if(abort!=null)try{abort.Abort();}catch{}
      return "accepted";
    }
    void StartWork(){
      if(closed||paused||worker!=null||waiting.Count==0)return;
      worker=new Thread(Work){Name="Pulse pack queue",IsBackground=true,Priority=ThreadPriority.BelowNormal};
      worker.Start();
    }
    void Work(){
      while(true){
        Item job;
        lock(sync){
          while(waiting.Count>0&&waiting.Peek().cancelled)waiting.Dequeue();
          if(closed||paused||waiting.Count==0){
            if(waiting.Count==0&&paused){paused=false;Change();}
            worker=null;
            return;
          }
          active=job=waiting.Dequeue();job.state="connecting";Change();
        }
        string result;
        try{result=Transfer(job);}
        catch(UnauthorizedAccessException){result="access";}
        catch(PathTooLongException){result="path";}
        catch(IOException){result="io";}
        catch(WebException){result="network";}
        catch{result="invalid";}
        lock(sync){
          job.state=job.cancelled?"cancelled":result;
          if(result=="limited"&&waiting.Any(j=>!j.cancelled))paused=true;
          active=null;
          Change();
        }
      }
    }
    static bool Allowed(Uri uri,bool official){
      if(uri==null||!uri.IsAbsoluteUri||uri.Scheme!=Uri.UriSchemeHttps||!uri.IsDefaultPort||uri.UserInfo.Length!=0)return false;
      string domain=official?"ppy.sh":"sayobot.cn";
      return uri.Host==domain||uri.Host.EndsWith("."+domain,StringComparison.OrdinalIgnoreCase);
    }
    static string Failed(HttpStatusCode code,bool official){
      if((int)code==429)return "limited";
      if(code==HttpStatusCode.NotFound||code==HttpStatusCode.Gone)return "missing";
      if(official&&(code==HttpStatusCode.Unauthorized||code==HttpStatusCode.Forbidden))return "login";
      return "network";
    }
    string Transfer(Item job){
      if(job.cancelled||closed)return "cancelled";
      if(!Folder(job.folder)||!String.Equals(job.folder,library(),StringComparison.OrdinalIgnoreCase))return "songs";
      var result=Fetch(job,false);
      if(job.cancelled||closed)return "cancelled";
      if(result=="invalidSource"||result=="missing"){
        if(result!="missing"){
          var state=OfficialPacks.MirrorState(job.sid,query);
          if(state!="missing")return state=="unknown"?"network":"invalid";
        }
        lock(sync){job.origin="official";job.state="connecting";job.received=0;job.total=0;Change();}
        return Fetch(job,true);
      }
      return result;
    }
    string Fetch(Item job,bool official){
      if(closed||job.cancelled)return "cancelled";
      if(fixture!=null){
        using(var src=fixture(job.sid,official)){
          if(src==null)return official?"login":"missing";
          return CopyToSongs(src,src.CanSeek?src.Length:0,job);
        }
      }
      var id=job.sid.ToString(CultureInfo.InvariantCulture);
      var address=new Uri(official?"https://osu.ppy.sh/beatmapsets/"+id+"/download":"https://dl.sayobot.cn/beatmaps/download/full/"+id);
      if((int)ServicePointManager.SecurityProtocol!=0&&(ServicePointManager.SecurityProtocol&SecurityProtocolType.Tls12)==0)
        ServicePointManager.SecurityProtocol=SecurityProtocolType.Tls12;
      for(int hop=0;hop<6;hop++){
        if(closed||job.cancelled)return "cancelled";
        if(!Allowed(address,official))return "network";
        if(official&&address.AbsolutePath.StartsWith("/users/sign_in",StringComparison.OrdinalIgnoreCase))return "login";
        var req=(HttpWebRequest)WebRequest.Create(address);
        req.Timeout=30000;req.ReadWriteTimeout=60000;
        req.UserAgent="Coach4K-Pulse/2.5";
        req.AllowAutoRedirect=false;
        req.UseDefaultCredentials=false;
        req.AutomaticDecompression=DecompressionMethods.None;
        lock(sync){if(closed||job.cancelled)return "cancelled";job.request=req;}
        try{
          using(var response=(HttpWebResponse)req.GetResponse()){
            var code=(int)response.StatusCode;
            if(code>=300&&code<=399){
              Uri redirect;
              if(!Uri.TryCreate(address,response.Headers["Location"],out redirect)||!Allowed(redirect,official))return "network";
              address=redirect;continue;
            }
            if(code!=200)return Failed(response.StatusCode,official);
            string contentType=response.ContentType??"";
            if(contentType.StartsWith("text/",StringComparison.OrdinalIgnoreCase)||contentType.IndexOf("json",StringComparison.OrdinalIgnoreCase)>=0)
              return official?"login":"invalidSource";
            using(var input=response.GetResponseStream())return CopyToSongs(input,Math.Max(0,response.ContentLength),job);
          }
        }catch(WebException err){
          using(var response=err.Response as HttpWebResponse){
            if(response!=null)return Failed(response.StatusCode,official);
            return err.Status==WebExceptionStatus.Timeout?"expired":"network";
          }
        }finally{lock(sync){job.request=null;}}
      }
      return "network";
    }
    string CopyToSongs(Stream input,long length,Item job){
      if(length>MaxFile)return "tooLarge";
      if(length>0&&length<32)return job.origin=="official"?"login":"invalidSource";
      if(!Folder(job.folder)||!String.Equals(job.folder,library(),StringComparison.OrdinalIgnoreCase))return "songs";
      lock(sync){job.total=length;job.state="transferring";Change();}
      string temp=Path.Combine(job.folder,".pulse-"+Guid.NewGuid().ToString("N")+".tmp");
      using(var file=new FileStream(temp,FileMode.CreateNew,FileAccess.ReadWrite,FileShare.None,65536,FileOptions.DeleteOnClose)){
        var bytes=new byte[65536];
        long size=0;
        while(!closed&&!job.cancelled){
          int n;
          try{n=input.Read(bytes,0,bytes.Length);}catch(IOException){return "incomplete";}
          if(n<=0)break;
          if(size+n>MaxFile)return "tooLarge";
          if(length>0&&size+n>length)return "incomplete";
          for(int i=0;i<n&&size+i<2;i++)if(bytes[i]!=(size+i==0?80:75))return job.origin=="official"?"login":"invalidSource";
          file.Write(bytes,0,n);
          size+=n;
          lock(sync){job.received=size;}
        }
        if(closed||job.cancelled)return "cancelled";
        if(size<32||length>0&&size!=length)return "incomplete";
        file.Flush();file.Position=0;
        lock(sync){
          if(closed||job.cancelled)return "cancelled";
          job.state="checking";Change();
        }
        while(!closed){
          var reply=Accept(file,size,job.sid,job.keys,job.folder);
          if(reply!="busy")return reply;
          Thread.Sleep(100);
        }
      }
      return "cancelled";
    }
    public void Dispose(){
      Thread running;HttpWebRequest request;
      lock(sync){
        closed=true;waiting.Clear();running=worker;
        request=active==null?null:active.request;
      }
      if(request!=null)try{request.Abort();}catch{}
      if(running!=null&&running!=Thread.CurrentThread)running.Join(1500);
    }
  }
}
