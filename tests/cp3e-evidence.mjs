// Build a local evidence index and verify repository preservation at handoff.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,existsSync,readdirSync} from 'node:fs';
import {execFileSync,spawnSync} from 'node:child_process';
import {resolve,relative} from 'node:path';
import {createHash} from 'node:crypto';
const root=resolve('_playtest/m43/cp3/e'),git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:8*1024*1024}).trim();
assert.equal(git('branch','--show-current'),'milestone-4.3');
assert.equal(git('rev-parse','HEAD'),'b2aae3a72026070f6f1f02c502723f922e3e08d0');
assert.equal(git('diff','--cached','--name-only'),'');
assert.equal(git('diff','--name-only','--','src'),'');
const html=readFileSync('chargefront.html','utf8');
const baselineHTML=execFileSync('git',['show','HEAD:chargefront.html'],{encoding:'utf8',maxBuffer:2*1024*1024}).replaceAll('\r\n','\n');
const allowedLines=['        m4AlarmPlayed: !!campaignRun.worldState.m4AlarmPlayed,\n','    campaignRun.worldState.m4AlarmPlayed = boundary.m4AlarmPlayed === true;\n'];
let protectedHTML=html.replaceAll('\r\n','\n');
for(const line of allowedLines){assert.equal(protectedHTML.split(line).length-1,1);protectedHTML=protectedHTML.replace(line,'');}
assert.equal(protectedHTML,baselineHTML,'Only the two approved M4 latch lines may change production');
assert.equal(git('stash','list'),readFileSync(resolve(root,'baseline-stashes.txt'),'utf8').replace(/^\uFEFF/,'').trim());
const oldPaths=readFileSync(resolve(root,'baseline-status.txt'),'utf8').split(/\r?\n/).filter(s=>s.startsWith('?? ')).map(s=>s.slice(3));
for(const path of oldPaths)assert(existsSync(path),'Missing historical evidence '+path);
const check=spawnSync('git',['diff','--check'],{encoding:'utf8'});assert.equal(check.status,0,check.stdout+check.stderr);
const changed=git('diff','--name-only').split('\n').filter(Boolean);
const newTests=['tests/cp3e-run.mjs','tests/cp3e-extended.mjs','tests/cp3e-economy.mjs','tests/cp3e-evidence.mjs'];
for(const file of [...changed.filter(f=>/\.(m?js)$/.test(f)),...newTests]){
 const r=spawnSync(process.execPath,['--check',file],{encoding:'utf8'});assert.equal(r.status,0,file+' '+r.stderr);
}
const syntax=spawnSync(process.execPath,['--check','--input-type=module'],{input:html.match(/<script type="module">([\s\S]*?)<\/script>/)[1],encoding:'utf8'});assert.equal(syntax.status,0,syntax.stderr);
const attempts=readdirSync(root).filter(f=>f.endsWith('-runs.json')).flatMap(file=>JSON.parse(readFileSync(resolve(root,file),'utf8')).map(row=>({...row,batch:file})));
attempts.sort((a,b)=>a.started.localeCompare(b.started));
const latest=new Map();for(const row of attempts)latest.set(row.job,row);
const rows=[...latest.values()].filter(row=>row.job!=='endless-retry');
const qualifiedArtifacts=[{path:'final-cp3e-extended/edge/extended.json',reason:'Initial in-place diagnostic Continue loop bypasses native Main Menu document reload and stacks world builds. Valid queue/purchase observations, invalid native render/memory protocol; superseded by corrected runs.'},{path:'final-cp3e-extended-firefox.log',reason:'Intentionally terminated after the same protocol error was diagnosed; not an application assertion failure.'}];
const verification={checked:new Date().toISOString(),branch:git('branch','--show-current'),head:git('rev-parse','HEAD'),productionUnchanged:false,productionDelta:{file:'chargefront.html',addedLines:2,scope:'Persist/restore M4 alarm latch only',exactAllowlistPassed:true,allSrcModulesUnchanged:true},indexEmpty:true,stashUnchanged:true,originalUntrackedPathsPresent:oldPaths.length,syntax:true,diffCheck:true,htmlSHA256:createHash('sha256').update(html).digest('hex'),modifiedTracked:changed,newTests,latestSuites:rows,failedAttempts:attempts.filter(r=>r.code!==0),qualifiedArtifacts};
writeFileSync(resolve(root,'verification.json'),JSON.stringify(verification,null,2));
const walk=dir=>readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(resolve(dir,e.name)):[resolve(dir,e.name)]);
const files=walk(root),rel=file=>relative(root,file).replaceAll('\\','/');
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const logs=rows.map(r=>`<tr><td>${escape(r.job)}</td><td>${r.code===0?'PASS':'FAIL'}</td><td>${r.seconds.toFixed(1)} s</td><td><a href="${escape(r.log)}">console receipt</a></td></tr>`).join('');
const receipts=files.filter(f=>f.endsWith('.json')&&!f.endsWith('-runs.json')&&!f.endsWith('verification.json')).map(f=>`<li><a href="${escape(rel(f))}">${escape(rel(f))}</a>${qualifiedArtifacts.some(q=>q.path===rel(f))?' — superseded diagnostic protocol; see report':''}</li>`).join('');
const images=files.filter(f=>f.endsWith('.png'));
const featured=images.filter(f=>/endless-terrain[^\\/]*[\\/]edge[\\/](valley|crater|ridges)\.png$/.test(f));
if(!featured.length)featured.push(...images.filter(f=>f.endsWith('run-comparison.png')));
const imageLinks=images.map(f=>`<li><a href="${escape(rel(f))}">${escape(rel(f))}</a></li>`).join('');
writeFileSync(resolve(root,'INDEX.html'),`<!doctype html><meta charset="utf-8"><title>Charge Front CP3-E evidence</title><style>body{max-width:1100px;margin:30px auto;background:#130d20;color:#ebe4f7;font:16px/1.5 system-ui;padding:20px}a{color:#80e7dc}td,th{text-align:left;padding:8px;border-bottom:1px solid #51405e}img{max-width:100%}table{width:100%}summary{cursor:pointer}code{word-break:break-all}</style><h1>Milestone 4.3 CP3-E</h1><p>Automated verification receipts for manual acceptance. Fixtures and acceleration are described in the <a href="../../../../MILESTONE-4.3-CP3-E.md">checkpoint report</a>. Passing fixtures do not certify an unassisted Campaign, forty-wave survival, speaker output or desktop GPU performance.</p><p><a href="verification.json">Repository/syntax preservation receipt</a> · <a href="README.md">Concise evidence guide</a></p><h2>Representative arenas</h2>${featured.map(f=>`<figure><figcaption>${escape(rel(f))}</figcaption><a href="${escape(rel(f))}"><img src="${escape(rel(f))}" loading="lazy"></a></figure>`).join('')}<h2>Latest suite attempts</h2><table><tr><th>Suite</th><th>Result</th><th>Elapsed</th><th>Evidence</th></tr>${logs}</table><h2>Structured receipts and measurements</h2><ul>${receipts}</ul><details><summary>All ${images.length} screenshots</summary><ul>${imageLinks}</ul></details><h2>Retained failed attempts</h2><p>See <a href="verification.json">failedAttempts</a> and the checkpoint report for environment, fixture and test-driver diagnoses. Historical receipts outside this folder remain untouched.</p>`);
writeFileSync(resolve(root,'suite-status.md'),'| Suite | Latest result | Seconds | Receipt |\n|---|---|---:|---|\n'+rows.map(r=>`| ${r.job} | ${r.code===0?'PASS':'FAIL'} | ${r.seconds.toFixed(1)} | [log](${r.log}) |`).join('\n')+'\n');
console.log(JSON.stringify({latestPassed:rows.filter(r=>r.code===0).length,latestFailed:rows.filter(r=>r.code!==0).map(r=>r.job),failedAttempts:verification.failedAttempts.length,screenshots:images.length,originalUntrackedPreserved:oldPaths.length,productionDelta:verification.productionDelta,syntax:true,diffCheck:true}));
