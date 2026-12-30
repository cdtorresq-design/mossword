/* ============================================================
   MOSSWORD — items, potions, combat styles, quarry
   ============================================================ */
(function () {
  'use strict';

  const M = window.Mossword;

  const SLOT_LABEL = { helmet: 'Helmet', shoulder: 'Shoulder', chest: 'Chest', hands: 'Gloves', belt: 'Belt', boots: 'Boots', ring: 'Ring', trinket: 'Trinket', handR: 'Right hand', handL: 'Left hand' };
  const RARITY = [null,
    { name: 'Common', color: '#a9c0b1' }, { name: 'Uncommon', color: '#8fdc86' }, { name: 'Rare', color: '#7fc8ff' },
    { name: 'Epic', color: '#c59bff' }, { name: 'Legendary', color: '#ffd479' }, { name: 'Mythic', color: '#ff9d8a' }
  ];
  const GEAR_NAMES = {
    helmet: ['Trail Hood', 'Outrider Helm', 'Gloomfang Cowl', 'Bogwalker Crown', 'Gravewarden Sallet', 'Duskwyrm Diadem'],
    shoulder: ['Trail Mantle', 'Outrider Spaulders', 'Gloomfang Mantle', 'Bogwalker Pauldrons', 'Gravewarden Spaulders', 'Duskwyrm Aegis'],
    chest: ['Trail Tunic', 'Outrider Cuirass', 'Gloomfang Hauberk', 'Bogwalker Carapace', 'Gravewarden Plate', 'Duskwyrm Scales'],
    hands: ['Trail Gloves', 'Outrider Grips', 'Gloomfang Claws', 'Bogwalker Gauntlets', 'Gravewarden Fists', 'Duskwyrm Talons'],
    belt: ['Trail Belt', 'Outrider Girdle', 'Gloomfang Sash', 'Bogwalker Cinch', 'Gravewarden Girdle', 'Duskwyrm Coil'],
    boots: ['Trail Boots', 'Outrider Striders', 'Gloomfang Treads', 'Bogwalker Greaves', 'Gravewarden Sabatons', 'Duskwyrm Steps'],
    ring: ['Trail Ring', 'Outrider Signet', 'Gloomfang Loop', 'Bogwalker Band', 'Gravewarden Seal', 'Duskwyrm Ring'],
    trinket: ['Trail Charm', 'Outrider Talisman', 'Gloomfang Idol', 'Bogwalker Relic', 'Gravewarden Sigil', 'Duskwyrm Heart']
  };
  const DEF_MULT = { helmet: 1, shoulder: 1, chest: 2, hands: 0.5, belt: 1, boots: 1, ring: 0, trinket: 0 };
  const HP_MULT = { helmet: 4, shoulder: 3, chest: 8, hands: 2, belt: 3, boots: 3, ring: 2, trinket: 5 };
  const VALUE_MULT = { helmet: 1.15, shoulder: 1, chest: 1.45, hands: 1.05, belt: 1, boots: 1.05, ring: 1.15, trinket: 1.25 };

  const ITEMS = {};
  const GEAR_KEYS = ['helmet', 'shoulder', 'chest', 'hands', 'belt', 'boots', 'ring', 'trinket'];
  for (let t = 1; t <= 6; t++) {
    GEAR_KEYS.forEach((slot) => {
      const stats = {
        atk: (slot === 'hands' || slot === 'ring') ? t : slot === 'trinket' ? Math.ceil(t / 2) : slot === 'shoulder' ? Math.floor(t / 2) : 0,
        def: Math.floor(t * DEF_MULT[slot]),
        hp: Math.round(t * HP_MULT[slot]),
        crit: (slot === 'ring' || slot === 'trinket') ? 1 + Math.floor((t - 1) / 2) : 0,
        fortune: slot === 'trinket' ? 2 * t : 0
      };
      ITEMS[`${slot}:${t}`] = {
        id: `${slot}:${t}`, name: GEAR_NAMES[slot][t - 1], slot, tier: t, rarity: RARITY[t].name,
        stats, value: Math.round((6 + 5 * t) * VALUE_MULT[slot])
      };
    });
  }

  const POTIONS = {
    minor: { id: 'minor', name: 'Mossleaf Salve', herb: 'mossleaf', herbCost: 2, heal: 25, value: 6, tier: 1, color: '#9fd67a' },
    tonic: { id: 'tonic', name: 'Dewbloom Tonic', herb: 'dewbloom', herbCost: 2, heal: 60, value: 16, tier: 2, color: '#7fd8c4' },
    elixir: { id: 'elixir', name: 'Glowcap Elixir', herb: 'glowcap', herbCost: 2, heal: 130, value: 36, tier: 3, color: '#e9e27a' },
    draught: { id: 'draught', name: 'Sagefern Draught', herb: 'sagefern', herbCost: 2, heal: 270, value: 80, tier: 4, color: '#b5d9c8' },
    flask: { id: 'flask', name: 'Moonpetal Flask', herb: 'moonpetal', herbCost: 2, heal: 560, value: 170, tier: 5, color: '#c9b1ff' },
    cordial: { id: 'cordial', name: 'Starbloom Cordial', herb: 'starbloom', herbCost: 2, heal: 1050, value: 320, tier: 6, color: '#ffd76e' }
  };
  const POTION_ORDER = Object.keys(POTIONS);

  const EQUIP_SLOTS = [
    'handR', 'handL',
    'helmet', 'shoulder', 'chest', 'hands', 'belt', 'boots',
    'ring1', 'ring2', 'ring3', 'ring4', 'trinket1', 'trinket2', 'potion1', 'potion2'
  ];
  const GEAR_SLOTS = EQUIP_SLOTS.filter((s) => !s.startsWith('potion'));
  const SLOT_TYPE = {};
  EQUIP_SLOTS.forEach((id) => { SLOT_TYPE[id] = id.replace(/\d+$/, ''); });

  /* ------------------------------------------------------------
     Hand items — tools (required by the trades) and weapons (set
     your combat style). Everything is held in a hand slot; some
     tools are two-handed and occupy both at once.
     ------------------------------------------------------------ */
  const TOOLS = [
    { id: 'tool:pickaxe', kind: 'pickaxe', name: 'Pickaxe', icon: 'pickaxe', twoHanded: true, desc: 'A sturdy two-handed guild pickaxe. It fills both hand slots and is required to break stone in the Gloamroot Cavern.' },
    { id: 'tool:axe', kind: 'axe', name: 'Axe', icon: 'axe', twoHanded: true, desc: 'A heavy two-handed hatchet. It fills both hand slots and is required to fell timber in the Whisperwood.' },
    { id: 'tool:sack', kind: 'sack', name: 'Herb Sack', icon: 'sack', desc: 'A woven gathering sack. Carry it in a hand slot to harvest herbs in the Mosslight Glade.' },
    { id: 'tool:bow', kind: 'bow', name: 'Longbow', icon: 'bow', twoHanded: true, desc: 'A two-handed yew longbow. It fills both hand slots and is required to hunt along the Thornwood Trail.' },
    { id: 'tool:spear', kind: 'spear', name: 'Hunting Spear', icon: 'spear', twoHanded: true, desc: 'A long two-handed spear. It fills both hand slots and is required to hunt alongside the longbow.' },
    { id: 'tool:butcherknife', kind: 'butcherknife', name: 'Butcher Knife', icon: 'knife', desc: 'A broad-bladed knife. Keep it in a hand slot to break down game at the Cleaver’s Block.' },
    { id: 'tool:cookingknife', kind: 'cookingknife', name: 'Cooking Knife', icon: 'knife', desc: 'A fine kitchen knife. Keep it in a hand slot to prep meals over the hearthfire.' },
    { id: 'tool:hammer', kind: 'hammer', name: 'Smithing Hammer', icon: 'hammer', desc: 'A weighted forging hammer. Keep it in a hand slot to work the Emberdeep Forge.' },
    { id: 'tool:sword', kind: 'sword', name: 'Sword', icon: 'sword', weapon: 'swords', desc: 'A balanced guild sword. Wield it in a hand slot and your combat style becomes Swords.' },
    { id: 'tool:dagger', kind: 'dagger', name: 'Dagger', icon: 'dagger', weapon: 'daggers', desc: 'A quick paired dagger. Wield it in a hand slot and your combat style becomes Daggers.' },
    { id: 'tool:staff', kind: 'staff', name: 'Staff', icon: 'staff', weapon: 'staves', desc: 'A humming oak staff. Wield it in a hand slot and your combat style becomes Staves.' }
  ];
  const TOOL_KINDS = {
    mining: ['pickaxe'], woodcutting: ['axe'], foraging: ['sack'],
    hunting: ['bow', 'spear'], butcher: ['butcherknife'], cooking: ['cookingknife'], smithing: ['hammer']
  };
  const TOOL_REQ_LABEL = {
    mining: 'pickaxe', woodcutting: 'axe', foraging: 'herb sack', hunting: 'bow or spear',
    butcher: 'butcher knife', cooking: 'cooking knife', smithing: 'hammer'
  };
  TOOLS.forEach((t) => {
    ITEMS[t.id] = {
      id: t.id, name: t.name, slot: 'tool', kind: t.kind, icon: t.icon, tier: 1,
      twoHanded: t.twoHanded === true, weapon: t.weapon || null,
      rarity: RARITY[1].name, stats: { atk: 0, def: 0, hp: 0, crit: 0, fortune: 0 },
      value: 0, desc: t.desc, unsellable: true
    };
  });

  const STYLES = {
    unarmed: { id: 'unarmed', name: 'Unarmed', icon: 'hand', accent: '#c8d5b8', baseDmg: 3.2, perLevel: 0.85, critBonus: 0.05, critMult: 1.5, lifesteal: 0, tagline: 'Fists and grit. Always yours when both hands are empty.', verb: 'Punch' },
    swords: { id: 'swords', name: 'Swords', icon: 'sword', accent: '#cfe6a8', baseDmg: 6, perLevel: 1.1, critBonus: 0.02, critMult: 1.6, lifesteal: 0, tagline: 'Balanced steel. Reliable damage with a fair chance to crit.', verb: 'Slash' },
    daggers: { id: 'daggers', name: 'Daggers', icon: 'dagger', accent: '#f2c46d', baseDmg: 4.6, perLevel: 0.95, critBonus: 0.16, critMult: 1.9, lifesteal: 0, tagline: 'Quick and vicious. Lower base damage, far more critical strikes.', verb: 'Stab' },
    staves: { id: 'staves', name: 'Staves', icon: 'staff', accent: '#8fd8ff', baseDmg: 7.2, perLevel: 1.25, critBonus: 0.03, critMult: 1.6, lifesteal: 0.15, tagline: 'Wild magic. Heavy hits that siphon health back to you.', verb: 'Blast' }
  };
  const STYLE_ORDER = ['unarmed', 'swords', 'daggers', 'staves'];

  const FOES = [
    { id: 'slime', name: 'Moss Slime', req: 1, hp: 24, dmg: 4, xp: 16, gold: [3, 6], tier: 1, lootChance: 0.34, potionChance: 0.22, area: 'camp', sound: 'slime', blurb: 'A wobbling blob of pondwater and bright green moss. Slow, squishy, and perfect first practice.' },
    { id: 'slimeling', name: 'Slimeling', req: 5, hp: 60, dmg: 6, xp: 38, gold: [8, 13], tier: 2, lootChance: 0.34, potionChance: 0.22, area: 'camp', sound: 'slimeling', blurb: 'A palm-sized bubble of moss-water with far too much confidence. It bounces first and thinks later.' },
    { id: 'amberslime', name: 'Amber Slime', req: 10, hp: 125, dmg: 11, xp: 78, gold: [18, 28], tier: 3, lootChance: 0.34, potionChance: 0.22, area: 'camp', sound: 'amberslime', blurb: 'A slow puddle of fossilized sap. Heavy, golden and gloopy — every step sticks to the floor.' },
    { id: 'zombieslime', name: 'Zombie Slime', req: 15, hp: 240, dmg: 17, xp: 150, gold: [36, 52], tier: 4, lootChance: 0.36, potionChance: 0.24, area: 'camp', sound: 'zombieslime', blurb: 'What is left when a slime wanders into the graveyard and forgets the way home. It drags itself uphill.' },
    { id: 'boar', name: 'Thicket Boar', req: 20, hp: 60, dmg: 7, xp: 38, gold: [8, 13], tier: 2, lootChance: 0.34, potionChance: 0.22, future: true, blurb: 'Bad-tempered and all tusk. It charges first and asks questions never. (A future area roams with these.)' },
    { id: 'wolf', name: 'Gloomfang Wolf', req: 25, hp: 125, dmg: 12, xp: 78, gold: [18, 28], tier: 3, lootChance: 0.34, potionChance: 0.22, future: true, blurb: 'A lean shadow with moonlit eyes. (A future area roams with these.)' },
    { id: 'troll', name: 'Bog Troll', req: 30, hp: 240, dmg: 18, xp: 150, gold: [36, 52], tier: 4, lootChance: 0.36, potionChance: 0.24, future: true, blurb: 'A moss-backed brute that pulls its club from the mire. Slated for the deep mires — a future area.' },
    { id: 'knight', name: 'Grave Knight', req: 40, hp: 430, dmg: 27, xp: 260, gold: [64, 92], tier: 5, lootChance: 0.38, potionChance: 0.24, future: true, blurb: 'Empty armour that still remembers its oath. Slated for a future area.' },
    { id: 'wyrm', name: 'Dusk Wyrm', req: 50, hp: 760, dmg: 40, xp: 440, gold: [115, 165], tier: 6, lootChance: 0.42, potionChance: 0.26, future: true, blurb: 'The deepwood’s oldest terror. Slated for a future area.' }
  ];
  const FOE_BY_ID = {};
  FOES.forEach((f) => { FOE_BY_ID[f.id] = f; });
  const POTION_BY_ID = POTIONS;

  M.ITEMS = ITEMS;
  M.POTIONS = POTIONS;
  M.POTION_ORDER = POTION_ORDER;
  M.EQUIP_SLOTS = EQUIP_SLOTS;
  M.GEAR_SLOTS = GEAR_SLOTS;
  M.SLOT_TYPE = SLOT_TYPE;
  M.SLOT_LABEL = SLOT_LABEL;
  M.RARITY = RARITY;
  M.STYLES = STYLES;
  M.STYLE_ORDER = STYLE_ORDER;
  M.FOES = FOES;
  M.FOE_BY_ID = FOE_BY_ID;
  M.itemById = (id) => ITEMS[id] || null;
  M.potionById = (id) => POTIONS[id] || null;
  M.foeById = (id) => FOE_BY_ID[id] || null;
  M.TOOL_KINDS = TOOL_KINDS;
  M.TOOL_REQ_LABEL = TOOL_REQ_LABEL;
  M.WEAPON_LABEL = { unarmed: 'empty hands', swords: 'a sword', daggers: 'a dagger', staves: 'a staff' };
  M.BASE_HAND_IDS = TOOLS.map((t) => t.id);
})();
