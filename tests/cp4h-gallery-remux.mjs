// MediaRecorder WebM streams omit finite duration metadata. A lossless remux
// writes duration/index data so both browsers can seek and show normal controls.
import assert from 'node:assert/strict';
import {readdirSync,copyFileSync,existsSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
const dir='_playtest/m43/cp4/h-20261115/clips',ffmpeg='C:/Users/User/AppData/Local/ms-playwright/ffmpeg-1013/ffmpeg-win64.exe';
for(const file of readdirSync(dir).filter(n=>n.endsWith('.webm')&&!n.endsWith('.raw.webm'))){
 const out=dir+'/'+file,raw=out.replace(/\.webm$/,'.raw.webm');copyFileSync(out,raw);
 const r=spawnSync(ffmpeg,['-y','-hide_banner','-loglevel','error','-i',raw,'-c:v','copy','-an',out],{encoding:'utf8',timeout:30000});assert.equal(r.status,0,r.stderr);console.log('REMUXED',file);
}
