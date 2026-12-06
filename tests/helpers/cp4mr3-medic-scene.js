/* CP4-M-R3 adaptive squad Medic Pulse. Loaded after cp4mr2-ui-scene.js (stagePulse, pulseState, captureHud, r2Record). */
const R3_ACTORS = () => [player, ...squadMembers];
function r3Open() {
    clearAbilityFx(); __cf.clearTestEnemies(); relayDefense.reset();
    stageOpenRecoveryScene();
    lastSquadMedicDenial.clear();
}
/* health: fraction of current maximum per operator (Commander, ROOK, VEX, KADE). */
function r3Stage(health, { kits = 3, downed, dead, at = {}, cooldown = {}, shields, hp, maxHp } = {}) {
    r3Open();
    stagePulse(health, { kits });
    const actors = R3_ACTORS();
    for (const [i, a] of actors.entries()) {
        if (maxHp?.[i] !== undefined) { a.maxHp = maxHp[i]; a.hp = a.maxHp * health[i]; }
        if (hp?.[i] !== undefined) a.hp = hp[i];
        a.shield = shields?.[i] === undefined ? 0 : shields[i] * a.maxShield;
        a.downed = downed?.includes(i) || false; a.dead = dead?.includes(i) || false;
        a.abilityCd = cooldown[i] || 0;
    }
    return actors;
}
/* `at` places operators at an exact distance from the caster along +y, after the common staging. */
function r3Place(caster, at = {}) {
    const origin = R3_ACTORS()[caster];
    for (const [i, d] of Object.entries(at)) {
        const a = R3_ACTORS()[i];
        if (a === origin) continue;
        if (a === player) { player.pos.set(origin.pos.x, origin.pos.y - d); player.zPos = terrainHeight(player.pos.x, player.pos.y); }
        else placeReviewOperator(a, origin.pos.x + 0 - player.pos.x, origin.pos.y + d - player.pos.y);
    }
}
function r3State() {
    return { ...pulseState(), maxHp: R3_ACTORS().map(a => a.maxHp), maxShield: R3_ACTORS().map(a => a.maxShield) };
}
window.r3Cast = (caster, health, options = {}) => {
    const actors = r3Stage(health, options);
    r3Place(caster, options.at);
    const member = actors[caster];
    const plan = caster ? squadMedicPlan(member) : null;
    const distances = actors.map(a => Math.hypot(a.pos.x - member.pos.x, a.pos.y - member.pos.y));
    const hudBefore = r3HudLines();
    const notes = window.__notes.length, before = r3State();
    const used = caster === 0 ? executeOperatorAbility(player, options.source || 'manual') : executeOperatorAbility(member, options.source || 'manual');
    return { caster, used, before, after: r3State(), distances, hud: hudBefore, notes: window.__notes.slice(notes),
        plan: plan && { id: plan.tier.id, heal: plan.tier.heal, recipients: plan.recipients.map(a => actors.indexOf(a)) } };
};
function r3HudLines() {
    const { rows } = captureHud(() => drawHUD(LJS.mainCanvasSize.x, LJS.mainCanvasSize.y));
    return rows.filter(r => /^\[[FZXY]\] /.test(r.t)).map(r => ({ text: r.t, size: r.size, width: r.right - r.x }));
}
window.r3Hud = (health, options = {}) => { r3Stage(health, options); r3Place(options.caster ?? 2, options.at); return r3HudLines(); };
/* Three squad medics in one tick: after each success the next caster sees the healed team. */
window.r3Sequence = (health, casters) => {
    const actors = r3Stage(health);
    return casters.map(c => {
        const before = r3State(), used = executeOperatorAbility(actors[c], 'manual');
        return { caster: c, used, before, after: r3State() };
    });
};
window.r3Twice = (caster, health) => {
    const actors = r3Stage(health), member = actors[caster];
    const first = executeOperatorAbility(member, 'manual'), after = r3State();
    for (const a of actors) { a.hp = a.maxHp * .1; }
    const wounded = r3State(), second = executeOperatorAbility(member, 'manual');
    return { first, second, after, wounded, end: r3State() };
};
window.r3Auto = (health, { enemy = true, ...options } = {}) => {
    r3Stage(health, options);
    if (enemy) __cf.spawnTestEnemy('brute', 30, 0);
    const notes = window.__notes.length, before = r3State(), sources = () => squadMembers.map(m => m.lastAbilitySource || null);
    for (const m of squadMembers) m.lastAbilitySource = null;
    squadAbilityCoordination.suppressionT = squadAbilityCoordination.decisionT = 0;
    updateSquadAbilityAutonomy(.01);
    const after = r3State(), used = sources();
    __cf.clearTestEnemies(); __cf.suppressAbilityAutonomy(1e6);
    return { before, after, sources: used, notes: window.__notes.slice(notes) };
};
window.r3Upgrade = () => {
    const base = R3_ACTORS().map(a => a.maxHp);
    for (let n = 0; n < 2; n++) ENDLESS_RELAY_UPGRADES.find(u => u.id === 'r_vit').apply();
    return { base, upgraded: R3_ACTORS().map(a => a.maxHp) };
};
window.r3Throttle = () => {
    r3Stage([.2, .9, .9, .9]);
    const start = window.__notes.length;
    for (let i = 0; i < 12; i++) executeOperatorAbility(squadMembers[1], 'manual');
    return window.__notes.slice(start);
};
window.r3Review = (health, options) => { r3Stage(health, options); player.yaw = 0; player.pitch = -.04; };
window.r3Vitals = () => R3_ACTORS().map(a => +(a.hp / a.maxHp).toFixed(3));
window.r3Config = () => ({ tiers: SQUAD_MEDIC_PULSE_TIERS, squadRadius: SQUAD_MEDIC_PULSE_RADIUS, commanderRadius: MEDIC_PULSE_RADIUS,
    heal: MEDIC_PULSE_HEAL, shield: MEDIC_PULSE_SHIELD, cooldown: ChargefrontCombat.abilities.find(a => a.id === 'medic_pulse').cooldown });
