/* ============================================================
   MOSSWORD — idle additions: extra gathering skills
   Loaded after data.js.
   ------------------------------------------------------------
   The camp works as a chain:
     Hunting feeds the Butcher (3 game → 1 cut),
     the Butcher feeds Cooking (3 cuts → 1 meal),
     Mining feeds Smithing (3 ore → 1 bar).
   Skills with `inputs` convert raw goods instead of gathering.
   ============================================================ */
(function () {
  'use strict';

  const M = window.Mossword;
  const SKILLS = M.SKILLS;

  SKILLS.hunting = {
    id: 'hunting', name: 'Hunting', short: 'Hunting', nav: 'Hunting',
    verb: 'Hunt', strike: 'Shoot', strikePast: 'Shot',
    toolName: 'Yew Longbow', toolIcon: 'bow', icon: 'bow',
    accent: '#e8c472',
    tagline: 'Track quarry along the Thornwood Trail and bring down rarer game every five levels. Everything you catch is raw material for the Butcher.',
    description: 'Six quarry trails, from skittish rabbits to the dreaded owlbear.',
    sceneLabel: 'Thornwood Trail', sceneId: 'hunting',
    collection: 'Game', collectionOne: 'trophy', unlockAt: 5,
    tierBlurbs: [
      'Quick little rabbits — a steady first quarry for any tracker.',
      'A flash of copper feathers darting between the thorns.',
      'Clever red foxes prized for their gleaming pelts.',
      'A tusked bruiser of the brambles. Mind its charge.',
      'Crowned in antlers, the stag of the Thornwood walks proud.',
      'Half owl, half bear, all legend. Only master hunters track it.'
    ],
    tiers: [
      { id: 'rabbit', name: 'Rabbit', req: 1, symbol: 'Rb', xp: 4, hp: 8, bonus: 2, value: 2 },
      { id: 'pheasant', name: 'Pheasant', req: 5, symbol: 'Ph', xp: 8, hp: 10, bonus: 2, value: 5 },
      { id: 'fox', name: 'Fox', req: 10, symbol: 'Fx', xp: 15, hp: 13, bonus: 2, value: 10 },
      { id: 'boar', name: 'Boar', req: 15, symbol: 'Bo', xp: 25, hp: 16, bonus: 2, value: 20 },
      { id: 'stag', name: 'Stag', req: 20, symbol: 'Sg', xp: 38, hp: 20, bonus: 2, value: 40 },
      { id: 'owlbear', name: 'Owlbear', req: 25, symbol: 'Ow', xp: 55, hp: 24, bonus: 2, value: 80 }
    ],
    palette: [
      { base: '#b9a27a', base2: '#9a825f', shade: '#63503c', light: '#e5d2ac', gem: '#f6ead2', gemLight: '#fffaf0', glow: '#f2dca8', eye: '#ffe6a1', leaf: '#4f8a5c' },
      { base: '#c98654', base2: '#a5653d', shade: '#6a3e2b', light: '#f0b887', gem: '#ffd9ad', gemLight: '#fff1df', glow: '#ffc784', eye: '#fff0b8', leaf: '#6a9a54' },
      { base: '#c86b45', base2: '#a04e35', shade: '#642f2b', light: '#f2a47c', gem: '#ffcfae', gemLight: '#fff0e2', glow: '#ffa56e', eye: '#ffe07a', leaf: '#50885a' },
      { base: '#6f5d4c', base2: '#564538', shade: '#342b26', light: '#a38d77', gem: '#e2d1bb', gemLight: '#f8efe2', glow: '#d7b892', eye: '#ffd36a', leaf: '#4a7f50' },
      { base: '#a9875a', base2: '#84663f', shade: '#503c2c', light: '#e5c794', gem: '#ffe1ad', gemLight: '#fff5e0', glow: '#f3cf8a', eye: '#ffe98f', leaf: '#5a8c50' },
      { base: '#8e7a66', base2: '#6b5a4d', shade: '#3c3230', light: '#d3c0a8', gem: '#f4e4ca', gemLight: '#fff8ec', glow: '#e7c98e', eye: '#ffd76e', leaf: '#588a5a' }
    ]
  };

  SKILLS.butcher = {
    id: 'butcher', name: 'Butcher', short: 'Butcher', nav: 'Butcher',
    verb: 'Butcher', strike: 'Cleave', strikePast: 'Cleaved',
    toolName: 'Bone Cleaver', toolIcon: 'cleaver', icon: 'cleaver',
    accent: '#f0906f',
    tagline: 'Break down the game you hunt into prime cuts at the Cleaver’s Block — three pieces of game become one finer cut, and richer meats unlock every five levels.',
    description: 'Six cuts worked from your hunting satchel — from rabbit haunches to the owlbear flank.',
    sceneLabel: 'Cleaver’s Block', sceneId: 'butcher',
    collection: 'Meats', collectionOne: 'cut', unlockAt: 5,
    inputs: [{ skillId: 'hunting', ratio: 3 }],
    tierBlurbs: [
      'Lean little haunches, ready for any pot in the guild.',
      'Tender breast meat from the copper-winged birds.',
      'Gamey ribs that reward a slow marinade.',
      'Marbled shoulder meat — the butcher’s pride.',
      'Deep red haunch with a whisper of the wildwood.',
      'A mythic flank said to restore a hero’s strength.'
    ],
    tiers: [
      { id: 'rabbitcuts', name: 'Rabbit Haunch', req: 1, symbol: 'Rh', xp: 12, hp: 8, bonus: 2, value: 8 },
      { id: 'pheasantbreast', name: 'Pheasant Breast', req: 5, symbol: 'Pb', xp: 24, hp: 10, bonus: 2, value: 18 },
      { id: 'foxribs', name: 'Fox Ribs', req: 10, symbol: 'Fr', xp: 45, hp: 13, bonus: 2, value: 36 },
      { id: 'boarshoulder', name: 'Boar Shoulder', req: 15, symbol: 'Bs', xp: 75, hp: 16, bonus: 2, value: 70 },
      { id: 'staghaunch', name: 'Stag Haunch', req: 20, symbol: 'Sh', xp: 115, hp: 20, bonus: 2, value: 140 },
      { id: 'owlbearflank', name: 'Owlbear Flank', req: 25, symbol: 'Of', xp: 165, hp: 24, bonus: 2, value: 280 }
    ],
    palette: [
      { base: '#f1a07e', base2: '#d97c62', shade: '#a54f47', light: '#ffd0b8', gem: '#ffe1c8', gemLight: '#fff3e6', glow: '#ffbf9a', bone: '#f4ead2', fat: '#ffe9d2' },
      { base: '#e88774', base2: '#c9625d', shade: '#8f3f49', light: '#ffc2ae', gem: '#ffd6c6', gemLight: '#fff0e8', glow: '#ffb09a', bone: '#f6ead4', fat: '#ffeadc' },
      { base: '#c96f66', base2: '#a94f52', shade: '#73333d', light: '#f0a79a', gem: '#f7c7b9', gemLight: '#fff0e8', glow: '#f6a48e', bone: '#f5e8d2', fat: '#f7dfd0' },
      { base: '#b8534d', base2: '#933d3e', shade: '#60262f', light: '#e88f80', gem: '#f4b2a4', gemLight: '#ffe6dc', glow: '#f28b75', bone: '#f7ecd8', fat: '#fbe4d4' },
      { base: '#9c3f44', base2: '#7a2d38', shade: '#4c1b2a', light: '#d67c79', gem: '#eaa39c', gemLight: '#ffdcd5', glow: '#e87b72', bone: '#f0dfc6', fat: '#f6d8ca' },
      { base: '#a8463f', base2: '#7f2f36', shade: '#4a1a29', light: '#e58c70', gem: '#ffc48f', gemLight: '#fff0c9', glow: '#ff9d6e', bone: '#fff2d6', fat: '#ffe6c8' }
    ]
  };

  SKILLS.cooking = {
    id: 'cooking', name: 'Cooking', short: 'Cooking', nav: 'Cooking',
    verb: 'Cook', strike: 'Simmer', strikePast: 'Simmered',
    toolName: 'Hearth Spatula', toolIcon: 'flame', icon: 'flame',
    accent: '#f2695c',
    tagline: 'Simmer the butcher’s cuts into hearty meals over the hearthfire — three cuts become one meal, and grander recipes unlock every five levels.',
    description: 'Six hearthfire recipes, worked from the butcher’s block — from trail skewers to the wyrm banquet.',
    sceneLabel: 'Hearthfire Camp', sceneId: 'cooking',
    collection: 'Meals', collectionOne: 'meal', unlockAt: 5,
    inputs: [{ skillId: 'butcher', ratio: 3 }],
    tierBlurbs: [
      'A herbed skewer of rabbit haunch that travels well and warms the hands.',
      'A bubbling glade stew of pheasant breast and woodland greens.',
      'Slow-embered fox ribs, crisp outside and yielding within.',
      'A warden’s pie of boar shoulder baked under a golden crust.',
      'The moonfeast — stag haunch dressed in silvery glade sauce.',
      'The wyrm banquet: owlbear flank fit for a whole guild.'
    ],
    tiers: [
      { id: 'skewer', name: 'Trail Skewer', req: 1, symbol: 'Ts', xp: 24, hp: 9, bonus: 2, value: 28 },
      { id: 'stew', name: 'Glade Stew', req: 5, symbol: 'Gs', xp: 48, hp: 12, bonus: 2, value: 60 },
      { id: 'roast', name: 'Ember Roast', req: 10, symbol: 'Er', xp: 90, hp: 15, bonus: 2, value: 120 },
      { id: 'pie', name: 'Warden’s Pie', req: 15, symbol: 'Wp', xp: 150, hp: 18, bonus: 2, value: 240 },
      { id: 'moonfeast', name: 'Moonfeast', req: 20, symbol: 'Mf', xp: 230, hp: 22, bonus: 2, value: 460 },
      { id: 'banquet', name: 'Wyrm Banquet', req: 25, symbol: 'Wb', xp: 330, hp: 26, bonus: 2, value: 900 }
    ],
    palette: [
      { pot: '#8f9b6a', potDark: '#5f6c44', potLight: '#c9d6a0', food: '#e8c472', foodLight: '#ffe9b8', glow: '#ffcf7a', ember: '#ff8d4d', herb: '#7fae5a' },
      { pot: '#7fae5a', potDark: '#4f7a3c', potLight: '#c2e09a', food: '#b9d977', foodLight: '#eaffd2', glow: '#bde88a', ember: '#ff8d4d', herb: '#5a8c50' },
      { pot: '#8a5a44', potDark: '#5c3a2c', potLight: '#c99a7c', food: '#a8663f', foodLight: '#e8b98a', glow: '#ffa56e', ember: '#ff7a3d', herb: '#c98654' },
      { pot: '#d9b45c', potDark: '#a5793c', potLight: '#ffe1a1', food: '#ffd479', foodLight: '#fff3d0', glow: '#ffd98a', ember: '#ff9d4d', herb: '#b9a27a' },
      { pot: '#9a7fc4', potDark: '#6b5594', potLight: '#cfc0f2', food: '#d9c6ff', foodLight: '#f4ecff', glow: '#c2a4ff', ember: '#ff9d6e', herb: '#8fd8ff' },
      { pot: '#c4574d', potDark: '#8f3a36', potLight: '#f2a49a', food: '#ff9d8a', foodLight: '#ffe3da', glow: '#ff8a5e', ember: '#ff6e5e', herb: '#e8c472' }
    ]
  };

  SKILLS.smithing = {
    id: 'smithing', name: 'Smithing', short: 'Smithing', nav: 'Smithing',
    verb: 'Forge', strike: 'Hammer', strikePast: 'Forged',
    toolName: 'Forge Hammer', toolIcon: 'anvil', icon: 'anvil',
    accent: '#f2a65e',
    tagline: 'Smelt the ore you mine at the Emberdeep Forge — three ore become one bar, and finer metals unlock every five levels.',
    description: 'Six bars smelted from your mining satchel, from honest iron to storied runite.',
    sceneLabel: 'Emberdeep Forge', sceneId: 'smithing',
    collection: 'Bars', collectionOne: 'bar', unlockAt: 5,
    inputs: [{ skillId: 'mining', ratio: 3 }],
    tierBlurbs: [
      'Honest grey bars of iron for tools and sturdy fittings.',
      'Bright silver bars, soft to work and quick to sell.',
      'Golden bars that ring sweetly on the anvil.',
      'Pale blue mithril, light as a feather and twice as strong.',
      'Folded adamantite with a bright, singing edge.',
      'A fabled violet metal that only the hottest forges can shape.'
    ],
    tiers: [
      { id: 'ironbar', name: 'Iron Bar', req: 1, symbol: 'Fe', xp: 12, hp: 8, bonus: 2, value: 8 },
      { id: 'silverbar', name: 'Silver Bar', req: 5, symbol: 'Ag', xp: 24, hp: 10, bonus: 2, value: 20 },
      { id: 'goldbar', name: 'Gold Bar', req: 10, symbol: 'Au', xp: 45, hp: 13, bonus: 2, value: 40 },
      { id: 'mithrilbar', name: 'Mithril Bar', req: 15, symbol: 'Mi', xp: 75, hp: 16, bonus: 2, value: 80 },
      { id: 'adamantitebar', name: 'Adamantite Bar', req: 20, symbol: 'Ad', xp: 115, hp: 20, bonus: 2, value: 160 },
      { id: 'runitebar', name: 'Runite Bar', req: 25, symbol: 'Ru', xp: 165, hp: 24, bonus: 2, value: 320 }
    ],
    palette: [
      { base: '#d98a5c', base2: '#b96a45', shade: '#7d3f2e', light: '#f6b98e', gem: '#ffc89a', gemLight: '#fff0dc', glow: '#ffb072', ember: '#ffb15e' },
      { base: '#c99a52', base2: '#a5793c', shade: '#6e4d2a', light: '#edc888', gem: '#ffdf9c', gemLight: '#fff5d8', glow: '#ffc46e', ember: '#ffc266' },
      { base: '#9aa3a6', base2: '#788387', shade: '#4a5357', light: '#c9d1d3', gem: '#e8eef0', gemLight: '#ffffff', glow: '#cfe5ea', ember: '#ffb15e' },
      { base: '#8aa3b8', base2: '#687f96', shade: '#3f5164', light: '#c0d5e8', gem: '#e3f1ff', gemLight: '#ffffff', glow: '#a8d4ff', ember: '#ffbf6e' },
      { base: '#6fb3b4', base2: '#4e8f92', shade: '#2e5b60', light: '#a9e2e0', gem: '#d8fffb', gemLight: '#ffffff', glow: '#8fe9e4', ember: '#ffd27a' },
      { base: '#8a72c4', base2: '#6853a4', shade: '#403372', light: '#c2b1f2', gem: '#e8ddff', gemLight: '#ffffff', glow: '#c2a4ff', ember: '#ffbe7e' }
    ]
  };
})();
