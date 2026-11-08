param([string]$Out,[double]$Seconds=20,[string]$Ready='')
$src = @'
using System;
using System.IO;
using System.Runtime.InteropServices;
using System.Diagnostics;
public static class Loop {
  [ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class MMDeviceEnumeratorCom {}
  [ComImport, Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IMMDeviceEnumerator { int EnumAudioEndpoints(int f,int m,out IntPtr d); int GetDefaultAudioEndpoint(int f,int r,out IMMDevice e); }
  [ComImport, Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IMMDevice { int Activate(ref Guid iid,int ctx,IntPtr p,[MarshalAs(UnmanagedType.IUnknown)] out object o); int OpenPropertyStore(int a,out IntPtr p); int GetId([MarshalAs(UnmanagedType.LPWStr)] out string id); }
  [ComImport, Guid("1CB9AD4C-DBFA-4c32-B178-C2F568A703B2"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IAudioClient { int Initialize(int share,int flags,long dur,long per,IntPtr fmt,IntPtr g); int GetBufferSize(out uint n); int GetStreamLatency(out long l); int GetCurrentPadding(out uint p); int IsFormatSupported(int s,IntPtr f,out IntPtr c); int GetMixFormat(out IntPtr f); int GetDevicePeriod(out long d,out long m); int Start(); int Stop(); int Reset(); int SetEventHandle(IntPtr h); int GetService(ref Guid iid,[MarshalAs(UnmanagedType.IUnknown)] out object o); }
  [ComImport, Guid("C8ADBD64-E71E-48a0-A4DE-185C395CD317"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IAudioCaptureClient { int GetBuffer(out IntPtr d,out uint n,out uint flags,out ulong dp,out ulong qp); int ReleaseBuffer(uint n); int GetNextPacketSize(out uint n); }
  public static string Run(string path,double seconds,string ready) {
    var en=(IMMDeviceEnumerator)new MMDeviceEnumeratorCom(); IMMDevice dev; Marshal.ThrowExceptionForHR(en.GetDefaultAudioEndpoint(0,0,out dev));
    string id; dev.GetId(out id);
    Guid iidAc=new Guid("1CB9AD4C-DBFA-4c32-B178-C2F568A703B2"); object o; Marshal.ThrowExceptionForHR(dev.Activate(ref iidAc,23,IntPtr.Zero,out o)); var ac=(IAudioClient)o;
    IntPtr fmt; ac.GetMixFormat(out fmt); int ch=Marshal.ReadInt16(fmt,2); int rate=Marshal.ReadInt32(fmt,4); int bits=Marshal.ReadInt16(fmt,14); int tag=Marshal.ReadInt16(fmt,0);
    Marshal.ThrowExceptionForHR(ac.Initialize(0,0x00020000,10000000,0,fmt,IntPtr.Zero));
    Guid iidCc=new Guid("C8ADBD64-E71E-48a0-A4DE-185C395CD317"); object o2; Marshal.ThrowExceptionForHR(ac.GetService(ref iidCc,out o2)); var cc=(IAudioCaptureClient)o2;
    int bytesPerFrame=ch*bits/8; var ms=new MemoryStream(); long expectedPos=0; long gapFrames=0; int discont=0, packets=0, silentPk=0; float maxv=0; ulong firstPos=0; bool first=true;
    ac.Start(); if(!string.IsNullOrEmpty(ready)) File.WriteAllText(ready,"ready");
    var sw=Stopwatch.StartNew();
    while(sw.Elapsed.TotalSeconds<seconds){
      uint n; cc.GetNextPacketSize(out n);
      while(n>0){ IntPtr d; uint frames,flags; ulong dp,qp; cc.GetBuffer(out d,out frames,out flags,out dp,out qp); packets++;
        if(first){firstPos=dp;first=false;}
        if((flags&1)!=0)discont++; if((flags&2)!=0)silentPk++;
        long rel=(long)(dp-firstPos); if(rel>expectedPos){ long gap=rel-expectedPos; gapFrames+=gap; var z=new byte[gap*bytesPerFrame]; ms.Write(z,0,z.Length); expectedPos=rel; }
        byte[] buf=new byte[frames*bytesPerFrame]; if((flags&2)==0) {Marshal.Copy(d,buf,0,buf.Length); if(bits==32){for(int q=0;q<buf.Length;q+=4){float v=Math.Abs(BitConverter.ToSingle(buf,q)); if(v>maxv)maxv=v;}}} ms.Write(buf,0,buf.Length); expectedPos+=frames;
        cc.ReleaseBuffer(frames); cc.GetNextPacketSize(out n); }
      System.Threading.Thread.Sleep(2);
    }
    ac.Stop();
    byte[] data=ms.ToArray(); using(var f=new FileStream(path,FileMode.Create)){ var w=new BinaryWriter(f);
      w.Write(System.Text.Encoding.ASCII.GetBytes("RIFF")); w.Write(36+data.Length); w.Write(System.Text.Encoding.ASCII.GetBytes("WAVEfmt ")); w.Write(16); w.Write((short)(bits==32&&tag!=1?3:1)); w.Write((short)ch); w.Write(rate); w.Write(rate*bytesPerFrame); w.Write((short)bytesPerFrame); w.Write((short)bits); w.Write(System.Text.Encoding.ASCII.GetBytes("data")); w.Write(data.Length); w.Write(data); }
    return "{\"device\":\""+id.Replace("\\","\\\\")+"\",\"channels\":"+ch+",\"rate\":"+rate+",\"bits\":"+bits+",\"formatTag\":"+tag+",\"packets\":"+packets+",\"discontinuityFlags\":"+discont+",\"silentPackets\":"+silentPk+",\"maxRaw\":"+maxv+",\"discontinuityFlagsX\":"+discont+",\"gapFrames\":"+gapFrames+",\"frames\":"+(data.Length/bytesPerFrame)+"}";
  }
}
'@
Add-Type -TypeDefinition $src
$r=[Loop]::Run($Out,$Seconds,$Ready)
Set-Content -Path ($Out+'.json') -Value $r
Write-Output $r
