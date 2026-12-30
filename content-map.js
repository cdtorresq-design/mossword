/* ============================================================
   MOSSWORD — Sailing skill: the tiled Deepwood island
   ------------------------------------------------------------
   A cartesian world: (0,0) is the starting zone at the heart of
   Deepwood Town, on the island's green centre. The island is
   ringed by sandy coast and then the sea — sea tiles are visible
   but you can't stand on them until a boat exists (future).
   Where you stand decides what you can do:
     Town / forest → timber & herbs · Slime Swamp → combat · Demonic Tree → dungeon later
     Old Quarry → mining · Butcher/Cooking/Smithing work anywhere.
   Sailing XP: walking costs 1 second per tile; standing on an
   unexplored tile explores it in 3 seconds — fresh ground pays
   more the farther it is from town.
   Extending the world later = charting more islands.
   ============================================================ */
(function () {
  'use strict';

  const M = window.Mossword;

  const NAV = {
    radius: 7, // tiles from -7..7 on both axes → a 15×15 map
    start: { x: 0, y: 0 },
    stepSeconds: 1,      // movement cost: one second per tile
    exploreSeconds: 3,   // exploring an unexplored tile takes 3s
    boatEnabled: false   // future: equip a boat to stand on sea tiles
  };

  // Slime Camp → the Demonic Tree: ten tiles on the corrupted ground
  // in the island's north-east, where the withered great tree stands.
  // A dungeon will open here later — for now nothing can be done here.
  const campTiles = [
    { x: 1, y: -5 }, { x: 2, y: -5 }, { x: 3, y: -5 },
    { x: 1, y: -4 }, { x: 2, y: -4 }, { x: 3, y: -4 },
    { x: 1, y: -3 }, { x: 2, y: -3 }, { x: 3, y: -3 },
    { x: 2, y: -2 }
  ];
  // Old Quarry — a 2×2 dig site on the eastern hill, below the tree.
  const quarryTiles = [
    { x: 3, y: -1 }, { x: 4, y: -1 },
    { x: 3, y: 0 }, { x: 4, y: 0 }
  ];
  // Slime Swamp — the soggy pond lands south of town. The slimes
  // oozing here are what you fight.
  const swampTiles = [
    { x: 0, y: 3 }, { x: 1, y: 3 }, { x: 2, y: 3 }, { x: 3, y: 3 },
    { x: -1, y: 4 }, { x: 0, y: 4 }, { x: 1, y: 4 }, { x: 2, y: 4 }, { x: 3, y: 4 },
    { x: 0, y: 5 }, { x: 1, y: 5 }, { x: 2, y: 5 },
    { x: 2, y: 2 }, { x: 3, y: 2 }
  ];
  // Dense forest — only the heavily wooded west of the island counts
  // for timber and herbs. The rest of the green is open meadow.
  const forestTiles = [];
  for (let y = -5; y <= 5; y++) {
    for (let x = -6; x <= -3; x++) {
      if (x * x + y * y <= 48) forestTiles.push({ x, y });
    }
  }
  [[-2, 3], [-2, 4], [-2, 5], [-1, 5]].forEach(([x, y]) => forestTiles.push({ x, y }));

  const keyOf = (x, y) => `${x},${y}`;
  const campSet = {};
  campTiles.forEach((t) => { campSet[keyOf(t.x, t.y)] = 1; });
  const quarrySet = {};
  quarryTiles.forEach((t) => { quarrySet[keyOf(t.x, t.y)] = 1; });
  const swampSet = {};
  swampTiles.forEach((t) => { swampSet[keyOf(t.x, t.y)] = 1; });
  const forestSet = {};
  forestTiles.forEach((t) => { forestSet[keyOf(t.x, t.y)] = 1; });

  /* Keeper tile overrides — painted with the in-map editor (keeper
     account only) and exported into this constant for all players. */
  const TILE_OVERRIDES = {
    '-3,-4': 'huntcamp', '-2,-4': 'huntcamp', '-1,-4': 'huntcamp', '0,-4': 'huntcamp',
    '-5,-3': 'forest', '-4,-3': 'forest', '-3,-3': 'forest', '-2,-3': 'swamp', '-1,-3': 'swamp', '0,-3': 'swamp',
    '-5,-2': 'forest', '-4,-2': 'forest', '-3,-2': 'swamp', '-2,-2': 'swamp', '-1,-2': 'swamp', '0,-2': 'huntcamp', '1,-2': 'huntcamp',
    '3,-2': 'quarry', '4,-2': 'quarry', '5,-2': 'quarry', '6,-2': 'quarry',
    '-5,-1': 'huntcamp', '-4,-1': 'forest', '-3,-1': 'swamp', '-2,-1': 'swamp', '2,-1': 'huntcamp', '5,-1': 'quarry', '6,-1': 'quarry',
    '-6,0': 'forest', '-5,0': 'forest', '-4,0': 'forest', '-3,0': 'forest', '2,0': 'huntcamp', '5,0': 'quarry', '6,0': 'quarry',
    '-6,1': 'forest', '-5,1': 'forest', '-4,1': 'forest', '-3,1': 'forest', '-2,1': 'huntcamp', '2,1': 'huntcamp', '3,1': 'huntcamp', '4,1': 'huntcamp', '5,1': 'quarry',
    '-6,2': 'forest', '-3,2': 'forest', '-2,2': 'forest', '-1,2': 'huntcamp', '0,2': 'huntcamp', '1,2': 'huntcamp', '4,2': 'huntcamp', '5,2': 'huntcamp',
    '-5,3': 'forest', '-4,3': 'forest', '-3,3': 'forest', '-2,3': 'huntcamp', '-1,3': 'huntcamp', '3,3': 'huntcamp', '4,3': 'huntcamp', '5,3': 'huntcamp',
    '-3,4': 'huntcamp', '-2,4': 'huntcamp', '4,4': 'huntcamp',
    '3,5': 'huntcamp', '4,5': 'huntcamp', '5,4': 'huntcamp'
  };
  const OVERRIDE_KEY = 'mossword-tile-overrides';
  const TERRAIN_TYPES = ['town', 'camp', 'swamp', 'quarry', 'forest', 'meadow', 'coast', 'sea', 'huntcamp'];
  try {
    const saved = JSON.parse(localStorage.getItem(OVERRIDE_KEY) || '{}');
    Object.keys(saved).forEach((k) => {
      if (TERRAIN_TYPES.includes(saved[k]) && /^(-?\d+),(-?\d+)$/.test(k)) TILE_OVERRIDES[k] = saved[k];
    });
  } catch (err) { /* storage blocked */ }

  const dist2 = (x, y) => x * x + y * y;
  // The island is big and round (matching the artwork): land reaches
  // nearly to the frame edges, then sea. Demonic Tree sits at (2, -4).
  const SEA_D2 = 48;      // x²+y² beyond this is open sea
  function isSeaTile(x, y) { return dist2(x, y) > SEA_D2; }

  function terrainAt(x, y) {
    x = Math.round(Number(x) || 0);
    y = Math.round(Number(y) || 0);
    const R = NAV.radius;
    if (Math.abs(x) > R || Math.abs(y) > R) return 'sea';
    const ov = TILE_OVERRIDES[keyOf(x, y)];
    if (ov) return ov;
    if (isSeaTile(x, y)) return 'sea';
    if (Math.abs(x) <= 1 && Math.abs(y) <= 1) return 'town';
    if (campSet[keyOf(x, y)]) return 'camp';
    if (quarrySet[keyOf(x, y)]) return 'quarry';
    if (swampSet[keyOf(x, y)]) return 'swamp';
    if (isCoastTile(x, y)) return 'coast';
    if (forestSet[keyOf(x, y)]) return 'forest';
    return 'meadow';
  }

  /* A coast tile is land that touches the sea — the sandy in-between. */
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  function isCoastTile(x, y) {
    return DIRS.some(([dx, dy]) => isSeaTile(x + dx, y + dy));
  }

  const TERRAIN_LABEL = {
    town: 'Deepwood Town',
    camp: 'Demonic Tree',
    swamp: 'Slime Swamp',
    quarry: 'Old Quarry',
    forest: 'Deepwood Forest',
    meadow: 'Deepwood Meadow',
    huntcamp: 'Hunting Camp',
    coast: 'Sandy Shore',
    sea: 'Open Sea'
  };

  const TERRAIN_BLURB = {
    town: 'Timber yard, herb sheds and warm beds. No beasts dare walk here.',
    camp: 'Withered ground under the Demonic Tree. Something stirs beneath it — a dungeon will open here later.',
    swamp: 'A soggy maze of ponds and reeds south of town. The slimes oozing here love visitors — bring a weapon.',
    quarry: 'Iron, silver and every ore in the Deepwood sleeps under this rubble.',
    forest: 'Dense old woods. The best timber and herbs grow here.',
    meadow: 'Open grass and wildflowers. Game passes through, but the real woods are elsewhere.',
    huntcamp: "A hunter's camp. Game passes close by — hunt here.",
    coast: 'Warm sand and drifting foam. Nothing to gather here yet.',
    sea: 'Open water. You can see it, but you need a boat to stand on it.'
  };
  /* What each trade needs under your feet. Hunting is the wilds —
     anywhere but town, the swamps and the Demonic Tree. Butcher /
     Cooking / Smithing are processing trades — they work anywhere. */
  const GATHER_TERRAIN = {
    mining: ['quarry'],
    woodcutting: ['forest'],
    foraging: ['forest'],
    hunting: ['forest', 'meadow', 'coast', 'quarry', 'huntcamp'],
    butcher: ['town', 'camp', 'swamp', 'quarry', 'forest', 'meadow', 'huntcamp', 'coast'],
    cooking: ['town', 'camp', 'swamp', 'quarry', 'forest', 'meadow', 'huntcamp', 'coast'],
    smithing: ['town', 'camp', 'swamp', 'quarry', 'forest', 'meadow', 'huntcamp', 'coast']
  };

  function gatherAllowed(skillId, terrain) {
    const list = GATHER_TERRAIN[skillId];
    return !list || list.includes(terrain);
  }

  function combatAllowed(terrain) {
    return terrain === 'swamp';
  }

  /* Sea tiles can't be stood on until a boat exists. */
  function canStand(terrain) {
    return terrain !== 'sea' || NAV.boatEnabled;
  }

  /* Where to stand for a trade, in words. */
  const GATHER_PLACE = {
    mining: 'the Old Quarry, on the eastern hill',
    woodcutting: 'a forest tile of the Deepwood',
    foraging: 'a forest tile of the Deepwood',
    hunting: 'the wilds — forest, shore or quarry, but never town, the Slime Swamp or the Demonic Tree',
    butcher: 'anywhere on the island',
    cooking: 'anywhere on the island',
    smithing: 'anywhere on the island'
  };

  const GATHER_PLACE_SHORT = {
    mining: 'the Quarry',
    woodcutting: 'the Forest',
    foraging: 'the Forest',
    hunting: 'the Forest'
  };

  function manhattan(ax, ay, bx, by) {
    return Math.abs(ax - bx) + Math.abs(ay - by);
  }

  /* Exploring pays: fresh tiles are worth more the farther they are. */
  function discoveryXp(x, y) {
    return 25 + 10 * manhattan(x, y, 0, 0);
  }

  /* Some forest tiles carry trees (deterministic, so the map is stable). */
  function forestHasTrees(x, y) {
    return ((x * 7 + y * 13) % 3 + 3) % 3 === 0;
  }

  /* Keeper tile editor: paint a tile override (persisted locally, then
     export the JSON into TILE_OVERRIDES for all players). */
  function setTileOverride(x, y, type) {
    const k = keyOf(Math.round(Number(x)), Math.round(Number(y)));
    if (!/^(-?\d+),(-?\d+)$/.test(k)) return false;
    if (type && TERRAIN_TYPES.includes(type)) {
      TILE_OVERRIDES[k] = type;
    } else {
      delete TILE_OVERRIDES[k]; // 'default' → back to the built-in terrain
    }
    try { localStorage.setItem(OVERRIDE_KEY, JSON.stringify(TILE_OVERRIDES)); } catch (err) { /* storage blocked */ }
    return true;
  }
  function getTileOverrides() {
    return Object.assign({}, TILE_OVERRIDES);
  }

  M.NAV = NAV;
  M.terrainAt = terrainAt;
  M.setTileOverride = setTileOverride;
  M.getTileOverrides = getTileOverrides;
  M.TERRAIN_TYPES = TERRAIN_TYPES;
  M.TERRAIN_LABEL = TERRAIN_LABEL;
  M.TERRAIN_BLURB = TERRAIN_BLURB;
  M.GATHER_TERRAIN = GATHER_TERRAIN;
  M.GATHER_PLACE = GATHER_PLACE;
  M.GATHER_PLACE_SHORT = GATHER_PLACE_SHORT;
  M.gatherAllowed = gatherAllowed;
  M.combatAllowed = combatAllowed;
  M.canStand = canStand;
  M.navDiscoveryXp = discoveryXp;
  M.forestHasTrees = forestHasTrees;
  M.navManhattan = manhattan;
  M.navKeyOf = keyOf;
})();
