// Test-only real audio capture: taps everything the page connects to an AudioContext destination into MediaRecorders (one per context),
// decodes the result and returns PCM (so actual rendered audio, not just event receipts, can be measured and saved as WAV).
export const initScript=`(()=>{const rec=[];window.__rec=rec;const orig=AudioNode.prototype.connect;
 AudioNode.prototype.connect=function(dest,...a){const r=orig.call(this,dest,...a);try{if(dest&&dest===dest.context?.destination&&!dest.context.__tap){const c=dest.context;const md=c.createMediaStreamDestination();c.__tap=md;const mr=new MediaRecorder(md.stream);const e={c,md,mr,chunks:[]};mr.ondataavailable=ev=>e.chunks.push(ev.data);rec.push(e);}
  if(dest&&dest===dest.context?.destination&&dest.context.__tap)orig.call(this,dest.context.__tap);}catch(x){}return r;};})();`;
export const startCapture=page=>page.evaluate(()=>{for(const e of window.__rec){e.chunks=[];if(e.mr.state!=='recording')e.mr.start(250);}return window.__rec.length;});
export const stopCapture=page=>page.evaluate(async()=>{
 const out=[];
 for(const e of window.__rec){if(e.mr.state==='recording'){await new Promise(r=>{e.mr.onstop=r;e.mr.stop();});}
  if(!e.chunks.length)continue;const buf=await new Blob(e.chunks).arrayBuffer();let dec;try{dec=await new OfflineAudioContext(1,1,44100).decodeAudioData(buf);}catch(x){continue;}
  out.push({rate:dec.sampleRate,data:Array.from(dec.getChannelData(0))});}
 // mix contexts (same wall-clock start) into one track
 const rate=out[0]?.rate||44100;let len=0;for(const o of out)len=Math.max(len,o.data.length);const mix=new Float32Array(len);for(const o of out)for(let i=0;i<o.data.length;i++)mix[i]+=o.data[i];
 const step=Math.floor(rate*.2),rms=[];for(let i=0;i+step<=len;i+=step){let s=0;for(let j=i;j<i+step;j++)s+=mix[j]*mix[j];rms.push(+Math.sqrt(s/step).toFixed(5));}
 // 16-bit mono WAV at 22.05 kHz (base64)
 const down=Math.max(1,Math.round(rate/22050)),n=Math.floor(len/down),w=new DataView(new ArrayBuffer(44+n*2));const W=(o,t)=>{for(let i=0;i<t.length;i++)w.setUint8(o+i,t.charCodeAt(i));};
 W(0,'RIFF');w.setUint32(4,36+n*2,true);W(8,'WAVEfmt ');w.setUint32(16,16,true);w.setUint16(20,1,true);w.setUint16(22,1,true);w.setUint32(24,Math.round(rate/down),true);w.setUint32(28,Math.round(rate/down)*2,true);w.setUint16(32,2,true);w.setUint16(34,16,true);W(36,'data');w.setUint32(40,n*2,true);
 for(let i=0;i<n;i++)w.setInt16(44+i*2,Math.max(-1,Math.min(1,mix[i*down]))*32767,true);
 let bin='';const bytes=new Uint8Array(w.buffer);for(let i=0;i<bytes.length;i+=8192)bin+=String.fromCharCode(...bytes.subarray(i,i+8192));
 return {contexts:out.length,seconds:len/rate,rms,peak:(()=>{let m=0;for(let i=0;i<mix.length;i++){const a=Math.abs(mix[i]);if(a>m)m=a;}return m;})(),wav:btoa(bin)};});
