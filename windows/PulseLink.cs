using System;
using System.IO;
using Microsoft.Win32;
internal static class PulseLink {
  const string Protocol="coach4kpulse";
  const string Label="URL:Coach4K Pulse Keys";
  const string Key=@"Software\Classes\"+Protocol;
  public static string Target(string exe) {
    string file=Path.GetFullPath(exe);
    var plugin=Directory.GetParent(file);
    if(!File.Exists(file)||!String.Equals(Path.GetFileName(file),"PulseKeys.exe",StringComparison.OrdinalIgnoreCase)||
      plugin==null||plugin.Parent==null||plugin.Parent.Parent==null||
      !String.Equals(plugin.Name,"Coach4K-Pulse",StringComparison.OrdinalIgnoreCase)||
      !String.Equals(plugin.Parent.Name,"static",StringComparison.OrdinalIgnoreCase)||
      !File.Exists(Path.Combine(plugin.Parent.Parent.FullName,"tosu.exe"))||
      (File.GetAttributes(file)&FileAttributes.ReparsePoint)!=0||
      (plugin.Attributes&FileAttributes.ReparsePoint)!=0||
      file.StartsWith(@"\\",StringComparison.Ordinal)||file.IndexOfAny(new[]{'"','%','\r','\n'})>=0)
      throw new IOException("请使用 tosu 的 static 目录中安装的 PulseKeys。");
    return "\""+file+"\" --activate";
  }
  internal static bool Installed(string exe){
    try{
      string command=Target(exe);
      using(var key=Registry.CurrentUser.OpenSubKey(Key+@"\shell\open\command"))
        return key!=null&&String.Equals(key.GetValue("") as string,command,StringComparison.OrdinalIgnoreCase);
    }catch{return false;}
  }
  internal static void Register(string exe){
    var command=Target(exe);
    using(var old=Registry.ClassesRoot.OpenSubKey(Protocol)){
      if(old!=null&&((old.GetValue("") as string)!=Label||(old.GetValue("CoachOwner") as string)!="PulseKeys"))
        throw new IOException("该网址协议已被占用，请手动启动 PulseKeys。");
    }
    if(Installed(exe))return;
    using(var top=Registry.CurrentUser.CreateSubKey(Key)){
      top.SetValue("",Label);
      top.SetValue("CoachOwner","PulseKeys");
      top.SetValue("URL Protocol","");
      using(var shell=top.CreateSubKey(@"shell\open\command"))shell.SetValue("",command);
    }
  }
}
