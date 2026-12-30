/* ============================================================
   MOSSWORD — combat arena & inventory / equipment views
   ============================================================ */
(function () {
  'use strict';

  const M = window.Mossword;
  const App = window.MosswordApp;
  const C = App.core;
  App.views = App.views || {};

  const {
    SKILLS, STYLES, STYLE_ORDER, FOES, FOE_BY_ID, ITEMS, POTIONS, POTION_ORDER,
    EQUIP_SLOTS, GEAR_SLOTS, SLOT_TYPE, SLOT_LABEL, RARITY, icon, fmt, MAX_LEVEL
  } = M;
  const esc = C.esc;

  /* ------------------------------------------------------------
     Small helpers
     ------------------------------------------------------------ */

  function slotLabel(slotId) {
    if (slotId.startsWith('ring')) return `Ring ${slotId.slice(4)}`;
    if (slotId.startsWith('trinket')) return `Trinket ${slotId.endsWith('1') ? 'I' : 'II'}`;
    if (slotId === 'potion1') return 'Potion I';
    if (slotId === 'potion2') return 'Potion II';
    return SLOT_LABEL[SLOT_TYPE[slotId]] || slotId;
  }

  function gearIcon(type) {
    if (type === 'handR' || type === 'handL') return 'hand';
    return ['helmet', 'shoulder', 'chest', 'hands', 'belt', 'boots', 'ring', 'trinket'].includes(type) ? type : 'pack';
  }

  function statParts(stats) {
    const parts = [];
    if (stats.atk) parts.push(`+${stats.atk} ATK`);
    if (stats.def) parts.push(`+${stats.def} DEF`);
    if (stats.hp) parts.push(`+${stats.hp} HP`);
    if (stats.crit) parts.push(`+${stats.crit}% CRIT`);
    if (stats.fortune) parts.push(`+${stats.fortune}% LUCK`);
    return parts.length ? parts : ['No bonuses'];
  }

  function slotOfUid(uid) {
    const inv = C.state.inventory;
    for (const slotId of GEAR_SLOTS) {
      if (inv.equipped[slotId] === uid) return slotId;
    }
    return null;
  }

  function potionSlot(slotId) {
    const inv = C.state.inventory;
    const id = inv.equipped[slotId];
    const potion = id && POTIONS[id] ? POTIONS[id] : null;
    return { slotId, id: potion ? id : null, potion, qty: potion ? (inv.potions[id] || 0) : 0 };
  }

  function herbQty(herbId) {
    return C.state.skills.foraging.resources[herbId] || 0;
  }

  function herbName(herbId) {
    const tier = SKILLS.foraging.tiers.find((t) => t.id === herbId);
    return tier ? tier.name : herbId;
  }

  /* ------------------------------------------------------------
     Combat view
     ------------------------------------------------------------ */

  function combatView() {
    const state = C.state;
    const combat = state.combat;
    const hands = C.equippedCombatStyle();
    const nav = state.navigation;
    const terrain = M.terrainAt(nav.x, nav.y);
    const areaOk = M.combatAllowed(terrain);
    const act = state.action;
    const activeCombat = act && act.type === 'combat';
    // Your weapon defines your style — auto-switch while not mid-fight.
    if (!activeCombat && !hands.blocked && hands.style && STYLES[hands.style]) combat.style = hands.style;
    const stats = M.combatStats(state);
    const styleId = stats.styleId;
    const style = stats.style;
    const skill = combat.skills[styleId];
    // Distant quarries are future areas — if an old save points at one, fall back home.
    if (!FOE_BY_ID[combat.foe] || FOE_BY_ID[combat.foe].future) combat.foe = FOES.filter((f) => !f.future)[0].id;
    const foe = FOE_BY_ID[combat.foe] || FOES.filter((f) => !f.future)[0];
    const rank = M.combatRank(state);
    const same = activeCombat && act.style === styleId && act.foeId === foe.id;
    const otherActive = act && !same;
    const need = M.xpToNext(skill.level);
    const pct = C.xpPct(skill);
    const xpText = skill.level >= MAX_LEVEL ? 'Peak reached' : `${fmt(skill.xp)} / ${fmt(need)} XP`;
    const hp = C.clamp(Math.round(combat.hp), 1, stats.maxHp);
    const hpPct = C.clamp((hp / stats.maxHp) * 100, 0, 100);
    const enemyHp = C.clamp(Math.round(combat.enemyHp), 1, foe.hp);
    const enemyPct = C.clamp((enemyHp / foe.hp) * 100, 0, 100);
    const belt1 = potionSlot('potion1');
    const belt2 = potionSlot('potion2');
    const canSip = hp < stats.maxHp && ((belt1.qty > 0) || (belt2.qty > 0));

    const styleCards = STYLE_ORDER.map((id) => {
      const st = STYLES[id];
      const sk = combat.skills[id];
      const cur = styleId === id;
      const spct = C.xpPct(sk);
      const sub = sk.level >= MAX_LEVEL ? 'Peak reached' : `${fmt(sk.xp)} / ${fmt(M.xpToNext(sk.level))} XP`;
      const needHint = cur ? '' : id === 'unarmed' ? 'Empty both hands' : `Equip ${M.WEAPON_LABEL[id] || 'the weapon'}`;
      return `<div class="tier-card style-card ${cur ? 'is-selected' : ''} ${cur ? '' : 'is-locked'}">
        <span class="tier-icon style-icon" style="--style-accent:${st.accent}" aria-hidden="true">${icon(st.icon)}</span>
        <span class="tier-text">
          <strong>${st.name}</strong>
          <small>Level ${sk.level} · ${sub}</small>
          <span class="mini-progress" aria-hidden="true"><span style="width:${spct}%;background:${st.accent}"></span></span>
        </span>
        ${cur ? `<span class="tier-state">${icon('check')}In hand</span>` : `<span class="tier-state">${icon('lock')}${needHint}</span>`}
      </div>`;
    }).join('');

    const foeCards = FOES.filter((f) => !f.future).map((f) => {
      const unlocked = f.req <= rank;
      const selected = f.id === foe.id;
      const sub = unlocked
        ? `Tier ${f.tier} · ${fmt(f.xp)} XP · ${f.gold[0]}–${f.gold[1]}g`
        : `Rank ${f.req} to unlock`;
      return `<button class="foe-card ${selected ? 'is-selected' : ''} ${unlocked ? '' : 'is-locked'}" type="button" data-action="select-foe" data-foe="${f.id}" aria-pressed="${selected}" ${unlocked ? '' : 'aria-disabled="true"'}>
        <span class="foe-card-art" aria-hidden="true">${M.foeArt(f.id)}</span>
        <span class="foe-card-text"><strong>${f.name}</strong><small>${sub}</small></span>
        ${!unlocked ? `<span class="foe-lock" aria-hidden="true">${icon('lock')}</span>` : selected ? `<span class="foe-check" aria-hidden="true">${icon('check')}</span>` : ''}
      </button>`;
    }).join('');
    const futureCount = FOES.filter((f) => f.future).length;

    const beltMini = (belt) => belt.potion
      ? `${icon('potion')}<b id="belt-mini-${belt.slotId === 'potion1' ? '1' : '2'}">${belt.qty}</b>`
      : `${icon('potion')}<b id="belt-mini-${belt.slotId === 'potion1' ? '1' : '2'}">–</b>`;

    const toggleLabel = same ? 'Stop fighting' : (activeCombat ? `Switch to ${foe.name}` : `Fight ${foe.name}`);
    const toggleClass = same ? 'btn-ghost btn-stop' : 'btn-primary';

    return `<div class="view-combat">
      ${App.views.taskBannerHtml({ hideCombat: true })}
      <div class="skill-top">
        <button class="crumb" type="button" data-view="camp">${icon('arrowLeft')} Camp</button>
        <div class="skill-title">
          <span class="skill-title-icon combat-title-icon" aria-hidden="true">${icon(style.icon)}</span>
          <div><h1>Combat</h1><p>Your weapon sets your style — sword, dagger, staff or bare fists. Guild tools can't fight.</p></div>
        </div>
        <div class="skill-level-card combat-level-card">
          <div class="level-orb"><span>${style.name}</span><strong id="combat-style-level">${skill.level}</strong></div>
          <div class="skill-level-info">
            <div class="xp-label"><span>${style.name} experience · rank ${rank}</span><strong id="combat-xp-text">${xpText}</strong></div>
            <div class="progress" id="combat-xp-bar" role="progressbar" aria-label="${style.name} combat experience" aria-valuemin="0" aria-valuemax="${need || 1}" aria-valuenow="${skill.level >= MAX_LEVEL ? 1 : skill.xp}"><span id="combat-xp-fill" style="width:${pct.toFixed(1)}%;background:${style.accent}"></span></div>
          </div>
        </div>
      </div>

      <div class="skill-layout combat-layout" data-skill="combat" style="--accent:${style.accent}">
        <aside class="panel tier-panel combat-styles-panel" aria-label="Combat styles">
          <div class="tier-panel-head"><h2>Combat skills</h2><span>${STYLE_ORDER.length} styles</span></div>
          <div class="tier-list style-list">${styleCards}</div>
          ${hands.blocked ? `<div class="combat-blocked-note">${icon('hand')}<span><strong>${hands.item.name} is in your hand.</strong> Guild tools can't train combat — empty your hands for Unarmed, or equip a sword, dagger or staff.</span></div>` : ''}
          <div class="tier-tip">${icon('info')}<span>Your weapon defines your style: Sword → Swords, Dagger → Daggers, Staff → Staves. Empty hands train Unarmed. Guild tools never fight. Your highest style level sets your combat rank.</span></div>
        </aside>

        <section class="panel stage-panel combat-stage ${same ? 'is-idle-active' : ''}" aria-label="Combat arena">
          <div class="stage-head">
            <div class="stage-head-left">
              <span class="stage-pin">${icon('pin')}${areaOk ? 'Slime Camp' : M.TERRAIN_LABEL[terrain]}</span>
              <span class="stage-title"><span>${foe.name}</span> · Tier ${foe.tier}</span>
            </div>
            ${same
              ? `<span class="stage-chip is-live">${icon('clock')} Fighting · <span data-clock="text">…</span></span>`
              : `<span class="stage-chip">${areaOk ? 'Idle · auto-fights' : 'Wrong area · walk to the camp'}</span>`}
          </div>
          <div class="stage-scene scene-combat">
            ${M.sceneArt('combat')}
            <div class="scene-beam" aria-hidden="true"></div>
            <div class="arena-area">
              <div class="node-hp-wrap foe-hp-wrap">
                <div class="node-name-row">
                  <strong><i></i><span id="foe-name">${foe.name}</span> <span class="node-symbol">T${foe.tier}</span></strong>
                  <span id="enemy-hp-text">${fmt(enemyHp)} / ${fmt(foe.hp)}</span>
                </div>
                <div class="node-hp-track" id="enemy-hp-bar" role="progressbar" aria-label="${foe.name} health" aria-valuemin="0" aria-valuemax="${foe.hp}" aria-valuenow="${enemyHp}">
                  <div class="node-hp-fill is-enemy" id="enemy-hp-fill" style="width:${enemyPct}%"></div>
                </div>
              </div>
              <div class="foe-arena">
                <div class="foe-frame" id="foe-art" aria-hidden="true">${M.foeArt(foe.id)}</div>
              </div>
              <div class="player-hud" id="player-hud">
                <div class="player-hud-icon" aria-hidden="true">${icon(style.icon)}</div>
                <div class="player-hud-main">
                  <div class="player-hud-top"><strong>You · ${style.name} Lv ${skill.level}</strong><span id="player-hp-text">${fmt(hp)} / ${fmt(stats.maxHp)} HP</span></div>
                  <div class="node-hp-track player-hp-track" id="player-hp-bar" role="progressbar" aria-label="Your health" aria-valuemin="0" aria-valuemax="${stats.maxHp}" aria-valuenow="${hp}">
                    <div class="node-hp-fill is-player ${hp / stats.maxHp <= 0.35 ? 'is-low' : ''}" id="player-hp-fill" style="width:${hpPct}%"></div>
                  </div>
                </div>
                <div class="belt-mini" aria-label="Belt potions">
                  <span title="${belt1.potion ? `${belt1.potion.name} ×${belt1.qty}` : 'Potion I empty'}">${beltMini(belt1)}</span>
                  <span title="${belt2.potion ? `${belt2.potion.name} ×${belt2.qty}` : 'Potion II empty'}">${beltMini(belt2)}</span>
                </div>
              </div>
            </div>
            <div class="popup-layer" id="popup-layer" aria-hidden="true"></div>
            <div class="scene-vignette" aria-hidden="true"></div>
          </div>
          <div class="stage-controls">
            <div class="tick-panel ${same ? 'is-live' : ''}">
              <div class="tick-row">
                <span class="tick-label">${icon('hourglass')} ${same ? 'Next attack' : 'Idle timer'}</span>
                ${same ? `<strong data-clock="text">…</strong>` : `<strong>Start to begin</strong>`}
              </div>
              <div class="progress is-thin">${same ? `<span data-clock="bar" style="width:0%;background:${style.accent}"></span>` : `<span style="width:0%"></span>`}</div>
            </div>
            <button class="btn ${toggleClass} btn-strike" id="toggle-action-btn" type="button" ${!areaOk && !same ? 'data-view="navigation"' : 'data-action="toggle-combat"'} ${hands.blocked && !same ? 'disabled aria-disabled="true"' : ''} aria-pressed="${!!same}">
              ${same ? icon('stop') : icon(!areaOk ? 'compass' : hands.blocked ? 'hand' : style.icon)} <span>${same ? toggleLabel : !areaOk ? 'Walk to the Slime Camp' : hands.blocked ? 'Hands full of tools' : toggleLabel}</span>
            </button>
            <p class="stage-hint">${same ? 'Fighting by itself — one exchange every ' + (Math.round((3000 + (foe.tier - 1) * 500) / 100) / 10) + 's against this quarry.' : !areaOk ? 'The beasts are all in the Slime Camp, east of Deepwood Town. Press Walk and your guild will head over the map.' : 'Press fight and the arena runs itself — 3s against the first quarry, half a second more for every tier after.'} It keeps going while you visit other tabs, with up to 8 hours of offline progress. Potions in your belt slots are drunk automatically below 50% health.${otherActive ? ' Starting this fight will switch your current idle task.' : ''}</p>
          ${!areaOk && !same ? `<div class="loc-note is-wrong"><span class="loc-note-icon" aria-hidden="true">${icon('compass')}</span><div class="loc-note-copy"><strong>You are at ${M.TERRAIN_LABEL[terrain]} (${nav.x}, ${nav.y})</strong><span>Combat needs the Slime Camp — walk east of town until you smell slime.</span></div><button class="btn btn-ghost btn-sm" type="button" data-view="navigation" aria-label="Open the Navigation map">Map ${icon('arrowRight')}</button></div>` : ''}
          </div>
        </section>

        <aside class="info-col combat-info-col">
          <section class="panel info-card" aria-labelledby="combat-stats-title">
            <div class="info-card-head">${icon(style.icon)}Your fighter</div>
            <h3 id="combat-stats-title">${style.name} <em>Lv ${skill.level}</em></h3>
            <p class="info-desc">${style.tagline}</p>
            <div class="stat-grid">
              <div class="stat-box"><span>Damage</span><strong>${stats.dmg.toFixed(1)}</strong></div>
              <div class="stat-box"><span>Crit chance</span><strong>${Math.round(stats.crit * 100)}%</strong></div>
              <div class="stat-box"><span>Attack gear</span><strong>+${fmt(stats.atk)}</strong></div>
              <div class="stat-box"><span>Defense</span><strong>${fmt(stats.def)}</strong></div>
              <div class="stat-box"><span>Max health</span><strong>${fmt(stats.maxHp)}</strong></div>
              <div class="stat-box"><span>Loot luck</span><strong>+${fmt(stats.fortune)}%</strong></div>
            </div>
          </section>

          <section class="panel info-card quarry-card" aria-labelledby="quarry-title">
            <div class="info-card-head">${icon('skull')}Quarry · combat rank ${rank}</div>
            <h3 id="quarry-title">Choose a foe</h3>
            <div class="foe-list">${foeCards}</div>
            <p class="foe-future-note">${icon('info')} ${futureCount} distant quarries — Thicket Boars, Gloomfang Wolves, the Bog Troll, the Grave Knight and the Dusk Wyrm — roam lands that future areas will open.</p>
          </section>

          <section class="panel info-card potion-belt-card" aria-labelledby="belt-title">
            <div class="info-card-head">${icon('potion')}Potion belt</div>
            <h3 id="belt-title">Auto-heal below 50%</h3>
            <div class="belt-slots">
              <div class="belt-slot ${belt1.potion ? 'is-filled' : ''}"><small>${icon('potion')} Slot I</small><strong>${belt1.potion ? `${belt1.potion.name} ×${belt1.qty}` : 'Empty'}</strong><span>${belt1.potion ? `Heals ${fmt(belt1.potion.heal)} HP` : 'Assign in your pack'}</span></div>
              <div class="belt-slot ${belt2.potion ? 'is-filled' : ''}"><small>${icon('potion')} Slot II</small><strong>${belt2.potion ? `${belt2.potion.name} ×${belt2.qty}` : 'Empty'}</strong><span>${belt2.potion ? `Heals ${fmt(belt2.potion.heal)} HP` : 'Assign in your pack'}</span></div>
            </div>
            <p class="info-desc">Potions are used at the start of a fight tick when health is at or below 50%. Brew more from herbs in your Pack.</p>
            <button class="btn btn-gold btn-block btn-sm" type="button" data-action="sip-potion" ${canSip ? '' : 'disabled'}>${icon('potion')} Sip a potion now</button>
            <button class="btn btn-ghost btn-block btn-sm" type="button" data-view="inventory">${icon('pack')} Open pack &amp; brews</button>
          </section>
        </aside>
      </div>
    </div>`;
  }

  /* ------------------------------------------------------------
     Inventory view — Equipment on top, storage grid below
     ------------------------------------------------------------ */

  function gearSlotHtml(slotId) {
    const state = C.state;
    const inv = state.inventory;
    const uid = inv.equipped[slotId];
    const owned = uid ? inv.gear.find((g) => g.uid === uid) : null;
    const item = owned ? ITEMS[owned.baseId] : null;
    if (!item) {
      const isHand = slotId === 'handR' || slotId === 'handL';
      return `<div class="equip-slot is-empty" data-slot="${slotId}">
        <span class="equip-slot-icon" aria-hidden="true">${icon(gearIcon(M.SLOT_TYPE[slotId]))}</span>
        <span class="equip-slot-info"><small>${slotLabel(slotId)}</small><strong>Empty</strong><span>${isHand ? 'Equip a tool from storage' : 'Equip from storage'}</span></span>
      </div>`;
    }
    const rarity = RARITY[item.tier] || RARITY[1];
    return `<button class="equip-slot is-filled" type="button" data-action="unequip-gear" data-slot="${slotId}" style="--rarity:${rarity.color}" data-tip-uid="${owned.uid}" aria-label="${slotLabel(slotId)}: ${item.name}, tier ${item.tier}. Click to unequip.">
      <span class="equip-slot-icon" aria-hidden="true">${icon(item.icon || gearIcon(item.slot))}</span>
      <span class="equip-slot-info"><small>${slotLabel(slotId)} ${icon('close')}</small><strong>${item.name}</strong><span>${statParts(item.stats).join(' · ')}</span></span>
      <span class="equip-tier">T${item.tier}</span>
    </button>`;
  }

  function potionSlotHtml(slotId) {
    const belt = potionSlot(slotId);
    if (!belt.potion) {
      return `<div class="equip-slot equip-slot-potion is-empty" data-slot="${slotId}">
        <span class="equip-slot-icon" aria-hidden="true">${icon('potion')}</span>
        <span class="equip-slot-info"><small>${slotLabel(slotId)}</small><strong>Empty</strong><span>Assign a brewed potion</span></span>
      </div>`;
    }
    const p = belt.potion;
    return `<button class="equip-slot equip-slot-potion is-filled" type="button" data-action="clear-potion" data-slot="${slotId}" style="--rarity:${p.color}" data-tip-potion="${p.id}" aria-label="${slotLabel(slotId)}: ${p.name}, ${belt.qty} left. Click to remove from belt.">
      <span class="equip-slot-icon" aria-hidden="true">${icon('potion')}</span>
      <span class="equip-slot-info"><small>${slotLabel(slotId)} ${icon('close')}</small><strong>${p.name} ×${belt.qty}</strong><span>Heals ${fmt(p.heal)} HP · auto below 50%</span></span>
      <span class="equip-tier">T${p.tier}</span>
    </button>`;
  }

  function storageGearCell(g) {
    const item = ITEMS[g.baseId];
    if (!item) return '';
    const rarity = RARITY[item.tier] || RARITY[1];
    const isTool = item.slot === 'tool';
    return `<button class="inv-cell" type="button" style="--rarity:${rarity.color}" data-tip-uid="${g.uid}" data-action="equip-gear" data-uid="${g.uid}" aria-label="Equip ${item.name} from storage">
      <span class="inv-cell-icon" aria-hidden="true">${icon(item.icon || gearIcon(item.slot))}</span>
      ${item.twoHanded ? '<span class="inv-cell-tag">2H</span>' : isTool ? '' : `<span class="inv-cell-tag">T${item.tier}</span>`}
    </button>`;
  }

  function storagePotionCell(id) {
    const p = POTIONS[id];
    const qty = C.state.inventory.potions[id] || 0;
    const beltSlot = C.state.inventory.equipped.potion1 ? 'potion2' : 'potion1';
    return `<button class="inv-cell inv-cell-potion" type="button" style="--rarity:${p.color}" data-tip-potion="${id}" data-action="equip-potion" data-potion="${id}" data-slot="${beltSlot}" aria-label="Assign ${p.name} to your belt">
      <span class="inv-cell-icon" aria-hidden="true">${icon('potion')}</span>
      <span class="inv-cell-qty">×${fmt(qty)}</span>
    </button>`;
  }

  function storageGoodCell(skillId, tier, index) {
    const qty = C.state.skills[skillId].resources[tier.id] || 0;
    return `<span class="inv-cell inv-cell-good" data-tip-good="${skillId}:${tier.id}" tabindex="0" aria-label="${M.lootName(skillId, index)}: ${fmt(qty)} in satchel">
      <span class="inv-cell-icon" aria-hidden="true">${M.lootIcon(skillId, index)}</span>
      <span class="inv-cell-qty">×${fmt(qty)}</span>
    </span>`;
  }

  function inventoryView() {
    const state = C.state;
    const inv = state.inventory;
    const totals = M.gearTotals(state);
    const equippedCount = GEAR_SLOTS.filter((slotId) => !!inv.equipped[slotId]).length;
    const totalPotions = POTION_ORDER.reduce((sum, id) => sum + (inv.potions[id] || 0), 0);
    const storageOpen = App.views.storageOpen !== false;

    // Storage squares: spare tools first, then gear, then potions, then gathered goods.
    const toolCells = inv.gear
      .filter((g) => { const it = ITEMS[g.baseId]; return it && it.slot === 'tool' && !slotOfUid(g.uid); })
      .sort((a, b) => a.baseId.localeCompare(b.baseId))
      .map(storageGearCell);
    const gearCells = inv.gear
      .filter((g) => { const it = ITEMS[g.baseId]; return it && it.slot !== 'tool' && !slotOfUid(g.uid); })
      .sort((a, b) => (ITEMS[b.baseId].tier - ITEMS[a.baseId].tier) || ITEMS[a.baseId].name.localeCompare(ITEMS[b.baseId].name))
      .map(storageGearCell);
    const potionCells = POTION_ORDER.filter((id) => (inv.potions[id] || 0) > 0).map(storagePotionCell);
    const goodCells = [];
    M.SKILL_ORDER.forEach((skillId) => {
      const def = SKILLS[skillId];
      def.tiers.forEach((t, i) => {
        if ((state.skills[skillId].resources[t.id] || 0) > 0) goodCells.push(storageGoodCell(skillId, t, i));
      });
    });
    const storageCells = [...toolCells, ...gearCells, ...potionCells, ...goodCells];
    const storageCount = storageCells.length;
    const storageEmpty = `<p class="inv-empty">${icon('pack')}Storage is empty — loot from the arena, brews and gathered goods pile up here.</p>`;

    const brewBar = `<div class="brew-bar"><span class="brew-bar-label">${icon('sprout')} Brewing · 2 herbs each</span>${POTION_ORDER.map((id) => {
      const p = POTIONS[id];
      const canBrew = herbQty(p.herb) >= p.herbCost;
      return `<button class="btn btn-ghost btn-sm" type="button" data-action="brew-potion" data-potion="${id}" ${canBrew ? '' : 'disabled'} aria-label="Brew ${p.name} with ${p.herbCost} ${herbName(p.herb)}">${p.name.split(' ')[0]}</button>`;
    }).join('')}</div>`;

    const storagePanel = storageOpen ? `<section class="panel storage-panel" aria-labelledby="storage-title">
      <div class="panel-heading"><h3 id="storage-title">Storage &amp; Inventory</h3><span class="equip-count">${storageCount} squares · ${fmt(totalPotions)} potions brewed</span></div>
      ${brewBar}
      <div class="inv-grid">${storageCells.length ? storageCells.join('') : storageEmpty}</div>
      <p class="equip-tip">${icon('info')} Hover a square to see what it is and sell it. Click gear or a tool to equip it — tools fit either hand. Belt potions are drunk automatically below 50% health in combat.</p>
    </section>` : '';

    return `<div class="view-inventory">
      ${App.views.taskBannerHtml()}
      <div class="skill-top">
        <button class="crumb" type="button" data-view="camp">${icon('arrowLeft')} Camp</button>
        <div class="skill-title">
          <span class="skill-title-icon inv-title-icon" aria-hidden="true">${icon('pack')}</span>
          <div><h1>Inventory</h1><p>Equip your tools and gear by hand, brew potions, and see everything you carry — hover any square for details.</p></div>
        </div>
        <div class="skill-level-card inv-summary-card">
          <div class="inv-totals" aria-label="Equipment totals">
            <div><span>ATK</span><strong>${fmt(totals.atk)}</strong></div>
            <div><span>DEF</span><strong>${fmt(totals.def)}</strong></div>
            <div><span>HP</span><strong>+${fmt(totals.hp)}</strong></div>
            <div><span>CRIT</span><strong>+${fmt(totals.crit)}%</strong></div>
            <div><span>LUCK</span><strong>+${fmt(totals.fortune)}%</strong></div>
          </div>
        </div>
      </div>

      <div class="inventory-layout ${storageOpen ? 'is-storage-open' : ''}">
        <section class="panel inventory-panel" aria-labelledby="inv-title">
          <div class="panel-heading"><h3 id="inv-title">Inventory</h3><span class="equip-count">${equippedCount} / ${GEAR_SLOTS.length} slots worn</span></div>
          <div class="inv-equip-box">
            <div class="inv-box-head">${icon('swords')}<strong>Equipment</strong><span>everything you have in hand and on your back</span></div>
            <div class="equip-group">
              <h4>Hands</h4>
              <div class="equip-grid equip-grid-hands">${['handR', 'handL'].map(gearSlotHtml).join('')}</div>
            </div>
            <div class="equip-group">
              <h4>Armour</h4>
              <div class="equip-grid equip-grid-armour">${['helmet', 'shoulder', 'chest', 'hands', 'belt', 'boots'].map(gearSlotHtml).join('')}</div>
            </div>
            <div class="equip-group">
              <h4>Rings &amp; trinkets</h4>
              <div class="equip-grid equip-grid-jewellery">${['ring1', 'ring2', 'ring3', 'ring4', 'trinket1', 'trinket2'].map(gearSlotHtml).join('')}</div>
            </div>
            <div class="equip-group">
              <h4>Potion belt</h4>
              <div class="equip-grid equip-grid-potions">${['potion1', 'potion2'].map(potionSlotHtml).join('')}</div>
            </div>
            <p class="equip-tip">${icon('info')} Click anything worn to take it off — nothing is ever equipped for you. Potions on the belt auto-sip below half health.</p>
          </div>
          <button class="btn btn-gold btn-block" type="button" data-action="toggle-storage" aria-expanded="${storageOpen}">
            ${icon('pack')} ${storageOpen ? 'Hide' : 'Show'} Storage &amp; Inventory · ${storageCount} items
          </button>
        </section>
        ${storagePanel}
      </div>
    </div>`;
  }

  /* ------------------------------------------------------------
     Navigation view — the tiled Deepwood map
     ------------------------------------------------------------ */

  /* ------------------------------------------------------------
     Sailing view — the painted Deepwood island
     ------------------------------------------------------------ */

  const hash01 = (x, y, salt) => {
    const v = Math.sin(x * 127.1 + y * 311.7 + (salt || 0) * 74.7) * 43758.5453;
    return v - Math.floor(v);
  };

  function blobPath(cx, cy, rBase, wobble, seed) {
    const N = 26;
    const pts = [];
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;
      const wob = 0.55 * Math.sin(a * 3 + seed) + 0.32 * Math.sin(a * 5 + seed * 1.7) + 0.18 * Math.sin(a * 7 + seed * 0.6);
      const r = rBase * (1 + wobble * wob);
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
    let d = `M ${((pts[0][0] + pts[N - 1][0]) / 2).toFixed(2)} ${((pts[0][1] + pts[N - 1][1]) / 2).toFixed(2)}`;
    for (let i = 0; i < N; i++) {
      const p = pts[i];
      const n = pts[(i + 1) % N];
      d += ` Q ${p[0].toFixed(2)} ${p[1].toFixed(2)} ${((p[0] + n[0]) / 2).toFixed(2)} ${((p[1] + n[1]) / 2).toFixed(2)}`;
    }
    return d + ' Z';
  }

  function pine(cx, cy, s, tone) {
    const c = tone === 'dark' ? '#274d33' : tone === 'lit' ? '#3d6a42' : '#335c3b';
    return `<g transform="translate(${cx.toFixed(2)} ${cy.toFixed(2)}) scale(${s})">
      <path d="M0 .55 L-.09 .55 L-.09 .38 L.09 .38 L.09 .55 Z" fill="#5b4229"/>
      <path d="M0 -.42 L.26 -.05 L.1 -.05 L.3 .3 L.12 .3 L.32 .58 L-.32 .58 L-.12 .3 L-.3 .3 L-.1 -.05 L-.26 -.05 Z" fill="${c}"/>
      <path d="M0 -.42 L.26 -.05 L.1 -.05 L.02 .3 L-.12 .3 L-.05 -.05 L-.26 -.05 Z" fill="#4a7a4a" opacity=".65"/>
    </g>`;
  }

  function house(cx, cy, s, seed) {
    const roof = ['#a8683f', '#96593a', '#b0734a'][seed % 3];
    return `<g transform="translate(${cx.toFixed(2)} ${cy.toFixed(2)}) scale(${s})">
      <rect x="-.3" y="-.02" width=".6" height=".34" rx=".04" fill="#d9c9a3"/>
      <path d="M-.38 0 L0 -.3 L.38 0 Z" fill="${roof}"/>
      <rect x="-.07" y=".14" width=".14" height=".22" rx=".02" fill="#6b4a32"/>
      <rect x=".16" y=".08" width=".11" height=".11" rx=".02" fill="#f5d97a" opacity=".9"/>
    </g>`;
  }

  function islandArt(R) {
    const C = 7.5; // centre of the 15x15 map in map units
    const land = [];
    const details = [];
    const SAND_R = 6.42;   // sand stays inside the coast ring
    const GRASS_R = 5.72;

    // - Sea -
    land.push('<rect width="15" height="15" fill="url(#seaGrad)"/>');
    for (let y = -R; y <= R; y++) {
      for (let x = -R; x <= R; x++) {
        if (M.terrainAt(x, y) !== 'sea') continue;
        if (hash01(x, y, 3) < 0.5) {
          const cx = x + C - 0.5 + hash01(x, y, 7) * 0.7;
          const cy = y + C - 0.5 + hash01(x, y, 9) * 0.7;
          land.push(`<path class="wave" d="M${(cx - 0.3).toFixed(2)} ${cy.toFixed(2)} q.15 -.2 .3 0 q.15 .2 .3 0" fill="none" stroke="#dff3fb" stroke-width=".075" opacity=".65"/>`);
        }
      }
    }

    // - Shallow turquoise glow around the island -
    land.push(`<path d="${blobPath(C, C, SAND_R + 0.95, 0.05, 2.4)}" fill="#8fd8e0" opacity=".38"/>`);
    land.push(`<path d="${blobPath(C, C, SAND_R + 0.55, 0.05, 2.4)}" fill="#b6ecdf" opacity=".5"/>`);

    // - Beach -
    land.push(`<path d="${blobPath(C, C, SAND_R + 0.16, 0.04, 2.4)}" fill="#f7ecd0"/>`);
    land.push(`<path d="${blobPath(C, C, SAND_R, 0.04, 2.4)}" fill="url(#sandGrad)"/>`);
    land.push(`<path d="${blobPath(C, C, SAND_R, 0.04, 2.4)}" fill="none" stroke="#ffffff" stroke-width=".14" opacity=".85"/>`);
    for (let a = 0; a < 24; a++) {
      const ang = (a / 24) * Math.PI * 2 + hash01(a, 4, 71) * 0.2;
      const rr = SAND_R + 0.18 + hash01(a, 9, 73) * 0.12;
      land.push(`<circle cx="${(C + Math.cos(ang) * rr).toFixed(2)}" cy="${(C + Math.sin(ang) * rr).toFixed(2)}" r="${(0.05 + hash01(a, 11, 79) * 0.06).toFixed(2)}" fill="#ffffff" opacity=".8"/>`);
    }

    // - Grass heart -
    land.push(`<path d="${blobPath(C, C, GRASS_R + 0.18, 0.05, 8.9)}" fill="#79c25c"/>`);
    land.push(`<path d="${blobPath(C, C, GRASS_R, 0.05, 8.9)}" fill="url(#grassGrad)"/>`);
    land.push(`<path d="${blobPath(C, C, GRASS_R - 0.7, 0.06, 5.3)}" fill="#5ba648" opacity=".7"/>`);
    land.push(`<path d="M${(C - 3.4).toFixed(2)} ${(C - 1.2).toFixed(2)} q1.4 -.5 2.6 .1 q1.2 .6 1.1 1.4 q-.1 .8 -1.1 .9" fill="none" stroke="#e8d9a8" stroke-width=".3" opacity=".8" stroke-linecap="round"/>`);
    land.push(`<path d="M${(C + 1.2).toFixed(2)} ${(C + 2.4).toFixed(2)} q-.4 1 .4 1.8 q.8 .8 1.8 .6" fill="none" stroke="#e8d9a8" stroke-width=".26" opacity=".7" stroke-linecap="round"/>`);
    for (let i = 0; i < 22; i++) {
      const hx = C + (hash01(i, 3, 91) - 0.5) * 8.6;
      const hy = C + (hash01(i, 5, 97) - 0.5) * 8.6;
      if (Math.hypot(hx - C, hy - C) < GRASS_R - 0.5) {
        land.push(`<circle cx="${hx.toFixed(2)}" cy="${hy.toFixed(2)}" r=".05" fill="${hash01(i, 7, 101) > 0.5 ? '#ffd479' : '#ff9d8a'}" opacity=".85"/>`);
      }
    }

    // - Trees: round leafy canopies with trunks -
    for (let y = -R; y <= R; y++) {
      for (let x = -R; x <= R; x++) {
        if (M.terrainAt(x, y) !== 'forest') continue;
        const cx = x + C - 0.5 + 0.5 + (hash01(x, y, 11) - 0.5) * 0.42;
        const cy = y + C - 0.5 + 0.5 + (hash01(x, y, 13) - 0.5) * 0.42;
        if (M.forestHasTrees(x, y) || hash01(x, y, 17) > 0.66) {
          const s = 0.78 + hash01(x, y, 19) * 0.3;
          details.push(`<g transform="translate(${cx.toFixed(2)} ${cy.toFixed(2)}) scale(${s.toFixed(2)})">
            <ellipse cx=".02" cy=".3" rx=".24" ry=".08" fill="#1e3d28" opacity=".4"/>
            <rect x="-.045" y=".05" width=".09" height=".26" rx=".03" fill="#6b4a32"/>
            <circle cx="-.14" cy="-.06" r=".2" fill="#3f8a46"/>
            <circle cx=".15" cy="-.05" r=".22" fill="#4d9a4e"/>
            <circle cx="0" cy="-.2" r=".24" fill="#57ab53"/>
            <circle cx="-.05" cy="-.16" r=".12" fill="#79c25c" opacity=".85"/>
          </g>`);
        } else if (hash01(x, y, 29) > 0.6) {
          details.push(`<ellipse cx="${cx.toFixed(2)}" cy="${(cy + 0.08).toFixed(2)}" rx=".17" ry=".1" fill="#4d9a4e"/>`);
        }
      }
    }

    // - Town: houses around a well -
    const houses = [[-1, -1, 0], [0, -1, 1], [1, -1, 2], [-1, 0, 1], [1, 0, 0], [-1, 1, 2], [0, 1, 0], [1, 1, 1]];
    houses.forEach(([hx, hy, seed], i) => {
      const off = hash01(hx, hy, 31 + i) * 0.2 - 0.1;
      details.push(house(hx + C - 0.5 + 0.5 + off, hy + C - 0.5 + 0.5 + (hash01(hx, hy, 41) - 0.5) * 0.24, 0.8, seed));
    });
    details.push(`<g transform="translate(${C} ${C})"><ellipse rx=".3" ry=".16" cy=".12" fill="#cfc09a"/><circle r=".14" cy="-.02" fill="#b9ac86"/><circle r=".1" cy="-.02" fill="#0f2318" opacity=".6"/></g>`);
    details.push(`<path d="M${(C + 0.4).toFixed(2)} ${C} q1.2 -.1 1.9 .1 t1.3 .25" fill="none" stroke="#c9b384" stroke-width=".16" opacity=".6" stroke-linecap="round"/>`);

    // - Slime camp: tents + glowing puddles -
    const puddles = [[3, 0], [4, 0], [3, 1], [4, 2]];
    puddles.forEach(([px, py], i) => {
      const cx = px + C - 0.5 + 0.5 + (hash01(px, py, 47) - 0.5) * 0.3;
      const cy = py + C - 0.5 + 0.5 + (hash01(px, py, 53) - 0.5) * 0.3;
      details.push(`<g class="slime-puddle"><ellipse cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" rx="${(0.34 + hash01(px, py, 59) * 0.1).toFixed(2)}" ry="${(0.2 + hash01(px, py, 61) * 0.08).toFixed(2)}" fill="#79c95c" opacity=".85"/><ellipse cx="${(cx - 0.06).toFixed(2)}" cy="${(cy - 0.05).toFixed(2)}" rx=".12" ry=".06" fill="#a8e07f" opacity=".9"/></g>`);
    });
    details.push(`<g transform="translate(${(3 + C - 0.5 + 0.5 + 0.05).toFixed(2)} ${(-2 + C - 0.5 + 0.5).toFixed(2)})"><path d="M-.3 .18 L0 -.3 L.3 .18 Z" fill="#b5926a"/><path d="M-.3 .18 L0 -.3 L0 .18 Z" fill="#8f6f4d"/><rect x="-.09" y="-.02" width=".18" height=".2" fill="#3d2c1c"/></g>`);
    details.push(`<g transform="translate(${(4 + C - 0.5 + 0.5 + 0.05).toFixed(2)} ${(1 + C - 0.5 + 0.5).toFixed(2)})"><path d="M-.3 .18 L0 -.3 L.3 .18 Z" fill="#b5926a"/><path d="M0 -.3 L.3 .18 L0 .18 Z" fill="#8f6f4d"/><rect x="-.09" y="-.02" width=".18" height=".2" fill="#3d2c1c"/></g>`);

    // - Quarry: stepped terraces + boulders + ladder -
    const qcx = 5.5 + C - 0.5 + 0.5;
    const qcy = 0.5 + C - 0.5 + 0.5;
    details.push(`<g transform="translate(${qcx.toFixed(2)} ${qcy.toFixed(2)})">
      <ellipse rx="1.05" ry=".78" fill="#8d8d85"/>
      <ellipse rx=".8" ry=".58" cy=".04" fill="#a6a69c"/>
      <ellipse rx=".52" ry=".36" cy=".1" fill="#b9b8ac"/>
      <path d="M-.85 -.2 L-.55 -.5 L-.2 -.34 Z" fill="#76766e"/>
      <path d="M.3 -.42 L.62 -.24 L.4 .02 Z" fill="#76766e"/>
      <circle cx=".55" cy=".3" r=".13" fill="#6e6e66"/>
      <circle cx="-.5" cy=".28" r=".11" fill="#6e6e66"/>
      <path d="M.1 -.7 L.5 -.15 M.18 -.72 L.56 -.18 M.26 -.74 L.62 -.2" stroke="#8a6a45" stroke-width=".045" fill="none"/>
      <path d="M.1 -.72 h.5 M.13 -.55 h.5 M.17 -.38 h.48" stroke="#a8794e" stroke-width=".05" fill="none"/>
    </g>`);

    // - Props: barrel, chest, ship ribs, gull -
    details.push(`<g transform="translate(${(C - 3.2).toFixed(2)} ${(C + 1.9).toFixed(2)})">
      <ellipse cy=".22" rx=".22" ry=".07" fill="#1e3d28" opacity=".35"/>
      <rect x="-.14" y="-.16" width=".28" height=".34" rx=".05" fill="#8a6a45"/>
      <rect x="-.16" y="-.08" width=".32" height=".07" rx=".03" fill="#5d4630"/>
      <rect x="-.16" y=".08" width=".32" height=".07" rx=".03" fill="#5d4630"/>
      <ellipse cx="0" cy="-.16" rx=".14" ry=".05" fill="#a8794e"/>
    </g>`);
    details.push(`<g transform="translate(${(C + 3.6).toFixed(2)} ${(C - 2.6).toFixed(2)}) rotate(-6)">
      <rect x="-.24" y="-.14" width=".48" height=".3" rx=".05" fill="#a8794e"/>
      <path d="M-.26 -.14 L0 -.3 L.26 -.14 Z" fill="#8a6a45"/>
      <rect x="-.26" y="-.06" width=".52" height=".07" rx=".03" fill="#6e5236"/>
      <rect x="-.06" y="-.06" width=".12" height=".14" rx=".03" fill="#d9b45c"/>
    </g>`);
    details.push(`<g transform="translate(${(C + 0.6).toFixed(2)} ${(C + 3.4).toFixed(2)})" class="ship-ribs">
      <path d="M-.6 -.1 q.2 -.5 .6 -.55 M-.3 -.05 q.25 -.55 .7 -.6 M0 -.02 q.3 -.55 .75 -.5 M.35 .05 q.35 -.5 .7 -.4" fill="none" stroke="#a8794e" stroke-width=".09" stroke-linecap="round"/>
      <path d="M-.55 .1 q.3 .35 .75 .35 M-.2 .18 q.35 .4 .85 .35" fill="none" stroke="#8a6a45" stroke-width=".07" stroke-linecap="round" opacity=".8"/>
    </g>`);
    details.push(`<g class="gull" transform="translate(${(C + 4.4).toFixed(2)} ${(C - 5.2).toFixed(2)})">
      <path d="M-.14 0 q.14 -.12 .28 0 M0 -.02 q.12 -.12 .24 0" fill="none" stroke="#f5f2e8" stroke-width=".06" stroke-linecap="round"/>
      <circle cx=".05" cy="0" r=".045" fill="#f5f2e8"/>
      <path d="M.09 0 l.07 .02 -.07 .02z" fill="#e8b84d"/>
    </g>`);

    return `<svg class="nav-island" viewBox="0 0 15 15" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <radialGradient id="seaGrad" cx="50%" cy="45%" r="75%">
          <stop offset="0%" stop-color="#1a6aa8"/>
          <stop offset="55%" stop-color="#14548e"/>
          <stop offset="100%" stop-color="#0d3a66"/>
        </radialGradient>
        <radialGradient id="sandGrad" cx="50%" cy="45%" r="70%">
          <stop offset="0%" stop-color="#f2e3b6"/>
          <stop offset="100%" stop-color="#e0c98f"/>
        </radialGradient>
        <radialGradient id="grassGrad" cx="50%" cy="42%" r="70%">
          <stop offset="0%" stop-color="#7cc45e"/>
          <stop offset="65%" stop-color="#5fae4c"/>
          <stop offset="100%" stop-color="#4d9a42"/>
        </radialGradient>
      </defs>
      ${land.join('')}
      ${details.join('')}
    </svg>`;
  }


  function navigationView() {
    const state = C.state;
    const nav = state.navigation;
    const R = M.NAV.radius;
    const terrain = M.terrainAt(nav.x, nav.y);
    const pct = C.xpPct(nav);
    const need = M.xpToNext(nav.level);
    const xpText = nav.level >= MAX_LEVEL ? 'Peak reached' : `${fmt(nav.xp)} / ${fmt(need)} XP`;
    const step = 100 / (2 * R + 1);

    const tileMark = (t, x, y) => {
      if (t === 'town') return '<span class="tile-mark" aria-hidden="true">' + icon('pack') + '</span>';
      if (t === 'camp') return '<span class="tile-mark" aria-hidden="true">' + icon('skull') + '</span>';
      if (t === 'quarry') return '<span class="tile-mark" aria-hidden="true">' + icon('pickaxe') + '</span>';
      return '';
    };

    const tiles = [];
    for (let y = -R; y <= R; y++) {
      for (let x = -R; x <= R; x++) {
        const t = M.terrainAt(x, y);
        const adj = Math.abs(x - nav.x) + Math.abs(y - nav.y) === 1;
        const here = x === nav.x && y === nav.y;
        const visited = !!nav.visited[`${x},${y}`];
        const isSea = t === 'sea';
        const label = `${M.TERRAIN_LABEL[t]} (${x}, ${y})${here ? ' — you are here' : adj ? ' — one step away' : visited ? ' — charted' : isSea ? ' — open sea' : ' — uncharted'}`;
        tiles.push(`<button class="nav-tile t-${t} ${adj ? 'is-step' : ''} ${visited || isSea ? 'is-seen' : 'is-fog'}" type="button" data-action="nav-goto" data-x="${x}" data-y="${y}" aria-label="${label}${here ? '' : isSea ? '. A boat will be needed to sail there.' : '. Press to walk there.'}" ${here ? 'aria-current="location"' : ''}>
          ${visited || isSea ? tileMark(t, x, y) : '<span class="tile-q" aria-hidden="true">?</span>'}
        </button>`);
      }
    }

    // The island is painted to match the tiles: organic sand coast,
    // green heart, trees on forest tiles, houses in town, tents and
    // glowing slime puddles at the camp, stepped rock at the quarry.
    const island = islandArt(R);

    const areas = [
      { name: 'Deepwood Town', at: '0, 0', icon: 'pack', what: 'Timber and herbs in the yards; rest and trade.' },
      { name: 'Slime Camp', at: '3–4, −2–2', icon: 'skull', what: 'Hunting and combat — four slimy residents.' },
      { name: 'Old Quarry', at: '5–6, 0–1', icon: 'pickaxe', what: 'All ores are mined here, Iron to Crystalum.' },
      { name: 'The Sea', at: 'the outer ring', icon: 'compass', what: 'Charted from the shore, sailed with a boat — one day.' }
    ].map((a) => `<div class="nav-area"><span class="nav-area-icon" aria-hidden="true">${icon(a.icon)}</span><div><strong>${a.name} <em>${a.at}</em></strong><span>${a.what}</span></div></div>`).join('');

    const canHere = Object.keys(SKILLS).filter((id) => M.gatherAllowed(id, terrain));
    const exploring = !nav.visited[`${nav.x},${nav.y}`] && M.canStand(terrain);

    return `<div class="view-nav">
      ${App.views.taskBannerHtml()}
      <div class="skill-top">
        <button class="crumb" type="button" data-view="camp">${icon('arrowLeft')} Camp</button>
        <div class="skill-title">
          <span class="skill-title-icon nav-title-icon" aria-hidden="true">${icon('compass')}</span>
          <div><h1>Sailing</h1><p>A tiled island of the Deepwood. Walking costs a second per tile, charting fresh ground takes three — and one day a boat will carry you to new islands.</p></div>
        </div>
        <div class="skill-level-card">
          <div class="level-orb"><span>Level</span><strong>${nav.level}</strong></div>
          <div class="skill-level-info">
            <div class="xp-label"><span>Sailing experience</span><strong>${xpText}</strong></div>
            <div class="progress"><span style="width:${pct.toFixed(1)}%"></span></div>
          </div>
        </div>
      </div>

      <div class="nav-layout">
        <section class="panel map-panel" aria-labelledby="map-title">
          <div class="panel-heading">
            <h3 id="map-title">The Deepwood</h3>
            <span class="nav-loc-chip">${icon('pin')}<strong id="nav-loc">${M.TERRAIN_LABEL[terrain]} (${nav.x}, ${nav.y})</strong></span>
          </div>
          <div class="nav-map-wrap">
            ${island}
            <div class="nav-map" id="nav-map" role="grid" aria-label="Deepwood island map, ${2 * R + 1} by ${2 * R + 1} tiles">
              ${tiles.join('')}
              <span class="nav-token" id="nav-token" style="left:${((nav.x + R) + 0.5) * step}%;top:${((nav.y + R) + 0.5) * step}%" aria-hidden="true">
                <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="#e8f7cf" stroke="#163a29" stroke-width="2"/><circle cx="12" cy="9.6" r="3.1" fill="#163a29"/><path d="M5.6 19a6.6 6.6 0 0 1 12.8 0" fill="#163a29"/></svg>
              </span>
            </div>
          </div>
          <div class="nav-explore" id="nav-explore" ${exploring ? '' : 'hidden'}>
            <span class="nav-explore-icon" aria-hidden="true">${icon('compass')}</span>
            <div class="nav-explore-body">
              <div class="nav-explore-label" id="nav-explore-label">${exploring ? `Charting ${M.TERRAIN_LABEL[terrain]} (${nav.x}, ${nav.y})… 0%` : 'Charted ground'}</div>
              <div class="progress is-thin"><span id="nav-explore-fill" style="width:0%"></span></div>
            </div>
            <small class="nav-explore-cost">${(M.NAV.stepSeconds || 1)}s per tile · charting ${(M.NAV.exploreSeconds || 3)}s</small>
          </div>
          <div class="map-legend">
            <span class="legend-chip t-town">${icon('pack')} Town (0, 0)</span>
            <span class="legend-chip t-camp">${icon('skull')} Slime Camp</span>
            <span class="legend-chip t-quarry">${icon('pickaxe')} Old Quarry</span>
            <span class="legend-chip t-forest">${icon('leaf')} Forest</span>
            <span class="legend-chip t-sea">≈ Sea — needs a boat</span>
          </div>
        </section>

        <aside class="info-col nav-info-col">
          <section class="panel info-card" aria-labelledby="nav-here-title">
            <div class="info-card-head">${icon('pin')}You are standing at</div>
            <h3 id="nav-here-title">${M.TERRAIN_LABEL[terrain]} <em>(${nav.x}, ${nav.y})</em></h3>
            <p class="info-desc">${M.TERRAIN_BLURB[terrain]}</p>
            <div class="nav-can">${canHere.length ? canHere.map((id) => `<span class="nav-can-chip">${icon(SKILLS[id].icon)}${SKILLS[id].name}</span>`).join('') : '<span class="nav-can-chip">Rest here</span>'}</div>
            <p class="next-unlock-note">Charting fresh ground pays the most — +25 Sailing XP plus 10 per tile of distance from town. Walking is 1 second per tile; charting takes 3.</p>
          </section>
          <section class="panel info-card" aria-labelledby="nav-areas-title">
            <div class="info-card-head">${icon('compass')}Places of the island</div>
            <h3 id="nav-areas-title">Known landmarks</h3>
            ${areas}
          </section>
        </aside>
      </div>
    </div>`;
  }

  Object.assign(App.views, { combatView, inventoryView, navigationView, gearIcon, statParts, slotLabel });
})();
