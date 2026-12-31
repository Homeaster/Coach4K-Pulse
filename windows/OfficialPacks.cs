using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Net;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using Map=System.Collections.Generic.Dictionary<string,object>;

internal sealed partial class PulseKeys {
  // Only sanitized catalogue data crosses the loopback connection.
  internal sealed class OfficialPacks {
    const string Base="https://osu.ppy.sh";
    const string Route=@"\AGET /packs/(index|top|pack/LR?[1-9][0-9]{0,5}|set/[1-9][0-9]{0,8}) HTTP/1\.1\z";
    readonly Dictionary<string,Tuple<DateTime,string>> cache=new Dictionary<string,Tuple<DateTime,string>>();
    readonly HashSet<int> allowed=new HashSet<int>();
    readonly object gate=new object();
    readonly Func<string,bool,string> fetch;
    readonly bool api;
    DateTime next=DateTime.MinValue;
    internal static string MatchRoute(string request){
      return Regex.Match(request,Route,RegexOptions.CultureInvariant).Groups[1].Value;
    }
    internal OfficialPacks(bool publicOnly=false){
      string token=publicOnly?"":Environment.GetEnvironmentVariable("COACH_PULSE_OSU_PUBLIC_TOKEN")??"";
      api=Regex.IsMatch(token,@"\A[A-Za-z0-9_.\-]{16,8192}\z");
      fetch=(path,auth)=>Read(path,auth?token:null);
    }
    internal OfficialPacks(Func<string,bool,string> fixture,bool authenticated){
      fetch=fixture;api=authenticated;
    }
    static HttpWebRequest CatalogRequest(string url,int timeout,int readTimeout){
      if((int)ServicePointManager.SecurityProtocol!=0&&(ServicePointManager.SecurityProtocol&SecurityProtocolType.Tls12)==0)
        ServicePointManager.SecurityProtocol=SecurityProtocolType.Tls12;
      var req=(HttpWebRequest)WebRequest.Create(url);
      req.AllowAutoRedirect=false;req.UseDefaultCredentials=false;req.CookieContainer=null;
      req.Timeout=timeout;req.ReadWriteTimeout=readTimeout;
      req.UserAgent="Coach4K-Pulse (+https://github.com/Homeaster/Coach4K-Pulse)";
      req.AutomaticDecompression=DecompressionMethods.GZip|DecompressionMethods.Deflate;
      return req;
    }
    static string Read(string path,string token){
      var req=CatalogRequest(Base+path,10000,8000);
      req.Accept=token==null?"text/html":"application/json";
      if(token!=null)req.Headers[HttpRequestHeader.Authorization]="Bearer "+token;
      using(var res=(HttpWebResponse)req.GetResponse()){
        if(res.StatusCode!=HttpStatusCode.OK||!res.ContentType.StartsWith(req.Accept,StringComparison.OrdinalIgnoreCase))
          throw new InvalidDataException();
        using(var reader=new StreamReader(res.GetResponseStream(),Encoding.UTF8)){
          var result=new StringBuilder();var buffer=new char[8192];int count;
          while((count=reader.Read(buffer,0,buffer.Length))>0){
            if(result.Length+count>4194304)throw new InvalidDataException();
            result.Append(buffer,0,count);
          }
          return result.ToString();
        }
      }
    }
    internal static string MirrorState(int id,Func<int,string> query=null){
      if(id<1||id>999999999)return "unknown";
      try{
        string body;
        if(query!=null)body=query(id);
        else{
          var req=CatalogRequest("https://api.sayobot.cn/v2/beatmapinfo?0="+id.ToString(CultureInfo.InvariantCulture),2600,2400);
          req.Accept="application/json";
          using(var response=(HttpWebResponse)req.GetResponse()){
            if(response.StatusCode!=HttpStatusCode.OK||response.ContentLength>4194304)return "unknown";
            using(var reader=new StreamReader(response.GetResponseStream(),Encoding.UTF8)){
              var data=new StringBuilder();var buf=new char[4096];int n;
              while((n=reader.Read(buf,0,buf.Length))>0){
                if(data.Length+n>4194304)return "unknown";
                data.Append(buf,0,n);
              }
              body=data.ToString();
            }
          }
        }
        var item=Json().Deserialize<Map>(body);
        object detail=null;item.TryGetValue("data",out detail);
        if(Text(item,"status")=="-1"&&detail==null)return "missing";
        if(Text(item,"status")=="0"&&detail is Map&&Int((Map)detail,"sid")==id)return "found";
      }catch{}
      return "unknown";
    }
    static int Int(Map m,string key){
      int n;return Int32.TryParse(Text(m,key),NumberStyles.None,CultureInfo.InvariantCulture,out n)?n:0;
    }
    static string Limit(string x,int n){return x.Length>n?x.Substring(0,n):x;}
    static IEnumerable<Map> Rows(Map m,string key){
      object items;
      if(m==null||!m.TryGetValue(key,out items)||!(items is System.Collections.IEnumerable)||items is string)return Enumerable.Empty<Map>();
      return ((System.Collections.IEnumerable)items).OfType<Map>();
    }
    static Map Set(Map m){
      int id=Int(m,"id");
      if(id<1||id>999999999||Text(m,"deleted_at")!=""||Text(m,"nsfw")=="True"||Text(Obj(m,"availability"),"download_disabled")=="True")return null;
      var maps=Rows(m,"beatmaps").Where(b=>(Text(b,"mode")=="mania"||Int(b,"mode_int")==3)
        && Text(b,"convert")!="True" && Text(b,"lazer_only")!="True" && Text(b,"deleted_at")==""
        && (Text(b,"beatmapset_id")==""||Int(b,"beatmapset_id")==id)
        && (!b.ContainsKey("count_circles")||Int(b,"count_circles")+Int(b,"count_sliders")>25))
        .Where(b=>Int(b,"cs")>=1&&Int(b,"cs")<=10).ToArray();
      if(!maps.Any())return null;
      return new Map{{"sid",id},{"title",Limit(Text(m,"title"),240)},{"artist",Limit(Text(m,"artist"),160)},
        {"status",Limit(Text(m,"status"),16)},{"count",Int(m,"play_count")},{"creator",Limit(Text(m,"creator"),48)},
        {"keys",maps.Select(b=>Int(b,"cs")).Distinct().OrderBy(k=>k).ToArray()},
        {"maps",maps.Where(b=>Int(b,"id")>0).Select(b=>new {id=Int(b,"id"),cs=Int(b,"cs"),version=Limit(Text(b,"version"),96),
          total_length=Int(b,"total_length"),count_circles=Int(b,"count_circles"),count_sliders=Int(b,"count_sliders"),
          difficulty_rating=Text(b,"difficulty_rating"),playcount=Int(b,"playcount")}).ToArray()}};
    }
    object Index(){
      var list=new List<object>();
      if(api){
        var obj=Json().Deserialize<Map>(fetch("/api/v2/beatmaps/packs?type=loved",true));
        foreach(var p in Rows(obj,"beatmap_packs")){
          string tag=Text(p,"tag");
          if(Int(p,"ruleset_id")==3&&Regex.IsMatch(tag,@"\ALR?[1-9][0-9]{0,5}\z"))
            list.Add(new {tag=tag,name=Limit(Text(p,"name"),140)});
        }
      }else{
        string page=fetch("/beatmaps/packs?type=loved",false);
        foreach(Match m in Regex.Matches(page,@"data-pack-tag=""(LR?[1-9][0-9]{0,5})""[^>]{0,200}>[\s\S]{0,900}?beatmap-pack-item-header__name""[^>]*>\s*([^<]{1,170})<")){
          string name=WebUtility.HtmlDecode(m.Groups[2].Value).Trim();
          if(name.Contains("(osu!mania)"))list.Add(new {tag=m.Groups[1].Value,name=name});
        }
      }
      if(!list.Any())throw new InvalidDataException();
      return new {packs=list.Take(32),api=api};
    }
    object Pack(string tag){
      var ids=new List<int>();
      if(api){
        var pack=Json().Deserialize<Map>(fetch("/api/v2/beatmaps/packs/"+tag,true));
        if(Text(pack,"tag")!=tag||Int(pack,"ruleset_id")!=3)throw new InvalidDataException();
        ids.AddRange(Rows(pack,"beatmapsets").Select(a=>Int(a,"id")));
      }else{
        var page=fetch("/beatmaps/packs/"+tag,false);
        if(!page.Contains("/beatmaps/packs/"+tag+"\"")||!Regex.IsMatch(page,@"beatmap-pack-item-header__name""[^>]*>[^<]{0,170}\(osu!mania\)"))throw new InvalidDataException();
        foreach(Match m in Regex.Matches(page,@"href=""https://osu\.ppy\.sh/beatmapsets/([1-9][0-9]{0,8})""\s+class=""beatmap-pack-items__link"""))
          ids.Add(Int32.Parse(m.Groups[1].Value,CultureInfo.InvariantCulture));
      }
      int[] members=ids.Where(id=>id>0&&id<=999999999).Distinct().Take(80).ToArray();
      if(!members.Any())throw new InvalidDataException();
      allowed.UnionWith(members);
      return new {tag=tag,ids=members,api=api};
    }
    object Detail(int id){
      if(!allowed.Contains(id))throw new InvalidDataException();
      string data=fetch((api?"/api/v2":"")+"/beatmapsets/"+id.ToString(CultureInfo.InvariantCulture),api);
      if(!api){
        var tag=Regex.Match(data,@"<script\s+id=""json-beatmapset""[^>]*>");
        int end=tag.Success?data.IndexOf("</script>",tag.Index+tag.Length,StringComparison.Ordinal):-1;
        if(end<0)throw new InvalidDataException();
        data=data.Substring(tag.Index+tag.Length,end-tag.Index-tag.Length);
      }
      var obj=Json().Deserialize<Map>(data);
      if(Int(obj,"id")!=id||!Rows(obj,"beatmaps").Any())throw new InvalidDataException();
      return new {set=Set(obj)};
    }
    object Popular(){
      var obj=Json().Deserialize<Map>(fetch("/api/v2/beatmapsets/search?m=3&s=loved&sort=plays_desc",true));
      var list=Rows(obj,"beatmapsets").Where(s=>Text(s,"status")=="loved").Select(Set)
        .Where(s=>s!=null).OrderByDescending(s=>Int(s,"count")).Take(50).ToArray();
      if(!list.Any()||Text(Obj(obj,"search"),"sort")!="plays_desc")throw new InvalidDataException();
      return new {sets=list,api=true};
    }
    internal string Load(string key){
      if(MatchRoute("GET /packs/"+key+" HTTP/1.1")!=key||String.IsNullOrEmpty(key))return "{\"error\":\"unknown\"}";
      if(!Monitor.TryEnter(gate))return "{\"error\":\"busy\"}";
      try{
        if(key=="top"&&!api)return "{\"error\":\"auth\"}";
        Tuple<DateTime,string> item;
        if(cache.TryGetValue(key,out item)&&item.Item1>DateTime.UtcNow)return item.Item2;
        int delay=(int)Math.Max(0,Math.Min(1100,(next-DateTime.UtcNow).TotalMilliseconds));
        if(delay>0)Thread.Sleep(delay);
        next=DateTime.UtcNow.AddMilliseconds(1050);
        object data=key=="index"?Index():key=="top"?Popular():key.StartsWith("pack/")?Pack(key.Substring(5)):Detail(Int32.Parse(key.Substring(4),CultureInfo.InvariantCulture));
        string json=Json().Serialize(data);
        if(cache.Count>=200)cache.Clear();
        cache[key]=Tuple.Create(DateTime.UtcNow.AddMinutes(15),json);
        return json;
      }catch(WebException ex){
        using(var res=ex.Response as HttpWebResponse){
          if(res!=null&&(int)res.StatusCode==429)return "{\"error\":\"limited\"}";
          if(api&&res!=null&&((int)res.StatusCode==401||(int)res.StatusCode==403))return "{\"error\":\"auth\"}";
        }
        return "{\"error\":\"connection\"}";
      }catch{return "{\"error\":\"metadata\"}";}
      finally{Monitor.Exit(gate);}
    }
  }
}
