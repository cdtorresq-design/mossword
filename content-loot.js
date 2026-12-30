/* ============================================================
   MOSSWORD — per-tier loot icons & names (7 trades × 6 tiers)
   ------------------------------------------------------------
   Every tier gets its own loot: the good your satchel actually
   receives (Iron Ore, Oak Log, Rabbit Haunch, Trail Skewer...).
   Shapes differ per trade and per tier; colours come from each
   tier's palette so no two tiers look alike. Loaded after the
   content files, before the game logic.
   ============================================================ */
(function () {
  'use strict';

  const M = window.Mossword;

  const LOOT_SUFFIX = { mining: 'Ore', woodcutting: 'Log' };

  /* The good you receive from one tier, e.g. "Oak Log", "Iron Ore". */
  M.lootName = function (skillId, tierIndex) {
    const def = M.SKILLS[skillId];
    if (!def || !def.tiers) return '';
    const i = Math.max(0, Math.min(def.tiers.length - 1, Math.floor(Number(tierIndex) || 0)));
    const tier = def.tiers[i];
    if (!tier) return '';
    const suffix = LOOT_SUFFIX[skillId];
    return suffix ? `${tier.name} ${suffix}` : tier.name;
  };

  /* ---------------- Mining — ore chunks ---------------- */
  function mining(i, P) {
    const rock = (d, fill) => `<path d="${d}" fill="${fill}"/>`;
    switch (i) {
      case 0: // Iron — sturdy chunk with grey specks
        return rock('M5 16 6.5 7.5 13 4.5l6 3.5-1.5 8.5-7.5 3z', P.base) +
          rock('M5 16 6.5 7.5l6.5-3-1.5 15z', P.base2) +
          rock('M13 4.5l6 3.5-1 3.5-5.5-3z', P.light) +
          `<circle cx="10" cy="11.5" r="1.4" fill="${P.gem}"/><circle cx="14.5" cy="14.5" r="1.1" fill="${P.gem}"/><circle cx="8" cy="15" r="1" fill="${P.gem}"/>`;
      case 1: // Silver — bright faceted vein
        return rock('M4 15.5 7.5 6l7-2 5.5 5-2 9-9.5 2z', P.base) +
          rock('M7.5 6l7-2 1 6.5-7 3z', P.light) +
          rock('M7.5 6 4 15.5l4 3 1-9z', P.base2) +
          `<path d="M15.5 4.6 16.4 10l-1.8.8z" fill="${P.gem}"/><path d="M6 13.2l2 1.6-1.8 1.6z" fill="${P.gemLight}"/>`;
      case 2: // Gold — pile of nuggets
        return `<ellipse cx="8.6" cy="16.4" rx="5.2" ry="3.9" fill="${P.base2}"/>` +
          `<ellipse cx="16.4" cy="15.6" rx="4.6" ry="3.5" fill="${P.base}"/>` +
          `<ellipse cx="12" cy="9.8" rx="5" ry="4.3" fill="${P.gem}"/>` +
          `<ellipse cx="10.3" cy="8.3" rx="1.9" ry="1.1" fill="${P.gemLight}" transform="rotate(-20 10.3 8.3)"/>` +
          `<ellipse cx="15.6" cy="14.2" rx="1.4" ry=".8" fill="${P.gem}" transform="rotate(-14 15.6 14.2)"/>`;
      case 3: // Mithril — humming crystal jutting from stone
        return rock('M4 18.5 5.5 10l5.5-3.5 7 2 2 9.5-8 2.5z', P.base) +
          rock('M4 18.5 5.5 10l5.5-3.5-1.5 11z', P.base2) +
          `<path d="M13.5 3.5 16 8.5l-2.6 5.4-2.8-5.2z" fill="${P.gem}"/>` +
          `<path d="M13.5 3.5 16 8.5l-1.4.8-1.4-4.6z" fill="${P.gemLight}"/>` +
          `<path d="M8.6 12.4 10 14.8 8 17l-1.6-1.8z" fill="${P.gem}"/>`;
      case 4: // Adamantite — split geode, emerald crystals
        return rock('M3 13.5h18v3.2a3.4 3.4 0 0 1-3.4 3.4H6.4A3.4 3.4 0 0 1 3 16.7z', P.base) +
          `<path d="M4.6 13.5a7.4 6.4 0 0 1 14.8 0z" fill="${P.shade}"/>` +
          `<path d="M8.6 13.5 10.2 8l1.6 5.5z" fill="${P.gem}"/>` +
          `<path d="M12.8 13.5 14 9.4l1.6 4.1z" fill="${P.gemLight}"/>` +
          `<path d="M6.4 13.5l.9-2.9.9 2.9z" fill="${P.light}"/>`;
      case 5: // Cobalt — angular deep-blue chunks
        return rock('M5 10.4 7.6 5.2l5 2 1 4.8-4.2 3.2-4.4-2z', P.base) +
          rock('M9 19.4 11 12.2l6.2-2 4 5-2 5-6.2 2z', P.base2) +
          rock('M11 12.2l6.2-2 1 3.8-6.2 1z', P.light) +
          `<path d="M7.6 5.2l4 1.2-1.8 4.2z" fill="${P.gem}"/>` +
          `<circle cx="15.2" cy="16.4" r="1.1" fill="${P.gem}"/>` +
          `<circle cx="6.6" cy="9.4" r=".8" fill="${P.gemLight}"/>`;
      case 6: // Limonite — round bog nodules
        return `<circle cx="8.4" cy="9.8" r="4.1" fill="${P.base2}"/>` +
          `<circle cx="15.6" cy="8.8" r="3.4" fill="${P.base}"/>` +
          `<circle cx="11.9" cy="15.4" r="4.8" fill="${P.gem}"/>` +
          `<circle cx="10.4" cy="13.8" r="1.3" fill="${P.gemLight}"/>` +
          `<circle cx="6.9" cy="8.9" r=".9" fill="${P.shade}"/>` +
          `<circle cx="16.7" cy="8" r=".7" fill="${P.shade}"/>` +
          `<circle cx="13.6" cy="16.6" r=".8" fill="${P.shade}"/>`;
      case 7: // Siderite — bell-shaped sage crystals on rock
        return rock('M5 20.4h14l-1.7-2.6H6.7z', P.base) +
          `<path d="M12 3.4 15 8l-3 5.2L9 8z" fill="${P.gem}"/>` +
          `<path d="M12 3.4 15 8l-1.4.8-1.6-4.2z" fill="${P.gemLight}"/>` +
          `<path d="M6.2 12.4 8.4 16l-2.4 4-2.4-3.8z" fill="${P.gem}" opacity=".85"/>` +
          `<path d="M17.8 12.2 20 15.8l-2.4 4-2.2-3.6z" fill="${P.light}"/>` +
          `<path d="M9 8.2l.8 2.4-1.4 1z" fill="${P.gemLight}" opacity=".8"/>`;
      case 8: // Stibnite — mirror-bright silver spears
        return rock('M4.6 20c1-4 3.4-6.2 7.4-6.2s6.4 2.2 7.4 6.2z', P.base2) +
          `<path d="M9 14.2 10.6 3.6l1.8 10.8z" fill="${P.gem}"/>` +
          `<path d="M10.6 3.6l1.8 10.8-.9.5z" fill="${P.gemLight}"/>` +
          `<path d="M13.4 15 15.2 6.2l1.5 9.2z" fill="${P.light}"/>` +
          `<path d="M15.2 6.2l1.5 9.2-.8.2z" fill="${P.gemLight}" opacity=".8"/>` +
          `<path d="M6.4 15.4 7.6 9.2l1.3 6.4z" fill="${P.gem}" opacity=".85"/>`;
      case 9: // Obsidian — black volcanic glass, violet sheen
        return `<path d="M12 2.6 15.4 9l-3.4 6.6L8.6 9z" fill="${P.base}"/>` +
          `<path d="M12 2.6 15.4 9l-1.7 1-1.7-6.2z" fill="${P.gem}"/>` +
          `<path d="M6.2 12.6 9 14.2l-1.2 6.2-2.6-4.8z" fill="${P.base2}"/>` +
          `<path d="M17.8 12.2 19.8 16l-2.6 4.6-1.9-4.2z" fill="${P.base2}"/>` +
          `<path d="M9 20.4h6.2l-3.1-2.6z" fill="${P.shade}"/>` +
          `<path d="M8.6 9 12 15.6 10.3 16.6 7.2 10z" fill="${P.gem}" opacity=".5"/>` +
          `<circle cx="18.6" cy="9.4" r=".9" fill="${P.glow}"/>` +
          `<circle cx="5.4" cy="9" r=".8" fill="${P.glow}"/>`;
      default: // Crystalum — dark crimson crystal cluster (also fallback)
        return rock('M4 20.5 5.4 14l6.6-1.4 6.6 1.4 1.8 6.5z', P.base) +
          `<path d="M10.4 18.6 12 3.6l2.2 5.8-1 10z" fill="${P.gem}"/>` +
          `<path d="M12 3.6l2.2 5.8-1.2 1z" fill="${P.gemLight}"/>` +
          `<path d="M5.8 19.4 7.4 13l2 4.6z" fill="${P.gem}"/>` +
          `<path d="M17 19.6l-1-4.8 2.8 3.4z" fill="${P.light}"/>` +
          `<circle cx="12" cy="11" r="1" fill="${P.glow}"/>`;
    }
  }

  /* ---------------- Woodcutting — logs ---------------- */
  function woodcutting(i, P) {
    const log = `<path d="M2.6 9.2h13.6a4.4 4.4 0 0 1 0 8.8H2.6a4.4 4.4 0 0 1 0-8.8z" fill="${P.trunk}"/>` +
      `<circle cx="16.2" cy="13.6" r="4.4" fill="${P.trunkLight}"/>` +
      `<circle cx="16.2" cy="13.6" r="2.1" fill="none" stroke="${P.trunk}" stroke-width="1.1"/>` +
      `<circle cx="16.2" cy="13.6" r="1" fill="${P.trunk}"/>`;
    const bark = `<path d="M5 11.3h5.5M4.5 16h6.5" stroke="${P.shade}" stroke-width="1.1" stroke-linecap="round" opacity=".55"/>`;
    switch (i) {
      case 0: return log + bark; // Oak — honest bark
      case 1: // Birch — pale bark, dark dashes
        return log + `<path d="M4.4 11.2h3M8.2 12.4h3.6M4.8 15.9h2.6" stroke="#3f4a40" stroke-width="1.2" stroke-linecap="round"/>`;
      case 2: // Willow — drooping withes
        return log + `<path d="M6.2 9.2c-.7 2.8-.5 5 .5 7M10.2 9.2c-.6 2.6-.4 4.6.4 6.4" stroke="${P.base}" stroke-width="1.3" fill="none" stroke-linecap="round"/>`;
      case 3: // Maple — golden leaf
        return `<path d="M8 4.4l1.6 2.2 2.4.4-1.8 1.7.5 2.4-2.2-1.2-2.2 1.2.5-2.4L5 7l2.4-.4z" fill="${P.fruit}"/>` + log + bark;
      case 4: // Yew — dark log, red berries
        return `<circle cx="7.4" cy="6.6" r="1.3" fill="${P.fruit}"/><circle cx="10.6" cy="5.6" r="1.1" fill="${P.fruit}"/><path d="M12.6 4.8c1.7-.9 3.4-.5 4.2.8-1.4.9-3.1.6-4.2-.8z" fill="${P.base}"/>` + log;
      default: // Elderwood — humming old log
        return log + `<circle cx="6.8" cy="11.8" r="1" fill="${P.glow}"/><circle cx="10.4" cy="15.6" r=".9" fill="${P.glow}"/><circle cx="8.4" cy="9.6" r=".8" fill="${P.fruit}"/><path d="M12 9.4l1.6 3.4" stroke="${P.glow}" stroke-width="1" stroke-linecap="round" opacity=".7"/>`;
    }
  }

  /* ---------------- Foraging — herbs & blossoms ---------------- */
  function foraging(i, P) {
    switch (i) {
      case 0: // Mossleaf — green herb leaf
        return `<path d="M13.2 3.2c4.2 3 5.6 8.6 3 12.8-2.2 3.6-7 4.6-10.4 2.2-.6-4.4 1.4-10.4 5.4-14z" fill="${P.base}"/>` +
          `<path d="M12.4 5.4c.4 4.2-.2 8.6-1.8 12.4" stroke="${P.stem}" stroke-width="1.2" stroke-linecap="round" fill="none"/>` +
          `<path d="M11.8 9.2 8.8 8M11.4 12.4l-3.6-.6M11.2 15.6l-3 .4" stroke="${P.stem}" stroke-width=".9" stroke-linecap="round" fill="none"/>`;
      case 1: // Dewbloom — petals holding morning dew
        return `<g fill="${P.light}"><circle cx="12" cy="7.4" r="3"/><circle cx="16.6" cy="11.2" r="3"/><circle cx="12" cy="15" r="3"/><circle cx="7.4" cy="11.2" r="3"/><circle cx="15.2" cy="7.8" r="2.5"/><circle cx="8.8" cy="7.8" r="2.5"/><circle cx="15.2" cy="14.6" r="2.5"/><circle cx="8.8" cy="14.6" r="2.5"/></g>` +
          `<circle cx="12" cy="11.2" r="2.6" fill="${P.base}"/>` +
          `<path d="M17.6 2.2c1 1.4.8 2.7-.3 3.1-1-.6-1.2-1.8-.3-3.1z" fill="${P.gem}"/>`;
      case 2: // Glowcap — luminous mushroom
        return `<path d="M4.4 12.4a7.6 6.4 0 0 1 15.2 0z" fill="${P.gem}"/>` +
          `<path d="M6.4 12.4h11.2" stroke="${P.stem}" stroke-width=".9"/>` +
          `<circle cx="8.4" cy="9.6" r="1" fill="${P.gemLight}"/><circle cx="13" cy="8.4" r=".9" fill="${P.gemLight}"/><circle cx="15.6" cy="10.8" r=".8" fill="${P.gemLight}"/>` +
          `<path d="M9.8 12.4h4.4l-.7 8h-3z" fill="${P.light}"/>`;
      case 3: // Sagefern — silver-green frond
        return `<path d="M5 20.4C7.6 15.2 11.6 10.2 17.8 6.6" stroke="${P.stem}" stroke-width="1.5" fill="none" stroke-linecap="round"/>` +
          `<g stroke="${P.base}" stroke-width="1.5" stroke-linecap="round" fill="none">` +
          `<path d="M8.2 16.2 5.6 15M9.6 14 6.8 13.6M11.4 12l-2.6-.2M13.2 10.2l-2.4.2M15 8.6l-2 .8"/>` +
          `<path d="M9.4 17.6l2.8 1.4M10.8 15.2l2.9.9M12.8 13.2l2.7.4M14.6 11.2l2.4.1"/></g>`;
      case 4: // Moonpetal — pale blossom of the full moon
        return `<path d="M15.5 3.8a8.8 8.8 0 1 0 4.6 12.2A7.2 7.2 0 1 1 15.5 3.8z" fill="${P.gem}"/>` +
          `<g fill="${P.light}"><ellipse cx="6.6" cy="5.4" rx="2" ry="1.1" transform="rotate(-30 6.6 5.4)"/><ellipse cx="4.8" cy="9.6" rx="2" ry="1.1" transform="rotate(-70 4.8 9.6)"/><ellipse cx="5" cy="14" rx="2" ry="1.1" transform="rotate(70 5 14)"/><ellipse cx="6.8" cy="18" rx="2" ry="1.1" transform="rotate(30 6.8 18)"/></g>` +
          `<circle cx="6.6" cy="3.4" r=".8" fill="${P.glow}"/><circle cx="9.6" cy="2.4" r=".6" fill="${P.glow}"/>`;
      default: // Starbloom — radiant star flower
        return `<path d="M12 2.6l1.9 6 6 1.9-6 1.9-1.9 6-1.9-6-6-1.9 6-1.9z" fill="${P.gem}"/>` +
          `<path d="M12 6.4l3.2 4.1-3.2 4.1-3.2-4.1z" fill="${P.gemLight}" opacity=".75"/>` +
          `<circle cx="12" cy="10.5" r="1.6" fill="${P.glow}"/>`;
    }
  }

  /* ---------------- Hunting — quarry silhouettes ---------------- */
  function hunting(i, P) {
    switch (i) {
      case 0: // Rabbit
        return `<ellipse cx="9.4" cy="6.4" rx="1.7" ry="3.6" fill="${P.base2}" transform="rotate(-16 9.4 6.4)"/>` +
          `<ellipse cx="14.2" cy="6" rx="1.7" ry="3.8" fill="${P.base}" transform="rotate(9 14.2 6)"/>` +
          `<ellipse cx="9.2" cy="6.6" rx=".7" ry="2.2" fill="${P.gemLight}" transform="rotate(-16 9.2 6.6)"/>` +
          `<circle cx="12" cy="14.6" r="4.8" fill="${P.base}"/>` +
          `<circle cx="10.2" cy="13.8" r="1" fill="${P.eye}"/><circle cx="14" cy="13.8" r="1" fill="${P.eye}"/>` +
          `<circle cx="12.1" cy="16.4" r=".9" fill="${P.shade}"/>`;
      case 1: // Pheasant
        return `<path d="M6.8 15.2C4.6 17.2 3 19.4 2.2 21.6" stroke="${P.base2}" stroke-width="1.7" fill="none" stroke-linecap="round"/>` +
          `<path d="M7.8 16.4c-1.8 1.8-3 3.4-3.6 5" stroke="${P.shade}" stroke-width="1.4" fill="none" stroke-linecap="round"/>` +
          `<ellipse cx="9.6" cy="13.6" rx="5" ry="4" fill="${P.base}"/>` +
          `<path d="M8.4 12.6c2-1.2 4.4-1 5.8.6-2 .8-4.2.6-5.8-.6z" fill="${P.light}"/>` +
          `<circle cx="15.4" cy="9" r="2.8" fill="${P.base2}"/>` +
          `<path d="M17.9 8.5l2.5.9-2.5 1z" fill="${P.gem}"/>` +
          `<circle cx="15.9" cy="8.4" r=".8" fill="${P.eye}"/>`;
      case 2: // Fox
        return `<path d="M4.4 4.4 9 7.2 5.4 9z" fill="${P.base2}"/><path d="M19.6 4.4 15 7.2l3.6 1.8z" fill="${P.base2}"/>` +
          `<path d="M4.6 8.6 12 6.4l7.4 2.2-2.2 8.2c-1 3.4-2.8 5-5.2 5s-4.2-1.6-5.2-5z" fill="${P.base}"/>` +
          `<path d="M12 13.4l2.3 2.5-2.3 2.7-2.3-2.7z" fill="${P.light}"/>` +
          `<circle cx="9.4" cy="11.4" r="1" fill="${P.eye}"/><circle cx="14.6" cy="11.4" r="1" fill="${P.eye}"/>` +
          `<circle cx="12" cy="15.8" r=".9" fill="${P.shade}"/>`;
      case 3: // Boar
        return `<path d="M4.6 5.4 8 7.4l-3.6 1.8z" fill="${P.shade}"/><path d="M19.4 5.4 16 7.4l3.6 1.8z" fill="${P.shade}"/>` +
          `<path d="M4.2 9.4a7.8 7 0 0 1 15.6 0v4l-2.8 5H7l-2.8-5z" fill="${P.base2}"/>` +
          `<ellipse cx="12" cy="15" rx="3.6" ry="2.7" fill="${P.shade}"/>` +
          `<circle cx="10.8" cy="15" r=".6" fill="${P.gemLight}"/><circle cx="13.2" cy="15" r=".6" fill="${P.gemLight}"/>` +
          `<path d="M8.4 17.2c-.5 1.5 0 2.7 1.2 3.4M15.6 17.2c.5 1.5 0 2.7-1.2 3.4" stroke="${P.gem}" stroke-width="1.5" fill="none" stroke-linecap="round"/>` +
          `<circle cx="8.6" cy="10.8" r="1" fill="${P.eye}"/><circle cx="15.4" cy="10.8" r="1" fill="${P.eye}"/>`;
      case 4: // Stag
        return `<g stroke="${P.shade}" stroke-width="1.5" fill="none" stroke-linecap="round">` +
          `<path d="M8.4 8.4C7.2 5.6 5.4 4 3.2 3.4M8.8 6.2C8.6 4.6 9.2 3.2 10.4 2.4"/>` +
          `<path d="M15.6 8.4c1.2-2.8 3-4.4 5.2-5M15.2 6.2c.2-1.6-.4-3-1.6-3.8"/></g>` +
          `<path d="M6.6 9.8l-2.8 1.5 3 1z" fill="${P.base2}"/><path d="M17.4 9.8l2.8 1.5-3 1z" fill="${P.base2}"/>` +
          `<path d="M12 7.6c3.2 0 5.4 2.2 5.4 5 0 3.8-2.6 7-5.4 7s-5.4-3.2-5.4-7c0-2.8 2.2-5 5.4-5z" fill="${P.base}"/>` +
          `<circle cx="9.8" cy="12.6" r="1" fill="${P.eye}"/><circle cx="14.2" cy="12.6" r="1" fill="${P.eye}"/>` +
          `<ellipse cx="12" cy="16.6" rx="1.6" ry="1.1" fill="${P.shade}"/>`;
      default: // Owlbear
        return `<circle cx="5.8" cy="6.4" r="2.2" fill="${P.shade}"/><circle cx="18.2" cy="6.4" r="2.2" fill="${P.shade}"/>` +
          `<circle cx="12" cy="12.6" r="7.4" fill="${P.base}"/>` +
          `<circle cx="9.2" cy="11.4" r="2" fill="${P.gemLight}"/><circle cx="14.8" cy="11.4" r="2" fill="${P.gemLight}"/>` +
          `<circle cx="9.2" cy="11.6" r=".9" fill="${P.eye}"/><circle cx="14.8" cy="11.6" r=".9" fill="${P.eye}"/>` +
          `<path d="M12 12.8l1.5 1.9L12 16.4l-1.5-1.7z" fill="${P.gem}"/>` +
          `<path d="M8 18.8c1.2 1 2.6 1.4 4 1.4s2.8-.4 4-1.4" stroke="${P.shade}" stroke-width="1.1" fill="none" stroke-linecap="round"/>`;
    }
  }

  /* ---------------- Butcher — cuts of meat ---------------- */
  function butcher(i, P) {
    switch (i) {
      case 0: // Rabbit Haunch — drumstick with bone
        return `<path d="M6.2 4.6c4.8-1.8 9 1 10 5 .9 3.6-.9 7-4.4 8C8.2 18.7 4.8 16 4.2 12 3.7 8.6 4.4 5.8 6.2 4.6z" fill="${P.base}"/>` +
          `<path d="M8 7c2.6-1 5-.2 6.4 1.8-2.6.4-4.8 1.8-6 4C7 10.8 6.8 8.4 8 7z" fill="${P.light}"/>` +
          `<path d="M15.8 16.2l2.6 2.6" stroke="${P.bone}" stroke-width="2.4" stroke-linecap="round"/>` +
          `<circle cx="19.6" cy="19.6" r="1.7" fill="${P.bone}"/>`;
      case 1: // Pheasant Breast — tender fillet
        return `<path d="M5.2 7.6c4.4-3.8 10.4-3 13.2.8 1.8 2.4 1 5.6-1.8 7.6-3.4 2.4-8.8 2-11.6-1-2.2-2.4-2.2-5.6.2-7.4z" fill="${P.base}"/>` +
          `<path d="M7.4 9.4c3.2-2.2 7-2 9.4.6" stroke="${P.fat}" stroke-width="1.4" fill="none" stroke-linecap="round"/>` +
          `<path d="M6.4 12.4c2.6 2 6.4 2.6 9.4 1.4" stroke="${P.fat}" stroke-width="1.1" fill="none" opacity=".7"/>`;
      case 2: // Fox Ribs — rib rack
        return `<path d="M4.6 5h14.8" stroke="${P.bone}" stroke-width="2.2" stroke-linecap="round"/>` +
          `<g stroke="${P.base}" stroke-width="2.1" fill="none" stroke-linecap="round">` +
          `<path d="M7 6c0 3.6 1.8 6.2 4.6 7.2"/><path d="M11 6c0 4.2 2.2 7 5.6 7.8"/><path d="M15 6c0 3.2 1.8 5.4 4.4 6.2"/></g>` +
          `<circle cx="11.6" cy="13.2" r="1.2" fill="${P.bone}"/><circle cx="16.6" cy="13.8" r="1.2" fill="${P.bone}"/><circle cx="19.4" cy="12.2" r="1.1" fill="${P.bone}"/>`;
      case 3: // Boar Shoulder — roast tied with twine
        return `<path d="M4.6 13.2c0-4 3.4-7 7.6-7s7.4 3 7.4 7-3.4 6.8-7.6 6.8-7.4-2.8-7.4-6.8z" fill="${P.base}"/>` +
          `<path d="M6.4 10.4c3.6-1.4 7.8-1.4 11.4 0M6.4 15.6c3.6 1.4 7.8 1.4 11.4 0" stroke="${P.fat}" stroke-width="1.2" fill="none"/>` +
          `<path d="M12 6.6v13" stroke="${P.fat}" stroke-width="1.2"/>` +
          `<path d="M7.4 8.4c1.6-1.2 3.6-1.6 5.4-1.2" stroke="${P.light}" stroke-width="1.1" fill="none" stroke-linecap="round"/>`;
      case 4: // Stag Haunch — grand cut on the bone
        return `<path d="M4.4 5.6c5.8-2.6 12 .2 13.2 5.8.9 4.2-1.8 7.8-6 8.4-4.6.7-8.6-2.2-9.2-6.8-.4-3.2.6-6.2 2-7.4z" fill="${P.base2}"/>` +
          `<path d="M6 6.6c2.4-1.2 5-1.2 7 .2" stroke="${P.base}" stroke-width="1.1" fill="none" stroke-linecap="round"/>` +
          `<path d="M8 8.6c2.6 1.6 4 4.2 3.6 7.4" stroke="${P.fat}" stroke-width="1.2" fill="none" stroke-linecap="round"/>` +
          `<path d="M17 15.4l2.8 2.8" stroke="${P.bone}" stroke-width="2.3" stroke-linecap="round"/>` +
          `<circle cx="20.6" cy="19" r="1.7" fill="${P.bone}"/>`;
      default: // Owlbear Flank — thick marbled steak
        return `<path d="M4.4 6.6h11.8a4.2 4.2 0 0 1 4.2 4.2v3.4a4.2 4.2 0 0 1-4.2 4.2H4.4a2.8 2.8 0 0 1-2.8-2.8V9.4a2.8 2.8 0 0 1 2.8-2.8z" fill="${P.base}"/>` +
          `<path d="M4.4 6.6h11.8" stroke="${P.fat}" stroke-width="1.6"/>` +
          `<path d="M5.4 11.4c3 .2 4.4 1.8 7.2 1.8 2.2 0 3.6-.8 5.6-.4" stroke="${P.fat}" stroke-width="1.2" fill="none" stroke-linecap="round"/>` +
          `<circle cx="6.6" cy="15.8" r="1.4" fill="${P.fat}"/>`;
    }
  }

  /* ---------------- Cooking — hearthfire meals ---------------- */
  function cooking(i, P) {
    switch (i) {
      case 0: // Trail Skewer
        return `<path d="M3.2 20.8 20.4 4.4" stroke="${P.potDark}" stroke-width="1.5" stroke-linecap="round"/>` +
          `<path d="M20.4 4.4l1.2-1.4" stroke="${P.potDark}" stroke-width="1.3" stroke-linecap="round"/>` +
          `<g fill="${P.food}"><rect x="6.6" y="12.4" width="4.6" height="4.6" rx="1.1" transform="rotate(-42 8.9 14.7)"/><rect x="10.4" y="8.8" width="4.4" height="4.4" rx="1.1" transform="rotate(-42 12.6 11)"/><rect x="14" y="5.6" width="4" height="4" rx="1" transform="rotate(-42 16 7.6)"/></g>` +
          `<circle cx="6" cy="16.8" r="1.1" fill="${P.herb}"/>`;
      case 1: // Glade Stew
        return `<g stroke="${P.glow}" stroke-width="1.3" fill="none" stroke-linecap="round">` +
          `<path d="M9 7.6c-.9-1.5.3-2.4-.4-4"/><path d="M12.6 7.2c-.9-1.5.3-2.4-.4-4"/><path d="M15.8 7.8c-.7-1.2.2-2-.3-3.2"/></g>` +
          `<path d="M3.6 11h16.8v3.6a5.4 5.4 0 0 1-5.4 5.4H9a5.4 5.4 0 0 1-5.4-5.4z" fill="${P.pot}"/>` +
          `<rect x="2.8" y="9.2" width="18.4" height="2.8" rx="1.4" fill="${P.potDark}"/>` +
          `<path d="M2.8 10.6H1.4M21.2 10.6h1.4" stroke="${P.potDark}" stroke-width="1.4" stroke-linecap="round"/>` +
          `<circle cx="9.4" cy="14.6" r="1.2" fill="${P.food}"/><circle cx="13.2" cy="15.6" r="1.5" fill="${P.food}"/><circle cx="15.8" cy="13.8" r="1" fill="${P.foodLight}"/>`;
      case 2: // Ember Roast
        return `<path d="M12 21.4c-3.6 0-5.8-1.7-5.8-4 0-1.9 1.9-2.7 2.9-4.4.8 1 .8 1.9.2 2.8 1.3-.5 2.1-1.7 2.1-3.6 2.1 1.5 6.4 2.8 6.4 5.2 0 2.3-2.2 4-5.8 4z" fill="${P.ember}"/>` +
          `<ellipse cx="12" cy="9.6" rx="7" ry="4.4" fill="${P.food}"/>` +
          `<path d="M7 8.4c1.4-1.6 3.4-2.4 5.6-2.2" stroke="${P.foodLight}" stroke-width="1.3" fill="none" stroke-linecap="round"/>` +
          `<path d="M8.4 9.6h7.2M12 5.2v8.8" stroke="${P.potDark}" stroke-width="1.2"/>`;
      case 3: // Warden's Pie
        return `<path d="M10.4 3.6c-.7-1.2.2-2-.3-3M13.6 3.6c-.7-1.2.2-2-.3-3" stroke="${P.glow}" stroke-width="1.2" fill="none" stroke-linecap="round"/>` +
          `<path d="M4 14.6a8 7.4 0 0 1 16 0z" fill="${P.food}"/>` +
          `<g stroke="${P.potDark}" stroke-width="1.1" opacity=".75" fill="none">` +
          `<path d="M12 7.2v7.4M8.4 8.4v6.2M15.6 8.4v6.2M5.6 11.4h12.8M6.6 9.2h10.8"/></g>` +
          `<path d="M3 14.6h18v1.4a2.6 2.6 0 0 1-2.6 2.6H5.6A2.6 2.6 0 0 1 3 16z" fill="${P.potLight}"/>`;
      case 4: // Moonfeast
        return `<ellipse cx="12" cy="19.6" rx="3.6" ry="1" fill="${P.potDark}"/>` +
          `<ellipse cx="12" cy="16.4" rx="9.2" ry="3.6" fill="${P.potLight}"/>` +
          `<path d="M6.8 15.6c.5-4.2 2.7-6.6 5.2-6.6s4.7 2.4 5.2 6.6z" fill="${P.food}"/>` +
          `<path d="M8.6 13.4c2.2-1 4.6-1 6.8 0" stroke="${P.foodLight}" stroke-width="1.2" fill="none" stroke-linecap="round"/>` +
          `<circle cx="6" cy="14.2" r="1.1" fill="${P.herb}"/><circle cx="18" cy="14.2" r="1.1" fill="${P.herb}"/>` +
          `<circle cx="12" cy="7.4" r=".9" fill="${P.glow}"/>`;
      default: // Wyrm Banquet
        return `<path d="M3.4 9.8l5.4-3.2" stroke="${P.potDark}" stroke-width="1.1" stroke-linecap="round"/>` +
          `<rect x="4.6" y="7.4" width="2.4" height="2.4" rx=".6" fill="${P.food}" transform="rotate(-30 5.8 8.6)"/>` +
          `<path d="M14.4 6.6c-.5-1 .3-1.6-.2-2.8" stroke="${P.glow}" stroke-width="1.1" fill="none" stroke-linecap="round"/>` +
          `<circle cx="14.4" cy="11.2" r="2.6" fill="${P.pot}"/>` +
          `<ellipse cx="7.2" cy="11.6" rx="4.2" ry="2.8" fill="${P.food}"/>` +
          `<path d="M18.4 8.4h3.4l-.7 4.4h-2z" fill="${P.potLight}"/><path d="M20.1 12.8v1.4" stroke="${P.potLight}" stroke-width="1.2"/>` +
          `<rect x="2.6" y="13.6" width="18.8" height="2.8" rx="1.3" fill="${P.potDark}"/>` +
          `<path d="M5.4 16.4v3.4M18.6 16.4v3.4" stroke="${P.potDark}" stroke-width="1.6" stroke-linecap="round"/>` +
          `<circle cx="10.8" cy="6.4" r=".8" fill="${P.glow}"/>`;
    }
  }

  /* ---------------- Smithing — metal bars ---------------- */
  const METALS = [
    { top: '#8b969b', front: '#6b7478', edge: '#c9d1d3', shine: '#e8eef0' },  // Iron
    { top: '#d7e3e8', front: '#9fb2ba', edge: '#ffffff', shine: '#ffffff' },  // Silver
    { top: '#e8b84d', front: '#b98a2e', edge: '#ffe6a3', shine: '#fff3d0' },  // Gold
    { top: '#a8d4ff', front: '#6f9cc9', edge: '#e3f1ff', shine: '#ffffff' },  // Mithril
    { top: '#6fb3b4', front: '#3f7c7e', edge: '#d8fffb', shine: '#eafffb' },  // Adamantite
    { top: '#a88fe0', front: '#7a63b4', edge: '#e8ddff', shine: '#f6f0ff' }   // Runite
  ];

  function bar(P, x, y, w) {
    return `<path d="M${x} ${y + 4.6}L${x + 1.6} ${y}h${w - 3.2}L${x + w} ${y + 4.6}z" fill="${P.front}"/>` +
      `<path d="M${x + 1.6} ${y}h${w - 3.2}l.4 1.2H${x + 1.2}z" fill="${P.top}"/>` +
      `<path d="M${x + 2.4} ${y + 2}h${w - 4.8}" stroke="${P.shine}" stroke-width=".9" opacity=".8" stroke-linecap="round"/>`;
  }

  function smithing(i) {
    const P = METALS[i] || METALS[0];
    switch (i) {
      case 0: return bar(P, 3.2, 10.6, 17.6) +
        `<path d="M19.4 7.6l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6z" fill="${P.edge}"/>`;
      case 1: return bar(P, 3.2, 10.6, 17.6) +
        `<circle cx="5.6" cy="7.6" r="1" fill="${P.shine}"/><path d="M17.6 6.2l.7 1.9 1.9.7-1.9.7-.7 1.9-.7-1.9-1.9-.7 1.9-.7z" fill="${P.edge}"/>`;
      case 2: return bar(P, 4.8, 6, 14.4) + bar(P, 2.8, 13.4, 18.4);
      case 3: return `<circle cx="12" cy="12.4" r="8.6" fill="${P.shine}" opacity=".16"/>` + bar(P, 3.2, 10.2, 17.6) +
        `<circle cx="12" cy="9" r="1" fill="${P.edge}"/>`;
      case 4: return bar(P, 3.2, 10.6, 17.6) +
        `<path d="M8.4 11.6v3M12 11.6v3M15.6 11.6v3" stroke="${P.edge}" stroke-width="1.1" opacity=".85"/>`;
      default: return `<circle cx="12" cy="12.4" r="8.6" fill="${P.shine}" opacity=".12"/>` + bar(P, 3.2, 10.2, 17.6) +
        `<path d="M10.8 11.6l2.4 2.6M13.2 11.6l-2.4 2.6" stroke="${P.shine}" stroke-width="1.2" stroke-linecap="round"/>`;
    }
  }

  const DRAWERS = { mining, woodcutting, foraging, hunting, butcher, cooking, smithing };

  M.lootIcon = function (skillId, tierIndex, cls) {
    const draw = DRAWERS[skillId] || mining;
    const P = M.tierPalette(skillId, tierIndex) || {};
    const maxIdx = M.SKILLS[skillId] && M.SKILLS[skillId].tiers ? M.SKILLS[skillId].tiers.length - 1 : 5;
    const i = Math.max(0, Math.min(maxIdx, Math.floor(Number(tierIndex) || 0)));
    return `<svg viewBox="0 0 24 24" ${cls ? `class="${cls}" ` : ''}aria-hidden="true">${draw(i, P)}</svg>`;
  };
})();
