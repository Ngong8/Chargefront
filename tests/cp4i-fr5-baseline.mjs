// Run the original FR5 assertions against the captured incoming HTML, with no
// change to its fixtures or expected results.
import {registerHooks} from 'node:module';
const hook=registerHooks({load(url,context,next){
 const result=next(url,context);
 if(!url.endsWith('/cp4fr5-defence.mjs'))return result;
 const source=Buffer.from(result.source).toString();
 const target=/:undefined,\r?\n expose:/;
 if(!target.test(source))throw Error('FR5 source selector changed');
 return {...result,source:source.replace(target,":readFileSync('_playtest/m43/cp4/i-20261126/baseline/chargefront.html','utf8'),\n expose:")};
}});
try{await import('./cp4fr5-defence.mjs');}finally{hook.deregister()}
