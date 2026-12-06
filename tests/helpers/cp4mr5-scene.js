/* CP4-M-R5 test helpers, evaluated inside the game module (test-only, product source untouched). */
window.r5Paused = () => !!LJS.paused;
window.r5Wait = seconds => new Promise(resolve => { const end = LJS.time + seconds; const poll = () => LJS.time >= end ? resolve(LJS.time) : setTimeout(poll, 25); poll(); });
window.r5Texts = () => ({
    ladder: Object.fromEntries(ENDLESS_DNA_LADDER.map(g => [g.id, g.desc])),
    core: dnaLadderGene(ENDLESS_DNA_LADDER.length * 3 + 1).desc,
    relay: Object.fromEntries(ENDLESS_RELAY_UPGRADES.map(u => [u.id, u.desc])),
});
/* Apply one gene or relay card and report each operator's growth next to its base, plus the damage multipliers. */
window.r5Apply = id => {
    const gene = id === 'core' ? dnaLadderGene(ENDLESS_DNA_LADDER.length * 3 + 1) : ENDLESS_DNA_LADDER.find(g => g.id === id) || ENDLESS_RELAY_UPGRADES.find(u => u.id === id);
    const actors = [player, ...squadMembers];
    const base = a => a === player ? { hp: 100, shield: 100 } : { hp: a.def.hp, shield: Math.round(a.def.hp * 0.8) };
    const mult = () => ({ player: Object.values(playerCombat.weapons)[0].dmgMult, squad: squadMembers[0].dmgMult || 1, speed: player.speed });
    const before = actors.map(a => ({ hp: a.maxHp, shield: a.maxShield, cur: a.hp })), m0 = mult();
    gene.apply();
    const m1 = mult();
    return { rows: actors.map((a, i) => ({ who: a === player ? 'COMMANDER' : a.def.name, base: base(a), dHp: a.maxHp - before[i].hp, dShield: a.maxShield - before[i].shield, curGain: a.hp - before[i].cur })), dmgPlayer: +(m1.player - m0.player).toFixed(4), dmgSquad: +(m1.squad - m0.squad).toFixed(4), dSpeed: +(m1.speed - m0.speed).toFixed(3), baseSpeed: 5.2 };
};
/* NANO REGEN scene: nobody in combat, everyone below full at the stated health, then every operator takes one hit. */
window.r5NanoStage = (stacks, fraction) => {
    __cf.setNoSpawn(true); __cf.clearTestEnemies(); __cf.setInvulnerable(false);
    endlessRun.fullRegen = stacks; endlessRun.dnaRegen = 0;
    for (const a of [player, ...squadMembers]) { a.shield = 0; a.hp = a.maxHp * fraction; a.dnaDelayT = 0; a.hpDelayT = 0; }
};
window.r5Hit = () => { playerTakeDamage(1, false); for (const m of squadMembers) m.takeDamage(1); return r5Hp(); };
window.r5Hp = () => ({ t: LJS.time, hp: [player, ...squadMembers].map(a => +a.hp.toFixed(3)), max: [player, ...squadMembers].map(a => a.maxHp) });
