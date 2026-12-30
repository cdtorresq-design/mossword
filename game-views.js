/* ============================================================
   MOSSWORD — shared views: camp, gathering skill, modals
   ============================================================ */
(function () {
  'use strict';

  const M = window.Mossword;
  const App = window.MosswordApp;
  const C = App.core;
  App.views = App.views || {};

  const {
    SKILLS, SKILL_ORDER, STYLES, STYLE_ORDER, FOES, FOE_BY_ID, icon, fmt, MAX_LEVEL
  } = M;
  const { ACTION_GERUND, ALL_FOUND } = C;
  const $ = C.$;
  const $$ = C.$$;
  const esc = C.esc;

  /* ------------------------------------------------------------
     Top bar sync
     ------------------------------------------------------------ */

  function syncChrome(bumpGold) {
    const state = C.state;
    const els = C.els;
    if (els.topGold) els.topGold.textContent = fmt(state.gold);
    if (bumpGold && els.goldChip) {
      els.goldChip.classList.remove('is-bumped');
      void els.goldChip.offsetWidth;
      els.goldChip.classList.add('is-bumped');
    }
    $$('.nav-btn[data-view]').forEach((btn) => {
      const active = btn.dataset.view === C.route;
      btn.classList.toggle('is-active', active);
      if (active) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });
    const brand = $('.brand');
    if (brand) brand.classList.toggle('is-active', C.route === 'camp');
    $$('[data-top-view]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.topView === C.route);
    });
    if (els.soundBtn) {
      els.soundBtn.setAttribute('aria-pressed', String(!!state.settings.sound));
      els.soundBtn.setAttribute('aria-label', state.settings.sound ? 'Mute sound' : 'Unmute sound');
      els.soundBtn.title = state.settings.sound ? 'Sound on' : 'Sound off';
    }
  }

  /* ------------------------------------------------------------
     Idle task banner
     ------------------------------------------------------------ */

  function taskBannerHtml(opts) {
    const o = opts || {};
    const act = C.state.action;
    if (!act) return '';
    if (o.hideGatherSkill && act.type === 'gather' && act.skillId === o.hideGatherSkill) return '';
    if (o.hideCombat && act.type === 'combat') return '';
    let view = 'camp';
    let iconName = 'hourglass';
    let activeText = 'Next action in';
    if (act.type === 'gather') {
      view = act.skillId;
      iconName = SKILLS[act.skillId].icon;
      activeText = `Next ${ACTION_GERUND[act.skillId]} in`;
    } else {
      view = 'combat';
      iconName = (STYLES[act.style] || STYLES.swords).icon;
      activeText = 'Next attack in';
    }
    return `<div class="task-banner" role="status">
      <span class="task-banner-icon" aria-hidden="true">${icon(iconName)}</span>
      <div class="task-banner-copy">
        <span class="task-kicker"><i class="pulse-dot"></i> Idle task running</span>
        <strong>${esc(C.actionTitle(act))}</strong>
      </div>
      <div class="task-banner-clock">
        <div class="clock-row"><span>${activeText}</span><strong data-clock="text">…</strong></div>
        <div class="progress is-thin"><span data-clock="bar" style="width:0%"></span></div>
      </div>
      <div class="task-banner-actions">
        <button class="btn btn-ghost btn-sm" type="button" data-view="${view}">Open</button>
        <button class="btn btn-ghost btn-sm btn-stop" type="button" data-action="stop-task">${icon('stop')} Stop</button>
      </div>
    </div>`;
  }

  /* ------------------------------------------------------------
     Camp view
     ------------------------------------------------------------ */

  function nextTierFor(id, level) { return C.nextTierFor(id, level); }

  function skillCardHtml(id) {
    const state = C.state;
    const def = SKILLS[id];
    const s = state.skills[id];
    const next = nextTierFor(id, s.level);
    const pct = C.xpPct(s);
    const haul = C.skillHaul(id);
    const act = state.action;
    const working = act && act.type === 'gather' && act.skillId === id;
    const tier = working ? (M.tierById(id, act.tierId) || def.tiers[0]) : null;
    return `<article class="skill-card ${working ? 'is-working' : ''}" data-skill="${id}">
      <div class="skill-card-top">
        <span class="skill-icon-box" aria-hidden="true">${icon(def.icon)}</span>
        <div class="skill-card-badges">
          ${working ? `<span class="working-pill"><i class="pulse-dot"></i>${icon('hourglass')} Working</span>` : ''}
          <span class="level-badge">${s.level}<small>level</small></span>
        </div>
      </div>
      <h3>${def.name}</h3>
      <p class="skill-tagline">${def.tagline}</p>
      ${working ? `<p class="skill-working-line">Idle task: <strong>${tier ? tier.name : ''}</strong> · <span data-clock="text">…</span></p>` : ''}
      <div class="skill-progress">
        <div class="skill-progress-labels">
          <strong>Level ${s.level}</strong>
          <span>${s.level >= MAX_LEVEL ? 'Peak reached' : `${fmt(s.xp)} / ${fmt(M.xpToNext(s.level))} XP`}</span>
        </div>
        <div class="progress" role="progressbar" aria-label="${def.name} experience" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct)}"><span style="width:${pct.toFixed(1)}%"></span></div>
      </div>
      <div class="skill-next">
        ${icon('sparkle')}
        <span>${next ? `Next: <strong>${next.name}</strong> unlocks at level ${next.req}` : `<strong>Every ${def.collectionOne} unlocked</strong> — you are a guild master`}</span>
      </div>
      <div class="skill-card-foot">
        <span class="skill-haul">${icon('bag')}<span><strong>${fmt(haul)}</strong> gathered</span></span>
        <button class="btn btn-ghost btn-sm" type="button" data-view="${id}" aria-label="Open ${def.name}">Enter ${def.name} ${icon('arrowRight')}</button>
      </div>
    </article>`;
  }

  function campView() {
    const state = C.state;
    const mining = SKILLS.mining;
    const ms = state.skills.mining;
    const nextOre = nextTierFor('mining', ms.level);
    const act = state.action;
    const roadmap = mining.tiers.map((t, i) => {
      const unlocked = ms.level >= t.req;
      const current = unlocked && ms.selected === t.id;
      const isNext = !unlocked && nextOre && t.req === nextOre.req;
      const cls = ['roadmap-step', unlocked ? 'is-unlocked' : 'is-locked', current ? 'is-current' : '', isNext ? 'is-next' : ''].join(' ');
      return `<div class="${cls}">
        <span class="roadmap-node" aria-hidden="true">${M.nodeArt('mining', t, i)}</span>
        <strong>${t.name}</strong>
        <span>${unlocked ? 'Found' : `Level ${t.req}`}</span>
      </div>`;
    }).join('');
    const maxTotal = (SKILL_ORDER.length + STYLE_ORDER.length + 1) * MAX_LEVEL;
    const nav = state.navigation;
    const stylePills = STYLE_ORDER.map((id) => {
      const st = STYLES[id];
      const lvl = state.combat.skills[id].level;
      return `<span class="style-pill" style="--accent:${st.accent}">${icon(st.icon)} ${st.name} <b>Lv ${lvl}</b></span>`;
    }).join('');
    const currentFoe = FOE_BY_ID[state.combat.foe] || FOES[0];

    return `<div class="view-camp">
      ${taskBannerHtml()}
      <section class="hero" aria-labelledby="hero-title">
        <div class="hero-copy">
          <span class="eyebrow"><span class="dot"></span>Deepwood Guild · Idle trades &amp; arena</span>
          <h1 id="hero-title">Set a task.<br><em>Grow stronger.</em></h1>
          <p>Ten trades, one quiet camp. Start an idle task and your guild keeps working — mining, timber, herbs, hunting, butchering, cooking, smithing, or training sword, dagger and staff in the arena. Every five levels reveals something rarer.</p>
          <div class="hero-actions">
            <button class="btn btn-primary" type="button" data-view="mining">${icon('pickaxe')} Open the mines</button>
            <button class="btn btn-ghost" type="button" data-view="combat">${icon('swords')} Enter the arena ${icon('arrowRight')}</button>
          </div>
          <div class="hero-stats">
            <div class="hero-stat"><strong>${fmt(C.totalLevel())}<small>/ ${fmt(maxTotal)}</small></strong><span>Total level</span></div>
            <div class="hero-stat"><strong>${fmt(state.gold)}<small>gold</small></strong><span>Guild purse</span></div>
            <div class="hero-stat"><strong>${C.bestUnlocked('mining', ms.level).name}</strong><span>Finest ore</span></div>
            <div class="hero-stat"><strong>${nav.level}<small>lvl</small></strong><span>Sailing</span></div>
            <div class="hero-stat"><strong class="hero-stat-task">${act ? esc(C.actionTitle(act)) : 'Resting'}</strong><span>Current task</span></div>
          </div>
        </div>
        <div class="hero-art" aria-hidden="true">
          ${M.heroArt()}
          <div class="hero-chip chip-a">
            <span class="chip-icon">${icon('pickaxe')}</span>
            <span><strong>Iron → Crystalum</strong>A new ore every 5 levels</span>
          </div>
          <div class="hero-chip chip-b">
            <span class="chip-icon">${icon('sparkle')}</span>
            <span><strong>${nextOre ? `${nextOre.name} awaits` : 'Every ore found'}</strong>${nextOre ? `Mining level ${nextOre.req}` : 'Master delver status'}</span>
          </div>
        </div>
      </section>

      <div class="section-head" id="skills">
        <div>
          <h2>Choose your trade</h2>
          <p>Seven gathering trades, linked in a chain: hunting feeds the butcher, the butcher feeds the cooking pot, and mining feeds the forge. Each still unlocks a richer tier every five levels.</p>
        </div>
        <span class="eyebrow"><span class="dot"></span>${fmt(C.totalGoods())} goods gathered</span>
      </div>
      <div class="skill-grid">${SKILL_ORDER.map(skillCardHtml).join('')}</div>

      <section class="panel arena-callout" aria-labelledby="arena-callout-title">
        <div class="arena-callout-copy">
          <span class="eyebrow"><span class="dot"></span>The Mosswing Arena</span>
          <h2 id="arena-callout-title">Four combat skills. One arena.</h2>
          <p>Fight where the beasts live: the Demonic Tree north-east of town crawls with Moss Slimes, Slimelings, Amber Slimes and the dreaded Zombie Slime. Your weapon sets your style — sword, dagger, staff or bare fists. Guild tools can't fight. Walk there on your map, then let the fight tick.</p>
          <div class="style-pills">${stylePills}</div>
          <div class="arena-actions">
            <button class="btn btn-primary" type="button" data-view="combat">${icon('swords')} Enter the arena</button>
            <button class="btn btn-ghost" type="button" data-view="inventory">${icon('pack')} Open pack &amp; gear ${icon('arrowRight')}</button>
          </div>
        </div>
        <div class="arena-callout-art" aria-hidden="true">
          <span class="arena-callout-foe">${M.foeArt(currentFoe.id)}</span>
          <span class="arena-callout-tag">Now facing <strong>${currentFoe.name}</strong></span>
        </div>
      </section>

      <div class="camp-lower">
        <section class="panel roadmap-panel" aria-labelledby="roadmap-title">
          <div class="panel-heading">
            <h3 id="roadmap-title">The miner's road</h3>
            <button class="mini-link" type="button" data-view="mining">Open the mine ${icon('arrowRight')}</button>
          </div>
          <div class="roadmap">${roadmap}</div>
        </section>
        <section class="panel notes-panel" aria-labelledby="notes-title">
          <div class="panel-heading"><h3 id="notes-title">Guild notes</h3></div>
          <div class="notes-list">
            <div class="note">
              <span class="note-icon" aria-hidden="true">${icon('hourglass')}</span>
              <div class="help-step"><span class="help-num">1</span><div><strong>Start a task, then let it tick</strong><p>Open a trade and press its start button. Actions fire by themselves on a fixed timer — 3 seconds at the first tier, plus half a second per tier — even while you visit other tabs. Progress continues for up to 8 hours while you are away.</p></div></div>
            </div>
            <div class="note">
              <span class="note-icon" aria-hidden="true">${icon('sparkle')}</span>
              <div><strong>Every five levels reveals a new tier</strong><p>Mining now holds eleven ores — Iron, Silver, Gold, Mithril, Adamantite, Cobalt, Limonite, Siderite, Stibnite, Obsidian and the dark-red Crystalum. The other trades follow the same rhythm.</p></div>
            </div>
            <div class="note">
              <span class="note-icon" aria-hidden="true">${icon('coin')}</span>
              <div><strong>Break nodes, sell goods, temper tools</strong><p>Empty a node's integrity bar for bonus goods and XP. Sell goods in your satchel, then temper your tool at the Guild Smithy for bigger rewards.</p></div>
            </div>
            <div class="note">
              <span class="note-icon" aria-hidden="true">${icon('swords')}</span>
              <div><strong>Gear up in the arena</strong><p>Defeated foes drop gold, gear and potions. Equip rings, armour and trinkets in your Pack, brew herbs into belt potions, and let your fighter drink automatically below half health.</p></div>
            </div>
          </div>
        </section>
      </div>
    </div>`;
  }

  /* ------------------------------------------------------------
     Gathering skill view
     ------------------------------------------------------------ */

  function tierListHtml(def, s) {
    const unlockedCount = def.tiers.filter((t) => t.req <= s.level).length;
    const cards = def.tiers.map((t, i) => {
      const unlocked = s.level >= t.req;
      const selected = s.selected === t.id;
      const secs = M.intervalLabel(i);
      const cls = ['tier-card', selected ? 'is-selected' : '', !unlocked ? 'is-locked' : ''].join(' ');
      const sub = unlocked
        ? `One action every ${secs}`
        : `Unlocks at level ${t.req} · ${secs} per action`;
      const stateHtml = selected
        ? `<span class="tier-state">${icon('check')}Active</span>`
        : !unlocked ? `<span class="tier-state">${icon('lock')}Lv. ${t.req}</span>` : '';
      return `<button class="${cls}" type="button" data-action="select-tier" data-tier="${t.id}" ${!unlocked ? 'aria-disabled="true"' : ''} aria-pressed="${selected}" aria-label="${t.name}${unlocked ? '' : ' — locked until level ' + t.req}">
        <span class="tier-icon" aria-hidden="true">${M.nodeArt(def.id, t, i)}</span>
        <span class="tier-text">
          <strong>${t.name} <span class="sr-only">${unlocked ? '' : '(locked)'}</span></strong>
          <small>${sub}</small>
        </span>
        ${stateHtml}
      </button>`;
    }).join('');
    const first = def.tiers[0];
    const second = def.tiers[1];
    const tip = `One action every ${M.intervalLabel(0)} at ${first.name}, half a second more per tier. ${second.name} unlocks at level ${second.req}, and every fifth level brings another ${def.collectionOne} after that.`;
    return `<aside class="panel tier-panel" aria-label="${def.collection}">
      <div class="tier-panel-head"><h2>${def.collection}</h2><span>${unlockedCount} / ${def.tiers.length} found</span></div>
      <div class="tier-list">${cards}</div>
      <div class="tier-tip">${icon('info')}<span>${tip}</span></div>
    </aside>`;
  }

  /* The satchel box — first panel in the top-left column of a trade. */
  function satchelPanelHtml(def, s) {
    const items = def.tiers.map((t, i) => {
      const unlocked = s.level >= t.req;
      const qty = s.resources[t.id] || 0;
      return `<li class="satchel-item ${unlocked ? (qty > 0 ? 'has-goods' : '') : 'is-locked'}">
        <span class="satchel-item-icon" aria-hidden="true">${M.lootIcon(def.id, i)}</span>
        <span class="satchel-item-name">${M.lootName(def.id, i)}${unlocked ? '' : ` <em>· Lv ${t.req}</em>`}</span>
        <span class="satchel-item-qty" ${unlocked ? `data-owned="${t.id}"` : ''}>${unlocked ? fmt(qty) : '—'}</span>
      </li>`;
    }).join('');
    const total = def.tiers.reduce((a, t) => a + (s.resources[t.id] || 0), 0);
    return `<section class="panel satchel-panel" aria-labelledby="satchel-panel-title">
      <div class="satchel-panel-head">
        <span class="satchel-panel-title" id="satchel-panel-title">${icon('bag')}${def.collection} satchel</span>
        <span class="satchel-panel-total"><strong data-satchel-total>${fmt(total)}</strong> carried</span>
      </div>
      <ul class="satchel-items">${items}</ul>
      <p class="satchel-panel-foot">${icon('coin')} Sell goods from the satchel window in the top bar.</p>
    </section>`;
  }

  function infoColHtml(def, s, tier, tierIndex) {
    const state = C.state;
    const info = C.unlockProgress(def, s);
    const next = info.next;
    const allCopy = ALL_FOUND[def.id];
    let nextHtml = '';
    if (next) {
      const levelsTo = next.req - s.level;
      nextHtml = `<section class="panel info-card next-unlock-card" aria-labelledby="next-unlock-title">
        <div class="info-card-head">${icon('sparkle')}Next unlock</div>
        <h3 id="next-unlock-title">Next: <em>${next.name}</em></h3>
        <p class="info-desc">${def.tierBlurbs[def.tiers.indexOf(next)] || ''}</p>
        <div class="next-unlock-progress">
          <div class="next-unlock-label"><span>Level ${s.level}</span><strong id="next-unlock-pct">${info.pct}%</strong></div>
          <div class="progress"><span id="next-unlock-fill" style="width:${info.pct}%"></span></div>
        </div>
        <p class="next-unlock-note">${levelsTo === 1 ? '1 level to go' : `${levelsTo} levels to go`} until ${next.name} joins your ${def.collection.toLowerCase()}. It unlocks at level ${next.req}.</p>
      </section>`;
    } else {
      nextHtml = `<section class="panel info-card next-unlock-card is-max" aria-labelledby="next-unlock-title">
        <div class="info-card-head">${icon('sparkle')}All tiers found</div>
        <h3 id="next-unlock-title">${allCopy[0]}</h3>
        <p class="info-desc">${allCopy[1]}</p>
        <div class="next-unlock-progress">
          <div class="next-unlock-label"><span>All tiers discovered</span><strong>100%</strong></div>
          <div class="progress is-gold"><span style="width:100%"></span></div>
        </div>
      </section>`;
    }

    const tool = s.tool;
    const cost = M.toolCost(tool);
    const toolBtn = cost == null
      ? `<div class="tool-max">${icon('sparkle')} Masterworked — maximum temper</div>`
      : `<button class="btn btn-gold btn-block" type="button" data-action="upgrade-tool" ${state.gold < cost ? 'disabled' : ''} aria-label="Temper ${def.toolName} for ${cost} gold">
          ${icon('hammer')} Temper tool · ${fmt(cost)} gold
        </button>`;
    const owned = s.resources[tier.id] || 0;
    const inputLine = (def.inputs || []).length ? `<div class="input-req">${def.inputs.map((inp) => {
      const src = SKILLS[inp.skillId];
      const srcTier = src.tiers[tierIndex];
      const have = (state.skills[inp.skillId].resources[srcTier.id]) || 0;
      return `<div class="input-req-row ${(have || 0) < inp.ratio ? 'is-short' : ''}" data-input-row="${inp.skillId}:${srcTier.id}" data-input-need="${inp.ratio}"><span class="input-req-icon" aria-hidden="true">${M.lootIcon(inp.skillId, tierIndex)}</span><span>Uses <strong>${inp.ratio} × ${M.lootName(inp.skillId, tierIndex)}</strong> per action · in satchel: <strong data-input-own="${inp.skillId}:${srcTier.id}">${fmt(have)}</strong></span></div>`;
    }).join('')}<small>Run short and the task waits for you — it resumes on its own once you gather more.</small></div>` : '';

    return `<aside class="info-col">
      <section class="panel info-card" aria-labelledby="node-info-title">
        <div class="info-card-head">${icon('target')}Current ${def.collectionOne}</div>
        <h3 id="node-info-title">${tier.name} <em>${tier.symbol}</em></h3>
        <p class="info-desc">${def.tierBlurbs[tierIndex] || ''} You have <strong data-owned="${tier.id}">${fmt(owned)}</strong> in your satchel, worth ${tier.value} gold each.</p>
        ${inputLine}
        <div class="stat-grid">
          <div class="stat-box"><span>XP per action</span><strong>${fmt(M.strikeXp(tier, tool))}</strong></div>
          <div class="stat-box"><span>Break bonus</span><strong>+${M.breakBonus(tier, tool)} <small>${def.collectionOne}s</small></strong></div>
          <div class="stat-box"><span>Node integrity</span><strong>${tier.hp} <small>HP</small></strong></div>
          <div class="stat-box"><span>Break XP</span><strong>+${fmt(M.breakXp(tier))} <small>XP</small></strong></div>
        </div>
      </section>
      ${nextHtml}
      <section class="panel info-card tool-card" aria-labelledby="tool-title">
        <div class="info-card-head">${icon('hammer')}Guild smithy</div>
        <div class="tool-row">
          <span class="tool-art" aria-hidden="true">${icon(def.toolIcon)}</span>
          <div class="tool-title">
            <strong id="tool-title">${def.toolName}</strong>
            <span>Temper level ${tool} / ${M.TOOL_MAX}</span>
            <div class="tool-pips" aria-hidden="true">${Array.from({ length: M.TOOL_MAX }, (_, i) => `<span class="tool-pip ${i < tool ? 'is-on' : ''}"></span>`).join('')}</div>
          </div>
        </div>
        <p class="tool-effect">Tool bonus: <strong>+${Math.round(tool * M.TOOL_XP_BONUS * 100)}% action XP</strong> and <strong>+${tool} bonus ${def.collectionOne}${tool === 1 ? '' : 's'}</strong> per broken node. Critical actions deal double damage and grant extra goods.</p>
        ${toolBtn}
      </section>
    </aside>`;
  }

  function skillView(skillId) {
    const state = C.state;
    const def = SKILLS[skillId];
    const s = state.skills[skillId];
    let tier = M.tierById(skillId, s.selected);
    if (!tier || tier.req > s.level) {
      tier = C.bestUnlocked(skillId, s.level);
      s.selected = tier.id;
    }
    const index = def.tiers.indexOf(tier);
    const palette = M.tierPalette(skillId, index);
    const hp = C.ensureNodeHp(skillId, tier);
    const hpPct = C.clamp((hp / tier.hp) * 100, 0, 100);
    const pct = C.xpPct(s);
    const need = M.xpToNext(s.level);
    const xpText = s.level >= MAX_LEVEL ? 'Peak reached' : `${fmt(s.xp)} / ${fmt(need)} XP`;
    const idxLabel = String(index + 1).padStart(2, '0');
    const act = state.action;
    const active = act && act.type === 'gather' && act.skillId === skillId;
    const otherActive = act && !active;
    const gerund = ACTION_GERUND[skillId];
    const verbLower = def.verb.toLowerCase();
    const btnLabel = active ? `Stop ${gerund}` : `${def.verb} ${tier.name}`;
    const hintSwitch = otherActive ? ' Starting this trade will switch your current idle task.' : '';
    const tool = C.equippedTool(skillId);
    const reqLabel = M.TOOL_REQ_LABEL[skillId] || 'tool';
    const nav = C.state.navigation;
    const terrain = M.terrainAt(nav.x, nav.y);
    const terrainOk = M.gatherAllowed(skillId, terrain);
    const SHORT_PLACE = { mining: 'the Quarry', woodcutting: 'the Forest', foraging: 'the Forest', hunting: 'the Demonic Tree' };
    const shortPlace = SHORT_PLACE[skillId] || M.GATHER_PLACE[skillId];
    const blocked = !active && (!tool || !terrainOk);
    const blockedTool = !tool;
    const blockedTerrain = !terrainOk;

    return `<div class="view-skill">
      ${taskBannerHtml({ hideGatherSkill: skillId })}
      <div class="skill-top">
        <button class="crumb" type="button" data-view="camp">${icon('arrowLeft')} Camp</button>
        <div class="skill-title">
          <span class="skill-title-icon" style="--accent:${def.accent}" aria-hidden="true">${icon(def.icon)}</span>
          <div><h1>${def.name}</h1><p>${def.description}</p></div>
        </div>
        <div class="skill-level-card">
          <div class="level-orb"><span>Level</span><strong id="skill-level-num">${s.level}</strong></div>
          <div class="skill-level-info">
            <div class="xp-label"><span>${def.name} experience</span><strong id="xp-text">${xpText}</strong></div>
            <div class="progress" id="xp-bar" role="progressbar" aria-label="${def.name} experience" aria-valuemin="0" aria-valuemax="${need || 1}" aria-valuenow="${s.level >= MAX_LEVEL ? 1 : s.xp}"><span id="xp-fill" style="width:${pct.toFixed(1)}%"></span></div>
          </div>
        </div>
      </div>

      <div class="skill-layout" data-skill="${skillId}" style="--accent:${def.accent}">
        <div class="skill-left-col">
          ${satchelPanelHtml(def, s)}
          ${tierListHtml(def, s)}
        </div>

        <section class="panel stage-panel ${active ? 'is-idle-active' : ''}" aria-label="${def.name} worksite">
          <div class="stage-head">
            <div class="stage-head-left">
              <span class="stage-pin">${icon('pin')}${def.sceneLabel}</span>
              <span class="stage-title"><span class="stage-loot" aria-hidden="true">${M.lootIcon(skillId, index)}</span><span class="stage-title-name">${tier.name}</span> <span class="stage-title-idx">${idxLabel} / ${String(def.tiers.length).padStart(2, '0')}</span></span>
            </div>
            <div class="stage-head-right">
              <span class="stage-chip ${active ? 'is-live' : ''}"><b class="chip-int">${M.intervalLabel(index)}</b> <small>per action</small></span>
              <span class="loot-box" title="What one completed action adds to your satchel">
                <span class="loot-box-icon" aria-hidden="true">${M.lootIcon(skillId, index)}</span>
                <span class="loot-box-text"><small>Loot</small><strong>${M.lootName(skillId, index)}</strong></span>
              </span>
            </div>
          </div>
          <div class="stage-scene scene-${def.sceneId}">
            ${M.sceneArt(def.sceneId)}
            <div class="scene-beam" aria-hidden="true"></div>
            <div class="node-area">
              <div class="node-hp-wrap">
                <div class="node-name-row">
                  <strong><i></i>${tier.name} <span class="node-symbol">${tier.symbol}</span></strong>
                </div>
                <div class="node-hp-track" id="node-hp-bar" role="progressbar" aria-label="${tier.name} integrity" aria-valuemin="0" aria-valuemax="${tier.hp}" aria-valuenow="${hp}">
                  <div class="node-hp-fill ${hp / tier.hp <= 0.35 ? 'is-low' : ''}" id="node-hp-fill" style="width:${hpPct}%"></div>
                </div>
              </div>
              <div class="idle-orb-wrap">
                <button class="node-btn ${active ? 'is-working' : ''}" id="node-btn" type="button" data-action="toggle-gather" data-skill="${skillId}" data-tier="${tier.id}" style="--node-glow:${palette.glow}" ${blocked ? 'disabled' : ''} aria-label="${active ? `Stop ${gerund} ${tier.name}` : blocked ? `Equip a ${reqLabel} to ${gerund.toLowerCase()} ${tier.name}` : `Start ${gerund} ${tier.name}. One action every ${M.intervalLabel(index)} at this tier.`}" aria-pressed="${!!active}">
                  <span class="node-shadow" aria-hidden="true"></span>
                  ${M.nodeArt(skillId, tier, index)}
                </button>
                <span class="idle-orb-badge ${active ? 'is-live' : ''}"><i class="pulse-dot"></i>${active ? `Idle ${gerund}` : 'Idle ready'}</span>
              </div>
            </div>
            <div class="popup-layer" id="popup-layer" aria-hidden="true"></div>
            <div class="scene-vignette" aria-hidden="true"></div>
          </div>
          <div class="stage-controls">
            ${active ? `<div class="tick-panel is-live" role="progressbar" aria-label="Next ${gerund} action">
              <div class="progress is-thin"><span data-clock="bar" style="width:0%"></span></div>
            </div>` : ''}
            <button class="btn ${active ? 'btn-ghost btn-stop' : 'btn-primary'} btn-strike" id="toggle-action-btn" type="button" ${blockedTool ? `data-action="toggle-gather" data-skill="${skillId}" data-tier="${tier.id}"` : blockedTerrain ? 'data-view="navigation"' : `data-action="toggle-gather" data-skill="${skillId}" data-tier="${tier.id}"`} ${blocked && !blockedTerrain ? 'disabled aria-disabled="true"' : ''} aria-pressed="${!!active}" ${blockedTool ? `title="Equip ${reqLabel.startsWith('a') ? 'an' : 'a'} ${reqLabel} in your Inventory first"` : ''}>
              ${active ? icon('stop') : icon(blocked ? (blockedTerrain ? 'compass' : 'hand') : def.icon)} <span>${blocked ? (blockedTerrain ? `Walk to ${shortPlace}` : `Equip ${reqLabel.startsWith('a') ? 'an' : 'a'} ${reqLabel} first`) : btnLabel}</span>
            </button>
            <p class="stage-hint">${active ? `Running by itself — one ${gerund} action every ${M.intervalLabel(index)} at this tier.` : blockedTool ? `${def.name} needs ${reqLabel.startsWith('a') ? 'an' : 'a'} ${reqLabel} in a hand slot. Open your Inventory, then press start.` : blockedTerrain ? `${def.name} needs ${M.GATHER_PLACE[skillId]} — press Walk and your guild will head over the map.` : `Press start and the ${verbLower} runs by itself — one action every ${M.intervalLabel(0)} at the first tier, half a second more for every tier after.`} It keeps going while you visit other tabs, with up to 8 hours of offline progress.${hintSwitch}</p>
            <div class="loc-note ${terrainOk ? 'is-ok' : 'is-wrong'}">
              <span class="loc-note-icon" aria-hidden="true">${icon('compass')}</span>
              <div class="loc-note-copy">
                <strong>You are at ${M.TERRAIN_LABEL[terrain]} (${nav.x}, ${nav.y})</strong>
                <span>${terrainOk ? `Good — ${def.name.toLowerCase()} works here.` : `${def.name} needs ${M.GATHER_PLACE[skillId]}.`}</span>
              </div>
              <button class="btn btn-ghost btn-sm" type="button" data-view="navigation" aria-label="Open the Navigation map">Map ${icon('arrowRight')}</button>
            </div>
            <div class="hand-cell ${tool ? 'is-armed' : 'is-empty'}" data-tip-hand="1">
              <span class="hand-cell-icon" aria-hidden="true">${icon(tool ? tool.item.icon : 'hand')}</span>
              <div class="hand-cell-info">
                <small>In your hand</small>
                <strong>${tool ? tool.item.name : `No ${reqLabel} equipped`}</strong>
                <span>${tool ? `Ready for ${def.name.toLowerCase()}${tool.item.twoHanded ? ' · two-handed' : ''} — swap tools any time in your Inventory.` : `You need ${reqLabel.startsWith('a') ? 'an' : 'a'} ${reqLabel} equipped to ${verbLower}. Open your Inventory and equip one into a hand slot.`}</span>
              </div>
              <button class="btn btn-ghost btn-sm" type="button" data-view="inventory" aria-label="Open Inventory to equip a tool">Inventory ${icon('arrowRight')}</button>
            </div>
          </div>
        </section>

        ${infoColHtml(def, s, tier, index)}
      </div>
    </div>`;
  }

  /* ------------------------------------------------------------
     Modal content
     ------------------------------------------------------------ */

  function unlockModalHtml(skillId, tier, level) {
    const def = SKILLS[skillId];
    const index = def.tiers.indexOf(tier);
    return `<div class="modal-glow" aria-hidden="true"></div>
      <button class="modal-close" type="button" data-modal-close aria-label="Close unlock window" style="position:absolute;top:14px;right:14px;z-index:3">${icon('close')}</button>
      <div class="unlock-modal-body">
        <span class="unlock-kicker">${icon('sparkle')} New ${def.collectionOne} unlocked</span>
        <div class="unlock-art" aria-hidden="true">${M.nodeArt(skillId, tier, index)}</div>
        <h2 class="unlock-title" id="modal-title">Level ${level} —<br><em>${tier.name}</em> awaits</h2>
        <p class="unlock-copy">Your ${def.name} skill reached level ${level}, revealing ${tier.name} in the ${def.sceneLabel}. ${def.tierBlurbs[index] || ''} It is now your active ${def.collectionOne}, and your idle task has switched to it.</p>
        <div class="unlock-stats">
          <span><strong>+${M.strikeXp(tier, C.state.skills[skillId].tool)} XP</strong> per action</span>
          <span><strong>${tier.hp} integrity</strong> per node</span>
          <span><strong>${tier.value} gold</strong> each</span>
        </div>
        <button class="btn btn-primary" type="button" data-modal-close data-autofocus>${icon(def.icon)} Continue ${gerundLabel(skillId)} <span aria-hidden="true">→</span></button>
      </div>`;
  }

  function gerundLabel(skillId) { return ACTION_GERUND[skillId] || 'working'; }

  function satchelHtml() {
    const state = C.state;
    const inv = C.getInventory();
    const count = inv.reduce((a, g) => a + g.count, 0);
    const value = inv.reduce((a, g) => a + g.value, 0);
    const groups = inv.filter((g) => g.rows.length > 0).map((g) => {
      const rows = g.rows.map((r) => `<div class="satchel-row">
        <span class="satchel-icon" aria-hidden="true">${M.lootIcon(g.skill.id, r.index)}</span>
        <div class="satchel-row-info"><strong>${M.lootName(g.skill.id, r.index)}</strong><span>${fmt(r.qty)} × ${r.value} gold · ${g.skill.name}</span></div>
        <span class="satchel-row-qty">×${fmt(r.qty)}</span>
        <button class="btn btn-ghost btn-sm" type="button" data-sell-item="${g.skill.id}:${r.tier.id}" aria-label="Sell all ${r.tier.name} for ${fmt(r.qty * r.value)} gold">Sell +${fmt(r.qty * r.value)}g</button>
      </div>`).join('');
      return `<div class="satchel-group">
        <div class="satchel-group-title">${icon(g.skill.icon)}${g.skill.collection} · ${g.skill.name}</div>
        ${rows}
      </div>`;
    }).join('');

    const content = count === 0
      ? `<div class="satchel-empty">
          <span class="empty-icon" aria-hidden="true">${icon('bag')}</span>
          <strong>Your satchel is empty</strong>
          Start an idle task in any of the six trades and gathered goods will appear here. You can sell everything here for gold.
        </div>`
      : `<div class="satchel-summary">
          <div><span>${fmt(count)} ${count === 1 ? 'item' : 'items'} in satchel</span><strong>${fmt(value)} gold</strong></div>
          <button class="btn btn-gold" type="button" data-sell-all ${value <= 0 ? 'disabled' : ''} data-autofocus>${icon('coin')} Sell everything</button>
        </div>
        <div class="satchel-groups">${groups}</div>`;

    return `<div class="modal-head">
        <div><span class="eyebrow"><span class="dot"></span>Satchel</span><h2 id="modal-title">Gathered goods</h2></div>
        <button class="modal-close" type="button" data-modal-close aria-label="Close satchel">${icon('close')}</button>
      </div>
      <div class="modal-body">${content}
        <p class="satchel-foot">Gold buys tool tempers at the Guild Smithy inside each trade, and herbs can be brewed into belt potions in your Pack. Goods keep their value forever.</p>
      </div>`;
  }

  function helpHtml() {
    return `<div class="modal-head">
        <div><span class="eyebrow"><span class="dot"></span>Field guide</span><h2 id="modal-title">How to play</h2></div>
        <button class="modal-close" type="button" data-modal-close aria-label="Close how to play">${icon('close')}</button>
      </div>
      <div class="modal-body">
        <div class="help-steps">
          <div class="help-step"><span class="help-num">1</span><div><strong>Choose a trade from the top bar or camp</strong><p>The green pickaxe opens Mining, where Iron is always the first ore. Timber, Herbs, Hunting, Butcher, Cooking and Smithing work the same way with six tiers each — and the trades feed each other: the Butcher turns hunted game into cuts, Cooking turns cuts into meals, and Smithing smelts ore into bars.</p></div></div>
          <div class="help-step"><span class="help-num">2</span><div><strong>Start an idle task and let it tick</strong><p>Press Start on a trade — or begin a fight in Combat — and the action repeats by itself on a fixed timer: 3 seconds at the first tier, plus half a second for every tier after. It keeps running while you visit other tabs, and up to 8 hours of progress is simulated while you are away.</p></div></div>
          <div class="help-step"><span class="help-num">3</span><div><strong>Every 5 levels unlocks a new tier</strong><p>Level 1 starts with Iron. Every five levels a rarer ore is revealed — Silver, Gold, Mithril, Adamantite, Cobalt, Limonite, Siderite, Stibnite, Obsidian and, at level 50, the dark-red Crystalum — and your active idle task switches to it automatically. Leveling goes all the way to 100.</p></div></div>
          <div class="help-step"><span class="help-num">4</span><div><strong>Break nodes, sell goods, temper tools</strong><p>Emptying a node's integrity bar breaks it and grants bonus goods plus a burst of XP. Sell goods in your satchel for gold, then buy tool tempers in the Guild Smithy for more XP and bigger break bonuses.</p></div></div>
          <div class="help-step"><span class="help-num">5</span><div><strong>Fight, loot and gear up</strong><p>Combat trains Swords, Daggers and Staves as separate skills. Pick a quarry and fight automatically; wins award gold, combat XP, gear and potions. Equip gear in your Pack across every slot, brew herbs into potions, and assign two potion slots to your belt — they are drunk automatically below 50% health.</p></div></div>
          <div class="help-step"><span class="help-num">6</span><div><strong>Climb the global leaderboard</strong><p>The trophy in the top bar opens the worldwide board, ranked by total gathering level. Sign in with Google and your progress uploads by itself as you play — your row is locked to your account, so only you can update it. Pick a guild name so friends can find you, or pause syncing to stay off the board entirely.</p></div></div>
        </div>
        <div class="help-shortcuts">
          <span><kbd>Esc</kbd> close a window</span>
          <span>Idle actions run on their own — no clicking needed.</span>
          <span>Progress saves automatically in this browser.</span>
        </div>
        <div class="help-reset">
          <p>Want a clean slate? This erases all levels, goods, gold, gear, potions, combat progress and tool tempers.</p>
          <button class="btn btn-danger btn-sm" type="button" data-reset-request>Reset progress</button>
        </div>
      </div>`;
  }

  function resetConfirmHtml() {
    return `<div class="modal-head">
        <div><span class="eyebrow" style="color:var(--danger)"><span class="dot" style="background:var(--danger);box-shadow:0 0 10px var(--danger)"></span>Careful now</span><h2 id="modal-title">Erase your guild?</h2></div>
        <button class="modal-close" type="button" data-modal-close aria-label="Close reset confirmation">${icon('close')}</button>
      </div>
      <div class="modal-body">
        <p class="info-desc" style="font-size:.9rem">This will permanently erase your saved progress: every gathering and combat level, all gathered goods, gold, gear, potions, your idle task and every tool temper. There is no undo.</p>
        <div class="modal-actions">
          <button class="btn btn-ghost" type="button" data-modal-close data-autofocus>Keep my guild</button>
          <button class="btn btn-danger" type="button" data-confirm-reset>Erase everything</button>
        </div>
      </div>`;
  }

  function offlineModalHtml(summary) {
    const parts = [];
    Object.keys(summary.gather).forEach((id) => {
      const g = summary.gather[id];
      const def = SKILLS[id];
      const loot = Object.keys(g.items).map((name) => `<span class="offline-chip">+${fmt(g.items[name])} ${esc(name)}</span>`).join('');
      const unlocks = g.unlocks.map((u) => `<span class="offline-chip is-unlock">${icon('sparkle')}${esc(u.name)} unlocked</span>`).join('');
      parts.push(`<div class="offline-group">
        <div class="offline-group-head"><span class="offline-group-icon">${icon(def.icon)}</span><div><strong>${def.name}</strong><span>+${fmt(g.xp)} XP · ${g.breaks} node${g.breaks === 1 ? '' : 's'} broken${g.levels > 0 ? ` · ${g.levels} level${g.levels === 1 ? '' : 's'} gained` : ''}</span></div></div>
        <div class="offline-loot">${loot}${unlocks}</div>
      </div>`);
    });
    if (summary.combat) {
      const c = summary.combat;
      const lines = [];
      lines.push(`<span class="offline-chip is-gold">${icon('coin')}+${fmt(c.gold)} gold</span>`);
      lines.push(`<span class="offline-chip">${icon('skull')}${fmt(c.kills)} quar${c.kills === 1 ? 'ry' : 'ies'} defeated</span>`);
      lines.push(`<span class="offline-chip">${icon('sparkle')}+${fmt(c.xp)} ${esc(c.styleName)} XP</span>`);
      if (c.levels > 0) lines.push(`<span class="offline-chip is-unlock">${icon('bolt')}${c.levels} level${c.levels === 1 ? '' : 's'} gained</span>`);
      Object.keys(c.gear).forEach((name) => lines.push(`<span class="offline-chip is-gear">${icon('pack')}${esc(name)}${c.gear[name] > 1 ? ` ×${c.gear[name]}` : ''}</span>`));
      Object.keys(c.potions).forEach((name) => lines.push(`<span class="offline-chip is-potion">${icon('potion')}${esc(name)}${c.potions[name] > 1 ? ` ×${c.potions[name]}` : ''}</span>`));
      if (c.potionsUsed > 0) lines.push(`<span class="offline-chip">${icon('heart')}${c.potionsUsed} potion${c.potionsUsed === 1 ? '' : 's'} drunk</span>`);
      if (c.deaths > 0) lines.push(`<span class="offline-chip is-danger">${icon('skull')}${c.deaths} defeat${c.deaths === 1 ? '' : 's'}${c.goldLost > 0 ? ` · −${fmt(c.goldLost)} gold` : ''}</span>`);
      parts.push(`<div class="offline-group">
        <div class="offline-group-head"><span class="offline-group-icon">${icon('swords')}</span><div><strong>${esc(c.styleName)} vs ${esc(c.foeName)}</strong><span>Combat kept going while you were away</span></div></div>
        <div class="offline-loot">${lines.join('')}</div>
      </div>`);
    }
    return `<div class="modal-head">
        <div><span class="eyebrow"><span class="dot"></span>While you were away</span><h2 id="modal-title">Your guild kept working</h2></div>
        <button class="modal-close" type="button" data-modal-close aria-label="Close offline report">${icon('close')}</button>
      </div>
      <div class="modal-body">
        <div class="offline-top">
          <span class="offline-top-icon">${icon('hourglass')}</span>
          <div><strong>${C.formatDuration(summary.elapsedMs)} of idle progress</strong><span>${esc(summary.actionLabel)} · ${fmt(summary.ticks)} automatic action${summary.ticks === 1 ? '' : 's'}</span></div>
        </div>
        ${summary.capped ? `<p class="offline-cap">${icon('info')} Offline progress is capped at ${Math.round(M.IDLE.offlineCapMs / 3600000)} hours. Your task is running again now.</p>` : ''}
        <div class="offline-groups">${parts.join('')}</div>
        <div class="modal-actions">
          <button class="btn btn-primary" type="button" data-modal-close data-autofocus>Back to the guild ${icon('arrowRight')}</button>
        </div>
      </div>`;
  }

  Object.assign(App.views, {
    syncChrome, taskBannerHtml, campView, skillView, unlockModalHtml, satchelHtml, helpHtml, resetConfirmHtml, offlineModalHtml
  });
})();
