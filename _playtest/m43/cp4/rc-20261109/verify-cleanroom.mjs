// Independent baseline clone + ONLY the explicit proposal. Round-trip through Git's index,
// then run the integrated Node suite in both CRLF and LF checkouts. Never touches the user's index/stash.
import {readFileSync,writeFileSync,mkdtempSync,mkdirSync,copyFileSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve,join,dirname} from 'node:path';
import {spawnSync} from 'node:child_process';
const root=process.cwd(),R='_playtest/m43/cp4/rc-20261109/',preflight=process.argv.includes('--preflight');
const label=preflight?'preflight':(process.argv.find(a=>a.startsWith('--label='))?.slice(8)||'cleanroom');
if(!/^[a-z0-9-]+$/.test(label))throw Error('Invalid receipt label');
const list=preflight?[...readFileSync(R+'reviewed-base.pathspec.txt','utf8').trim().split('\n'),'tests/campaign-economy.mjs','tests/audio-unlock.mjs']:readFileSync(R+'final-commit.pathspec.txt','utf8').trim().split('\n');
const dir=mkdtempSync(join(tmpdir(),'chargefront-rc-'));
writeFileSync(resolve(R+'current-cleanroom-local-path.txt'),dir+'\n');
const run=(args,cwd=dir,input)=>{const r=spawnSync('git',args,{cwd,input,encoding:'utf8',maxBuffer:1<<27,windowsHide:true});if(r.status!==0)throw Error(args.join(' ')+'\n'+r.stdout+r.stderr);return r.stdout;};
run(['clone','--no-checkout','--shared','--quiet',root,dir],root);
run(['-c','core.autocrlf=true','checkout','a8ec528e45f813223972b2f1836e6564424c96f1','--','.']);
if(run(['rev-parse','HEAD']).trim()!=='a8ec528e45f813223972b2f1836e6564424c96f1')throw Error('Clean-room HEAD mismatch');
for(const path of list){mkdirSync(dirname(join(dir,path)),{recursive:true});copyFileSync(resolve(path),join(dir,path));}
const pathspec=join(dir,'rc-proposal.pathspec');writeFileSync(pathspec,list.join('\n')+'\n');
run(['-c','core.autocrlf=true','add','--pathspec-from-file='+pathspec]);
const receipt={baseline:run(['rev-parse','HEAD']).trim(),proposedFiles:list.length,roundTrippedThroughGitIndex:true,modes:[]};
for(const autocrlf of ['true','false']){
 // A forced checkout-index may retain an existing stat-clean file. Export to a NEW prefix,
 // then copy the actual Git-produced text bytes back, proving each requested checkout mode.
 const exported=mkdtempSync(join(tmpdir(),'chargefront-text-'));
 const textPaths=run(['ls-files']).trim().split('\n').filter(p=>/\.(?:html|js|mjs|json|txt|md|tsv|sh)$/.test(p));
 run(['-c','core.autocrlf='+autocrlf,'-c','core.eol='+(autocrlf==='true'?'crlf':'lf'),'checkout-index','--force','--prefix='+exported.replaceAll('\\','/')+'/','--stdin'],dir,textPaths.join('\n')+'\n');
 for(const path of textPaths)copyFileSync(join(exported,path),join(dir,path));
 const html=readFileSync(join(dir,'chargefront.html'),'utf8');
 const endings={crlf:html.split('\r\n').length-1,lf:html.split('\n').length-1};
 if(autocrlf==='false'&&endings.crlf!==0)throw Error('LF checkout was not materialized');
 if(autocrlf==='true'&&endings.crlf!==endings.lf)throw Error('CRLF checkout was not materialized');
 const id=preflight?'m43-integrated-preservation.mjs':'m43-suite.mjs';
 const args=['tests/'+id,...(preflight?[]:['--out='+join(dir,'results-'+autocrlf)])];
 const r=spawnSync(process.execPath,args,{cwd:dir,encoding:'utf8',maxBuffer:1<<27,windowsHide:true});
 writeFileSync(resolve(R+label+'-'+autocrlf+'.txt'),r.stdout+r.stderr);
 receipt.modes.push({coreAutocrlf:autocrlf,htmlLineEndings:endings,exit:r.status,summary:(r.stdout+r.stderr).trim().split('\n').at(-1)});
 console.log('clean-room autocrlf='+autocrlf,'exit='+r.status);
}
writeFileSync(resolve(R+label+'.json'),JSON.stringify(receipt,null,1)+'\n');
writeFileSync(resolve(R+label+'-local-path.txt'),dir+'\n');
if(receipt.modes.some(r=>r.exit!==0))process.exitCode=1;
