// CP3-E-A4 additionally changed the mixer/playback block (profiles, experiment switches, lead,
// fallback factor) and added one diagnostics field; those are removed from both sides too and are
// covered by tests/cp3ea4-state.mjs.
// CP3-E-A3 (audio unlock) intentionally changed four places in chargefront.html:
// the `music` object, the boot-time first-gesture block, one hint element and its CSS.
// The earlier CP3-E-A / A2 tests prove "nothing else changed" by comparing against a snapshot,
// so they remove exactly those four regions from BOTH sides first.  Audio unlock behaviour
// itself is covered by tests/audio-unlock.mjs.
export function stripUnlockRegions(s){
 s=s.replaceAll('\r\n','\n');
 const rm=(re,tag)=>{if(!re.test(s))throw Error('unlock-strip: region not found: '+tag);s=s.replace(re,'<<'+tag+'>>');};
 rm(/const music = \{[\s\S]*?\n\};\n\nconst sfx = \{/,'music-object');
 rm(/\/\* (?:start ambient music on the first user gesture|Audio unlock\.)[\s\S]*?(?=\n    \/\* main menu navigation \*\/)/,'unlock-block');
 s=s.replace(/\n[^\n]*id="sound-hint"[^\n]*/,'').replace(/\n[^\n]*\.cf-sound-hint \{[^\n]*/,'');
 // A4: whole mixer/playback block (profile table .. end of playFileSfx) and the diagnostics field
 {const a4=s.indexOf('/* ── CP3-E-A4'),old=s.indexOf('function ensureSfxBus('),end=s.indexOf('/* every laser bolt'),st=a4>=0?a4:old;
  if(st>=0&&end>st)s=s.slice(0,st)+'<<mixer-block>>\n'+s.slice(end);}   // pre-CP3-E-A snapshots have no bus: nothing to strip
 s=s.replace(/\n[^\n]*experiment: \{ \.\.\.SFX_EXP[^\n]*/,'');
 return s;
}
