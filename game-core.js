/* ============================================================
   MOSSWORD — state, idle engine, rewards & combat math
   ============================================================ */
(function () {
  'use strict';

  const M = window.Mossword;
  const App = window.MosswordApp = window.MosswordApp || {};
  App.listeners = [];

  const SKILLS = M.SKILLS;
  const SKILL_ORDER = M.SKILL_ORDER;
  const STYLES = M.STYLES;
  const STYLE_ORDER = M.STYLE_ORDER;
  const FOES = M.FOES;
  const FOE_BY_ID = M.FOE_BY_ID;
  const POTIONS = M.POTIONS;
  const POTION_ORDER = M.POTION_ORDER;
  const GEAR_SLOTS = M.GEAR_SLOTS;
  const SLOT_TYPE = M.SLOT_TYPE;
  const MAX_LEVEL = M.MAX_LEVEL;
  const MAX_OFFLINE_TICKS = 6000;

  const ACTION_GERUND = {
    mining: 'mining', woodcutting: 'chopping', foraging: 'harvesting',
    hunting: 'hunting', butcher: 'butchering', cooking: 'cooking', smithing: 'forging'
  };
  const ALL_FOUND = {
    mining: ['Every seam uncovered', 'You have unlocked every ore. Keep leveling to grow your guild mastery.'],
    woodcutting: ['Every grove discovered', 'You have unlocked every timber. Keep leveling to grow your guild mastery.'],
    foraging: ['Every bloom gathered', 'You have unlocked every herb. Keep leveling to grow your guild mastery.'],
    butcher: ['Every cut mastered', 'You have unlocked every cut. Keep leveling to grow your guild mastery.'],
    cooking: ['Every recipe mastered', 'You have unlocked every meal. Keep leveling to grow your guild mastery.'],
    hunting: ['Every quarry tracked', 'You have unlocked every trophy. Keep leveling to grow your guild mastery.'],
    smithing: ['Every metal tamed', 'You have unlocked every bar. Keep leveling to grow your guild mastery.']
  };

  /* ------------------------------------------------------------
     State & shared handles
     ------------------------------------------------------------ */

  let state = M.loadState();
  let route = 'camp';
  const els = {};
  const runtime = {
    modalOpen: false, modalDismissible: true, modalKind: null, modalReturnFocus: null,
    nodeHp: {}, offlineSummary: null, offlineReportOpen: false
  };
  const fxTimers = new Set();

  function emit(type, detail) {
    App.listeners.forEach((fn) => {
      try { fn(type, detail); } catch (err) { /* a view listener should never break the engine */ }
    });
  }

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  function clamp(n, min, max) { return Math.max(min, Math.min(max, n)); }
  function rand(min, max) { return Math.random() * (max - min) + min; }
  function randInt(min, max) { return Math.floor(rand(min, max + 1)); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function esc(str) { return String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  function later(fn, ms) { const id = setTimeout(() => { fxTimers.delete(id); fn(); }, ms); fxTimers.add(id); return id; }
  function clearFxTimers() { fxTimers.forEach((id) => clearTimeout(id)); fxTimers.clear(); }
  function formatDuration(ms) {
    const total = Math.max(0, Math.round(ms / 1000));
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    if (h > 0) return `${h}h ${m}m`;
    if (m > 0) return `${m}m ${s}s`;
    return `${s}s`;
  }

  /* ------------------------------------------------------------
     Persistence
     ------------------------------------------------------------ */

  let saveTimer = null;
  function saveNow() {
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
    state.lastSeen = Date.now();
    try { localStorage.setItem(M.SAVE_KEY, JSON.stringify(state)); } catch (err) { /* storage can be blocked on file:// */ }
  }
  function saveSoon() {
    if (saveTimer) return;
    saveTimer = setTimeout(saveNow, 400);
  }

  /* ------------------------------------------------------------
     Sound
     ------------------------------------------------------------ */

  let audioCtx = null;
  function audio() {
    if (!state.settings.sound) return null;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      return audioCtx;
    } catch (err) { return null; }
  }
  function noiseBurst(dur, opts) {
    const ctx = audio();
    if (!ctx) return;
    const o = opts || {};
    try {
      const t = ctx.currentTime + (o.delay || 0);
      const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(o.freq || 900, t);
      if (o.freqSlide) bp.frequency.exponentialRampToValueAtTime(Math.max(60, o.freqSlide), t + dur);
      bp.Q.value = o.q || 2.2;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(o.gain || 0.05, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(bp);
      bp.connect(g);
      g.connect(ctx.destination);
      src.start(t);
      src.stop(t + dur + 0.03);
    } catch (err) { /* audio is optional */ }
  }
  function tone(freq, dur, opts) {
    const ctx = audio();
    if (!ctx) return;
    const o = opts || {};
    try {
      const t = ctx.currentTime + (o.delay || 0);
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = o.type || 'sine';
      osc.frequency.setValueAtTime(freq, t);
      if (o.slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, o.slide), t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(o.gain || 0.04, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.03);
    } catch (err) { /* audio is optional */ }
  }
  function sfx(kind) {
    if (!state.settings.sound) return;
    switch (kind) {
      case 'hit': tone(170 + rand(-18, 18), 0.075, { type: 'triangle', gain: 0.04, slide: 95 }); break;
      case 'crit': tone(360, 0.08, { type: 'square', gain: 0.02, slide: 560 }); tone(620, 0.12, { type: 'triangle', gain: 0.04, delay: 0.05 }); break;
      case 'break': tone(120, 0.2, { type: 'sawtooth', gain: 0.035, slide: 48 }); tone(520, 0.12, { type: 'triangle', gain: 0.035, delay: 0.04 }); tone(780, 0.14, { type: 'triangle', gain: 0.028, delay: 0.09 }); break;
      case 'level': [392, 523, 659].forEach((f, i) => tone(f, 0.22, { type: 'triangle', gain: 0.045, delay: i * 0.08 })); break;
      case 'unlock': [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, { type: 'triangle', gain: 0.05, delay: i * 0.1 })); break;
      case 'coin': tone(880, 0.075, { type: 'triangle', gain: 0.035 }); tone(1175, 0.16, { type: 'triangle', gain: 0.035, delay: 0.07 }); break;
      case 'upgrade': tone(523, 0.1, { type: 'triangle', gain: 0.04 }); tone(784, 0.14, { type: 'triangle', gain: 0.04, delay: 0.08 }); tone(1047, 0.2, { type: 'triangle', gain: 0.035, delay: 0.16 }); break;
      case 'select': tone(560, 0.06, { type: 'sine', gain: 0.03, slide: 660 }); break;
      case 'potion': tone(660, 0.1, { type: 'sine', gain: 0.035, slide: 880 }); tone(990, 0.16, { type: 'sine', gain: 0.03, delay: 0.08 }); break;
      case 'error': tone(190, 0.15, { type: 'sawtooth', gain: 0.025, slide: 125 }); break;
      case 'step': tone(210 + rand(-26, 26), 0.045, { type: 'sine', gain: 0.016, slide: 150 }); break;
      /* Per-foe hit sounds — each creature squeals in its own way. */
      case 'foe-slime':
        noiseBurst(0.14, { freq: 780, freqSlide: 260, gain: 0.055, q: 1.8 });
        tone(300, 0.12, { type: 'sine', gain: 0.045, slide: 130 });
        break;
      case 'foe-slimeling':
        noiseBurst(0.1, { freq: 1500, freqSlide: 620, gain: 0.045, q: 2.6 });
        tone(540, 0.09, { type: 'sine', gain: 0.04, slide: 260 });
        break;
      case 'foe-amberslime':
        noiseBurst(0.2, { freq: 520, freqSlide: 160, gain: 0.06, q: 1.4 });
        tone(190, 0.2, { type: 'sine', gain: 0.05, slide: 88 });
        tone(96, 0.26, { type: 'sine', gain: 0.04, slide: 60, delay: 0.06 });
        break;
      case 'foe-zombieslime':
        tone(138, 0.34, { type: 'sawtooth', gain: 0.04, slide: 62 });
        noiseBurst(0.22, { freq: 420, freqSlide: 140, gain: 0.05, q: 1.5, delay: 0.05 });
        tone(72, 0.3, { type: 'sine', gain: 0.035, slide: 48, delay: 0.09 });
        break;
      default: break;
    }
  }

  /* ------------------------------------------------------------
     Derived helpers
     ------------------------------------------------------------ */

  const nodeKey = (skillId, tierId) => `${skillId}:${tierId}`;
  function xpPct(s) {
    if (s.level >= MAX_LEVEL) return 100;
    return clamp((s.xp / M.xpToNext(s.level)) * 100, 0, 100);
  }
  function bestUnlocked(skillId, level) {
    const def = SKILLS[skillId];
    return [...def.tiers].reverse().find((t) => t.req <= level) || def.tiers[0];
  }
  function nextTierFor(skillId, level) {
    return SKILLS[skillId].tiers.find((t) => t.req > level) || null;
  }
  function skillHaul(skillId) {
    return Object.values(state.skills[skillId].resources).reduce((a, b) => a + b, 0);
  }
  function totalGoods() {
    return SKILL_ORDER.reduce((sum, id) => sum + skillHaul(id), 0);
  }
  function totalLevel() {
    const gather = SKILL_ORDER.reduce((sum, id) => sum + state.skills[id].level, 0);
    const combat = STYLE_ORDER.reduce((sum, id) => sum + ((state.combat.skills[id] && state.combat.skills[id].level) || 1), 0);
    const nav = (state.navigation && state.navigation.level) || 1;
    return gather + combat + nav;
  }
  /* One step of the Sailing walk. Walking costs nothing but time —
     the XP comes from exploring the tile you stop on. */
  function enableDebug() {
    state.debug = true;
  }
  function navStepTo(x, y) {
    const nav = state.navigation;
    if (!nav) return { moved: false };
    const R = (M.NAV && M.NAV.radius) || 7;
    x = Math.round(Number(x));
    y = Math.round(Number(y));
    if (!Number.isFinite(x) || !Number.isFinite(y)) return { moved: false };
    if (Math.abs(x - nav.x) + Math.abs(y - nav.y) !== 1) return { moved: false };
    if (Math.abs(x) > R || Math.abs(y) > R) return { moved: false };
    const terrain = M.terrainAt(x, y);
    if (!M.canStand(terrain)) return { moved: false, blocked: 'sea' };
    // Frontier rule: you may not travel to an uncharted tile from another
    // uncharted tile — chart this one first, then the frontier grows.
    const fromCharted = !!nav.visited[`${nav.x},${nav.y}`];
    const toCharted = !!nav.visited[`${x},${y}`];
    if (!fromCharted && !toCharted) return { moved: false, blocked: 'frontier' };
    nav.x = x;
    nav.y = y;
    saveSoon();
    return { moved: true, terrain, explored: toCharted };
  }
  /* Standing 3 seconds on an unexplored tile charts it. */
  function exploreCurrentTile() {
    const nav = state.navigation;
    if (!nav) return { explored: false };
    if (!M.canStand(M.terrainAt(nav.x, nav.y))) return { explored: false };
    const key = `${nav.x},${nav.y}`;
    if (nav.visited[key]) return { explored: false };
    nav.visited[key] = 1;
    const gain = M.navDiscoveryXp(nav.x, nav.y);
    let leveled = 0;
    nav.xp += gain;
    while (nav.level < MAX_LEVEL && nav.xp >= M.xpToNext(nav.level)) {
      nav.xp -= M.xpToNext(nav.level);
      nav.level += 1;
      leveled += 1;
    }
    if (nav.level >= MAX_LEVEL) nav.xp = 0;
    saveNow();
    return { explored: true, xpGain: gain, leveled, terrain: M.terrainAt(nav.x, nav.y), x: nav.x, y: nav.y };
  }
  function ensureNodeHp(skillId, tier) {
    const key = nodeKey(skillId, tier.id);
    const cur = runtime.nodeHp[key];
    if (!Number.isFinite(cur) || cur <= 0 || cur > tier.hp) runtime.nodeHp[key] = tier.hp;
    return runtime.nodeHp[key];
  }
  function unlockProgress(def, s) {
    const next = nextTierFor(def.id, s.level);
    if (!next) return { next: null, pct: 100 };
    const lastReq = bestUnlocked(def.id, s.level).req;
    const pct = clamp(Math.floor((((s.level - lastReq) + xpPct(s) / 100) / (next.req - lastReq)) * 100), 0, 100);
    return { next, pct };
  }
  function getInventory() {
    return SKILL_ORDER.map((id) => {
      const def = SKILLS[id];
      const s = state.skills[id];
      const rows = def.tiers.map((t, index) => ({ tier: t, index, qty: s.resources[t.id] || 0, value: t.value })).filter((r) => r.qty > 0);
      return {
        skill: def, rows,
        count: rows.reduce((sum, r) => sum + r.qty, 0),
        value: rows.reduce((sum, r) => sum + r.qty * r.value, 0)
      };
    });
  }
  /* The tool for a trade, if one is equipped in either hand slot. */
  function equippedTool(skillId) {
    const inv = state.inventory;
    if (!inv || !inv.equipped) return null;
    const kinds = (M.TOOL_KINDS && M.TOOL_KINDS[skillId]) || [];
    for (const slotId of ['handR', 'handL']) {
      const uid = inv.equipped[slotId];
      if (!uid) continue;
      const owned = inv.gear.find((g) => g.uid === uid);
      const item = owned && M.itemById(owned.baseId);
      if (item && item.slot === 'tool' && kinds.includes(item.kind)) {
        return { uid: owned.uid, slotId, item };
      }
    }
    return null;
  }
  /* What the hands say about combat: a weapon sets the style, a
     guild tool blocks fighting, empty hands mean Unarmed. */
  function equippedCombatStyle() {
    const inv = state.inventory;
    if (!inv || !inv.equipped) return { style: 'unarmed', blocked: false, item: null, slotId: null };
    for (const slotId of ['handR', 'handL']) {
      const uid = inv.equipped[slotId];
      if (!uid) continue;
      const owned = inv.gear.find((g) => g.uid === uid);
      const item = owned && M.itemById(owned.baseId);
      if (item && item.slot === 'tool') {
        if (item.weapon) return { style: item.weapon, blocked: false, item, slotId };
        return { style: null, blocked: true, item, slotId };
      }
    }
    return { style: 'unarmed', blocked: false, item: null, slotId: null };
  }
  function actionTitle(action) {
    if (!action) return '';
    if (action.type === 'gather') {
      const def = SKILLS[action.skillId];
      const tier = M.tierById(action.skillId, action.tierId) || def.tiers[0];
      return `${def.name} · ${tier.name}`;
    }
    const style = STYLES[action.style] || STYLES.swords;
    const foe = FOE_BY_ID[action.foeId] || FOES[0];
    return `${style.name} vs ${foe.name}`;
  }

  /* ------------------------------------------------------------
     Toasts
     ------------------------------------------------------------ */

  function showToast(iconName, title, text, tone) {
    const stack = els.toastStack;
    if (!stack) return;
    const el = document.createElement('div');
    el.className = 'toast' + (tone === 'gold' ? ' is-gold' : '');
    el.setAttribute('role', 'status');
    el.innerHTML = `<span class="toast-icon">${M.icon(iconName)}</span><div><strong>${esc(title)}</strong><p>${esc(text)}</p></div>`;
    stack.appendChild(el);
    while (stack.children.length > 3) stack.firstElementChild.remove();
    const remove = () => {
      if (!el.isConnected) return;
      el.classList.add('is-leaving');
      later(() => el.remove(), 300);
    };
    later(remove, 4200);
  }

  /* ------------------------------------------------------------
     XP & levels
     ------------------------------------------------------------ */

  function addXp(skillId, amount) {
    const def = SKILLS[skillId];
    const s = state.skills[skillId];
    const unlocked = [];
    let levels = 0;
    s.xp += amount;
    while (s.level < MAX_LEVEL) {
      const need = M.xpToNext(s.level);
      if (s.xp < need) break;
      s.xp -= need;
      s.level += 1;
      levels += 1;
      const tier = def.tiers.find((t) => t.req === s.level);
      if (tier) {
        unlocked.push(tier);
        s.selected = tier.id;
        runtime.nodeHp[nodeKey(skillId, tier.id)] = tier.hp;
      }
    }
    if (s.level >= MAX_LEVEL) s.xp = 0;
    return { levels, unlocked };
  }

  function addCombatXp(styleId, amount) {
    const skill = state.combat.skills[styleId];
    let levels = 0;
    skill.xp += amount;
    while (skill.level < MAX_LEVEL) {
      const need = M.xpToNext(skill.level);
      if (skill.xp < need) break;
      skill.xp -= need;
      skill.level += 1;
      levels += 1;
    }
    if (skill.level >= MAX_LEVEL) skill.xp = 0;
    return { levels, level: skill.level, rank: M.combatRank(state) };
  }

  /* ------------------------------------------------------------
     Potions
     ------------------------------------------------------------ */

  function autoDrinkPotion(force) {
    const c = state.combat;
    if (!c) return null;
    const stats = M.combatStats(state);
    if (c.hp <= 0 || c.hp >= stats.maxHp) return null;
    if (!force && c.hp > stats.maxHp * M.IDLE.combatHealThreshold) return null;
    const inv = state.inventory;
    for (const slot of ['potion1', 'potion2']) {
      const id = inv.equipped[slot];
      const potion = id && POTIONS[id];
      if (!potion) continue;
      const qty = inv.potions[id] || 0;
      if (qty <= 0) { inv.equipped[slot] = null; continue; }
      inv.potions[id] = qty - 1;
      if (inv.potions[id] <= 0) inv.equipped[slot] = null;
      const before = c.hp;
      c.hp = Math.min(stats.maxHp, c.hp + potion.heal);
      return { id, name: potion.name, heal: c.hp - before, rawHeal: potion.heal, slot, remaining: inv.potions[id] };
    }
    return null;
  }

  /* ------------------------------------------------------------
     One action tick
     ------------------------------------------------------------ */

  function inputNeeds(def, tier) {
    if (!def.inputs || !def.inputs.length) return null;
    const index = def.tiers.indexOf(tier);
    if (index < 0) return null;
    return def.inputs.map((inp) => {
      const srcDef = SKILLS[inp.skillId];
      const srcTier = srcDef && srcDef.tiers[index];
      if (!srcDef || !srcTier) return null;
      const have = state.skills[inp.skillId].resources[srcTier.id] || 0;
      return { skillId: inp.skillId, tier: srcTier, name: srcTier.name, need: inp.ratio, have };
    }).filter(Boolean);
  }

  function performGatherTick(act, opts) {
    const skillId = act.skillId;
    const def = SKILLS[skillId];
    const s = state.skills[skillId];
    let tier = M.tierById(skillId, act.tierId);
    if (!tier || tier.req > s.level) {
      tier = bestUnlocked(skillId, s.level);
      act.tierId = tier.id;
    }
    // Processing skills (Butcher, Cooking, Smithing) consume raw goods from
    // their source skill. Shortages park the task: it keeps running and
    // resumes producing the moment the satchel is restocked.
    const needs = inputNeeds(def, tier);
    if (needs) {
      const missing = needs.filter((n) => n.have < n.need);
      if (missing.length > 0) {
        return {
          kind: 'gather', skillId, tierId: tier.id, tier, tierName: tier.name,
          blocked: true, missing: missing.map((m) => ({ name: m.name, need: m.need, have: m.have })),
          xpGain: 0, bonusXp: 0, yieldBase: 0, bonus: 0, totalItems: 0,
          broke: false, isCrit: false, levels: 0, leveled: false, unlocked: [],
          levelAfter: s.level, offline: !!(opts && opts.offline)
        };
      }
      needs.forEach((n) => {
        state.skills[n.skillId].resources[n.tier.id] = n.have - n.need;
      });
    }
    const key = nodeKey(skillId, tier.id);
    let hp = ensureNodeHp(skillId, tier);
    const isCrit = Math.random() < M.CRIT_CHANCE;
    const baseXp = M.strikeXp(tier, s.tool);
    const xpGain = isCrit ? Math.round(baseXp * 1.5) : baseXp;
    const yieldBase = isCrit ? 2 : 1;
    const dmg = isCrit ? 2 : 1;
    hp = Math.max(0, hp - dmg);
    const broke = hp <= 0;
    let bonus = 0;
    let bonusXp = 0;
    if (broke) {
      bonus = M.breakBonus(tier, s.tool);
      bonusXp = M.breakXp(tier);
      hp = tier.hp;
    }
    runtime.nodeHp[key] = hp;
    const totalItems = yieldBase + bonus;
    s.resources[tier.id] = (s.resources[tier.id] || 0) + totalItems;
    state.stats.strikes += 1;
    state.stats.items += totalItems;
    if (isCrit) state.stats.crits += 1;
    if (broke) state.stats.breaks += 1;
    const levelResult = addXp(skillId, xpGain + bonusXp);
    if (levelResult.unlocked.length > 0) act.tierId = s.selected;
    return {
      kind: 'gather', skillId, tierId: tier.id, tier, tierName: tier.name,
      xpGain, bonusXp, yieldBase, bonus, totalItems, broke, isCrit,
      levels: levelResult.levels, leveled: levelResult.levels > 0,
      unlocked: levelResult.unlocked, levelAfter: s.level, offline: !!(opts && opts.offline),
      consumed: needs ? needs.map((n) => ({ name: n.name, need: n.need })) : null
    };
  }

  function rollGearDrop(foe) {
    const baseSlot = pick(GEAR_SLOTS);
    const type = SLOT_TYPE[baseSlot];
    const baseId = `${type}:${foe.tier}`;
    const item = M.ITEMS[baseId];
    if (!item) return null;
    const owned = M.addGear(state, baseId);
    if (owned) {
      state.stats.gearFound += 1;
      return { name: item.name, baseId, rarity: item.rarity, slot: type, tier: item.tier, value: item.value, salvaged: false };
    }
    state.gold += item.value;
    state.stats.goldEarned += item.value;
    return { name: item.name, baseId, rarity: item.rarity, slot: type, tier: item.tier, value: item.value, salvaged: true };
  }

  function rollPotionDrop(foe) {
    const tier = Math.max(1, Math.min(POTION_ORDER.length, foe.tier - (Math.random() < 0.45 ? 1 : 0)));
    const potion = POTIONS[POTION_ORDER[tier - 1]];
    if (!potion) return null;
    const inv = state.inventory;
    inv.potions[potion.id] = (inv.potions[potion.id] || 0) + 1;
    if (!inv.equipped.potion1) inv.equipped.potion1 = potion.id;
    else if (!inv.equipped.potion2) inv.equipped.potion2 = potion.id;
    return { id: potion.id, name: potion.name, qty: 1 };
  }

  function performCombatTick(act) {
    const c = state.combat;
    const styleId = STYLES[act.style] ? act.style : c.style;
    act.style = styleId;
    c.style = styleId;
    const style = STYLES[styleId];
    const foe = FOE_BY_ID[act.foeId] || FOES[0];
    act.foeId = foe.id;
    c.foe = foe.id;
    let stats = M.combatStats(state);
    if (!Number.isFinite(c.hp) || c.hp <= 0) c.hp = stats.maxHp;
    c.hp = clamp(Math.round(c.hp), 1, stats.maxHp);
    if (!Number.isFinite(c.enemyHp) || c.enemyHp <= 0 || c.enemyHp > foe.hp) c.enemyHp = foe.hp;

    const potionUsed = autoDrinkPotion(false);
    if (potionUsed) { c.hp = clamp(c.hp, 1, stats.maxHp); sfx('potion'); }

    const crit = Math.random() < stats.crit;
    const variance = rand(0.9, 1.1);
    const dmg = Math.max(1, Math.round(stats.dmg * (crit ? style.critMult : 1) * variance));
    let lifesteal = 0;
    if (stats.lifesteal > 0 && c.hp < stats.maxHp) {
      const before = c.hp;
      c.hp = Math.min(stats.maxHp, c.hp + Math.round(dmg * stats.lifesteal));
      lifesteal = c.hp - before;
    }
    const enemyHp = Math.max(0, c.enemyHp - dmg);
    const res = {
      kind: 'combat', styleId, foeId: foe.id, foeTier: foe.tier, foeName: foe.name, styleName: style.name,
      dmg, crit, lifesteal, potionUsed, enemyHit: 0, enemyDefeated: false, defeated: false,
      goldLost: 0, goldGain: 0, xpGain: 0, gearDrop: null, potionDrop: null,
      levels: 0, leveled: false, kills: 0, offline: false
    };

    if (enemyHp <= 0) {
      // Victory: rewards, then a fresh quarry steps up for the next tick.
      state.stats.kills += 1;
      c.kills += 1;
      res.kills = 1;
      const goldGain = Math.round(randInt(foe.gold[0], foe.gold[1]) * (1 + stats.fortune / 200));
      state.gold += goldGain;
      state.stats.goldEarned += goldGain;
      res.goldGain = goldGain;
      res.xpGain = foe.xp;
      const luck = 1 + stats.fortune / 100;
      if (Math.random() < Math.min(0.9, foe.lootChance * luck)) res.gearDrop = rollGearDrop(foe);
      if (Math.random() < Math.min(0.9, foe.potionChance * luck)) res.potionDrop = rollPotionDrop(foe);
      const lvl = addCombatXp(styleId, foe.xp);
      res.levels = lvl.levels;
      res.leveled = lvl.levels > 0;
      res.styleLevel = lvl.level;
      res.rank = lvl.rank;
      if (lvl.levels > 0) {
        const after = M.combatStats(state);
        c.hp = clamp(c.hp + lvl.levels * 5, 1, after.maxHp);
      }
      c.enemyHp = foe.hp;
      res.enemyDefeated = true;
      res.enemyHp = foe.hp;
    } else {
      const reduction = clamp(stats.def / (stats.def + 45), 0, 0.65);
      const taken = Math.max(1, Math.round(foe.dmg * (1 - reduction) * rand(0.92, 1.08)));
      c.hp = Math.max(0, c.hp - taken);
      res.enemyHit = taken;
      if (c.hp <= 0) {
        state.stats.deaths += 1;
        c.deaths += 1;
        res.defeated = true;
        res.goldLost = Math.floor(state.gold * 0.05);
        state.gold -= res.goldLost;
        c.hp = stats.maxHp;
        c.enemyHp = foe.hp;
      } else {
        c.enemyHp = enemyHp;
      }
    }
    const finalStats = M.combatStats(state);
    c.hp = clamp(c.hp, 1, finalStats.maxHp);
    res.playerHp = c.hp;
    res.playerMaxHp = finalStats.maxHp;
    res.enemyHp = c.enemyHp;
    res.enemyMaxHp = foe.hp;
    res.playerGold = state.gold;
    return res;
  }

  /* ------------------------------------------------------------
     Actions
     ------------------------------------------------------------ */

  function minIntervalMs() { return state.debug ? 50 : 1000; }
  // Keeper debug: every action resolves in ~50ms regardless of tier.
  function actionIntervalMs(type, tierIdx) {
    return state.debug ? 50 : M.rollInterval(type, tierIdx);
  }
  function beginAction(payload) {
    const now = Date.now();
    // Keeper debug account: near-instant actions for testing.
    const intervalMs = clamp(Math.round(actionIntervalMs(payload.type, actionTierIndex(payload))), minIntervalMs(), M.IDLE.maxMs);
    state.action = Object.assign({}, payload, {
      startedAt: now, intervalMs, nextAt: now + intervalMs, paused: false, remainingMs: 0
    });
    saveNow();
    emit('action', { action: state.action });
    return state.action;
  }

  // Tier index of the running action: gathering tiers and quarry tiers both
  // scale the action interval (tier 1 = 3s, +0.5s per tier).
  function actionTierIndex(act) {
    if (!act) return 0;
    if (act.type === 'gather') {
      const def = SKILLS[act.skillId];
      if (!def) return 0;
      const i = def.tiers.findIndex((t) => t.id === act.tierId);
      return i >= 0 ? i : 0;
    }
    const foe = FOE_BY_ID[act.foeId] || FOES[0];
    return FOES.indexOf(foe);
  }

  function stopAction() {
    if (!state.action) return;
    state.action = null;
    saveNow();
    emit('action', { action: null });
  }

  function processDue(now) {
    now = now || Date.now();
    const results = [];
    let guard = 0;
    while (state.action && state.action.nextAt && state.action.nextAt <= now && guard < 30) {
      guard += 1;
      const act = state.action;
      const result = act.type === 'combat' ? performCombatTick(act) : performGatherTick(act, { offline: false });
      act.intervalMs = clamp(Math.round(actionIntervalMs(act.type, actionTierIndex(act))), minIntervalMs(), M.IDLE.maxMs);
      act.nextAt = now + act.intervalMs;
      results.push(result);
    }
    if (guard >= 30 && state.action && state.action.nextAt <= now) state.action.nextAt = now + state.action.intervalMs;
    if (results.length > 0) {
      saveSoon();
      emit('ticks', { results, now });
    }
    return results;
  }

  /* ------------------------------------------------------------
     Offline progress
     ------------------------------------------------------------ */

  function emptyOfflineSummary(act, last, endAt, awayMs) {
    return {
      actionType: act.type, actionLabel: actionTitle(act), ticks: 0,
      elapsedMs: Math.max(0, endAt - last), awayMs, capped: awayMs > M.IDLE.offlineCapMs,
      gather: {}, combat: null
    };
  }

  function accumulateOffline(summary, res, act) {
    summary.ticks += 1;
    if (res.kind === 'gather') {
      let g = summary.gather[res.skillId];
      if (!g) {
        g = summary.gather[res.skillId] = { skillId: res.skillId, name: SKILLS[res.skillId].name, items: {}, xp: 0, breaks: 0, crits: 0, levels: 0, unlocks: [] };
      }
      g.items[res.tierName] = (g.items[res.tierName] || 0) + res.totalItems;
      g.xp += res.xpGain + res.bonusXp;
      if (res.broke) g.breaks += 1;
      if (res.isCrit) g.crits += 1;
      g.levels += res.levels;
      res.unlocked.forEach((t) => g.unlocks.push({ tierId: t.id, name: t.name, level: t.req }));
      return;
    }
    if (!summary.combat) {
      summary.combat = {
        styleId: res.styleId, styleName: res.styleName, foeName: res.foeName,
        kills: 0, deaths: 0, gold: 0, goldLost: 0, xp: 0, levels: 0,
        gear: {}, potions: {}, potionsUsed: 0, gearSalvaged: 0
      };
    }
    const c = summary.combat;
    c.kills += res.kills;
    if (res.defeated) c.deaths += 1;
    c.gold += res.goldGain;
    c.goldLost += res.goldLost;
    c.xp += res.xpGain;
    c.levels += res.levels;
    if (res.gearDrop) {
      c.gear[res.gearDrop.name] = (c.gear[res.gearDrop.name] || 0) + 1;
      if (res.gearDrop.salvaged) c.gearSalvaged += 1;
    }
    if (res.potionDrop) c.potions[res.potionDrop.name] = (c.potions[res.potionDrop.name] || 0) + 1;
    if (res.potionUsed) c.potionsUsed += 1;
  }

  function applyOffline(now) {
    now = now || Date.now();
    const act = state.action;
    const last = Number(state.lastSeen) || now;
    const awayMs = Math.max(0, now - last);
    if (!act || !act.nextAt) { state.lastSeen = now; return null; }
    if (awayMs < 1000 || act.nextAt > now) { state.lastSeen = now; return null; }
    const endAt = Math.min(now, last + M.IDLE.offlineCapMs);
    if (act.nextAt < last) act.nextAt = last + Math.min(act.intervalMs || 3000, 5000);
    if (act.nextAt > endAt) { state.lastSeen = now; return null; }

    const summary = emptyOfflineSummary(act, last, endAt, awayMs);
    let cappedTicks = false;
    while (state.action === act && act.nextAt <= endAt) {
      if (summary.ticks >= MAX_OFFLINE_TICKS) { cappedTicks = true; break; }
      const res = act.type === 'combat' ? performCombatTick(act) : performGatherTick(act, { offline: true });
      res.offline = true;
      accumulateOffline(summary, res, act);
      act.intervalMs = clamp(Math.round(actionIntervalMs(act.type, actionTierIndex(act))), minIntervalMs(), M.IDLE.maxMs);
      act.nextAt += act.intervalMs;
    }
    if (state.action === act && (cappedTicks || act.nextAt <= now)) {
      act.intervalMs = clamp(Math.round(actionIntervalMs(act.type, actionTierIndex(act))), minIntervalMs(), M.IDLE.maxMs);
      act.nextAt = now + act.intervalMs;
    }
    if (summary.ticks === 0) { state.lastSeen = now; return null; }
    saveNow();
    runtime.offlineSummary = summary;
    return summary;
  }

  /* ------------------------------------------------------------
     Exports
     ------------------------------------------------------------ */

  App.core = {
    get state() { return state; },
    set state(v) { state = v; },
    get route() { return route; },
    setRoute(v) { route = v; },
    runtime, els, emit,
    $, $$, clamp, rand, randInt, pick, esc, later, clearFxTimers, formatDuration,
    saveNow, saveSoon, sfx, showToast,
    xpPct, bestUnlocked, nextTierFor, skillHaul, totalGoods, totalLevel, getInventory, unlockProgress,
    xpPct, bestUnlocked, nextTierFor, skillHaul, totalGoods, totalLevel, getInventory, unlockProgress,
    equippedTool, equippedCombatStyle, navStepTo, exploreCurrentTile, enableDebug, ensureNodeHp, nodeKey, actionTitle, autoDrinkPotion,
    addXp, addCombatXp, performGatherTick, performCombatTick,
    beginAction, stopAction, processDue, applyOffline,
    ACTION_GERUND, ALL_FOUND, MAX_OFFLINE_TICKS
  };
})();
