import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
const root='_playtest/m43/cp4/h-20261115',ffmpeg='C:/Users/User/AppData/Local/ms-playwright/ffmpeg-1013/ffmpeg-win64.exe',rows=JSON.parse(readFileSync(root+'/gallery-clips.json'));
mkdirSync(root+'/decoded-frames',{recursive:true});
for(const r of rows){r.frames=[];for(const [name,time] of [['early',.6],['middle',r.duration*.5],['late',r.duration-.6]]){
 const out=root+'/decoded-frames/'+r.key+'-'+name+'.png',p=spawnSync(ffmpeg,['-y','-hide_banner','-loglevel','error','-ss',String(Math.max(.1,time)),'-i',r.output,'-frames:v','1',out],{encoding:'utf8',timeout:30000});assert.equal(p.status,0,p.stderr);r.frames.push({name,time,out});
 }console.log('DECODED',r.key);}
writeFileSync(root+'/decoded-frames.json',JSON.stringify(rows,null,2));
