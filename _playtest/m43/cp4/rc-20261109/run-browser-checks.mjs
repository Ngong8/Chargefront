// Run from the repository root with PLAYWRIGHT_PACKAGE and, if needed, PLAYWRIGHT_BROWSERS_PATH configured.
// Serial browsers, isolated harness contexts, fresh evidence, unchanged behavioral assertions.
import {readFileSync,writeFileSync,mkdirSync,existsSync,openSync,closeSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const root=resolve('_playtest/m43/cp4/rc-20261109/browser-final');
if(existsSync(root))throw Error('Refusing to overwrite '+root);
mkdirSync(root,{recursive:true});
const sourceFiles=['chargefront.html','src/squad-navigation.js','src/squad-formation.js','src/render-visibility.js','src/squad-support.js'];
const hashes=()=>Object.fromEntries(sourceFiles.map(p=>[p,createHash('sha256').update(readFileSync(p)).digest('hex')]));
const before=hashes(),pw=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_PACKAGE)).href);
const metadata={playwrightPackage:process.env.PLAYWRIGHT_PACKAGE,firefoxExecutable:pw.firefox.executablePath(),sourceHashes:before,runs:[]};
writeFileSync(resolve(root,'runs.json'),JSON.stringify(metadata,null,1));
for(const [test,args] of [['campaign-economy.mjs',[]],['audio-unlock.mjs',[]]])for(const browser of ['edge','firefox']){
 const name=test.replace('.mjs','')+'-'+browser,out=resolve(root,name),log=openSync(resolve(root,name+'.log'),'wx'),start=Date.now();
 const result=spawnSync(process.execPath,['tests/'+test,browser,...args],{env:{...process.env,CF_ARTIFACT_DIR:out},stdio:['ignore',log,log],windowsHide:true});
 closeSync(log);
 metadata.runs.push({name,exit:result.status,seconds:(Date.now()-start)/1000,error:result.error?.message});
 metadata.afterHashes=hashes();writeFileSync(resolve(root,'runs.json'),JSON.stringify(metadata,null,1));
 console.log(name,'exit='+result.status);
 if(result.status!==0)throw Error('Browser check failed: '+name+'; inspect its fresh log');
}
if(JSON.stringify(before)!==JSON.stringify(hashes()))throw Error('Product source changed during browser tests');
console.log('PASS all four browser checks; product hashes unchanged');
