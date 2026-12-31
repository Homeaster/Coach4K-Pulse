using System;
using System.Diagnostics;
using System.IO;
using System.Windows.Forms;

// Compatibility entry for shortcuts created by 2.4. The bridge owns the session.
internal static class LegacyKeys {
  [STAThread] static void Main(string[] args){
    string command="";
    if(args.Length==1&&args[0]=="--activate")command="--activate";
    else if(args.Length==2&&args[0]=="--session"){
      Guid id;
      if(!Guid.TryParseExact(args[1],"N",out id))return;
      command="--session "+id.ToString("N");
    }else if(args.Length!=0)return;
    try{
      string dir=AppDomain.CurrentDomain.BaseDirectory,exe=Path.Combine(dir,"PulseBridge.exe");
      if(!File.Exists(exe)||(File.GetAttributes(exe)&FileAttributes.ReparsePoint)!=0)throw new FileNotFoundException();
      using(Process.Start(new ProcessStartInfo(exe,command){UseShellExecute=false,WorkingDirectory=dir,CreateNoWindow=true,WindowStyle=ProcessWindowStyle.Hidden})){}
    }catch{MessageBox.Show("请从插件目录打开 PulseBridge.exe。","Coach Pulse",MessageBoxButtons.OK,MessageBoxIcon.Information);}
  }
}