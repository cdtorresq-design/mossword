/* ============================================================
   MOSSWORD — data, rules & hand-drawn SVG art
   ============================================================ */
(function () {
  'use strict';

  const MAX_LEVEL = 100;
  const SAVE_KEY = 'mossword-save-v1';
  const TOOL_MAX = 5;
  const TOOL_COSTS = [40, 120, 240, 400, 600];
  const TOOL_XP_BONUS = 0.2;
  const HOLD_MS = 430;
  const CRIT_CHANCE = 0.1;

  // 20,000,000 XP from level 1 to 100. Per-level needs grow slowly and
  // linearly (weighted by 2L-1): ~2,041 XP for level 2, ~402,000 for the
  // final step into level 100. Rounding drift is absorbed by the last step,
  // so the grand total is exactly 20,000,000.
  const XP_TABLE = (() => {
    const t = [];
    let sum = 0;
    for (let L = 1; L <= 99; L++) { const v = Math.round(20000000 * (2 * L - 1) / 9801); t.push(v); sum += v; }
    t[98] += 20000000 - sum;
    return t;
  })();
  const xpToNext = (level) => (level >= MAX_LEVEL ? 0 : XP_TABLE[level - 1] || XP_TABLE[0]);
  const toolCost = (toolLevel) => (toolLevel >= TOOL_MAX ? null : TOOL_COSTS[toolLevel]);
  const strikeXp = (tier, tool) => Math.round(tier.xp * (1 + TOOL_XP_BONUS * tool));
  const breakXp = (tier) => Math.round(tier.xp * 2.5);
  const breakBonus = (tier, tool) => tier.bonus + tool;
  const fmt = (n) => Number(n).toLocaleString('en-US');

  /* ------------------------------------------------------------
     Skills & tiers
     ------------------------------------------------------------ */

  const SKILLS = {
    mining: {
      id: 'mining',
      name: 'Mining',
      short: 'Mining',
      nav: 'Mining',
      verb: 'Mine',
      strike: 'Strike',
      strikePast: 'Struck',
      toolName: 'Honed Pickaxe',
      toolIcon: 'pickaxe',
      icon: 'pickaxe',
      accent: '#b7e386',
      tagline: 'Break rich seams in the Gloamroot Cavern and unearth finer ores every five levels — eleven ores, from honest iron to the dark-red Crystalum.',
      description: 'Every fifth level reveals a richer ore. Iron is only the beginning.',
      sceneLabel: 'Gloamroot Cavern',
      sceneId: 'mining',
      collection: 'Ores',
      collectionOne: 'ore',
      unlockAt: 5,
      tierBlurbs: ['Sturdy, dependable, and the first ore every delver learns to love.', 'Cool silver veins that catch even the faintest lantern light.', 'A warm gleam in the dark. Prized by smiths across the valley.', 'Light as a whisper, strong as a rooted oak. Listen for its hum.', 'Deep emerald metal that grows stronger under pressure.', 'Deep blue seams that hum with a quiet electric light.', 'Earthy ochre nodules, brewed in ancient bogs and heavy with iron.', 'Pale sage crystals that ring like a small bell when struck.', 'Mirror-bright silver spears grown in perfect natural clusters.', 'Volcanic glass harder than any steel, edged in a violet sheen.', 'A dark crimson crystal that burns with its own inner light. The deepwood’s greatest treasure.'],
      tiers: [
        { id: 'iron', name: 'Iron', req: 1, symbol: 'Fe', xp: 4, hp: 8, bonus: 2, value: 2 },
        { id: 'silver', name: 'Silver', req: 5, symbol: 'Ag', xp: 8, hp: 10, bonus: 2, value: 5 },
        { id: 'gold', name: 'Gold', req: 10, symbol: 'Au', xp: 15, hp: 13, bonus: 2, value: 10 },
        { id: 'mithril', name: 'Mithril', req: 15, symbol: 'Mi', xp: 25, hp: 16, bonus: 2, value: 20 },
        { id: 'adamantite', name: 'Adamantite', req: 20, symbol: 'Ad', xp: 38, hp: 20, bonus: 2, value: 40 },
        { id: 'cobalt', name: 'Cobalt', req: 25, symbol: 'Co', xp: 55, hp: 24, bonus: 2, value: 80 },
        { id: 'limonite', name: 'Limonite', req: 30, symbol: 'Li', xp: 80, hp: 28, bonus: 2, value: 160 },
        { id: 'siderite', name: 'Siderite', req: 35, symbol: 'Si', xp: 115, hp: 32, bonus: 2, value: 320 },
        { id: 'stibnite', name: 'Stibnite', req: 40, symbol: 'St', xp: 165, hp: 36, bonus: 2, value: 640 },
        { id: 'obsidian', name: 'Obsidian', req: 45, symbol: 'Ob', xp: 235, hp: 40, bonus: 2, value: 1280 },
        { id: 'crystalum', name: 'Crystalum', req: 50, symbol: 'Cy', xp: 340, hp: 44, bonus: 2, value: 2560 }
      ],
      palette: [
        { base: '#52655c', base2: '#3d4f47', shade: '#2c3c35', light: '#8fa398', gem: '#c8d5ce', gemLight: '#f3f8f5', glow: '#b9f1cf' },
        { base: '#49626a', base2: '#37505a', shade: '#253a42', light: '#8aa6ad', gem: '#d7e7ef', gemLight: '#ffffff', glow: '#a9e3f5' },
        { base: '#62553b', base2: '#4b402b', shade: '#352d1e', light: '#a08d62', gem: '#f2c14e', gemLight: '#fff1b8', glow: '#ffd76e' },
        { base: '#376267', base2: '#294e53', shade: '#1c393e', light: '#77a9ab', gem: '#69e0d2', gemLight: '#d5fff9', glow: '#69e0d2' },
        { base: '#3b6047', base2: '#2b4b36', shade: '#1c3526', light: '#7fa888', gem: '#7fe06b', gemLight: '#e0ffd1', glow: '#8ef07a' },
        { base: '#2e4a72', base2: '#203757', shade: '#12233c', light: '#6c8fc4', gem: '#4d7fd6', gemLight: '#c4dcff', glow: '#5f9dff' },
        { base: '#6b4f2a', base2: '#52391e', shade: '#332310', light: '#a8854d', gem: '#e8b64d', gemLight: '#ffe9b0', glow: '#f2c96e' },
        { base: '#4f5c4a', base2: '#3a4538', shade: '#242d23', light: '#8b9c86', gem: '#a8bd8a', gemLight: '#e4f2cc', glow: '#bcd28a' },
        { base: '#3d444e', base2: '#2b3138', shade: '#191d22', light: '#7d8794', gem: '#b9c6d4', gemLight: '#eef4fb', glow: '#cdd9e6' },
        { base: '#23222b', base2: '#161519', shade: '#0b0b0e', light: '#4e4d59', gem: '#8a6cc8', gemLight: '#d9ccf2', glow: '#a887d9' },
        { base: '#4a1418', base2: '#330d10', shade: '#1c060a', light: '#93353d', gem: '#d42a3f', gemLight: '#ff9aa4', glow: '#ff3d55' }
      ]
    },
    woodcutting: {
      id: 'woodcutting',
      name: 'Woodcutting',
      short: 'Timber',
      nav: 'Timber',
      verb: 'Chop',
      strike: 'Chop',
      strikePast: 'Chopped',
      toolName: 'Keen Axe',
      toolIcon: 'axe',
      icon: 'axe',
      accent: '#e2b576',
      tagline: 'Fell towering trees in the Whisperwood and uncover rarer timber every five levels.',
      description: 'Six groves of timber, from homely oak to the storied elderwood.',
      sceneLabel: 'Whisperwood Grove',
      sceneId: 'woodcutting',
      collection: 'Timbers',
      collectionOne: 'log',
      unlockAt: 5,
      tierBlurbs: ['Warm, honest oak for fires, frames, and first tools.', 'Pale bark that glows softly at dusk. Light and easy to shape.', 'Graceful, springy willow prized by arrow-makers.', 'Sweet sap and flame-gold leaves. A favourite of instrument makers.', 'Dense, dark heartwood that outlives kingdoms.', 'Ancient, humming wood. Only the most patient hands may harvest it.'],
      tiers: [
        { id: 'oak', name: 'Oak', req: 1, symbol: 'Oa', xp: 4, hp: 8, bonus: 2, value: 2 },
        { id: 'birch', name: 'Birch', req: 5, symbol: 'Bi', xp: 8, hp: 10, bonus: 2, value: 5 },
        { id: 'willow', name: 'Willow', req: 10, symbol: 'Wi', xp: 15, hp: 13, bonus: 2, value: 10 },
        { id: 'maple', name: 'Maple', req: 15, symbol: 'Ma', xp: 25, hp: 16, bonus: 2, value: 20 },
        { id: 'yew', name: 'Yew', req: 20, symbol: 'Ye', xp: 38, hp: 20, bonus: 2, value: 40 },
        { id: 'elderwood', name: 'Elderwood', req: 25, symbol: 'El', xp: 55, hp: 24, bonus: 2, value: 80 }
      ],
      palette: [
        { base: '#2f7048', shade: '#1d4d33', light: '#6fae62', trunk: '#6b4a32', trunkLight: '#946b47', fruit: '#b7e386', glow: '#a8d977' },
        { base: '#4f9064', shade: '#32684a', light: '#b9dba4', trunk: '#d3d4bf', trunkLight: '#f2f1e4', fruit: '#f0e6a6', glow: '#e8f5c9' },
        { base: '#3a8672', shade: '#246050', light: '#85d0b3', trunk: '#5b4c3a', trunkLight: '#806b52', fruit: '#a5f0d6', glow: '#7fd8c4' },
        { base: '#a86135', shade: '#763f23', light: '#e9b166', trunk: '#5b3f2f', trunkLight: '#826048', fruit: '#ffd58a', glow: '#f2b56b' },
        { base: '#20694a', shade: '#123f2d', light: '#5aae78', trunk: '#49362b', trunkLight: '#6d5341', fruit: '#f2c14e', glow: '#8ddb9d' },
        { base: '#2e7068', shade: '#1c4c50', light: '#7adcd0', trunk: '#574a60', trunkLight: '#7a6b88', fruit: '#d9b8ff', glow: '#8fe7de' }
      ]
    },
    foraging: {
      id: 'foraging',
      name: 'Foraging',
      short: 'Herbs',
      nav: 'Herbs',
      verb: 'Harvest',
      strike: 'Pick',
      strikePast: 'Picked',
      toolName: 'Moonlit Sickle',
      toolIcon: 'sickle',
      icon: 'leaf',
      accent: '#7fd8b8',
      tagline: 'Wander the Mosslight Glade and gather rarer herbs and blossoms every five levels.',
      description: 'Six rare botanicals, each blooming a little deeper into the glade.',
      sceneLabel: 'Mosslight Glade',
      sceneId: 'foraging',
      collection: 'Herbs',
      collectionOne: 'herb',
      unlockAt: 5,
      tierBlurbs: ['A gentle green herb that grows between every stone.', 'Petals that hold the morning dew like tiny mirrors.', 'Luminous caps that glow brightest on moonless nights.', 'Fragrant silver-green fronds with a calming scent.', 'A pale blossom said to open only under a full moon.', 'A radiant star-shaped flower. The glade’s greatest treasure.'],
      tiers: [
        { id: 'mossleaf', name: 'Mossleaf', req: 1, symbol: 'Mo', xp: 4, hp: 8, bonus: 2, value: 2 },
        { id: 'dewbloom', name: 'Dewbloom', req: 5, symbol: 'De', xp: 8, hp: 10, bonus: 2, value: 5 },
        { id: 'glowcap', name: 'Glowcap', req: 10, symbol: 'Gl', xp: 15, hp: 13, bonus: 2, value: 10 },
        { id: 'sagefern', name: 'Sagefern', req: 15, symbol: 'Sa', xp: 25, hp: 16, bonus: 2, value: 20 },
        { id: 'moonpetal', name: 'Moonpetal', req: 20, symbol: 'Mp', xp: 38, hp: 20, bonus: 2, value: 40 },
        { id: 'starbloom', name: 'Starbloom', req: 25, symbol: 'St', xp: 55, hp: 24, bonus: 2, value: 80 }
      ],
      palette: [
        { base: '#3f8a56', light: '#8fd27c', gem: '#b9e68b', gemLight: '#f1ffd6', glow: '#b7e386', stem: '#2d6b43' },
        { base: '#3a8570', light: '#7fd4b6', gem: '#c8f5ee', gemLight: '#ffffff', glow: '#9eeadf', stem: '#2b6a5b' },
        { base: '#6f8f47', light: '#b5d27b', gem: '#e9e27a', gemLight: '#fffbc8', glow: '#f4ef9a', stem: '#546f38' },
        { base: '#4f8f78', light: '#a2cdb5', gem: '#d6e9d8', gemLight: '#f7fff8', glow: '#b5d9c8', stem: '#3a705f' },
        { base: '#3e7b72', light: '#7cc7c9', gem: '#d9c8ff', gemLight: '#f6f0ff', glow: '#d6bcff', stem: '#30626b' },
        { base: '#4b8a63', light: '#a5dd8f', gem: '#ffd76e', gemLight: '#fff6c9', glow: '#ffe3a1', stem: '#386c4d' }
      ]
    }
  };

  const SKILL_ORDER = ['mining', 'woodcutting', 'foraging'];

  const tierById = (skillId, tierId) => SKILLS[skillId].tiers.find((t) => t.id === tierId);
  const tierPalette = (skillId, index) => SKILLS[skillId].palette[index] || SKILLS[skillId].palette[0];
  const nextTier = (skillId, level) => SKILLS[skillId].tiers.find((t) => t.req > level) || null;

  /* ------------------------------------------------------------
     State
     ------------------------------------------------------------ */

  function freshState() {
    const skills = {};
    SKILL_ORDER.forEach((id) => {
      const def = SKILLS[id];
      const resources = {};
      def.tiers.forEach((t) => { resources[t.id] = 0; });
      skills[id] = { level: 1, xp: 0, tool: 0, selected: def.tiers[0].id, resources };
    });
    return {
      version: 1,
      gold: 0,
      skills,
      stats: { strikes: 0, breaks: 0, crits: 0, items: 0, goldEarned: 0 },
      settings: { sound: true }
    };
  }

  function loadState() {
    const fresh = freshState();
    try {
      const raw = localStorage.getItem(SAVE_KEY);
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
      SKILL_ORDER.forEach((id) => {
        const src = data.skills && data.skills[id];
        if (!src) return;
        const dst = fresh.skills[id];
        const level = Math.max(1, Math.min(MAX_LEVEL, Math.floor(Number(src.level) || 1)));
        dst.level = level;
        dst.xp = Math.max(0, Math.floor(Number(src.xp) || 0));
        if (level >= MAX_LEVEL) dst.xp = 0;
        else if (dst.xp >= xpToNext(level)) dst.xp = xpToNext(level) - 1;
        dst.tool = Math.max(0, Math.min(TOOL_MAX, Math.floor(Number(src.tool) || 0)));
        const def = SKILLS[id];
        def.tiers.forEach((t) => {
          const qty = Math.floor(Number(src.resources && src.resources[t.id]) || 0);
          dst.resources[t.id] = Math.max(0, qty);
        });
        const selected = tierById(id, src.selected);
        if (selected && selected.req <= level) dst.selected = selected.id;
        else {
          const best = [...def.tiers].reverse().find((t) => t.req <= level) || def.tiers[0];
          dst.selected = best.id;
        }
      });
      return fresh;
    } catch (err) {
      return fresh;
    }
  }

  /* ------------------------------------------------------------
     Icons (24px stroke icons)
     ------------------------------------------------------------ */

  const ICONS = {
    pickaxe: '<path d="M4.3 9.6c4.6-4.7 10.8-4.7 15.4 0-2.7-.7-5.2-.7-7.7 0-2.5-.7-5-.7-7.7 0Z" fill="currentColor"/><path d="M12 7.2 5.4 20.2" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
    axe: '<path d="M14.5 4.5c3 1 5 3.6 5.3 6.8L13 18.1a2.4 2.4 0 0 1-3.4 0l-2.3-2.3a2.4 2.4 0 0 1 0-3.4L14.5 4.5Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="m10 13 3.5-3.5M4 20l5-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    leaf: '<path d="M20 4C11 4 5 8 5 15c0 2 .7 3.7 2 5 5-1 13-5 13-16Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M4 21c2-6 6-10 11-13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    camp: '<path d="M3 20 12 5l9 15M7.5 20 12 12l4.5 8M12 5v6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    bag: '<path d="M5 9.5h14l1.2 9.2a1.8 1.8 0 0 1-1.8 2H5.6a1.8 1.8 0 0 1-1.8-2L5 9.5Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M8.5 9.5V8a3.5 3.5 0 0 1 7 0v1.5M9 14h6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    coin: '<circle cx="12" cy="12" r="8.5" fill="#e8b84d" stroke="#ffe6a3" stroke-width="1.5"/><circle cx="12" cy="12" r="5" fill="none" stroke="#9b6a1f" stroke-width="1.3"/><path d="M12 8.5v7M9.7 10.2h4.6M9.7 13.8h4.6" stroke="#7a4f13" stroke-width="1.2" stroke-linecap="round"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8.2 10.5V8a3.8 3.8 0 0 1 7.6 0v2.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    check: '<path d="m5 12.5 4.4 4.4L19 6.8" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>',
    sparkle: '<path d="M12 3c.8 5.2 3.8 8.2 9 9-5.2.8-8.2 3.8-9 9-.8-5.2-3.8-8.2-9-9 5.2-.8 8.2-3.8 9-9Z" fill="currentColor"/>',
    arrowRight: '<path d="M4 12h15m-5.5-5.5L19 12l-5.5 5.5" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>',
    arrowLeft: '<path d="M20 12H5m5.5-5.5L5 12l5.5 5.5" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>',
    pin: '<path d="M12 21s6.5-5.7 6.5-11A6.5 6.5 0 0 0 5.5 10c0 5.3 6.5 11 6.5 11Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="10" r="2.3" fill="currentColor"/>',
    bolt: '<path d="M13 2.5 5 13.5h5.5L9.8 21.5 19 10h-5.8l-.2-7.5Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    hammer: '<path d="m13.5 6.5 4-4 4 4-4 4M15.5 8.5 5.5 18.5a2 2 0 0 0 2.8 2.8L18.3 11.3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="m11.5 4.5 8 8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    info: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 11v5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="7.8" r="1.2" fill="currentColor"/>',
    close: '<path d="m6 6 12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
    clock: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7.2V12l3.2 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    target: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/>',
    sickle: '<path d="M19 4C10 4 4.5 9.5 5 17c5-2.6 8.7-5.4 14-13Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M5 17 3.5 21" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/>',
    chart: '<path d="M4 19V5m0 14h16M8 15l3.5-4.5 3 2.5L19 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    sprout: '<path d="M12 21v-9m0 0c0-4 3-7 7-7 0 4-3 7-7 7Zm0-2c0-3-2.4-5.5-6-5.5 0 3.2 2.4 5.5 6 5.5Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'
  };
  const icon = (name, cls) => `<svg viewBox="0 0 24 24" ${cls ? `class="${cls}" ` : ''}aria-hidden="true">${ICONS[name] || ''}</svg>`;

  /* ------------------------------------------------------------
     Art — node illustrations
     ------------------------------------------------------------ */

  function sparkle(cx, cy, size, color, opacity = 0.9) {
    return `<path d="M${cx} ${cy - size}c${size * 0.14} ${size * 0.62} ${size * 0.38} ${size * 0.86} ${size} ${size} -${size * 0.62} ${size * 0.14} -${size * 0.86} ${size * 0.38} -${size} ${size} -${size * 0.14} -${size * 0.62} -${size * 0.38} -${size * 0.86} -${size} -${size} ${size * 0.62} -${size * 0.14} ${size * 0.86} -${size * 0.38} ${size} -${size}Z" fill="${color}" opacity="${opacity}"/>`;
  }

  function oreArt(tier, index, p) {
    // Slight silhouette variety between ore tiers while keeping a shared, chunky low-poly look.
    const v = index % 3;
    const body = [
      'M36 152 43 96 74 55 122 41 161 62 185 108 174 153 141 182 78 178Z',
      'M32 150 47 90 80 58 118 46 158 68 186 112 170 158 136 181 74 176Z',
      'M39 154 41 100 70 58 116 39 162 59 182 102 177 150 144 181 82 180Z'
    ][v];
    const bigGem = [
      'M118 121 131 77 151 96 148 130 127 138Z',
      'M128 123 139 82 158 100 153 134 134 139Z',
      'M114 124 127 80 148 94 146 127 124 138Z'
    ][v];
    const bigLight = ['M131 77 134 108 118 121Z', 'M139 82 143 111 128 123Z', 'M127 80 131 111 114 124Z'][v];
    const bigDark = ['M134 108 151 96 148 130 127 138Z', 'M143 111 158 100 153 134 134 139Z', 'M131 111 148 94 146 127 124 138Z'][v];
    const sparkA = [[171, 73, 8], [68, 72, 8], [165, 76, 9]][v];
    const sparkB = [[61, 121, 5], [170, 131, 5], [64, 118, 5]][v];
    return `<svg viewBox="0 0 220 220" aria-hidden="true">
      <ellipse cx="110" cy="189" rx="74" ry="10" fill="#020805" opacity=".55"/>
      <ellipse cx="110" cy="122" rx="88" ry="82" fill="${p.glow}" opacity=".08"/>
      <path d="${body}" fill="${p.base}"/>
      <path d="M36 152 43 96 74 55 104 91 88 151 64 166Z" fill="${p.base2}"/>
      <path d="M104 91 122 41 161 62 185 108 150 122 126 104Z" fill="${p.shade}"/>
      <path d="M88 151 126 104 150 122 174 153 141 182 78 178Z" fill="${p.shade}" opacity=".72"/>
      <path d="M36 152 64 166 88 151 78 178Z" fill="${p.light}" opacity=".22"/>
      <path d="M74 55 104 91 86 108 62 86Z" fill="${p.light}" opacity=".28"/>
      <path d="M122 41 135 76 118 94 104 91Z" fill="${p.light}" opacity=".22"/>
      <path d="M150 122 174 153 141 182 128 149Z" fill="${p.base}" opacity=".42"/>
      <path d="M43 96 74 55c8-4 16-7 25-9-14 7-25 17-32 31l-9 30Z" fill="${p.light}" opacity=".2"/>
      <path d="M62 68c8-8 21-10 29-5 6 4 7 10 1 14-6 3-11 2-16 6-5 3-12 1-14-5-1-4-1-7 0-10Z" fill="#4d8b4d" opacity=".9"/>
      <path d="M84 77c7-4 16-3 20 2 3 4 1 8-5 9-7 1-12-1-15-5-2-2-2-4 0-6Z" fill="#6fb15f" opacity=".75"/>
      <path d="M119 43c7-3 17-2 23 2-6 2-11 3-16 4-4 1-7 0-7-2 0-2 0-3 0-4Z" fill="#4d8b4d" opacity=".7"/>
      <path d="${bigGem}" fill="${p.gem}"/>
      <path d="${bigLight}" fill="${p.gemLight}"/>
      <path d="${bigDark}" fill="${p.shade}" opacity=".62"/>
      <path d="m123 111 8 2-3 9-8-3Z" fill="${p.gemLight}" opacity=".85"/>
      <path d="M76 127 84 99 97 116 88 134Z" fill="${p.gem}"/>
      <path d="M84 99 87 117 76 127Z" fill="${p.gemLight}" opacity=".9"/>
      <path d="M87 117 97 116 88 134Z" fill="${p.shade}" opacity=".45"/>
      <path d="M157 147 164 127 175 141 168 156Z" fill="${p.gem}" opacity=".92"/>
      <path d="M164 127 167 143 157 147Z" fill="${p.gemLight}" opacity=".85"/>
      <path d="M152 159 156 151 162 158 158 165Z" fill="${p.gemLight}" opacity=".65"/>
      ${sparkle(sparkA[0], sparkA[1], sparkA[2], p.glow, 0.95)}
      ${sparkle(sparkB[0], sparkB[1], sparkB[2], p.glow, 0.75)}
      ${sparkle(48, 148, 4, p.glow, 0.5)}
      <circle cx="118" cy="166" r="2" fill="${p.glow}" opacity=".65"/>
      <circle cx="164" cy="178" r="1.6" fill="${p.glow}" opacity=".45"/>
    </svg>`;
  }

  function treeArt(tier, index, p) {
    const big = index >= 4;
    const fruit = [];
    const spots = [[92, 74], [130, 92], [118, 58], [72, 108], [148, 112]];
    spots.forEach((s, i) => {
      if (i <= Math.min(4, index)) fruit.push(`<circle cx="${s[0]}" cy="${s[1]}" r="${big ? 4.6 : 4}" fill="${p.fruit}" opacity=".92"/>`);
    });
    const canopy = big
      ? `<path d="M110 22c28 0 47 17 48 38 22 0 38 16 38 35 0 20-17 35-40 35-11 13-28 20-46 20s-35-7-46-20c-23 0-40-15-40-35 0-19 16-35 38-35 1-21 20-38 48-38Z" fill="${p.base}"/>
         <path d="M110 22c-28 0-47 17-48 38-22 0-38 16-38 35 0 20 17 35 40 35 11 13 28 20 46 20V22Z" fill="${p.shade}" opacity=".62"/>
         <path d="M75 65c8-16 24-27 43-29-14 8-24 19-29 34-3 8-17 4-14-5Z" fill="${p.light}" opacity=".55"/>
         <path d="M128 118c10-8 20-19 23-33 2-9 16-5 13 5-4 17-16 31-31 39-8 5-13-7-5-11Z" fill="${p.light}" opacity=".38"/>`
      : `<path d="M110 28c25 0 43 16 44 36 20 0 34 15 34 32 0 18-15 32-36 32-10 12-26 18-42 18s-32-6-42-18c-21 0-36-14-36-32 0-17 14-32 34-32 1-20 19-36 44-36Z" fill="${p.base}"/>
         <path d="M110 28c-25 0-43 16-44 36-20 0-34 15-34 32 0 18 15 32 36 32 10 12 26 18 42 18V28Z" fill="${p.shade}" opacity=".6"/>
         <path d="M78 67c7-14 21-24 38-27-13 8-21 19-25 31-3 7-16 4-13-4Z" fill="${p.light}" opacity=".52"/>
         <path d="M128 111c8-7 17-17 19-29 2-8 14-4 12 4-4 15-14 27-27 34-7 4-11-6-4-9Z" fill="${p.light}" opacity=".35"/>`;
    return `<svg viewBox="0 0 220 220" aria-hidden="true">
      <ellipse cx="110" cy="191" rx="66" ry="10" fill="#020805" opacity=".55"/>
      <ellipse cx="110" cy="112" rx="92" ry="86" fill="${p.glow}" opacity=".08"/>
      <path d="M69 202c9-20 14-32 14-50 0-25 3-42 8-62l38 0c5 22 8 40 9 63 1 18 6 30 14 49-22 6-61 6-83 0Z" fill="${p.trunk}"/>
      <path d="M92 201c4-21 7-37 8-55 1-21 2-38 5-55h9c2 19 3 37 4 56 1 19 4 35 8 54-11 3-23 3-34 0Z" fill="${p.trunkLight}" opacity=".55"/>
      <path d="M74 170c-9 3-15 8-19 16 10-1 18-4 24-11Zm64 4c8 3 14 8 18 15-9-1-16-4-22-10Z" fill="${p.trunk}"/>
      <path d="M107 111c0-12-3-23-9-33m15 31c4-12 10-21 19-29" fill="none" stroke="${p.trunk}" stroke-width="7" stroke-linecap="round"/>
      ${canopy}
      ${fruit.join('')}
      <path d="M151 76c9-10 23-9 33-2-10 0-18 3-24 9-5 4-13 0-9-7Zm-78 40c-9-5-19-3-26 4 8-1 14 1 19 5 5 3 12-4 7-9Z" fill="${p.light}" opacity=".7"/>
      ${sparkle(54, 80, 7, p.glow, 0.85)}
      ${sparkle(166, 140, 6, p.glow, 0.72)}
      ${sparkle(175, 58, 4.5, p.glow, 0.55)}
      <circle cx="48" cy="148" r="2.2" fill="${p.glow}" opacity=".6"/>
      <circle cx="168" cy="176" r="1.8" fill="${p.glow}" opacity=".45"/>
      <path d="M167 192c4-9 12-10 16-16-2 8-7 13-16 16Zm-112 2c-3-8-10-10-14-17 8 2 13 7 14 17Z" fill="${p.base}" opacity=".8"/>
    </svg>`;
  }

  function herbArt(tier, index, p) {
    if (tier.id === 'glowcap') {
      return `<svg viewBox="0 0 220 220" aria-hidden="true">
        <ellipse cx="110" cy="189" rx="70" ry="10" fill="#020805" opacity=".55"/>
        <ellipse cx="110" cy="116" rx="90" ry="84" fill="${p.glow}" opacity=".1"/>
        <path d="M63 190c-2-22 1-40 8-58 4-10 17-6 16 4-3 18-4 35-3 54Z" fill="#d9e3c8"/>
        <path d="M139 190c2-26 4-52 0-76-2-10 12-13 16-2 7 22 8 49 8 78Z" fill="#c8d4b7"/>
        <path d="M63 190c-2-22 1-40 8-58 4-10 17-6 16 4-3 18-4 35-3 54Z" fill="#93a685" opacity=".35"/>
        <path d="M46 126c0-24 19-44 46-44 28 0 48 20 48 44 0 11-9 17-22 17H68c-13 0-22-6-22-17Z" fill="${p.gem}"/>
        <path d="M46 126c0-24 19-44 46-44 11 0 21 3 29 9-9 2-17 9-22 18-7 13-17 21-31 23-12 2-22 1-22-6Z" fill="${p.gemLight}" opacity=".75"/>
        <path d="M94 82c28 0 48 20 48 44 0 11-9 17-22 17h-24c13-8 19-24 15-40-2-9-9-16-17-21Z" fill="${p.base}" opacity=".45"/>
        <path d="M124 145c2-28 3-56 4-84 1-10 16-9 16 1 0 29-1 57-4 85Z" fill="#d9e3c8"/>
        <path d="M100 150c0-30-11-58-26-84-5-9 5-17 13-9 20 22 33 52 35 84Z" fill="${p.base}"/>
        <path d="M122 149c-8-29-11-59-8-90 1-10 15-11 16-1 3 31 4 61 8 90Z" fill="${p.gem}"/>
        <path d="M122 149c-8-29-11-59-8-90 1-10 15-11 16-1 2 18 3 35 4 52-3-1-6-1-8 1-2 12-3 25-4 38Z" fill="${p.gemLight}" opacity=".7"/>
        <ellipse cx="128" cy="72" rx="7" ry="4" fill="${p.gemLight}" opacity=".9" transform="rotate(-25 128 72)"/>
        <ellipse cx="92" cy="100" rx="7" ry="4" fill="${p.gemLight}" opacity=".8" transform="rotate(35 92 100)"/>
        <ellipse cx="156" cy="101" rx="6" ry="3.5" fill="${p.gemLight}" opacity=".75" transform="rotate(-35 156 101)"/>
        <ellipse cx="72" cy="115" rx="5" ry="3" fill="${p.gemLight}" opacity=".65" transform="rotate(20 72 115)"/>
        ${sparkle(52, 58, 8, p.glow, 0.9)}
        ${sparkle(174, 142, 6, p.glow, 0.78)}
        ${sparkle(150, 42, 4.5, p.glow, 0.6)}
        <circle cx="42" cy="156" r="2.2" fill="${p.glow}" opacity=".65"/>
        <circle cx="180" cy="82" r="2" fill="${p.glow}" opacity=".5"/>
      </svg>`;
    }
    const bigBloom = index >= 4;
    let blooms = '';
    const bloomAt = (x, y, r, main = true) => {
      let petals = '';
      for (let i = 0; i < 5; i++) {
        const a = (i * 72 - 90) * Math.PI / 180;
        const px = x + Math.cos(a) * r * 0.72;
        const py = y + Math.sin(a) * r * 0.72;
        petals += `<ellipse cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" rx="${(r * 0.56).toFixed(1)}" ry="${(r * 0.4).toFixed(1)}" fill="${main ? p.gem : p.gemLight}" transform="rotate(${i * 72} ${px.toFixed(1)} ${py.toFixed(1)})" opacity="${main ? 0.96 : 0.8}"/>`;
      }
      return `${petals}<circle cx="${x}" cy="${y}" r="${(r * 0.38).toFixed(1)}" fill="${p.gemLight}"/><circle cx="${x}" cy="${y}" r="${(r * 0.18).toFixed(1)}" fill="${p.glow}"/>`;
    };
    return `<svg viewBox="0 0 220 220" aria-hidden="true">
      <ellipse cx="110" cy="190" rx="68" ry="10" fill="#020805" opacity=".55"/>
      <ellipse cx="110" cy="118" rx="90" ry="84" fill="${p.glow}" opacity=".09"/>
      <path d="M92 190c4-28 12-52 22-72m-18 40c-14-10-25-24-32-41m42 25c11-14 22-28 34-39" fill="none" stroke="${p.stem}" stroke-width="5" stroke-linecap="round"/>
      <path d="M61 128c-18 2-28-9-32-23 16-2 28 5 32 23Zm14 -22c-12-12-12-28-4-41 11 10 14 25 4 41Zm49 19c14-12 31-14 44-8-7 13-23 19-44 8Zm-15 15c14-6 29-2 36 10-13 7-27 3-36-10Z" fill="${p.base}"/>
      <path d="M61 128c-10-8-18-14-24-17 9 0 18 5 24 17Zm14-22c-2-13 0-25 4-30 1 11 1 21-4 30Z" fill="${p.light}" opacity=".65"/>
      <path d="M124 125c9-4 19-4 25-3-6 4-15 6-25 3Zm-15 15c8-1 17 1 22 6-8 1-16 0-22-6Z" fill="${p.light}" opacity=".6"/>
      <path d="M110 190c-4-22-4-42 0-62 3 20 3 40 0 62Z" fill="${p.light}" opacity=".5"/>
      ${bloomAt(112, 108, bigBloom ? 22 : 19, true)}
      ${bloomAt(70, 121, 13, false)}
      ${bloomAt(150, 134, 14, false)}
      ${bigBloom ? bloomAt(166, 88, 12, false) : ''}
      ${bigBloom ? bloomAt(56, 86, 10, false) : ''}
      ${sparkle(48, 58, bigBloom ? 8 : 6.5, p.glow, 0.9)}
      ${sparkle(176, 122, 6, p.glow, 0.78)}
      ${sparkle(148, 54, 4.5, p.glow, 0.55)}
      <circle cx="34" cy="154" r="2.2" fill="${p.glow}" opacity=".62"/>
      <circle cx="186" cy="170" r="1.8" fill="${p.glow}" opacity=".48"/>
    </svg>`;
  }

  function nodeArt(skillId, tier, index) {
    const p = tierPalette(skillId, index);
    if (skillId === 'mining') return oreArt(tier, index, p);
    if (skillId === 'woodcutting') return treeArt(tier, index, p);
    return herbArt(tier, index, p);
  }

  /* ------------------------------------------------------------
     Art — scene backdrops
     ------------------------------------------------------------ */

  function sceneArt(kind) {
    if (kind === 'mining') {
      return `<svg class="scene-backdrop" viewBox="0 0 800 520" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <defs>
          <radialGradient id="ms-glow" cx="50%" cy="62%" r="55%"><stop offset="0" stop-color="#3f8f5b" stop-opacity=".36"/><stop offset="1" stop-color="#06140d" stop-opacity="0"/></radialGradient>
          <linearGradient id="ms-arch" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d2b1d"/><stop offset="1" stop-color="#071810"/></linearGradient>
          <linearGradient id="ms-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d2f5a2" stop-opacity=".14"/><stop offset="1" stop-color="#d2f5a2" stop-opacity="0"/></linearGradient>
        </defs>
        <rect width="800" height="520" fill="url(#ms-glow)"/>
        <path d="M0 520V205c72-65 138-23 199-77 61-55 128-82 201-82s140 27 201 82c61 54 127 12 199 77v315Z" fill="url(#ms-arch)" opacity=".72"/>
        <path d="M170 520c15-97 68-181 142-234M630 520c-15-97-68-181-142-234" fill="none" stroke="#1d4a33" stroke-width="2" opacity=".4" stroke-dasharray="3 9"/>
        <path d="M400 0h210l-30 58-28 54-24-42-20 30-26-78-20 40-24-62Z" fill="#05130d" opacity=".92"/>
        <path d="M0 0h230l40 64 28 52 30-32 24 44 22-28 30 58 28-52 24 22 26-54 30 38 24-46 24 24 26-44 28 34 34-36 26 22 28-36 30 34 40-30V0Z" fill="#06160f"/>
        <path d="M14 46c10 42 14 88 16 134 2 45 8 80 20 104 14-26 24-66 30-112 6-46 6-88 0-126Z" fill="#0b2117" opacity=".92"/>
        <path d="M126 28c15 28 24 62 27 99 4 39 2 74-6 105-12-30-23-67-29-105-6-36-5-70 8-99Z" fill="#123123" opacity=".55"/>
        <path d="M642 30c9 40 10 82 4 122-6 39-16 75-30 108-12-27-18-62-20-101-2-48 8-94 24-132Z" fill="#0c2318" opacity=".8"/>
        <path d="M742 44c9 44 10 88 5 130-4 38-13 66-23 88-11-25-18-61-19-102-2-40 6-82 20-122Z" fill="#132f20" opacity=".55"/>
        <path d="M0 340c54-24 90-32 138-24 30 5 44 34 56 70 8 26 20 54 44 82l16 52H0Z" fill="#04110b"/>
        <path d="M800 325c-60-22-102-22-148-12-32 7-48 34-62 70-10 26-24 61-52 95l-12 42h274Z" fill="#04110b"/>
        <path d="M0 452c118-20 242-22 388-8 168 16 286 14 412-10v86H0Z" fill="#071a11"/>
        <path d="M0 486c140-12 240-8 380 2 155 11 280 6 420-14v46H0Z" fill="#04110b"/>
        <g opacity=".55" fill="#4d9b65">
          <path d="M64 300c9-3 15 2 14 11-2 8-8 14-15 13 5-7 6-15 1-24Z"/>
          <path d="M222 80c7-2 12 2 11 9-1 6-6 10-11 10 4-6 4-12 0-19Z" opacity=".6"/>
          <path d="M722 366c-9-4-16 1-16 10 1 8 7 15 15 15-5-8-5-16 1-25Z"/>
          <path d="M590 62c6-2 11 2 10 8-1 6-5 9-10 9 4-5 4-11 0-17Z" opacity=".6"/>
        </g>
        <g opacity=".8">
          <circle cx="104" cy="404" r="3" fill="#b9f1cf"/><circle cx="134" cy="430" r="1.8" fill="#b9f1cf" opacity=".6"/>
          <circle cx="694" cy="398" r="2.6" fill="#b9f1cf"/><circle cx="664" cy="438" r="1.6" fill="#b9f1cf" opacity=".6"/>
          <circle cx="410" cy="34" r="2" fill="#d2f5a2" opacity=".5"/><circle cx="370" cy="50" r="1.4" fill="#d2f5a2" opacity=".4"/>
        </g>
        <path d="M330 0h140L408 520H392Z" fill="url(#ms-beam)" opacity=".5"/>
      </svg>`;
    }
    if (kind === 'woodcutting') {
      return `<svg class="scene-backdrop" viewBox="0 0 800 520" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <defs>
          <radialGradient id="ws-glow" cx="50%" cy="50%" r="58%"><stop offset="0" stop-color="#d8a866" stop-opacity=".2"/><stop offset="1" stop-color="#07160f" stop-opacity="0"/></radialGradient>
          <linearGradient id="ws-haze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a8d977" stop-opacity="0"/><stop offset=".7" stop-color="#7fb77a" stop-opacity=".13"/><stop offset="1" stop-color="#07160f" stop-opacity="0"/></linearGradient>
        </defs>
        <rect width="800" height="520" fill="url(#ws-glow)"/>
        <g fill="#0c281a" opacity=".8">
          <path d="M50 340 50 210 76 150 58 170 88 100 68 128 100 70 118 112 142 92 126 142 156 128 128 188 148 176 130 240 136 340Z"/>
          <path d="M660 340 660 220 642 178 670 196 650 138 680 166 706 92 730 156 754 132 736 190 764 176 744 238 752 340Z"/>
          <path d="M0 340 0 170 22 130 14 168 40 110 58 170 78 148 64 210 82 198 62 270 68 340Z" opacity=".7"/>
          <path d="M800 340 800 150 780 120 766 160 748 100 730 158 712 136 724 200 704 188 724 268 720 340Z" opacity=".7"/>
        </g>
        <g fill="#123624" opacity=".7">
          <path d="M170 350 170 250 154 212 176 228 160 176 184 202 206 138 226 194 248 168 232 222 254 210 238 262 244 350Z"/>
          <path d="M560 360 560 260 540 222 568 240 550 186 574 210 598 128 620 196 644 166 628 226 650 214 632 272 640 360Z"/>
        </g>
        <rect y="190" width="800" height="220" fill="url(#ws-haze)"/>
        <g opacity=".75">
          <circle cx="70" cy="60" r="2.5" fill="#d2f5a2"/><circle cx="150" cy="110" r="1.8" fill="#d2f5a2" opacity=".6"/>
          <circle cx="300" cy="70" r="1.8" fill="#f2d38a" opacity=".6"/><circle cx="470" cy="52" r="2.4" fill="#d2f5a2" opacity=".7"/>
          <circle cx="640" cy="110" r="2" fill="#f2d38a" opacity=".7"/><circle cx="720" cy="60" r="1.6" fill="#d2f5a2" opacity=".5"/>
          <circle cx="390" cy="130" r="1.6" fill="#f2d38a" opacity=".45"/><circle cx="560" cy="180" r="1.9" fill="#d2f5a2" opacity=".35"/>
        </g>
        <path d="M0 372c100-30 200-18 282-4 34 6 60 12 118 12 58 0 86-8 122-14 90-16 184-22 278 6v148H0Z" fill="#0a2015"/>
        <path d="M0 432c130-16 240-16 390-2 140 14 270 16 410-4v94H0Z" fill="#07180f"/>
        <g fill="#06160e">
          <path d="M0 520V390c20-12 38-12 54 2 12 10 18 26 22 46 4 18 10 40 22 58l10 24Zm800 0V382c-26-14-48-8-64 12-12 16-18 36-22 62-3 24-10 44-24 64Z"/>
          <path d="M28 440c8-34 20-52 36-58 8 22 6 44-6 66-4 8-12 10-18 6-8-4-13-8-12-14Zm744 8c-6-38-20-58-38-64-8 22-6 46 6 70 5 9 14 10 21 5 6-3 12-6 11-11Z" fill="#0d281b" opacity=".8"/>
        </g>
        <g fill="#0a2015">
          <path d="M108 520c4-24-2-45 10-69 5 11 10 16 10 30 5-12 12-17 20-25-2 20-8 30-12 48-2 8-4 12-6 16Zm562 0c-2-22 4-41-4-62-7 10-11 19-12 32-6-9-12-14-20-19 2 20 8 34 14 49Z"/>
        </g>
      </svg>`;
    }
    return `<svg class="scene-backdrop" viewBox="0 0 800 520" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <radialGradient id="fs-glow" cx="50%" cy="50%" r="58%"><stop offset="0" stop-color="#69c9aa" stop-opacity=".24"/><stop offset="1" stop-color="#07160f" stop-opacity="0"/></radialGradient>
        <linearGradient id="fs-haze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9ce3c5" stop-opacity=".04"/><stop offset=".7" stop-color="#7fd8b8" stop-opacity=".14"/><stop offset="1" stop-color="#07160f" stop-opacity="0"/></linearGradient>
      </defs>
      <rect width="800" height="520" fill="url(#fs-glow)"/>
      <circle cx="612" cy="96" r="44" fill="#d9f5d0" opacity=".1"/>
      <circle cx="612" cy="96" r="24" fill="#e9fbd9" opacity=".2"/>
      <g fill="#0c2a1d" opacity=".78">
        <path d="M-20 400c40-120 72-188 110-250 12 26 16 50 14 78 18-26 38-42 62-62 2 38-4 72-16 104 26-18 52-28 82-34-22 48-46 92-82 128l20 36Z"/>
        <path d="M820 400c-40-120-72-188-110-250-12 26-16 50-14 78-18-26-38-42-62-62-2 38 4 72 16 104-26-18-52-28-82-34 22 48 46 92 82 128l-20 36Z"/>
      </g>
      <g fill="#123927" opacity=".62">
        <path d="M110 430c24-96 52-152 92-206 8 26 6 52 0 78 20-18 42-30 68-42-10 40-26 74-50 104 24-10 48-14 72-12-30 38-64 66-104 86Z"/>
        <path d="M690 430c-24-96-52-152-92-206-8 26-6 52 0 78-20-18-42-30-68-42 10 40 26 74 50 104-24-10-48-14-72-12 30 38 64 66 104 86Z"/>
      </g>
      <rect y="200" width="800" height="220" fill="url(#fs-haze)"/>
      <g opacity=".82">
        <circle cx="92" cy="70" r="2.2" fill="#d2f5a2"/><circle cx="182" cy="136" r="1.6" fill="#d2f5a2" opacity=".6"/>
        <circle cx="322" cy="80" r="1.8" fill="#e9fbd9" opacity=".65"/><circle cx="474" cy="66" r="2.4" fill="#d2f5a2" opacity=".7"/>
        <circle cx="528" cy="148" r="1.7" fill="#d2f5a2" opacity=".6"/><circle cx="716" cy="192" r="2" fill="#e9fbd9" opacity=".55"/>
        <circle cx="390" cy="152" r="1.5" fill="#d2f5a2" opacity=".45"/><circle cx="248" cy="184" r="1.8" fill="#d2f5a2" opacity=".35"/>
      </g>
      <path d="M0 372c110-26 214-22 310-6 34 6 56 12 90 12 36 0 62-6 98-14 102-22 214-22 302 4v152H0Z" fill="#0a2318"/>
      <path d="M0 436c140-18 252-14 394 0 140 14 266 12 406-10v94H0Z" fill="#07190f"/>
      <g fill="#06160e">
        <path d="M0 520V384c22-12 42-10 58 6 12 12 18 30 24 52 4 20 10 42 24 62l12 16Zm800 0V388c-22-16-44-14-60 4-12 14-18 34-22 58-4 24-12 46-26 70Z"/>
        <path d="M28 446c4-32 14-52 32-62 10 20 10 42 2 66-4 8-12 12-20 8-7-3-14-6-14-12Zm746 4c-4-36-16-58-34-66-10 20-10 44-2 68 4 10 12 12 20 9 7-3 16-6 16-11Z" fill="#0e2c1e" opacity=".8"/>
      </g>
      <g fill="#0a2318">
        <path d="M86 520c2-26-4-48 8-70 6 10 10 18 11 30 6-10 14-16 24-22-4 22-10 34-16 50-2 6-4 10-6 12Zm622 0c-2-24 4-42-4-64-7 10-11 18-12 30-6-10-14-16-24-20 4 20 10 34 16 50 2 2 4 4 6 4Z"/>
      </g>
    </svg>`;
  }

  /* ------------------------------------------------------------
     Art — hero illustration
     ------------------------------------------------------------ */

  function heroArt() {
    return `<svg viewBox="0 0 540 450" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id="hero-glow" cx="50%" cy="58%" r="52%"><stop offset="0" stop-color="#a8e07f" stop-opacity=".5"/><stop offset=".5" stop-color="#4e9a63" stop-opacity=".2"/><stop offset="1" stop-color="#0b2116" stop-opacity="0"/></radialGradient>
        <linearGradient id="hero-rock" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#28553d"/><stop offset=".55" stop-color="#143626"/><stop offset="1" stop-color="#0a1f15"/></linearGradient>
        <linearGradient id="hero-rock2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#356a4b"/><stop offset="1" stop-color="#123223"/></linearGradient>
        <linearGradient id="hero-gem" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e6ffc2"/><stop offset=".45" stop-color="#9fdc79"/><stop offset="1" stop-color="#3d9a67"/></linearGradient>
        <linearGradient id="hero-gem2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8ad6a3"/><stop offset="1" stop-color="#2b7a5b"/></linearGradient>
        <linearGradient id="hero-wood" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b98b5e"/><stop offset="1" stop-color="#6b4a2e"/></linearGradient>
        <linearGradient id="hero-steel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eef5e8"/><stop offset=".5" stop-color="#aebfb3"/><stop offset="1" stop-color="#6d8577"/></linearGradient>
        <filter id="hero-blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="14"/></filter>
      </defs>

      <circle cx="278" cy="242" r="198" fill="url(#hero-glow)"/>
      <g opacity=".7">
        <circle cx="74" cy="92" r="2.6" fill="#d2f5a2"/><circle cx="118" cy="132" r="1.6" fill="#d2f5a2"/>
        <circle cx="468" cy="72" r="2.2" fill="#f2d38a"/><circle cx="504" cy="140" r="1.7" fill="#d2f5a2"/>
        <circle cx="422" cy="46" r="1.6" fill="#d2f5a2"/><circle cx="186" cy="56" r="1.8" fill="#f2d38a"/>
      </g>
      <g opacity=".5" stroke="#9cd07a" stroke-width="1.4" stroke-linecap="round">
        <path d="M90 174v10M85 179h10"/><path d="M452 190v8M448 194h8"/>
      </g>

      <!-- distant ridge -->
      <path d="M28 398 96 270l62 58 76-146 98 148 58-76 88 144Z" fill="#0f2b1d" opacity=".7"/>
      <path d="M160 236 234 182l50 76-64-34-28 24Z" fill="#234b35" opacity=".55"/>

      <!-- main crag -->
      <path d="M70 408 88 316 130 266 160 176 232 92 286 66 344 100 394 164 420 250 468 292 492 408Z" fill="url(#hero-rock)"/>
      <path d="M286 66 344 100 394 164 370 204 322 166 294 110Z" fill="url(#hero-rock2)" opacity=".9"/>
      <path d="M160 176 232 92 286 66 294 110 254 154 214 200 150 238Z" fill="#2e6144" opacity=".62"/>
      <path d="M420 250 468 292 492 408 392 408 380 318Z" fill="#0d291b" opacity=".92"/>
      <path d="M70 408 88 316 130 266 150 238 174 330 168 408Z" fill="#0b2317" opacity=".92"/>
      <path d="M254 154 294 110 322 166 370 204 392 408 256 408 232 270Z" fill="#06170f"/>
      <path d="M232 270 254 154 274 242 266 408 192 408Z" fill="#081c12" opacity=".85"/>

      <!-- cave mouth shapes / stalactites -->
      <path d="M258 156 286 122l34 22 24 44-22 22-24-26-20 34-22-28Z" fill="#05130d"/>
      <path d="M300 408c-8-64-2-112 22-148 20-30 50-28 68 4 18 34 24 86 18 144Z" fill="#04110b"/>
      <path d="M322 194c8-6 18-4 24 6 8 12 12 28 13 44-10-14-19-21-29-22-9-1-16 8-14 2 3-12 2-24 6-30Z" fill="#0f3021" opacity=".8"/>

      <!-- glowing crystals inside cave -->
      <g style="filter: drop-shadow(0 0 18px rgba(168, 224, 127, .65))">
        <path d="M330 398 322 342 342 286 362 344 352 398Z" fill="url(#hero-gem)"/>
        <path d="M342 286 346 354 330 398 322 342Z" fill="#e6ffc2" opacity=".55"/>
        <path d="M352 398 362 344 380 380 372 400Z" fill="#2e8360"/>
        <path d="M300 400 294 362 310 326 322 366 314 400Z" fill="url(#hero-gem2)"/>
        <path d="M310 326 313 372 300 400 294 362Z" fill="#9fe8b8" opacity=".5"/>
        <path d="M370 400 364 370 378 340 392 374 384 402Z" fill="url(#hero-gem2)" opacity=".95"/>
        <path d="M298 422 292 398 302 380 310 402 304 422Z" fill="#57b684" opacity=".9"/>
        <path d="M396 418 394 396 406 376 416 402 408 420Z" fill="#3d946b" opacity=".9"/>
      </g>
      <ellipse cx="342" cy="418" rx="86" ry="14" fill="#a8e07f" opacity=".16" filter="url(#hero-blur)"/>

      <!-- mossy ledge -->
      <path d="M30 412c74-24 148-24 226-12 84 12 154 16 254-4v36H30Z" fill="#0a2015"/>
      <path d="M42 404c26-10 52-12 84-8 28 4 44 12 46 20-38 4-90 2-130-6Z" fill="#3e7d4d"/>
      <path d="M156 394c20-12 48-12 72-4 16 6 24 14 26 22-34 2-68-2-98-10Z" fill="#4e9258" opacity=".9"/>
      <path d="M382 404c30-12 66-12 102-2 16 4 28 8 36 14-44 8-96 6-138-2Z" fill="#3e7d4d"/>
      <path d="M76 392c8-18 4-34-8-46 2 18-2 30-14 42Zm24-6c2-16 12-28 26-34-4 14-12 24-26 34Z" fill="#74b86a"/>
      <path d="M430 404c2-20 12-36 28-44-2 20-10 34-28 44Zm-16-4c4-14 2-28-8-38 0 16-4 26-12 36Z" fill="#74b86a" opacity=".85"/>

      <!-- planted pickaxe -->
      <g transform="translate(-44 8) rotate(13 420 340)">
        <path d="M286 402 432 170" stroke="url(#hero-wood)" stroke-width="13" stroke-linecap="round"/>
        <path d="M292 396 430 177" stroke="#e3bd86" stroke-width="3" stroke-linecap="round" opacity=".5"/>
        <path d="M378 132c30-10 62-12 96-4 22 5 42 14 58 28-34-8-66-10-98-6-22 3-42 8-60 16-8 4-16 2-18-6-2-10 8-23 22-28Z" fill="url(#hero-steel)"/>
        <path d="M388 150c34-14 74-16 108-8-14 4-36 8-58 12-20 4-38 8-52 14-8 3-16 0-16-8 0-4 8-8 18-10Z" fill="#f5faf1" opacity=".55"/>
        <path d="M384 138c26-8 56-10 84-6-26 2-54 8-78 18Z" fill="#587466" opacity=".6"/>
        <rect x="286" y="382" width="40" height="16" rx="8" fill="#3c7150" transform="rotate(-56 306 390)"/>
      </g>
      <path d="M382 408c10-10 28-10 38-2 6 6 4 12-6 14-10 2-24 0-32-12Z" fill="#071a11"/>
      <path d="M370 414c8-14 14-24 16-38 4 16 2 28-6 42Zm40-2c10-8 22-10 34-8-10 6-20 10-34 8Z" fill="#8bcf7c" opacity=".8"/>

      <!-- floating embers / leaves -->
      <g class="float">
        <path d="M150 182c10-8 22-8 30-2-8 6-18 8-30 2Z" fill="#b7e386"/>
        <path d="M434 232c8-6 18-6 24-2-6 5-15 7-24 2Z" fill="#e2b576"/>
      </g>
      <g class="float-2">
        <path d="M96 270c7-6 16-6 22-2-5 5-13 6-22 2Z" fill="#7fd8b8"/>
        <path d="M470 300c9-7 20-7 27-2-7 6-17 7-27 2Z" fill="#b7e386" opacity=".8"/>
      </g>
      <g class="float-3">
        <circle cx="204" cy="140" r="4" fill="#d2f5a2" opacity=".85"/>
        <circle cx="392" cy="88" r="3" fill="#e8b84d" opacity=".8"/>
        <circle cx="116" cy="220" r="2.6" fill="#d2f5a2" opacity=".7"/>
      </g>
    </svg>`;
  }

  /* ------------------------------------------------------------
     Exports
     ------------------------------------------------------------ */

  window.Mossword = {
    MAX_LEVEL, SAVE_KEY, TOOL_MAX, TOOL_COSTS, TOOL_XP_BONUS, HOLD_MS, CRIT_CHANCE,
    xpToNext, toolCost, strikeXp, breakXp, breakBonus, fmt,
    SKILLS, SKILL_ORDER, tierById, tierPalette, nextTier,
    freshState, loadState, icon, nodeArt, sceneArt, heroArt
  };
})();
