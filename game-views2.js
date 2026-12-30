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
    const stats = M.combatStats(state);
    const styleId = stats.styleId;
    const style = stats.style;
    const skill = combat.skills[styleId];
    const foe = FOE_BY_ID[combat.foe] || FOES[0];
    const rank = M.combatRank(state);
    const act = state.action;
    const activeCombat = act && act.type === 'combat';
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
      return `<button class="tier-card style-card ${cur ? 'is-selected' : ''}" type="button" data-action="select-style" data-style="${id}" aria-pressed="${cur}">
        <span class="tier-icon style-icon" style="--style-accent:${st.accent}" aria-hidden="true">${icon(st.icon)}</span>
        <span class="tier-text">
          <strong>${st.name}</strong>
          <small>Level ${sk.level} · ${sub}</small>
          <span class="mini-progress" aria-hidden="true"><span style="width:${spct}%;background:${st.accent}"></span></span>
        </span>
        ${cur ? `<span class="tier-state">${icon('check')}Active</span>` : ''}
      </button>`;
    }).join('');

    const foeCards = FOES.map((f) => {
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
          <span class="skill-title-icon combat-title-icon" aria-hidden="true">${icon('swords')}</span>
          <div><h1>Combat</h1><p>Swords, Daggers and Staves — three combat skills, one arena.</p></div>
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
          <div class="tier-panel-head"><h2>Combat skills</h2><span>3 styles</span></div>
          <div class="tier-list style-list">${styleCards}</div>
          <div class="tier-tip">${icon('info')}<span>Each style levels on its own. Your highest style level sets your combat rank and unlocks tougher quarry.</span></div>
        </aside>

        <section class="panel stage-panel combat-stage ${same ? 'is-idle-active' : ''}" aria-label="Combat arena">
          <div class="stage-head">
            <div class="stage-head-left">
              <span class="stage-pin">${icon('pin')}Mosswing Arena</span>
              <span class="stage-title"><span>${foe.name}</span> · Tier ${foe.tier}</span>
            </div>
            ${same
              ? `<span class="stage-chip is-live">${icon('clock')} Fighting · <span data-clock="text">…</span></span>`
              : `<span class="stage-chip">Idle · auto-fights</span>`}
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
            <button class="btn ${toggleClass} btn-strike" id="toggle-action-btn" type="button" data-action="toggle-combat" aria-pressed="${!!same}">
              ${same ? icon('stop') : icon('swords')} <span>${toggleLabel}</span>
            </button>
            <p class="stage-hint">${same ? 'Fighting by itself — one exchange every ' + (Math.round((3000 + (FOE_BY_ID[c.foe] || FOES[0]).tier * 500 - 500) / 100) / 10) + 's against this quarry.' : 'Press fight and the arena runs itself — 3s against the first quarry, half a second more for every tier after.'} It keeps going while you visit other tabs, with up to 8 hours of offline progress. Potions in your belt slots are drunk automatically below 50% health.${otherActive ? ' Starting this fight will switch your current idle task.' : ''}</p>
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
     Inventory view
     ------------------------------------------------------------ */

  function gearSlotHtml(slotId) {
    const state = C.state;
    const inv = state.inventory;
    const uid = inv.equipped[slotId];
    const owned = uid ? inv.gear.find((g) => g.uid === uid) : null;
    const item = owned ? ITEMS[owned.baseId] : null;
    if (!item) {
      return `<div class="equip-slot is-empty" data-slot="${slotId}">
        <span class="equip-slot-icon" aria-hidden="true">${icon(gearIcon(SLOT_TYPE[slotId]))}</span>
        <span class="equip-slot-info"><small>${slotLabel(slotId)}</small><strong>Empty</strong><span>Equip from your pack</span></span>
      </div>`;
    }
    const rarity = RARITY[item.tier] || RARITY[1];
    return `<button class="equip-slot is-filled" type="button" data-action="unequip-gear" data-slot="${slotId}" style="--rarity:${rarity.color}" title="Unequip ${item.name}" aria-label="${slotLabel(slotId)}: ${item.name}, tier ${item.tier}. Click to unequip.">
      <span class="equip-slot-icon" aria-hidden="true">${icon(gearIcon(item.slot))}</span>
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
    return `<button class="equip-slot equip-slot-potion is-filled" type="button" data-action="clear-potion" data-slot="${slotId}" style="--rarity:${p.color}" title="Remove ${p.name} from ${slotLabel(slotId)}" aria-label="${slotLabel(slotId)}: ${p.name}, ${belt.qty} left. Click to remove from belt.">
      <span class="equip-slot-icon" aria-hidden="true">${icon('potion')}</span>
      <span class="equip-slot-info"><small>${slotLabel(slotId)} ${icon('close')}</small><strong>${p.name} ×${belt.qty}</strong><span>Heals ${fmt(p.heal)} HP · auto below 50%</span></span>
      <span class="equip-tier">T${p.tier}</span>
    </button>`;
  }

  function inventoryView() {
    const state = C.state;
    const inv = state.inventory;
    const totals = M.gearTotals(state);
    const equippedCount = GEAR_SLOTS.filter((slotId) => !!inv.equipped[slotId]).length;
    const totalPotions = POTION_ORDER.reduce((sum, id) => sum + (inv.potions[id] || 0), 0);

    const sortedGear = inv.gear.slice().sort((a, b) => {
      const ea = slotOfUid(a.uid) ? 1 : 0;
      const eb = slotOfUid(b.uid) ? 1 : 0;
      if (ea !== eb) return eb - ea;
      const ia = ITEMS[a.baseId];
      const ib = ITEMS[b.baseId];
      if (ia.tier !== ib.tier) return ib.tier - ia.tier;
      return ia.name.localeCompare(ib.name);
    });

    const gearRows = sortedGear.map((g) => {
      const item = ITEMS[g.baseId];
      if (!item) return '';
      const slotId = slotOfUid(g.uid);
      const rarity = RARITY[item.tier] || RARITY[1];
      return `<div class="pack-row gear-row ${slotId ? 'is-equipped' : ''}" style="--rarity:${rarity.color}">
        <span class="pack-icon" aria-hidden="true">${icon(gearIcon(item.slot))}</span>
        <div class="pack-info">
          <strong>${item.name} ${slotId ? '<em class="worn-tag">Worn</em>' : ''}</strong>
          <span>${SLOT_LABEL[item.slot]} · Tier ${item.tier} · <b>${rarity.name}</b></span>
          <small>${statParts(item.stats).join(' · ')}</small>
        </div>
        <div class="pack-actions">
          ${slotId
            ? `<button class="btn btn-ghost btn-sm" type="button" data-action="unequip-gear" data-slot="${slotId}">Unequip</button>`
            : `<button class="btn btn-primary btn-sm" type="button" data-action="equip-gear" data-uid="${g.uid}" aria-label="Equip ${item.name}">Equip</button>`}
          <button class="btn btn-ghost btn-sm" type="button" data-action="sell-gear" data-uid="${g.uid}" aria-label="Sell ${item.name} for ${item.value} gold">Sell +${item.value}g</button>
        </div>
      </div>`;
    }).join('');

    const potionRows = POTION_ORDER.map((id) => {
      const p = POTIONS[id];
      const qty = inv.potions[id] || 0;
      const hq = herbQty(p.herb);
      const canBrew = hq >= p.herbCost;
      const e1 = inv.equipped.potion1 === id;
      const e2 = inv.equipped.potion2 === id;
      return `<div class="pack-row potion-row ${qty > 0 ? '' : 'is-empty-stock'}" style="--potion:${p.color}">
        <span class="pack-icon potion-icon" aria-hidden="true">${icon('potion')}</span>
        <div class="pack-info">
          <strong>${p.name} <em class="potion-count">×${qty}</em></strong>
          <span>Heals ${fmt(p.heal)} HP · Tier ${p.tier}</span>
          <small>Brew: ${p.herbCost} × ${herbName(p.herb)} (you have ${fmt(hq)})</small>
        </div>
        <div class="pack-actions">
          <button class="btn btn-gold btn-sm" type="button" data-action="brew-potion" data-potion="${id}" ${canBrew ? '' : 'disabled'} aria-label="Brew ${p.name} with ${p.herbCost} ${herbName(p.herb)}">${icon('sprout')} Brew</button>
          <button class="btn btn-ghost btn-sm ${e1 ? 'is-on' : ''}" type="button" data-action="equip-potion" data-potion="${id}" data-slot="potion1" ${qty > 0 ? '' : 'disabled'} aria-pressed="${e1}" aria-label="Assign ${p.name} to potion slot 1">Belt I${e1 ? ' ✓' : ''}</button>
          <button class="btn btn-ghost btn-sm ${e2 ? 'is-on' : ''}" type="button" data-action="equip-potion" data-potion="${id}" data-slot="potion2" ${qty > 0 ? '' : 'disabled'} aria-pressed="${e2}" aria-label="Assign ${p.name} to potion slot 2">Belt II${e2 ? ' ✓' : ''}</button>
        </div>
      </div>`;
    }).join('');

    const emptyGear = `<div class="pack-empty">${icon('pack')}<span>No gear in your pack. Defeat quarry in the arena to find more.</span></div>`;

    return `<div class="view-inventory">
      ${App.views.taskBannerHtml()}
      <div class="skill-top">
        <button class="crumb" type="button" data-view="camp">${icon('arrowLeft')} Camp</button>
        <div class="skill-title">
          <span class="skill-title-icon inv-title-icon" aria-hidden="true">${icon('pack')}</span>
          <div><h1>Pack &amp; Equipment</h1><p>Equip gear, fill your belt potions, brew from herbs, and sell spare finds.</p></div>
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

      <div class="inventory-layout">
        <section class="panel equipment-panel" aria-labelledby="equip-title">
          <div class="panel-heading"><h3 id="equip-title">Equipment</h3><span class="equip-count">${equippedCount} / ${GEAR_SLOTS.length} gear slots worn</span></div>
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
          <p class="equip-tip">${icon('info')} Four ring slots, two trinket slots and two potion slots. Click any worn gear or potion to take it off; potions are drunk automatically below 50% health in combat.</p>
        </section>

        <section class="panel pack-panel" aria-labelledby="pack-title">
          <div class="panel-heading"><h3 id="pack-title">Pack</h3><span class="equip-count">${inv.gear.length} / 120 gear · ${fmt(totalPotions)} potions</span></div>
          <div class="pack-section">
            <div class="pack-section-head"><h4>Potions &amp; brews</h4><span>2 herbs per brew · forage to restock</span></div>
            <div class="pack-list potion-list">${potionRows}</div>
          </div>
          <div class="pack-section">
            <div class="pack-section-head"><h4>Gear</h4><span>Equipping swaps into a matching slot</span></div>
            <div class="pack-list gear-list">${gearRows || emptyGear}</div>
          </div>
        </section>
      </div>
    </div>`;
  }

  Object.assign(App.views, { combatView, inventoryView, gearIcon, statParts, slotLabel });
})();
