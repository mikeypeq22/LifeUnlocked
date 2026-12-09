// Simulated player for Life, Unlocked (v0.27). Runs inside the game page and uses the game's own helpers.
// every: seconds between check-ins (30 = attentive, 300 = regular). hangEvery: how often it visits People (seconds).
function runBot({ hours, every, label, retireAt = 0, hang = true, hangEvery = 0 }) {
  const silent = () => {};
  renderAll = () => { checkDiscoveries(); recordJournal(); dirty = false; };
  hudTick = silent; fx = silent; notice = silent; sfx = silent; celebrate = silent; log = silent;
  showDiscovery = () => { discoveryQueue.length = 0; };
  if (typeof rockyCheck === 'function') rockyCheck = silent;
  if (typeof lifeEventCheck === 'function') lifeEventCheck = silent;
  if (typeof luckyCheck === 'function') luckyCheck = silent;
  const M = {}, mark = (k, t) => { if (M[k] === undefined) M[k] = t; };
  let gen = 1, tGen = 0, pre = '';
  const T = hours * 3600, timeline = [];
  const abilScore = n => { const a = abilities[n]; return ((a.damage || 0) + (a.heal || 0) * .6) / (a.cd || 10); };
  function spendLP() {
    for (let g = 0; g < 200; g++) {
      const goal = nextGoal(); let n = goal && goal.first ? nodeById[goal.first] : null;
      if (!n || !available(n) || n.leg) {
        const av = nodes.filter(x => !x.leg && available(x) && !owned(x.id));
        av.sort((a, b) => a.cost - b.cost || (b.ability ? 1 : 0) - (a.ability ? 1 : 0)); n = av[0];
      }
      if (!n || s.lp < n.cost) break;
      s.lp -= n.cost; s.owned.push(n.id); goalCache.key = ''; bonusMemo.t = '';
    }
  }
  function spendSP() { while (s.sp > 0) { const tot = ATTRS.reduce((a, [k]) => a + s.attr[k], 0) + 1; const k = s.attr.drive / tot < .55 ? 'drive' : s.attr.resil / tot < .25 ? 'resil' : s.attr.grit / tot < .15 ? 'grit' : 'luck'; s.attr[k]++; s.sp--; } }
  function legacy() { if (!s.legacy) return; for (let g = 0; g < 100; g++) { const n = nodes.find(x => x.leg && !x.hub && !legOwned(x.id) && x.req.some(legOwned) && s.legacy.points >= x.cost); if (n) { buyLegacyNode(n.id); continue; } const h = HEIRLOOMS.find(h => legacyRank(h[0]) < h[4] && s.legacy.points >= heirloomCost(h[0])); if (h) { buyHeirloom(h[0]); continue; } break; } }
  function shop() {
    for (let g = 0; g < 30; g++) {
      if (lifeOpen('home') && s.home < homeNames.length - 1 && s.money >= homePrices[s.home] * 1.5) { s.money -= homePrices[s.home]; s.home++; continue; }
      const r = rooms.findIndex((r, j) => !s.rooms.includes(j) && s.home >= r[1] && owned(r[3]) && s.money >= r[2] * 2); if (r >= 0) { s.money -= rooms[r][2]; s.rooms.push(r); continue; }
      if (typeof townBuild === 'function' && lifeOpen('business')) { const built = townBuilt(); if (built.length < lotCount()) { const best = FAMILIES.map((F, f) => f).filter(f => !built.includes(f)).sort((a, b) => tenants(b).length - tenants(a).length)[0]; if (best !== undefined && tenants(best).length && s.money > buildCost() * 2 && townBuild(best)) continue; } let up = false; for (const f of built) { for (const k of ['store', 'lobby', 'school', 'night']) if (wingsDue(f) > 0) townWing(f, k); if (townState().b[f].lvl < townMaxLvl() && s.money > upCost(f) * 3 && townUpgrade(f)) up = true; } if (up) continue; }
      if (typeof shopOffers === 'function') { let got = false; for (const o of shopOffers()) { if (o.sold || s.money < o.price * 3) continue; const cur = bagItem(s.equip[items[o.b][5]]); const cand = { b: o.b, l: s.level, r: o.r, k: 0, a: Array(o.r === 3 ? 2 : o.r === 2 ? 1 : 0).fill(['xp', 0]) }; if (cand && (!cur || itemScore(cand) > itemScore(cur) * 1.1)) { s.money -= o.price; s.shopSold.sold.push(o.k); addItem(makeItem(o.b, s.level, o.r), true); got = true; break; } } if (got) continue; }
      break;
    }
    equipBestGear();
    for (const it of equippedItems()) for (let k = 0; k < 3; k++) { const c = rankCost(it); if (it.k < 10 && s.parts >= c.parts && s.money >= c.money * 4) rankUp(it.u); else break; }
  }
  function people() {
    if (!hang || typeof hangOut !== 'function' || s.level < 15) return; const P = P0();
    while (P.friends.length < friendSlots() && meetFriend());
    P.friends.forEach((f, k) => hangOut('friend', k));
    if (!P.partner && s.level >= PARTNER_AT) { const pool = startDating(); if (pool) choosePartner(pool[0]); }
    if (P.partner) { hangOut('partner', 0); moveIn(); marry(); if (P.married && P.kids.length < 1) haveKid(); P.kids.forEach((k, i) => hangOut('kid', i)); }
  }
  function abil() { const own = Object.keys(abilities).filter(n => typeof hasAbility === 'function' ? hasAbility(n) : owned(byName[n])); own.sort((a, b) => abilScore(b) - abilScore(a)); s.equipped = own.slice(0, slots()); }
  function track() {
    if (s.summit || s.rematch != null) return;
    const p = progress();
    if (p.mastered && typeof bestExpert === 'function' && s.rematch == null) { const ex = bestExpert(); if (ex != null) { ACT.rematch(String(ex)); return; } }
    const j = Math.min(s.unlocked, enemies.length - 1), curOk = !p.mastered && s.practice == null && !isGated(s.track, j) && battleForecast(enemies[j], j).ok;
    if (curOk && s.rematch == null) { s.auto = true; return; }
    const sg = suggestNext(); if (sg) { if (sg.t !== s.track) setCareer(sg.t, true); s.auto = true; if (s.stage < s.unlocked && s.practice == null) { s.stage = s.unlocked; resetBattle(); } return; }
    if (typeof bestExpert === 'function') { const ex = bestExpert(); if (ex != null) { ACT.rematch(String(ex)); return; } }
    // farm the best XP per second among stages you can already win
    let farm = null; for (const t of unlockedTracks()) { const q = s.progress[t] || { unlocked: 0 }, E = trackEnemies(t); for (let k = 0; k <= Math.min(q.unlocked || 0, E.length - 1); k++) { if (isGated(t, k)) continue; const f = battleForecast(E[k], k); if (f.ok && (!farm || f.xps > farm.xps)) farm = { t, k, xps: f.xps }; } }
    if (farm && (farm.t !== s.track || s.stage !== farm.k)) { if (farm.t !== s.track) setCareer(farm.t, true); s.auto = false; s.stage = farm.k; s.practice = null; resetBattle(); }
  }
  let tNow = 0; const decide = () => { spendLP(); spendSP(); abil(); shop(); if (!hangEvery || tNow % hangEvery < every) people(); legacy(); track(); renderAll(); };
  decide();
  for (let t = 1; t <= T; t++) {
    tNow = t; tick();
    if (t % every === 0) decide();
    if (t % 60 !== 0) continue;
    const mc = masteredCount(), rel = t - tGen;
    for (const k of [1, 10, 20, 45, 60, 100, 150, 186]) if (mc >= k) mark(pre + k + ' mastered', rel);
    const P = s.people; if (P) { if (P.partner) mark(pre + 'partner', rel); if (P.married) mark(pre + 'married', rel); if (P.kids.length) mark(pre + 'kid born', rel); const kb = Math.max(0, ...P.kids.map(k => k.bond)); if (kb >= 6) mark(pre + 'kid bond 6 (can retire)', rel); if (kb >= 10) mark(pre + 'kid bond 10', rel); }
    if (s.level >= 40) mark(pre + 'level 40', rel);
    if (t % 1800 === 0) { const st = stats(); timeline.push({ t, gen, level: s.level, mc, p: st.p, h: st.h, gearP: equippedItems().reduce((a, it) => a + itemStats(it).p, 0), money: Math.round(s.money) }); }
    if (retireAt && canRetire() && mc >= retireAt && gen < 3) { mark(pre + 'retired', rel); const lg = retireTotal(); retire(); gen++; tGen = t; pre = 'g' + gen + ' '; mark(pre + 'legacy points received', lg); decide(); }
  }
  return { label, M, timeline, final: { gen, level: s.level, mastered: masteredCount(), legacy: s.legacy ? s.legacy.points : 0 } };
}
