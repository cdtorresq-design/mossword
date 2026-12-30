/* ============================================================
   MOSSWORD — idle timing, state v2, derived combat helpers
   ============================================================ */
(function () {
  'use strict';

  const M = window.Mossword;
  const { SKILLS, ITEMS, POTIONS, FOES, FOE_BY_ID, STYLES, STYLE_ORDER, GEAR_SLOTS, GEAR_SLOTS: _g, EQUIP_SLOTS, POTION_ORDER } = M;

  const SKILL_ORDER = ['mining', 'woodcutting', 'foraging', 'hunting', 'butcher', 'cooking', 'smithing'];
  const IDLE = { minMs: 3000, maxMs: 10000, offlineCapMs: 8 * 60 * 60 * 1000, combatHealThreshold: 0.5 };
  function rollInterval(kind, tierIndex) {
    // Deterministic per tier: 3 seconds at tier 1, +0.5s for every tier after.
    const idx = Math.max(0, Math.min(19, Math.floor(Number(tierIndex) || 0)));
    return IDLE.minMs + idx * 500;
  }

  function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }
  function uidNum(uid) { const m = /^g(\d+)$/.exec(String(uid || '')); return m ? Number(m[1]) : 0; }
  function randomId() {
    let s = '';
    const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
    for (let i = 0; i < 10; i++) s += chars[Math.floor(Math.random() * chars.length)];
    return s;
  }
  function freshNet() {
    return { id: randomId(), name: '', sync: true };
  }

  function freshCombat() {
    const skills = {};
    STYLE_ORDER.forEach((id) => { skills[id] = { level: 1, xp: 0 }; });
    return { style: 'swords', foe: 'slime', skills, hp: 0, enemyHp: 0, kills: 0, deaths: 0 };
  }

  function freshNavigation() {
    return { level: 1, xp: 0, x: 0, y: 0, visited: { '0,0': 1 } };
  }

  function starterInventory() {
    let n = 1;
    const gear = [];
    const add = (slot, tier) => {
      const uid = `g${n++}`;
      gear.push({ uid, baseId: `${slot}:${tier || 1}` });
      return uid;
    };
    const ids = {
      helmet: add('helmet'), shoulder: add('shoulder'), chest: add('chest'), hands: add('hands'),
      belt: add('belt'), boots: add('boots'), ring1: add('ring'), ring2: add('ring'), trinket1: add('trinket')
    };
    add('ring'); // spare ring waiting in the pack
    // Base hand items of every kind (tools + weapons) — unequipped: the player equips them by hand in the Inventory.
    M.BASE_HAND_IDS.forEach((id) => { gear.push({ uid: `g${n++}`, baseId: id }); });
    return {
      gear,
      potions: { minor: 3 },
      equipped: {
        handR: null, handL: null,
        helmet: ids.helmet, shoulder: ids.shoulder, chest: ids.chest, hands: ids.hands, belt: ids.belt, boots: ids.boots,
        ring1: ids.ring1, ring2: ids.ring2, ring3: null, ring4: null, trinket1: ids.trinket1, trinket2: null,
        potion1: 'minor', potion2: null
      },
      nextUid: n
    };
  }

  function freshState() {
    const skills = {};
    SKILL_ORDER.forEach((id) => {
      const def = SKILLS[id];
      const resources = {};
      def.tiers.forEach((t) => { resources[t.id] = 0; });
      skills[id] = { level: 1, xp: 0, tool: 0, selected: def.tiers[0].id, resources };
    });
    const st = {
      version: 2,
      gold: 0,
      skills,
      combat: freshCombat(),
      navigation: freshNavigation(),
      inventory: starterInventory(),
      action: null,
      net: freshNet(),
      stats: { strikes: 0, breaks: 0, crits: 0, items: 0, goldEarned: 0, kills: 0, deaths: 0, gearFound: 0 },
      settings: { sound: true },
      lastSeen: Date.now()
    };
    st.combat.hp = combatStats(st).maxHp;
    st.combat.enemyHp = FOE_BY_ID.slime.hp;
    return st;
  }

  function gearTotals(st) {
    const totals = { atk: 0, def: 0, hp: 0, crit: 0, fortune: 0 };
    const inv = st.inventory;
    if (!inv || !Array.isArray(inv.gear) || !inv.equipped) return totals;
    GEAR_SLOTS.forEach((slotId) => {
      const uid = inv.equipped[slotId];
      if (!uid) return;
      const owned = inv.gear.find((g) => g.uid === uid);
      const item = owned && ITEMS[owned.baseId];
      if (!item) return;
      totals.atk += item.stats.atk; totals.def += item.stats.def; totals.hp += item.stats.hp;
      totals.crit += item.stats.crit; totals.fortune += item.stats.fortune;
    });
    return totals;
  }

  function combatRank(st) {
    return STYLE_ORDER.reduce((max, id) => Math.max(max, (st.combat && st.combat.skills[id] && st.combat.skills[id].level) || 1), 1);
  }

  function combatStats(st) {
    const combat = st.combat || freshCombat();
    const styleId = STYLES[combat.style] ? combat.style : 'swords';
    const style = STYLES[styleId];
    const skill = (combat.skills && combat.skills[styleId]) || { level: 1, xp: 0 };
    const lvl = skill.level || 1;
    const g = gearTotals(st);
    return {
      styleId, style, level: lvl, atk: g.atk, def: g.def, gearHp: g.hp, fortune: g.fortune,
      crit: clamp(0.05 + style.critBonus + lvl * 0.002 + g.crit / 100, 0, 0.6),
      dmg: style.baseDmg + lvl * style.perLevel + g.atk * 0.9,
      maxHp: 60 + lvl * 5 + g.hp,
      lifesteal: style.lifesteal
    };
  }

  function addGear(st, baseId) {
    if (!ITEMS[baseId]) return null;
    const inv = st.inventory;
    if (inv.gear.length >= 120) return null;
    const item = { uid: `g${inv.nextUid++}`, baseId };
    inv.gear.push(item);
    return item;
  }

  function loadState() {
    const fresh = freshState();
    try {
      const raw = localStorage.getItem(M.SAVE_KEY);
      if (!raw) return fresh;
      const data = JSON.parse(raw);
      if (!data || typeof data !== 'object') return fresh;

      fresh.gold = Math.max(0, Math.floor(Number(data.gold) || 0));
      if (data.settings && typeof data.settings.sound === 'boolean') fresh.settings.sound = data.settings.sound;
      if (data.stats) {
        Object.keys(fresh.stats).forEach((key) => {
          const v = Number(data.stats[key]);
          if (Number.isFinite(v) && v >= 0) fresh.stats[key] = Math.floor(v);
        });
      }

      // Skills (legacy saves simply keep fresh defaults for new skills)
      SKILL_ORDER.forEach((id) => {
        const src = data.skills && data.skills[id];
        if (!src) return;
        const dst = fresh.skills[id];
        const def = SKILLS[id];
        const level = clamp(Math.floor(Number(src.level) || 1), 1, M.MAX_LEVEL);
        dst.level = level;
        dst.xp = Math.max(0, Math.floor(Number(src.xp) || 0));
        if (level >= M.MAX_LEVEL) dst.xp = 0;
        else if (dst.xp >= M.xpToNext(level)) dst.xp = M.xpToNext(level) - 1;
        dst.tool = clamp(Math.floor(Number(src.tool) || 0), 0, M.TOOL_MAX);
        def.tiers.forEach((t) => {
          dst.resources[t.id] = Math.max(0, Math.floor(Number(src.resources && src.resources[t.id]) || 0));
        });
        const wanted = def.tiers.find((t) => t.id === src.selected && t.req <= level);
        if (wanted) dst.selected = wanted.id;
        else dst.selected = ([...def.tiers].reverse().find((t) => t.req <= level) || def.tiers[0]).id;
      });

      // Inventory
      if (data.inventory && Array.isArray(data.inventory.gear)) {
        const inv = { gear: [], potions: {}, equipped: {}, nextUid: 1 };
        const seen = new Set();
        data.inventory.gear.forEach((g) => {
          if (!g || !ITEMS[g.baseId] || inv.gear.length >= 120) return;
          const uid = typeof g.uid === 'string' && /^g\d+$/.test(g.uid) && !seen.has(g.uid) ? g.uid : `g${inv.nextUid}`;
          seen.add(uid);
          inv.gear.push({ uid, baseId: g.baseId });
          inv.nextUid = Math.max(inv.nextUid, uidNum(uid) + 1);
        });
        POTION_ORDER.forEach((id) => {
          inv.potions[id] = Math.max(0, Math.floor(Number(data.inventory.potions && data.inventory.potions[id]) || 0));
        });
        const used = new Set();
        const eq = data.inventory.equipped || {};
        EQUIP_SLOTS.forEach((slotId) => {
          const val = eq[slotId];
          if (slotId.startsWith('potion')) {
            inv.equipped[slotId] = (val && POTIONS[val] && inv.potions[val] > 0) ? val : null;
          } else {
            const owned = val && inv.gear.find((g) => g.uid === val);
            const item = owned && ITEMS[owned.baseId];
            const wantsType = M.SLOT_TYPE[slotId];
            const isHand = wantsType === 'handR' || wantsType === 'handL';
            const fits = item && (isHand ? item.slot === 'tool' : item.slot === wantsType);
            // Two-handed items legitimately occupy both hand slots with the same uid.
            const twoHandDup = isHand && item && item.twoHanded && (inv.equipped.handR === owned.uid || inv.equipped.handL === owned.uid);
            inv.equipped[slotId] = (owned && fits && (!used.has(owned.uid) || twoHandDup)) ? owned.uid : null;
            if (inv.equipped[slotId]) used.add(owned.uid);
          }
        });
        // Every guild member carries a base hand item of each kind (they can't be sold).
        M.BASE_HAND_IDS.forEach((id) => {
          if (!ITEMS[id]) return;
          if (!inv.gear.some((g) => g.baseId === id)) inv.gear.push({ uid: `g${inv.nextUid++}`, baseId: id });
        });
        fresh.inventory = inv;
      }

      // Combat styles
      if (data.combat && typeof data.combat === 'object') {
        const c = data.combat;
        if (STYLES[c.style]) fresh.combat.style = c.style;
        STYLE_ORDER.forEach((id) => {
          const src = c.skills && c.skills[id];
          if (!src) return;
          const level = clamp(Math.floor(Number(src.level) || 1), 1, M.MAX_LEVEL);
          let xp = Math.max(0, Math.floor(Number(src.xp) || 0));
          if (level >= M.MAX_LEVEL) xp = 0;
          else if (xp >= M.xpToNext(level)) xp = M.xpToNext(level) - 1;
          fresh.combat.skills[id] = { level, xp };
        });
        const rank = combatRank(fresh);
        const foe = FOE_BY_ID[c.foe];
        fresh.combat.foe = (foe && foe.req <= rank) ? foe.id : FOES[0].id;
        fresh.combat.kills = Math.max(0, Math.floor(Number(c.kills) || 0));
        fresh.combat.deaths = Math.max(0, Math.floor(Number(c.deaths) || 0));
        const stats = combatStats(fresh);
        const rawHp = Number(c.hp);
        fresh.combat.hp = Number.isFinite(rawHp) && rawHp > 0 ? clamp(Math.round(rawHp), 1, stats.maxHp) : stats.maxHp;
        const foeHp = FOE_BY_ID[fresh.combat.foe].hp;
        const rawEnemy = Number(c.enemyHp);
        fresh.combat.enemyHp = Number.isFinite(rawEnemy) && rawEnemy > 0 && rawEnemy <= foeHp ? Math.round(rawEnemy) : foeHp;
      }

      // Navigation skill + position on the Deepwood map
      {
        const nav = fresh.navigation;
        const src = (data.navigation && typeof data.navigation === 'object') ? data.navigation : null;
        const R = (M.NAV && M.NAV.radius) || 7;
        const clampCoord = (v) => Math.max(-R, Math.min(R, Math.round(Number(v) || 0)));
        nav.x = clampCoord(src && src.x);
        nav.y = clampCoord(src && src.y);
        nav.level = clamp(Math.floor(Number(src && src.level) || 1), 1, M.MAX_LEVEL);
        nav.xp = Math.max(0, Math.floor(Number(src && src.xp) || 0));
        if (nav.level >= M.MAX_LEVEL) nav.xp = 0;
        else if (nav.xp >= M.xpToNext(nav.level)) nav.xp = M.xpToNext(nav.level) - 1;
        if (src && src.visited && typeof src.visited === 'object') {
          Object.keys(src.visited).slice(0, 900).forEach((k) => {
            const m = /^(-?\d+),(-?\d+)$/.exec(String(k));
            if (!m) return;
            const x = clampCoord(m[1]);
            const y = clampCoord(m[2]);
            // Terrain changed over updates: tiles that are open sea now
            // can't be charted — scrub them so nobody fast-travels onto water.
            if (!M.canStand(M.terrainAt(x, y))) return;
            nav.visited[`${x},${y}`] = 1;
          });
        }
        // If the saved position sits on water, relocate to the nearest standable tile.
        if (!M.canStand(M.terrainAt(nav.x, nav.y))) {
          let placed = false;
          outer:
          for (let r = 0; r <= R && !placed; r++) {
            for (let dy = -r; dy <= r; dy++) {
              for (let dx = -r; dx <= r; dx++) {
                if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
                const x = Math.max(-R, Math.min(R, nav.x + dx));
                const y = Math.max(-R, Math.min(R, nav.y + dy));
                if (M.canStand(M.terrainAt(x, y))) { nav.x = x; nav.y = y; placed = true; break outer; }
              }
            }
          }
          if (!placed) { nav.x = 0; nav.y = 0; }
        }
        nav.visited[`${nav.x},${nav.y}`] = 1;
      }

      // Leaderboard identity (Google account id once signed in, else a local id)
      if (data.net && typeof data.net === 'object') {
        if (/^[A-Za-z0-9_-]{6,32}$/.test(String(data.net.id || ''))) fresh.net.id = String(data.net.id);
        const wantedName = String(data.net.name || '').trim().slice(0, 20);
        if (wantedName) fresh.net.name = wantedName;
        if (typeof data.net.sync === 'boolean') fresh.net.sync = data.net.sync;
      }

      // Active idle task
      if (data.action && typeof data.action === 'object') {
        const a = data.action;
        let action = null;
        if (a.type === 'gather' && SKILLS[a.skillId]) {
          const s = fresh.skills[a.skillId];
          let tier = SKILLS[a.skillId].tiers.find((t) => t.id === a.tierId && t.req <= s.level);
          if (!tier) tier = [...SKILLS[a.skillId].tiers].reverse().find((t) => t.req <= s.level) || SKILLS[a.skillId].tiers[0];
          action = { type: 'gather', skillId: a.skillId, tierId: tier.id };
        } else if (a.type === 'combat') {
          const style = STYLES[a.style] ? a.style : fresh.combat.style;
          const rank = combatRank(fresh);
          const foe = FOE_BY_ID[a.foeId];
          action = { type: 'combat', style, foeId: (foe && foe.req <= rank) ? foe.id : fresh.combat.foe };
        }
        if (action) {
          const intervalMs = clamp(Math.round(Number(a.intervalMs) || 0), 500, IDLE.maxMs) || rollInterval(action.type);
          const nextAt = Number(a.nextAt);
          action.startedAt = Number.isFinite(Number(a.startedAt)) ? Number(a.startedAt) : Date.now();
          action.intervalMs = clamp(intervalMs, 500, IDLE.maxMs);
          action.paused = !!a.paused;
          action.remainingMs = clamp(Math.round(Number(a.remainingMs) || 0), 0, IDLE.maxMs);
          action.nextAt = Number.isFinite(nextAt) && nextAt > 0 ? nextAt : Date.now() + action.intervalMs;
          if (action.paused) action.nextAt = 0;
          fresh.action = action;
        }
      }
      fresh.lastSeen = Number(data.lastSeen) || Date.now();
      return fresh;
    } catch (err) {
      return fresh;
    }
  }

  M.IDLE = IDLE;
  M.SKILL_ORDER = SKILL_ORDER;
  M.rollInterval = rollInterval;
  // Plain helpers for labels: "3s", "3.5s", "4s" ... for a tier index.
  M.intervalMs = (tierIndex) => rollInterval('gather', tierIndex);
  M.intervalLabel = (tierIndex) => `${rollInterval('gather', tierIndex) / 1000}s`;
  M.freshState = freshState;
  M.loadState = loadState;
  M.starterInventory = starterInventory;
  M.gearTotals = gearTotals;
  M.combatStats = combatStats;
  M.combatRank = combatRank;
  M.addGear = addGear;
})();
