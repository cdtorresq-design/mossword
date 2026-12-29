/* ============================================================
   MOSSWORD — idle additions: extra gathering skills
   Loaded after data.js.
   ============================================================ */
(function () {
  'use strict';

  const M = window.Mossword;
  const SKILLS = M.SKILLS;

  SKILLS.butcher = {
    id: 'butcher', name: 'Butcher', short: 'Butcher', nav: 'Butcher',
    verb: 'Butcher', strike: 'Cleave', strikePast: 'Cleaved',
    toolName: 'Bone Cleaver', toolIcon: 'cleaver', icon: 'cleaver',
    accent: '#f0906f',
    tagline: 'Break down prime cuts at the Cleaver’s Block and unlock finer meats every five levels.',
    description: 'Six cuts of meat, from homely capon to legendary wyrmsteak.',
    sceneLabel: 'Cleaver’s Block', sceneId: 'butcher',
    collection: 'Meats', collectionOne: 'cut', unlockAt: 5,
    tierBlurbs: [
      'Honest, lean cuts for a hearty guild stew.',
      'Rich and tender, popular with hungry hunters.',
      'Sweet, gamey mutton that rewards slow roasting.',
      'Marbled and mighty — the butcher’s pride.',
      'Deep red venison with a whisper of the wildwood.',
      'A mythic steak said to restore a hero’s strength.'
    ],
    tiers: [
      { id: 'capon', name: 'Capon', req: 1, symbol: 'Ca', xp: 4, hp: 8, bonus: 2, value: 2 },
      { id: 'pork', name: 'Pork', req: 5, symbol: 'Po', xp: 8, hp: 10, bonus: 2, value: 5 },
      { id: 'mutton', name: 'Mutton', req: 10, symbol: 'Mu', xp: 15, hp: 13, bonus: 2, value: 10 },
      { id: 'beef', name: 'Beef', req: 15, symbol: 'Be', xp: 25, hp: 16, bonus: 2, value: 20 },
      { id: 'venison', name: 'Venison', req: 20, symbol: 'Ve', xp: 38, hp: 20, bonus: 2, value: 40 },
      { id: 'wyrmsteak', name: 'Wyrmsteak', req: 25, symbol: 'Wy', xp: 55, hp: 24, bonus: 2, value: 80 }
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

  SKILLS.hunting = {
    id: 'hunting', name: 'Hunting', short: 'Hunting', nav: 'Hunting',
    verb: 'Hunt', strike: 'Shoot', strikePast: 'Shot',
    toolName: 'Yew Longbow', toolIcon: 'bow', icon: 'bow',
    accent: '#e8c472',
    tagline: 'Track quarry along the Thornwood Trail and bring down rarer game every five levels.',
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

  SKILLS.smithing = {
    id: 'smithing', name: 'Smithing', short: 'Smithing', nav: 'Smithing',
    verb: 'Forge', strike: 'Hammer', strikePast: 'Forged',
    toolName: 'Forge Hammer', toolIcon: 'anvil', icon: 'anvil',
    accent: '#f2a65e',
    tagline: 'Work the Emberdeep Forge and hammer out finer bars of metal every five levels.',
    description: 'Six metals shaped at the anvil, from soft copper to storied runite.',
    sceneLabel: 'Emberdeep Forge', sceneId: 'smithing',
    collection: 'Bars', collectionOne: 'bar', unlockAt: 5,
    tierBlurbs: [
      'Soft and rosy, copper is the first metal every smith learns to tame.',
      'A sturdy golden-brown alloy that rings sweetly on the anvil.',
      'Grey, dependable iron for honest tools and sturdy fittings.',
      'Folded and tempered steel with a bright, singing edge.',
      'A pale blue metal, light as a feather and twice as strong.',
      'A fabled violet metal that only the hottest forges can shape.'
    ],
    tiers: [
      { id: 'copper', name: 'Copper', req: 1, symbol: 'Cu', xp: 4, hp: 8, bonus: 2, value: 2 },
      { id: 'bronze', name: 'Bronze', req: 5, symbol: 'Br', xp: 8, hp: 10, bonus: 2, value: 5 },
      { id: 'ironbar', name: 'Iron', req: 10, symbol: 'Fe', xp: 15, hp: 13, bonus: 2, value: 10 },
      { id: 'steel', name: 'Steel', req: 15, symbol: 'St', xp: 25, hp: 16, bonus: 2, value: 20 },
      { id: 'mithrilbar', name: 'Mithril', req: 20, symbol: 'Mi', xp: 38, hp: 20, bonus: 2, value: 40 },
      { id: 'runitebar', name: 'Runite', req: 25, symbol: 'Ru', xp: 55, hp: 24, bonus: 2, value: 80 }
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
