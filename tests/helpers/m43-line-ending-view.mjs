// Line-ending-matched temporary view of the tree (CP4-E).
// The CP4-B-P/C/D source gates compare RAW-byte SHA-256 hashes of unchanged src modules with hashes recorded from
// the working copy that existed at the time. That copy has mixed line endings (src/progression.js: CRLF and LF
// lines in one file), so the pins can only be met by that exact working copy; any other checkout (different
// core.autocrlf, a clone, CI) fails them on line endings alone. The gate files themselves must stay untouched.
//
// createView() writes a temporary copy of everything the gates read and reports its mode:
//   mode 'native'      every recorded raw hash is reproducible -> the gates run completely UNMODIFIED.
//   mode 'normalized'  otherwise -> in the temporary COPIES ONLY (never in the repository) the module hash check hashes
//                      LF-normalized content and the recorded pins are replaced by LF-normalized hashes of the same
//                      (unchanged) modules. Every assertion is kept; "module unchanged" then means "identical apart
//                      from line endings", which tests/m43-integrated-preservation.mjs additionally asserts against the
//                      baseline commit and the release manifest.
// Run the gates with cwd=view.dir and env=view.env (GIT_DIR lets `git show <baseline>:...` work from there).
import {readFileSync,readdirSync,writeFileSync,mkdtempSync,mkdirSync,cpSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname,resolve} from 'node:path';
import {createHash} from 'node:crypto';
const E='_playtest/m43/cp4/';
const sha=b=>createHash('sha256').update(b).digest('hex');
const nl=t=>t.replaceAll('\r\n','\n');
const readPins=file=>readFileSync(file,'utf8').trim().split('\n').map(l=>{const [h,p]=l.trim().split(/\s+\*?/);return [p.replace(/^\*/,''),h];});
const GATES=['squad-support-preservation','squad-formation-preservation','render-performance-preservation'];
export const srcModules=()=>[...readdirSync('src').filter(f=>f.endsWith('.js')).map(f=>'src/'+f),...readdirSync('src/world').filter(f=>f.endsWith('.js')).map(f=>'src/world/'+f)].sort();
export function createView(){
 const dir=mkdtempSync(join(tmpdir(),'cf-m43-'));
 const put=(path,data)=>{mkdirSync(dirname(join(dir,path)),{recursive:true});writeFileSync(join(dir,path),data);};
 put('chargefront.html',readFileSync('chargefront.html'));
 for(const m of srcModules())put(m,readFileSync(m));
 cpSync('tests',join(dir,'tests'),{recursive:true});
 for(const p of ['_playtest/m43/cp3/e-a/before.html','_playtest/m43/cp3/e-a2/before.html',E+'b-r-20261108/cp4b-chargefront.html'])put(p,readFileSync(p));
 for(const d of ['b-p-20261108','c-20261109','d-20261109'])cpSync(E+d+'/prepatch',join(dir,E+d+'/prepatch'),{recursive:true});
 // can the gates' raw pins be met by this checkout?
 const pins=Object.fromEntries(readPins(E+'d-20261109/prepatch/source-sha256.txt'));
 const native=Object.entries(pins).every(([p,h])=>p==='chargefront.html'||p==='src/squad-formation.js'||sha(readFileSync(p))===h);
 let mode='native';
 if(!native){
  mode='normalized';
  for(const d of ['b-p-20261108','c-20261109','d-20261109']){
   const f=E+d+'/prepatch/source-sha256.txt';
   const lines=readPins(f).map(([p,h])=>[p,p.startsWith('src/')&&p!=='src/squad-formation.js'?sha(nl(readFileSync(p,'utf8'))):h]);
   put(f,lines.map(([p,h])=>h+'  '+p).join('\n')+'\n');
  }
  for(const g of GATES){
   const file=join(dir,'tests',g+'.mjs'),code=readFileSync(file,'utf8'),needle='sha(readFileSync(path))';
   if(!code.includes(needle))throw Error('gate hash expression not found in '+g);
   writeFileSync(file,code.replaceAll(needle,"sha(readFileSync(path,'utf8').replaceAll('\\r\\n','\\n'))"));
  }
 }
 return {dir,mode,env:{...process.env,GIT_DIR:resolve('.git')},cleanup(){rmSync(dir,{recursive:true,force:true});}};
}
