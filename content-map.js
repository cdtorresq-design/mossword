/* ============================================================
   MOSSWORD — Navigation skill: the tiled Deepwood map
   ------------------------------------------------------------
   A cartesian world: (0,0) is the starting zone at the heart of
   Deepwood Town. Slime Camp lies just east of town, the Old
   Quarry east of the camp, and the rest of the map is forest.
   Where you stand decides what you can do:
     Town / forest → timber & herbs · Slime Camp → hunting & combat
     Old Quarry → mining · Butcher/Cooking/Smithing work anywhere.
   Navigation XP comes from exploring: new tiles are worth more
   the farther they are from town, every step counts a little.
   ============================================================ */
(function () {
  'use strict';

  const M = window.Mossword;

  const NAV = {
    radius: 7, // tiles from -7..7 on both axes → a 15×15 map
    start: { x: 0, y: 0 },
    // Slime Camp — ten tiles just east of town.
    camp: [
      { x: 3, y: 0 }, { x: 4, y: 0 }, { x: 5, y: 0 }, { x: 6, y: 0 },
      { x: 3, y: 1 }, { x: 4, y: 1 }, { x: 5, y: 1 },
      { x: 4, y: -1 }, { x: 5, y: -1 },
      { x: 4, y: 2 }
    ],
    // Old Quarry — a 2×2 dig site east of the camp.
    quarry: [
      { x: 6, y: 1 }, { x: 7, y: 1 }, { x: 6, y: 2 }, { x: 7, y: 2 }
    ]
  };

  const keyOf = (x, y) => `${x},${y}`;
  const campSet = {};
  NAV.camp.forEach((t) => { campSet[keyOf(t.x, t.y)] = 1; });
  const quarrySet = {};
  NAV.quarry.forEach((t) => { quarrySet[keyOf(t.x, t.y)] = 1; });

  function terrainAt(x, y) {
    x = Math.round(Number(x) || 0);
    y = Math.round(Number(y) || 0);
    if (Math.abs(x) <= 1 && Math.abs(y) <= 1) return 'town';
    if (campSet[keyOf(x, y)]) return 'camp';
    if (quarrySet[keyOf(x, y)]) return 'quarry';
    return 'forest';
  }

  const TERRAIN_LABEL = {
    town: 'Deepwood Town',
    camp: 'Slime Camp',
    quarry: 'Old Quarry',
    forest: 'Deepwood Forest'
  };

  const TERRAIN_BLURB = {
    town: 'Timber yard, herb sheds and warm beds. No beasts dare walk here.',
    camp: 'A blobby, sloppy clearing. Slimes ooze between the tents — bring a weapon.',
    quarry: 'Iron, silver and every ore in the Deepwood sleeps under this rubble.',
    forest: 'Old oaks and mossy glades. Chop timber and pick herbs anywhere here.'
  };

  /* What each trade needs under your feet. Butcher / Cooking / Smithing
     are processing trades — they work anywhere. */
  const GATHER_TERRAIN = {
    mining: ['quarry'],
    woodcutting: ['forest'],
    foraging: ['forest'],
    hunting: ['camp'],
    butcher: ['town', 'camp', 'quarry', 'forest'],
    cooking: ['town', 'camp', 'quarry', 'forest'],
    smithing: ['town', 'camp', 'quarry', 'forest']
  };

  function gatherAllowed(skillId, terrain) {
    const list = GATHER_TERRAIN[skillId];
    return !list || list.includes(terrain);
  }

  function combatAllowed(terrain) {
    return terrain === 'camp';
  }

  /* Where to stand for a trade, in words. */
  const GATHER_PLACE = {
    mining: 'the Old Quarry, east of the Slime Camp',
    woodcutting: 'any forest tile of the Deepwood',
    foraging: 'any forest tile of the Deepwood',
    hunting: 'the Slime Camp, east of town',
    butcher: 'anywhere',
    cooking: 'anywhere',
    smithing: 'anywhere'
  };

  function manhattan(ax, ay, bx, by) {
    return Math.abs(ax - bx) + Math.abs(ay - by);
  }

  /* Exploring pays: new tiles are worth more the farther they are. */
  function discoveryXp(x, y) {
    return 25 + 10 * manhattan(x, y, 0, 0);
  }
  const STEP_XP = 2;

  M.NAV = NAV;
  M.terrainAt = terrainAt;
  M.TERRAIN_LABEL = TERRAIN_LABEL;
  M.TERRAIN_BLURB = TERRAIN_BLURB;
  M.GATHER_TERRAIN = GATHER_TERRAIN;
  M.GATHER_PLACE = GATHER_PLACE;
  M.gatherAllowed = gatherAllowed;
  M.combatAllowed = combatAllowed;
  M.navDiscoveryXp = discoveryXp;
  M.NAV_STEP_XP = STEP_XP;
  M.navManhattan = manhattan;
  M.navKeyOf = keyOf;
})();
