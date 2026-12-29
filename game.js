/* ============================================================
   MOSSWORD — interface, interactions & save handling
   ============================================================ */
(function () {
  'use strict';

  const M = window.Mossword;
  const { SKILLS, SKILL_ORDER, icon, fmt, MAX_LEVEL } = M;

  const ACTION_GERUND = { mining: 'mining', woodcutting: 'chopping', foraging: 'harvesting' };
  const ALL_FOUND = {
    mining: ['Every seam uncovered', 'You have unlocked all six ores. Keep leveling to grow your guild mastery.'],
    woodcutting: ['Every grove discovered', 'You have unlocked all six timbers. Keep leveling to grow your guild mastery.'],
    foraging: ['Every bloom gathered', 'You have unlocked all six herbs. Keep leveling to grow your guild mastery.']
  };

  /* ------------------------------------------------------------
     Runtime state & element handles
     ------------------------------------------------------------ */

  let state = M.loadState();
  let route = 'camp';
  const runtime = { nodeHp: {}, justUnlocked: null, modalOpen: false, modalDismissible: true, modalReturnFocus: null, modalKind: null };
  const hold = { active: false, timer: null, source: null };
  const fxTimers = new Set();

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  let els = {};

  function clamp(n, min, max) { return Math.max(min, Math.min(max, n)); }
  function rand(min, max) { return Math.random() * (max - min) + min; }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function esc(str) { return String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  function later(fn, ms) { const id = setTimeout(() => { fxTimers.delete(id); fn(); }, ms); fxTimers.add(id); return id; }
  function clearFxTimers() { fxTimers.forEach((id) => clearTimeout(id)); fxTimers.clear(); }

  /* ------------------------------------------------------------
     Persistence
     ------------------------------------------------------------ */

  let saveTimer = null;
  function saveNow() {
    clearTimeout(saveTimer);
    saveTimer = null;
    try { localStorage.setItem(M.SAVE_KEY, JSON.stringify(state)); } catch (err) { /* storage can be blocked on file:// */ }
  }
  function saveSoon() {
    if (saveTimer) return;
    saveTimer = setTimeout(saveNow, 250);
  }

  /* ------------------------------------------------------------
     Sound (tiny WebAudio synth — no assets needed)
     ------------------------------------------------------------ */

  let audioCtx = null;
  function audio() {
    if (!state.settings.sound) return null;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      return audioCtx;
    } catch (err) { return null; }
  }
  function tone(freq, dur, opts) {
    const ctx = audio();
    if (!ctx) return;
    const o = opts || {};
    try {
      const t = ctx.currentTime + (o.delay || 0);
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = o.type || 'sine';
      osc.frequency.setValueAtTime(freq, t);
      if (o.slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, o.slide), t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(o.gain || 0.04, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.03);
    } catch (err) { /* audio is optional */ }
  }
  function sfx(kind) {
    if (!state.settings.sound) return;
    switch (kind) {
      case 'hit': tone(170 + rand(-18, 18), 0.075, { type: 'triangle', gain: 0.04, slide: 95 }); break;
      case 'crit': tone(360, 0.08, { type: 'square', gain: 0.02, slide: 560 }); tone(620, 0.12, { type: 'triangle', gain: 0.04, delay: 0.05 }); break;
      case 'break': tone(120, 0.2, { type: 'sawtooth', gain: 0.035, slide: 48 }); tone(520, 0.12, { type: 'triangle', gain: 0.035, delay: 0.04 }); tone(780, 0.14, { type: 'triangle', gain: 0.028, delay: 0.09 }); break;
      case 'level': [392, 523, 659].forEach((f, i) => tone(f, 0.22, { type: 'triangle', gain: 0.045, delay: i * 0.08 })); break;
      case 'unlock': [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, { type: 'triangle', gain: 0.05, delay: i * 0.1 })); break;
      case 'coin': tone(880, 0.075, { type: 'triangle', gain: 0.035 }); tone(1175, 0.16, { type: 'triangle', gain: 0.035, delay: 0.07 }); break;
      case 'upgrade': tone(523, 0.1, { type: 'triangle', gain: 0.04 }); tone(784, 0.14, { type: 'triangle', gain: 0.04, delay: 0.08 }); tone(1047, 0.2, { type: 'triangle', gain: 0.035, delay: 0.16 }); break;
      case 'select': tone(560, 0.06, { type: 'sine', gain: 0.03, slide: 660 }); break;
      case 'error': tone(190, 0.15, { type: 'sawtooth', gain: 0.025, slide: 125 }); break;
      default: break;
    }
  }

  /* ------------------------------------------------------------
     Derived helpers
     ------------------------------------------------------------ */

  const nodeKey = (skillId, tierId) => `${skillId}:${tierId}`;

  function xpPct(s) {
    if (s.level >= MAX_LEVEL) return 100;
    return clamp((s.xp / M.xpToNext(s.level)) * 100, 0, 100);
  }
  function bestUnlocked(skillId, level) {
    const def = SKILLS[skillId];
    return [...def.tiers].reverse().find((t) => t.req <= level) || def.tiers[0];
  }
  function nextTierFor(skillId, level) {
    return SKILLS[skillId].tiers.find((t) => t.req > level) || null;
  }
  function skillHaul(skillId) {
    return Object.values(state.skills[skillId].resources).reduce((a, b) => a + b, 0);
  }
  function totalLevel() {
    return SKILL_ORDER.reduce((sum, id) => sum + state.skills[id].level, 0);
  }
  function ensureNodeHp(skillId, tier) {
    const key = nodeKey(skillId, tier.id);
    const cur = runtime.nodeHp[key];
    if (!Number.isFinite(cur) || cur <= 0 || cur > tier.hp) runtime.nodeHp[key] = tier.hp;
    return runtime.nodeHp[key];
  }
  function unlockProgress(def, s) {
    const next = nextTierFor(def.id, s.level);
    if (!next) return { next: null, pct: 100 };
    const lastReq = bestUnlocked(def.id, s.level).req;
    const pct = clamp(Math.round((((s.level - lastReq) + xpPct(s) / 100) / (next.req - lastReq)) * 100), 0, 100);
    return { next, pct };
  }
  function getInventory() {
    return SKILL_ORDER.map((id) => {
      const def = SKILLS[id];
      const s = state.skills[id];
      const rows = def.tiers.map((t, index) => ({ tier: t, index, qty: s.resources[t.id] || 0, value: t.value })).filter((r) => r.qty > 0);
      return {
        skill: def,
        rows,
        count: rows.reduce((sum, r) => sum + r.qty, 0),
        value: rows.reduce((sum, r) => sum + r.qty * r.value, 0)
      };
    });
  }

  /* ------------------------------------------------------------
     Toasts
     ------------------------------------------------------------ */

  function showToast(iconName, title, text, tone) {
    const stack = els.toastStack;
    if (!stack) return;
    const el = document.createElement('div');
    el.className = 'toast' + (tone === 'gold' ? ' is-gold' : '');
    el.setAttribute('role', 'status');
    el.innerHTML = `<span class="toast-icon">${icon(iconName)}</span><div><strong>${esc(title)}</strong><p>${esc(text)}</p></div>`;
    stack.appendChild(el);
    while (stack.children.length > 3) stack.firstElementChild.remove();
    const remove = () => {
      if (!el.isConnected) return;
      el.classList.add('is-leaving');
      later(() => el.remove(), 300);
    };
    later(remove, 4200);
  }

  /* ------------------------------------------------------------
     Top bar sync
     ------------------------------------------------------------ */

  function syncChrome(bumpGold) {
    if (!els.topGold) return;
    els.topGold.textContent = fmt(state.gold);
    if (bumpGold && els.goldChip) {
      els.goldChip.classList.remove('is-bumped');
      void els.goldChip.offsetWidth;
      els.goldChip.classList.add('is-bumped');
    }
    $$('.nav-btn[data-view]').forEach((btn) => {
      const active = btn.dataset.view === route && (route !== 'camp' || btn.dataset.view === 'camp');
      btn.classList.toggle('is-active', active);
      if (active) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });
    if (els.soundBtn) {
      els.soundBtn.setAttribute('aria-pressed', String(!!state.settings.sound));
      els.soundBtn.setAttribute('aria-label', state.settings.sound ? 'Mute sound' : 'Unmute sound');
      els.soundBtn.title = state.settings.sound ? 'Sound on' : 'Sound off';
    }
  }

  /* ------------------------------------------------------------
     Camp view
     ------------------------------------------------------------ */

  function skillCardHtml(id) {
    const def = SKILLS[id];
    const s = state.skills[id];
    const next = nextTierFor(id, s.level);
    const pct = xpPct(s);
    const haul = skillHaul(id);
    return `<article class="skill-card" data-skill="${id}">
      <div class="skill-card-top">
        <span class="skill-icon-box" aria-hidden="true">${icon(def.icon)}</span>
        <span class="level-badge">${s.level}<small>level</small></span>
      </div>
      <h3>${def.name}</h3>
      <p class="skill-tagline">${def.tagline}</p>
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
    const mining = SKILLS.mining;
    const ms = state.skills.mining;
    const nextOre = nextTierFor('mining', ms.level);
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

    return `<div class="view-camp">
      <section class="hero" aria-labelledby="hero-title">
        <div class="hero-copy">
          <span class="eyebrow"><span class="dot"></span>Deepwood Guild · Est. beneath the pines</span>
          <h1 id="hero-title">Delve deep.<br><em>Grow stronger.</em></h1>
          <p>Three honest trades, six tiers apiece, and a cavern full of secrets. Swing a pickaxe in the Gloamroot Cavern, fell trees in the Whisperwood, and gather herbs in the Mosslight Glade. Every five levels reveals something rarer.</p>
          <div class="hero-actions">
            <button class="btn btn-primary" type="button" data-view="mining">${icon('pickaxe')} Open the mines</button>
            <button class="btn btn-ghost" type="button" data-view="camp" data-scroll="skills">Explore your skills ${icon('arrowRight')}</button>
          </div>
          <div class="hero-stats">
            <div class="hero-stat"><strong>${fmt(totalLevel())}<small>/ ${SKILL_ORDER.length * MAX_LEVEL}</small></strong><span>Total level</span></div>
            <div class="hero-stat"><strong>${fmt(state.gold)}<small>gold</small></strong><span>Guild purse</span></div>
            <div class="hero-stat"><strong>${bestUnlocked('mining', ms.level).name}</strong><span>Finest ore found</span></div>
          </div>
        </div>
        <div class="hero-art" aria-hidden="true">
          ${M.heroArt()}
          <div class="hero-chip chip-a">
            <span class="chip-icon">${icon('pickaxe')}</span>
            <span><strong>Iron → Runite</strong>A new ore every 5 levels</span>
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
          <p>Each skill levels on its own and unlocks a richer tier every five levels.</p>
        </div>
        <span class="eyebrow"><span class="dot"></span>${fmt(skillHaul('mining') + skillHaul('woodcutting') + skillHaul('foraging'))} goods gathered</span>
      </div>
      <div class="skill-grid">${SKILL_ORDER.map(skillCardHtml).join('')}</div>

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
              <span class="note-icon" aria-hidden="true">${icon('target')}</span>
              <div><strong>Pick a node, then hold to swing</strong><p>Click and hold the node, tap the action button, or hold Space. Release to stop.</p></div>
            </div>
            <div class="note">
              <span class="note-icon" aria-hidden="true">${icon('sparkle')}</span>
              <div><strong>Break nodes for bonus goods</strong><p>Every node has its own integrity. Break it for extra goods and a burst of XP. Critical strikes hit twice as hard.</p></div>
            </div>
            <div class="note">
              <span class="note-icon" aria-hidden="true">${icon('coin')}</span>
              <div><strong>Sell in your satchel, temper your tools</strong><p>Turn gathered goods into gold, then upgrade your tool for more XP and bigger bonuses.</p></div>
            </div>
          </div>
        </section>
      </div>
    </div>`;
  }

  /* ------------------------------------------------------------
     Skill view
     ------------------------------------------------------------ */

  function tierListHtml(def, s) {
    const unlockedCount = def.tiers.filter((t) => t.req <= s.level).length;
    const cards = def.tiers.map((t, i) => {
      const unlocked = s.level >= t.req;
      const selected = s.selected === t.id;
      const qty = s.resources[t.id] || 0;
      const just = runtime.justUnlocked === `${def.id}:${t.id}`;
      const cls = ['tier-card', selected ? 'is-selected' : '', !unlocked ? 'is-locked' : '', just ? 'is-just-unlocked' : ''].join(' ');
      const sub = unlocked
        ? `${selected ? 'Yours: ' : ''}<span data-owned="${t.id}">${fmt(qty)}</span>${selected ? '' : ' owned'} · ${t.value}g`
        : `Unlocks at level ${t.req} · ${t.value}g each`;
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
    const tip = `${first.name} is your first ${def.collectionOne}. ${second.name} unlocks at level ${second.req} — and every fifth level brings another ${def.collectionOne} after that.`;
    return `<aside class="panel tier-panel" aria-label="${def.collection}">
      <div class="tier-panel-head"><h2>${def.collection}</h2><span>${unlockedCount} / ${def.tiers.length} found</span></div>
      <div class="tier-list">${cards}</div>
      <div class="tier-tip">${icon('info')}<span>${tip}</span></div>
    </aside>`;
  }

  function infoColHtml(def, s, tier, tierIndex) {
    const info = unlockProgress(def, s);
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
          <div class="next-unlock-label"><span>All six discovered</span><strong>100%</strong></div>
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

    return `<aside class="info-col">
      <section class="panel info-card" aria-labelledby="node-info-title">
        <div class="info-card-head">${icon('target')}Current node</div>
        <h3 id="node-info-title">${tier.name} <em>${tier.symbol}</em></h3>
        <p class="info-desc">${def.tierBlurbs[tierIndex] || ''} You have <strong data-owned="${tier.id}">${fmt(owned)}</strong> in your satchel, worth ${tier.value} gold each.</p>
        <div class="stat-grid">
          <div class="stat-box"><span>XP per strike</span><strong>${fmt(M.strikeXp(tier, tool))}</strong></div>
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
        <p class="tool-effect">Tool bonus: <strong>+${Math.round(tool * M.TOOL_XP_BONUS * 100)}% strike XP</strong> and <strong>+${tool} bonus ${def.collectionOne}${tool === 1 ? '' : 's'}</strong> per broken node. Critical strikes deal double damage and grant extra goods.</p>
        ${toolBtn}
      </section>
    </aside>`;
  }

  function skillView(skillId) {
    const def = SKILLS[skillId];
    const s = state.skills[skillId];
    let tier = M.tierById(skillId, s.selected);
    if (!tier || tier.req > s.level) {
      tier = bestUnlocked(skillId, s.level);
      s.selected = tier.id;
    }
    const index = def.tiers.indexOf(tier);
    const palette = M.tierPalette(skillId, index);
    const hp = ensureNodeHp(skillId, tier);
    const hpPct = clamp((hp / tier.hp) * 100, 0, 100);
    const pct = xpPct(s);
    const need = M.xpToNext(s.level);
    const xpText = s.level >= MAX_LEVEL ? 'Peak reached' : `${fmt(s.xp)} / ${fmt(need)} XP`;
    const next = nextTierFor(skillId, s.level);
    const idxLabel = String(index + 1).padStart(2, '0');

    return `<div class="view-skill">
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
        ${tierListHtml(def, s)}

        <section class="panel stage-panel" aria-label="${def.name} worksite">
          <div class="stage-head">
            <div class="stage-head-left">
              <span class="stage-pin">${icon('pin')}${def.sceneLabel}</span>
              <span class="stage-title"><span>${tier.name}</span> ${idxLabel} / 06</span>
            </div>
            <span class="stage-chip">${def.strike} · Hold to repeat</span>
          </div>
          <div class="stage-scene scene-${def.sceneId}">
            ${M.sceneArt(def.sceneId)}
            <div class="scene-beam" aria-hidden="true"></div>
            <div class="node-area">
              <div class="node-hp-wrap">
                <div class="node-name-row">
                  <strong><i></i>${tier.name} <span class="node-symbol">${tier.symbol}</span></strong>
                  <span id="node-hp-text">${hp} / ${tier.hp}</span>
                </div>
                <div class="node-hp-track" id="node-hp-bar" role="progressbar" aria-label="${tier.name} integrity" aria-valuemin="0" aria-valuemax="${tier.hp}" aria-valuenow="${hp}">
                  <div class="node-hp-fill ${hp / tier.hp <= 0.35 ? 'is-low' : ''}" id="node-hp-fill" style="width:${hpPct}%"></div>
                </div>
              </div>
              <button class="node-btn" id="node-btn" type="button" data-tier="${tier.id}" style="--node-glow:${palette.glow}" aria-label="${def.strike} ${tier.name} ${def.collectionOne}. Click and hold, or hold Space.">
                <span class="node-shadow" aria-hidden="true"></span>
                ${M.nodeArt(skillId, tier, index)}
              </button>
            </div>
            <div class="popup-layer" id="popup-layer" aria-hidden="true"></div>
            <div class="scene-vignette" aria-hidden="true"></div>
          </div>
          <div class="stage-controls">
            <button class="btn btn-primary btn-strike" id="strike-btn" type="button" aria-label="${def.strike} ${tier.name}. Hold to keep going.">
              ${icon(def.icon)} <span>${def.strike} ${tier.name}</span> <kbd>Space</kbd>
            </button>
            <p class="stage-hint">Click &amp; hold the ${def.collectionOne === 'log' ? 'tree' : def.collectionOne === 'herb' ? 'herb' : 'ore'} — or hold <kbd>Space</kbd> — to keep ${ACTION_GERUND[skillId]}. Release to stop.</p>
          </div>
        </section>

        ${infoColHtml(def, s, tier, index)}
      </div>
    </div>`;
  }

  /* ------------------------------------------------------------
     Rendering
     ------------------------------------------------------------ */

  function parseHash() {
    const raw = (location.hash || '').replace(/^#\/?/, '').toLowerCase();
    if (SKILLS[raw] || raw === 'camp') return raw;
    return 'camp';
  }

  function renderRoute() {
    const isSkill = !!SKILLS[route];
    els.view.innerHTML = isSkill ? skillView(route) : campView();
    els.view.classList.remove('view-enter');
    void els.view.offsetWidth;
    els.view.classList.add('view-enter');
    document.title = isSkill ? `${SKILLS[route].name} — Mossword` : 'Mossword — Deepwood Guild';
    runtime.justUnlocked = null;
    if (isSkill) bindStage();
    syncChrome();
  }

  function navigate(view, opts) {
    if (!SKILLS[view] && view !== 'camp') view = 'camp';
    stopHold();
    if (parseHash() === view && (location.hash === `#/${view}` || (view === 'camp' && !location.hash))) {
      if (route !== view) { route = view; renderRoute(); }
      handleAfterNav(opts);
      return;
    }
    location.hash = `#/${view}`;
    if (route === view) handleAfterNav(opts);
  }

  function handleAfterNav(opts) {
    if (opts && opts.scroll === 'skills') {
      const target = $('#skills');
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (opts && opts.top) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function onRouteChange() {
    closeModal(true);
    stopHold();
    const next = parseHash();
    route = next;
    window.scrollTo(0, 0);
    renderRoute();
  }

  /* ------------------------------------------------------------
     Live DOM sync during strikes
     ------------------------------------------------------------ */

  function syncNodeHud(tierOverride) {
    const def = SKILLS[route];
    if (!def) return;
    const s = state.skills[route];
    const tier = tierOverride || M.tierById(route, s.selected);
    if (!tier) return;
    const hp = ensureNodeHp(route, tier);
    const pct = clamp((hp / tier.hp) * 100, 0, 100);
    const fill = $('#node-hp-fill');
    const text = $('#node-hp-text');
    const bar = $('#node-hp-bar');
    if (fill) {
      fill.style.width = `${pct}%`;
      fill.classList.toggle('is-low', hp / tier.hp <= 0.35);
    }
    if (text) text.textContent = `${hp} / ${tier.hp}`;
    if (bar) bar.setAttribute('aria-valuenow', String(hp));
  }

  function updateNodeHpUi(tier, shownHp) {
    const pct = clamp((shownHp / tier.hp) * 100, 0, 100);
    const fill = $('#node-hp-fill');
    const text = $('#node-hp-text');
    const bar = $('#node-hp-bar');
    if (fill) {
      fill.style.width = `${pct}%`;
      fill.classList.toggle('is-low', shownHp > 0 && pct <= 35);
    }
    if (text) text.textContent = `${Math.max(0, shownHp)} / ${tier.hp}`;
    if (bar) bar.setAttribute('aria-valuenow', String(Math.max(0, shownHp)));
  }

  function syncLive(skillId) {
    const def = SKILLS[skillId];
    const s = state.skills[skillId];
    if (!def || !s) return;
    if (route !== skillId) return;
    const pct = xpPct(s);
    const fill = $('#xp-fill');
    const bar = $('#xp-bar');
    const text = $('#xp-text');
    if (fill) fill.style.width = `${pct.toFixed(1)}%`;
    if (bar) bar.setAttribute('aria-valuenow', String(s.level >= MAX_LEVEL ? 1 : s.xp));
    if (text) text.textContent = s.level >= MAX_LEVEL ? 'Peak reached' : `${fmt(s.xp)} / ${fmt(M.xpToNext(s.level))} XP`;

    const info = unlockProgress(def, s);
    if (info.next) {
      const nf = $('#next-unlock-fill');
      const np = $('#next-unlock-pct');
      if (nf) nf.style.width = `${info.pct}%`;
      if (np) np.textContent = `${info.pct}%`;
    }

    const tier = M.tierById(skillId, s.selected);
    if (tier) {
      const qty = s.resources[tier.id] || 0;
      $$(`[data-owned="${tier.id}"]`).forEach((el) => { el.textContent = fmt(qty); });
    }
  }

  /* ------------------------------------------------------------
     Visual effects
     ------------------------------------------------------------ */

  function spawnPopup(text, cls, opts) {
    const layer = $('#popup-layer');
    if (!layer) return;
    const o = opts || {};
    const el = document.createElement('span');
    el.className = `popup ${cls || ''}`.trim();
    el.textContent = text;
    el.style.left = `calc(50% + ${o.x ?? rand(-55, 55)}px)`;
    el.style.top = `calc(46% + ${o.y ?? rand(-16, 26)}px)`;
    el.style.setProperty('--dx', `${o.dx ?? rand(-22, 22)}px`);
    if (o.color) el.style.color = o.color;
    layer.appendChild(el);
    later(() => el.remove(), 1050);
  }

  function spawnShards(palette) {
    const layer = $('#popup-layer');
    if (!layer) return;
    const colors = [palette.gem, palette.gemLight || palette.gem, palette.base, palette.light || palette.base, palette.glow || palette.gem];
    for (let i = 0; i < 11; i++) {
      const el = document.createElement('i');
      el.className = 'shard';
      const size = rand(6, 13);
      const angle = rand(-Math.PI * 0.95, -Math.PI * 0.05) + (i % 2 === 0 ? 0.45 : -0.45);
      const dist = rand(70, 155);
      el.style.width = `${size}px`;
      el.style.height = `${size * rand(0.65, 1.2)}px`;
      el.style.left = `calc(50% + ${rand(-22, 22)}px)`;
      el.style.top = `calc(46% + ${rand(-18, 18)}px)`;
      el.style.background = pick(colors);
      el.style.setProperty('--tx', `${Math.cos(angle) * dist}px`);
      el.style.setProperty('--ty', `${Math.sin(angle) * dist + 55}px`);
      el.style.setProperty('--rot', `${rand(-260, 260)}deg`);
      layer.appendChild(el);
      later(() => el.remove(), 750);
    }
    const ring = document.createElement('span');
    ring.className = 'ring';
    ring.style.borderColor = palette.glow || palette.gem;
    layer.appendChild(ring);
    later(() => ring.remove(), 600);
  }

  function playStrikeFx(skillId, tier, broke, isCrit) {
    const node = $('#node-btn');
    if (!node) return;
    const index = SKILLS[skillId].tiers.indexOf(tier);
    const palette = M.tierPalette(skillId, index);
    if (broke) {
      node.classList.remove('is-hit', 'is-break', 'is-respawn');
      void node.offsetWidth;
      node.classList.add('is-break');
      spawnShards(palette);
      later(() => {
        if (!node.isConnected || node.dataset.tier !== tier.id) return;
        node.classList.remove('is-break');
        node.classList.add('is-respawn');
        syncNodeHud(tier);
        later(() => node.classList.remove('is-respawn'), 380);
      }, 250);
    } else {
      node.classList.remove('is-hit', 'is-break', 'is-respawn');
      void node.offsetWidth;
      node.classList.add('is-hit');
      if (isCrit) spawnShards(palette);
      later(() => node.classList.remove('is-hit'), 200);
    }
  }

  /* ------------------------------------------------------------
     XP, levels & tiers
     ------------------------------------------------------------ */

  function addXp(skillId, amount) {
    const def = SKILLS[skillId];
    const s = state.skills[skillId];
    const unlocked = [];
    let levels = 0;
    s.xp += amount;
    while (s.level < MAX_LEVEL) {
      const need = M.xpToNext(s.level);
      if (s.xp < need) break;
      s.xp -= need;
      s.level += 1;
      levels += 1;
      const tier = def.tiers.find((t) => t.req === s.level);
      if (tier) {
        unlocked.push(tier);
        s.selected = tier.id;
        runtime.nodeHp[nodeKey(skillId, tier.id)] = tier.hp;
      }
    }
    if (s.level >= MAX_LEVEL) { s.xp = 0; }
    return { levels, unlocked };
  }

  function strike() {
    if (runtime.modalOpen) return;
    const skillId = route;
    const def = SKILLS[skillId];
    if (!def) return;
    const s = state.skills[skillId];
    let tier = M.tierById(skillId, s.selected);
    if (!tier || tier.req > s.level) {
      tier = bestUnlocked(skillId, s.level);
      s.selected = tier.id;
      ensureNodeHp(skillId, tier);
    }
    const key = nodeKey(skillId, tier.id);
    let hp = ensureNodeHp(skillId, tier);
    const isCrit = Math.random() < M.CRIT_CHANCE;
    const baseXp = M.strikeXp(tier, s.tool);
    const xpGain = isCrit ? Math.round(baseXp * 1.5) : baseXp;
    const yieldBase = isCrit ? 2 : 1;
    const dmg = isCrit ? 2 : 1;

    hp = Math.max(0, hp - dmg);
    const broke = hp <= 0;
    let bonus = 0;
    let bonusXp = 0;
    if (broke) {
      bonus = M.breakBonus(tier, s.tool);
      bonusXp = M.breakXp(tier);
      hp = tier.hp;
    }
    runtime.nodeHp[key] = hp;

    const totalItems = yieldBase + bonus;
    s.resources[tier.id] = (s.resources[tier.id] || 0) + totalItems;
    state.stats.strikes += 1;
    state.stats.items += totalItems;
    if (isCrit) state.stats.crits += 1;
    if (broke) state.stats.breaks += 1;

    const levelResult = addXp(skillId, xpGain + bonusXp);

    if (levelResult.unlocked.length > 0) {
      const unlockedTier = levelResult.unlocked[levelResult.unlocked.length - 1];
      runtime.justUnlocked = `${skillId}:${unlockedTier.id}`;
      stopHold();
      saveNow();
      renderRoute();
      sfx('unlock');
      openUnlockModal(skillId, unlockedTier, s.level);
      return;
    }

    if (levelResult.levels > 0) {
      saveNow();
      const next = nextTierFor(skillId, s.level);
      showToast('bolt', `Level ${s.level}!`, `${def.name} reached level ${s.level}. ${next ? `${next.name} unlocks at level ${next.req}.` : 'Every tier is already unlocked.'}`);
      sfx('level');
      renderRoute();
      return;
    }

    saveSoon();
    if (broke) sfx('break');
    if (isCrit) sfx('crit');
    else if (!broke) sfx('hit');

    syncLive(skillId);
    updateNodeHpUi(tier, broke ? 0 : hp);
    playStrikeFx(skillId, tier, broke, isCrit);
    spawnStrikePopups(tier, { isCrit, yieldBase, bonus, xpGain, bonusXp, broke });
  }

  function spawnStrikePopups(tier, r) {
    if (r.isCrit) spawnPopup(`Critical! +${r.yieldBase} ${tier.name}`, 'is-crit', { x: rand(-8, 8), y: -34, dx: rand(-10, 10) });
    else spawnPopup(`+${r.yieldBase} ${tier.name}`, '', { x: rand(-45, 45), y: rand(-8, 20) });
    spawnPopup(`+${r.xpGain} XP`, 'is-xp', { x: rand(-58, 58), y: rand(8, 36), dx: rand(-14, 14) });
    if (r.broke) {
      spawnPopup(`+${r.bonus} bonus ${tier.name}`, 'is-bonus', { x: rand(-35, 35), y: rand(18, 38), dx: rand(-16, 16) });
      spawnPopup(`Node broken! +${r.bonusXp} XP`, 'is-bonus', { x: rand(-20, 20), y: 48, dx: rand(-8, 8) });
    }
  }

  function selectTier(tierId) {
    const def = SKILLS[route];
    if (!def) return;
    const s = state.skills[route];
    const tier = M.tierById(route, tierId);
    if (!tier) return;
    if (tier.req > s.level) {
      sfx('error');
      const card = $(`.tier-card[data-tier="${tierId}"]`);
      if (card) {
        card.classList.remove('is-denied');
        void card.offsetWidth;
        card.classList.add('is-denied');
        later(() => card.classList.remove('is-denied'), 460);
      }
      showToast('lock', `${tier.name} is still locked`, `Reach ${def.name} level ${tier.req} to unlock ${tier.name}. You are level ${s.level}.`);
      return;
    }
    if (s.selected === tier.id) return;
    stopHold();
    s.selected = tier.id;
    ensureNodeHp(route, tier);
    saveNow();
    renderRoute();
    sfx('select');
  }

  function upgradeTool() {
    const def = SKILLS[route];
    if (!def) return;
    const s = state.skills[route];
    const cost = M.toolCost(s.tool);
    if (cost == null) return;
    if (state.gold < cost) {
      sfx('error');
      showToast('coin', 'Not enough gold', `${def.toolName} tempering costs ${fmt(cost)} gold. Sell some goods from your satchel first.`);
      return;
    }
    stopHold();
    state.gold -= cost;
    s.tool += 1;
    saveNow();
    sfx('upgrade');
    showToast('hammer', `${def.toolName} tempered`, `Temper level ${s.tool}: +${Math.round(s.tool * M.TOOL_XP_BONUS * 100)}% strike XP and +${s.tool} bonus ${def.collectionOne}${s.tool === 1 ? '' : 's'} per broken node.`);
    renderRoute();
    syncChrome(true);
    const btn = $('[data-action="upgrade-tool"]');
    if (btn) btn.focus({ preventScroll: true });
  }

  /* ------------------------------------------------------------
     Hold-to-repeat controls
     ------------------------------------------------------------ */

  function stopHold() {
    if (hold.timer) clearInterval(hold.timer);
    hold.timer = null;
    hold.active = false;
    hold.source = null;
  }

  function startHold(source) {
    if (runtime.modalOpen || !SKILLS[route]) return;
    if (hold.active) return;
    hold.active = true;
    hold.source = source || 'pointer';
    strike();
    if (!hold.active) return; // an unlock modal or level-up may have interrupted the first swing
    hold.timer = setInterval(() => {
      if (!hold.active || runtime.modalOpen) return;
      strike();
    }, M.HOLD_MS);
  }

  function bindStage() {
    const node = $('#node-btn');
    const btn = $('#strike-btn');
    if (node) {
      node.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        e.preventDefault();
        try { node.focus({ preventScroll: true }); } catch (err) { /* older browsers */ }
        startHold('pointer');
      });
      node.addEventListener('click', (e) => { if (e.detail === 0) strike(); });
      node.addEventListener('contextmenu', (e) => e.preventDefault());
      node.addEventListener('dragstart', (e) => e.preventDefault());
    }
    if (btn) {
      btn.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        e.preventDefault();
        try { btn.focus({ preventScroll: true }); } catch (err) { /* noop */ }
        startHold('pointer');
      });
      btn.addEventListener('click', (e) => { if (e.detail === 0) strike(); });
    }
  }

  /* ------------------------------------------------------------
     Modal framework
     ------------------------------------------------------------ */

  function modalShell(inner, opts) {
    const o = opts || {};
    return `<div class="modal ${o.className || ''}" role="dialog" aria-modal="true" aria-labelledby="${o.labelledBy || 'modal-title'}" ${o.noAnim ? 'style="animation:none"' : ''}>
      ${inner}
    </div>`;
  }

  function showModal(html, opts) {
    const o = opts || {};
    stopHold();
    runtime.modalOpen = true;
    runtime.modalDismissible = o.dismissible !== false;
    runtime.modalKind = o.kind || null;
    runtime.modalReturnFocus = o.returnFocus || null;
    els.modalRoot.hidden = false;
    els.modalRoot.innerHTML = html;
    later(() => {
      if (!runtime.modalOpen) return;
      const modal = $('.modal', els.modalRoot);
      const target = (modal && ($('[data-autofocus]', modal) || $('button:not([disabled])', modal))) || null;
      if (target) { try { target.focus({ preventScroll: true }); } catch (err) { /* noop */ } }
    }, 30);
  }

  function closeModal(silent) {
    if (!runtime.modalOpen) return;
    const returnSel = runtime.modalReturnFocus;
    const kind = runtime.modalKind;
    runtime.modalOpen = false;
    runtime.modalKind = null;
    runtime.modalDismissible = true;
    runtime.modalReturnFocus = null;
    els.modalRoot.hidden = true;
    els.modalRoot.innerHTML = '';
    if (silent) return;
    let target = returnSel ? $(returnSel) : null;
    if (!target && kind === 'unlock') target = $('#node-btn');
    if (target) { try { target.focus({ preventScroll: true }); } catch (err) { /* noop */ } }
  }

  function unlockModalHtml(skillId, tier, level) {
    const def = SKILLS[skillId];
    const index = def.tiers.indexOf(tier);
    const verb = def.verb;
    return modalShell(`<div class="modal-glow" aria-hidden="true"></div>
      <button class="modal-close" type="button" data-modal-close aria-label="Close unlock window" style="position:absolute;top:14px;right:14px;z-index:3">${icon('close')}</button>
      <div class="unlock-modal-body">
        <span class="unlock-kicker">${icon('sparkle')} New ${def.collectionOne} unlocked</span>
        <div class="unlock-art" aria-hidden="true">${M.nodeArt(skillId, tier, index)}</div>
        <h2 class="unlock-title" id="modal-title">Level ${level} —<br><em>${tier.name}</em> awaits</h2>
        <p class="unlock-copy">Your ${def.name} skill reached level ${level}, revealing ${tier.name} in the ${def.sceneLabel}. ${def.tierBlurbs[index] || ''} It is now your active ${def.collectionOne}.</p>
        <div class="unlock-stats">
          <span><strong>+${M.strikeXp(tier, state.skills[skillId].tool)} XP</strong> per strike</span>
          <span><strong>${tier.hp} integrity</strong> per node</span>
          <span><strong>${tier.value} gold</strong> each</span>
        </div>
        <button class="btn btn-primary" type="button" data-modal-close data-autofocus>${icon(def.icon)} ${verb} ${tier.name} <span aria-hidden="true">→</span></button>
      </div>`, { className: 'is-unlock', kind: 'unlock', returnFocus: '#node-btn', labelledBy: 'modal-title' });
  }

  function openUnlockModal(skillId, tier, level) {
    showModal(unlockModalHtml(skillId, tier, level), { kind: 'unlock', returnFocus: '#node-btn' });
  }

  /* ------------------------------------------------------------
     Satchel
     ------------------------------------------------------------ */

  function satchelHtml() {
    const inv = getInventory();
    const count = inv.reduce((a, g) => a + g.count, 0);
    const value = inv.reduce((a, g) => a + g.value, 0);
    const groups = inv.filter((g) => g.rows.length > 0).map((g) => {
      const rows = g.rows.map((r) => `<div class="satchel-row">
        <span class="satchel-icon" aria-hidden="true">${M.nodeArt(g.skill.id, r.tier, r.index)}</span>
        <div class="satchel-row-info"><strong>${r.tier.name}</strong><span>${fmt(r.qty)} × ${r.value} gold · ${g.skill.name}</span></div>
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
          Head into the mines, the grove, or the glade and gather some goods. You can sell everything here for gold.
        </div>`
      : `<div class="satchel-summary">
          <div><span>${fmt(count)} goods · ${fmt(count)} items in satchel</span><strong>${fmt(value)} gold</strong></div>
          <button class="btn btn-gold" type="button" data-sell-all ${value <= 0 ? 'disabled' : ''} data-autofocus>${icon('coin')} Sell everything</button>
        </div>
        <div class="satchel-groups">${groups}</div>`;

    return modalShell(`<div class="modal-head">
        <div><span class="eyebrow"><span class="dot"></span>Satchel</span><h2 id="modal-title">Gathered goods</h2></div>
        <button class="modal-close" type="button" data-modal-close aria-label="Close satchel">${icon('close')}</button>
      </div>
      <div class="modal-body">${content}
        <p class="satchel-foot">Gold buys tool tempers at the Guild Smithy inside each skill. Goods keep their value forever.</p>
      </div>`, { className: 'is-wide', kind: 'satchel', returnFocus: '#satchel-btn', noAnim: runtime.modalKind === 'satchel' });
  }

  function openSatchel(refresh) {
    stopHold();
    runtime.modalReturnFocus = '#satchel-btn';
    const html = satchelHtml();
    runtime.modalKind = 'satchel';
    runtime.modalOpen = true;
    runtime.modalDismissible = true;
    els.modalRoot.hidden = false;
    els.modalRoot.innerHTML = html;
    bindSatchel();
    if (!refresh) {
      later(() => {
        if (runtime.modalOpen && runtime.modalKind === 'satchel') {
          const t = $('[data-autofocus]', els.modalRoot) || $('.modal-close', els.modalRoot);
          if (t) { try { t.focus({ preventScroll: true }); } catch (err) { /* noop */ } }
        }
      }, 30);
    }
  }

  function bindSatchel() {
    $$('[data-sell-item]', els.modalRoot).forEach((btn) => {
      btn.addEventListener('click', () => sellItem(btn.dataset.sellItem));
    });
    const all = $('[data-sell-all]', els.modalRoot);
    if (all) all.addEventListener('click', sellAll);
  }

  function sellItem(key) {
    const parts = String(key).split(':');
    const skillId = parts[0];
    const tierId = parts[1];
    const def = SKILLS[skillId];
    const s = state.skills[skillId];
    const tier = M.tierById(skillId, tierId);
    if (!def || !s || !tier) return;
    const qty = s.resources[tierId] || 0;
    if (qty <= 0) return;
    const gain = qty * tier.value;
    s.resources[tierId] = 0;
    state.gold += gain;
    state.stats.goldEarned += gain;
    saveNow();
    sfx('coin');
    syncChrome(true);
    showToast('coin', 'Sold!', `${fmt(qty)}× ${tier.name} → +${fmt(gain)} gold.`, 'gold');
    openSatchel(true);
    refreshBackground();
  }

  function sellAll() {
    const inv = getInventory();
    const count = inv.reduce((a, g) => a + g.count, 0);
    const value = inv.reduce((a, g) => a + g.value, 0);
    if (count <= 0 || value <= 0) return;
    inv.forEach((g) => {
      g.rows.forEach((r) => { state.skills[g.skill.id].resources[r.tier.id] = 0; });
    });
    state.gold += value;
    state.stats.goldEarned += value;
    saveNow();
    sfx('coin');
    syncChrome(true);
    showToast('coin', 'Satchel sold!', `${fmt(count)} goods → +${fmt(value)} gold.`, 'gold');
    openSatchel(true);
    refreshBackground();
  }

  function refreshBackground() {
    // Keep the view beneath the modal in sync without disturbing modal focus.
    if (!runtime.modalOpen) return;
    const activeKind = runtime.modalKind;
    if (SKILLS[route] && activeKind === 'satchel') {
      const y = window.scrollY;
      renderRoute();
      window.scrollTo(0, y);
    }
  }

  /* ------------------------------------------------------------
     Help & reset
     ------------------------------------------------------------ */

  function openHelp() {
    const html = modalShell(`<div class="modal-head">
        <div><span class="eyebrow"><span class="dot"></span>Field guide</span><h2 id="modal-title">How to play</h2></div>
        <button class="modal-close" type="button" data-modal-close aria-label="Close how to play">${icon('close')}</button>
      </div>
      <div class="modal-body">
        <div class="help-steps">
          <div class="help-step"><span class="help-num">1</span><div><strong>Choose a trade from the top bar</strong><p>The green pickaxe opens Mining, where Iron is always the first ore. Timber and Herbs work the same way with their own tiers.</p></div></div>
          <div class="help-step"><span class="help-num">2</span><div><strong>Swing, and keep swinging</strong><p>Click and hold the node, hold the action button, or hold <kbd>Space</kbd>. Release to stop. Each strike deals one damage; a critical strike deals two, gives extra goods, and boosts XP.</p></div></div>
          <div class="help-step"><span class="help-num">3</span><div><strong>Every 5 levels unlocks a new tier</strong><p>Level 1 starts with Iron. At levels 5, 10, 15, 20, and 25 a rarer ore — Silver, Gold, Mithril, Adamantite, then Runite — is revealed and selected for you.</p></div></div>
          <div class="help-step"><span class="help-num">4</span><div><strong>Break nodes, sell goods, temper tools</strong><p>Emptying a node's integrity bar breaks it and grants bonus goods plus a burst of XP. Sell goods in your satchel for gold, then buy tool tempers in the Guild Smithy for more XP and even bigger break bonuses.</p></div></div>
        </div>
        <div class="help-shortcuts">
          <span><kbd>Space</kbd> hold to keep swinging</span>
          <span><kbd>Enter</kbd> single strike on the focused node</span>
          <span><kbd>Esc</kbd> close a window</span>
          <span>Progress saves automatically in this browser.</span>
        </div>
        <div class="help-reset">
          <p>Want a clean slate? This erases all levels, goods, gold, and tool tempers.</p>
          <button class="btn btn-danger btn-sm" type="button" data-reset-request>Reset progress</button>
        </div>
      </div>`, { kind: 'help', returnFocus: '#help-btn', labelledBy: 'modal-title' });
    showModal(html, { kind: 'help', returnFocus: '#help-btn' });
    const reset = $('[data-reset-request]', els.modalRoot);
    if (reset) reset.addEventListener('click', openResetConfirm);
  }

  function openResetConfirm() {
    const html = modalShell(`<div class="modal-head">
        <div><span class="eyebrow" style="color:var(--danger)"><span class="dot" style="background:var(--danger);box-shadow:0 0 10px var(--danger)"></span>Careful now</span><h2 id="modal-title">Erase your guild?</h2></div>
        <button class="modal-close" type="button" data-modal-close aria-label="Close reset confirmation">${icon('close')}</button>
      </div>
      <div class="modal-body">
        <p class="info-desc" style="font-size:.9rem">This will permanently erase your saved progress: every level, all gathered goods, your gold, and every tool temper. There is no undo.</p>
        <div class="modal-actions">
          <button class="btn btn-ghost" type="button" data-modal-close data-autofocus>Keep my guild</button>
          <button class="btn btn-danger" type="button" data-confirm-reset>Erase everything</button>
        </div>
      </div>`, { kind: 'reset', returnFocus: '#help-btn', labelledBy: 'modal-title' });
    showModal(html, { kind: 'reset', returnFocus: '#help-btn' });
    const confirmBtn = $('[data-confirm-reset]', els.modalRoot);
    if (confirmBtn) confirmBtn.addEventListener('click', resetProgress);
  }

  function resetProgress() {
    state = M.freshState();
    runtime.nodeHp = {};
    runtime.justUnlocked = null;
    saveNow();
    closeModal(true);
    els.view.innerHTML = '';
    if (parseHash() !== 'camp') {
      location.hash = '#/camp';
    } else {
      route = 'camp';
      renderRoute();
    }
    syncChrome();
    showToast('sprout', 'A fresh start', 'Your guild progress has been reset. Iron is waiting in the mines.');
  }

  /* ------------------------------------------------------------
     Global events
     ------------------------------------------------------------ */

  function handleModalKeydown(e) {
    if (!runtime.modalOpen) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      if (runtime.modalDismissible) closeModal();
      return;
    }
    if (e.key === 'Tab') {
      const modal = $('.modal', els.modalRoot);
      if (!modal) return;
      const focusables = $$('button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])', modal).filter((el) => el.offsetParent !== null || el === document.activeElement);
      if (focusables.length === 0) { e.preventDefault(); return; }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && (document.activeElement === first || !modal.contains(document.activeElement))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (document.activeElement === last || !modal.contains(document.activeElement))) {
        e.preventDefault();
        first.focus();
      }
    }
  }

  function onKeyDown(e) {
    if (runtime.modalOpen) { handleModalKeydown(e); return; }
    if (e.code !== 'Space' || e.repeat) return;
    if (!SKILLS[route]) return;
    const target = e.target;
    const isStageControl = target && target.closest && target.closest('#node-btn, #strike-btn');
    const interactive = target && target.closest && target.closest('button, a, input, textarea, select, summary, [contenteditable="true"]');
    if (interactive && !isStageControl) return;
    e.preventDefault();
    startHold('key');
  }

  function onKeyUp(e) {
    if (e.code === 'Space' && hold.active && hold.source === 'key') {
      if (runtime.modalOpen) return;
      e.preventDefault();
      stopHold();
    }
  }

  function bindGlobalEvents() {
    window.addEventListener('hashchange', onRouteChange);

    // Static top bar buttons
    $$('[data-view]').forEach((btn) => {
      if (btn.closest('#view') || btn.closest('#modal-root')) return;
      btn.addEventListener('click', () => navigate(btn.dataset.view, { top: btn.classList.contains('brand') }));
    });
    els.satchelBtn.addEventListener('click', () => { if (!runtime.modalOpen) { sfx('select'); openSatchel(false); } });
    els.helpBtn.addEventListener('click', () => { if (!runtime.modalOpen) { sfx('select'); openHelp(); } });
    els.soundBtn.addEventListener('click', () => {
      state.settings.sound = !state.settings.sound;
      saveNow();
      syncChrome();
      if (state.settings.sound) sfx('coin');
      showToast(state.settings.sound ? 'sparkle' : 'info', state.settings.sound ? 'Sound on' : 'Sound off', state.settings.sound ? 'Swing, level, and coin sounds are back.' : 'The deepwood is quiet for now.');
    });

    // View delegation (base + dynamic content)
    els.view.addEventListener('click', (e) => {
      const viewBtn = e.target.closest('[data-view]');
      if (viewBtn) {
        e.preventDefault();
        const navOpts = viewBtn.dataset.scroll ? { scroll: viewBtn.dataset.scroll } : { top: true };
        navigate(viewBtn.dataset.view, navOpts);
        return;
      }
      const actionBtn = e.target.closest('[data-action]');
      if (!actionBtn) return;
      const action = actionBtn.dataset.action;
      if (action === 'select-tier') selectTier(actionBtn.dataset.tier);
      else if (action === 'upgrade-tool') upgradeTool();
    });
    els.view.addEventListener('scroll', () => {}, { passive: true });

    // Modal delegation (closing)
    els.modalRoot.addEventListener('click', (e) => {
      if (e.target === els.modalRoot) {
        if (runtime.modalDismissible) closeModal();
        return;
      }
      const closer = e.target.closest('[data-modal-close]');
      if (closer) {
        e.preventDefault();
        closeModal();
      }
    });

    // Hold release and keyboard controls
    window.addEventListener('pointerup', () => { if (hold.active && hold.source === 'pointer') stopHold(); });
    window.addEventListener('pointercancel', () => { if (hold.active && hold.source === 'pointer') stopHold(); });
    window.addEventListener('blur', stopHold);
    document.addEventListener('visibilitychange', () => { if (document.hidden) stopHold(); });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('pagehide', () => { stopHold(); if (saveTimer) saveNow(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && saveTimer) saveNow(); });
  }

  /* ------------------------------------------------------------
     Boot
     ------------------------------------------------------------ */

  function init() {
    els = {
      view: $('#view'),
      topGold: $('#top-gold'),
      goldChip: $('.gold-chip'),
      satchelBtn: $('#satchel-btn'),
      soundBtn: $('#sound-btn'),
      helpBtn: $('#help-btn'),
      modalRoot: $('#modal-root'),
      toastStack: $('#toast-stack')
    };
    if (!els.view) return;
    route = parseHash();
    bindGlobalEvents();
    renderRoute();
    if (!window.location.hash) {
      try { history.replaceState(null, '', '#/camp'); } catch (err) { /* file:// may restrict history */ }
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  // Small public surface for debugging and automated checks.
  window.MosswordGame = {
    get state() { return state; },
    get route() { return route; },
    strike, navigate, selectTier, upgradeTool, openSatchel, openHelp, resetProgress,
    saveNow, xpPct
  };
})();
