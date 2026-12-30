/* ============================================================
   MOSSWORD — interface controller, inventory actions & modals
   ============================================================ */
(function () {
  'use strict';

  const M = window.Mossword;
  const App = window.MosswordApp;
  const C = App.core;
  const V = App.views;

  const {
    SKILLS, SKILL_ORDER, STYLES, STYLE_ORDER, FOES, FOE_BY_ID, ITEMS, POTIONS, POTION_ORDER,
    GEAR_SLOTS, EQUIP_SLOTS, SLOT_TYPE, SLOT_LABEL, icon, fmt, MAX_LEVEL
  } = M;
  const { $, $$, esc, later, clearFxTimers, clamp, rand, pick, sfx, saveNow, showToast } = C;
  const syncChrome = V.syncChrome;

  let hiddenAt = 0;
  let engineOn = false;
  const engineTimers = [];
  const pendingUnlocks = [];

  /* ------------------------------------------------------------
     Routing
     ------------------------------------------------------------ */

  function parseHash() {
    const raw = (location.hash || '').replace(/^#\/?/, '').toLowerCase();
    if (SKILLS[raw] || raw === 'camp' || raw === 'combat' || raw === 'inventory' || raw === 'leaderboard' || raw === 'navigation') return raw;
    return 'camp';
  }

  function viewTitle(route) {
    if (route === 'camp') return 'Mossword — Deepwood Guild';
    if (route === 'combat') return 'Combat — Mossword';
    if (route === 'inventory') return 'Inventory — Mossword';
    if (route === 'leaderboard') return 'Leaderboard — Mossword';
    if (route === 'navigation') return 'Sailing — Mossword';
    return `${SKILLS[route].name} — Mossword`;
  }

  function renderRoute(opts) {
    const o = opts || {};
    const route = C.route;
    let html;
    if (route === 'camp') html = V.campView();
    else if (route === 'combat') html = V.combatView();
    else if (route === 'inventory') html = V.inventoryView();
    else if (route === 'navigation') html = V.navigationView ? V.navigationView() : '';
    else if (route === 'leaderboard') html = V.boardView ? V.boardView() : '';
    else html = V.skillView(route);
    C.els.view.innerHTML = html;
    C.els.view.classList.remove('view-enter');
    if (o.animate !== false) {
      void C.els.view.offsetWidth;
      C.els.view.classList.add('view-enter');
    }
    document.title = viewTitle(route);
    hideTip();
    syncChrome();
    updateClocks();
    if (route === 'navigation') { updateNavHud(); startNavExplore(); }
    else stopNavExplore();
  }

  function renderPreservingScroll() {
    const y = window.scrollY;
    renderRoute({ animate: false });
    window.scrollTo(0, y);
  }

  function handleAfterNav(opts) {
    if (opts && opts.scroll === 'skills') {
      const target = $('#skills');
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (opts && opts.top) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function navigate(view, opts) {
    if (!SKILLS[view] && view !== 'camp' && view !== 'combat' && view !== 'inventory' && view !== 'leaderboard' && view !== 'navigation') view = 'camp';
    if (parseHash() === view) {
      if (C.route !== view) { C.setRoute(view); renderRoute(); }
      handleAfterNav(opts);
      return;
    }
    location.hash = `#/${view}`;
  }

  function onRouteChange() {
    closeModal(true);
    const next = parseHash();
    C.setRoute(next);
    window.scrollTo(0, 0);
    renderRoute();
  }

  /* ------------------------------------------------------------
     Visual effects & live DOM sync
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
    later(() => el.remove(), 1100);
  }

  function spawnShards(palette) {
    const layer = $('#popup-layer');
    if (!layer) return;
    const colors = [palette.gem, palette.gemLight || palette.gem, palette.base, palette.light || palette.base, palette.glow || palette.gem].filter(Boolean);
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
      later(() => el.remove(), 800);
    }
    const ring = document.createElement('span');
    ring.className = 'ring';
    ring.style.borderColor = palette.glow || palette.gem;
    layer.appendChild(ring);
    later(() => ring.remove(), 650);
  }

  function updateNodeHpUi(tier, shownHp) {
    const pct = clamp((shownHp / tier.hp) * 100, 0, 100);
    const fill = $('#node-hp-fill');
    const bar = $('#node-hp-bar');
    if (fill) {
      fill.style.width = `${pct}%`;
      fill.classList.toggle('is-low', shownHp > 0 && pct <= 35);
    }
    if (bar) bar.setAttribute('aria-valuenow', String(Math.max(0, shownHp)));
  }

  function syncNodeHudCurrent() {
    const skillId = C.route;
    if (!SKILLS[skillId]) return;
    const s = C.state.skills[skillId];
    const tier = M.tierById(skillId, s.selected);
    if (!tier) return;
    updateNodeHpUi(tier, C.ensureNodeHp(skillId, tier));
  }

  function syncGatherStatsUi(skillId) {
    if (C.route !== skillId || !SKILLS[skillId]) return;
    const def = SKILLS[skillId];
    const s = C.state.skills[skillId];
    const pct = C.xpPct(s);
    const need = M.xpToNext(s.level);
    const fill = $('#xp-fill');
    const bar = $('#xp-bar');
    const text = $('#xp-text');
    const lvl = $('#skill-level-num');
    if (lvl) lvl.textContent = String(s.level);
    if (fill) fill.style.width = `${pct.toFixed(1)}%`;
    if (bar) {
      bar.setAttribute('aria-valuenow', String(s.level >= MAX_LEVEL ? 1 : s.xp));
      bar.setAttribute('aria-valuemax', String(need || 1));
    }
    if (text) text.textContent = s.level >= MAX_LEVEL ? 'Peak reached' : `${fmt(s.xp)} / ${fmt(need)} XP`;

    const info = C.unlockProgress(def, s);
    const nf = $('#next-unlock-fill');
    const np = $('#next-unlock-pct');
    if (nf && info.next) nf.style.width = `${info.pct}%`;
    if (np && info.next) np.textContent = `${info.pct}%`;

    Object.keys(s.resources).forEach((tierId) => {
      const qty = s.resources[tierId] || 0;
      $$(`[data-owned="${tierId}"]`).forEach((el) => { el.textContent = fmt(qty); });
    });
    const satchelTotal = $('[data-satchel-total]');
    if (satchelTotal) {
      let sum = 0;
      Object.keys(s.resources).forEach((tierId) => { sum += s.resources[tierId] || 0; });
      satchelTotal.textContent = fmt(sum);
    }
    // Processing skills also show their source-satchel counts live.
    $$('[data-input-own]').forEach((el) => {
      const parts = el.dataset.inputOwn.split(':');
      const src = C.state.skills[parts[0]];
      if (src) el.textContent = fmt((src.resources && src.resources[parts[1]]) || 0);
    });
    $$('[data-input-row]').forEach((el) => {
      const parts = el.dataset.inputRow.split(':');
      const src = C.state.skills[parts[0]];
      if (!src) return;
      const have = (src.resources && src.resources[parts[1]]) || 0;
      el.classList.toggle('is-short', have < (Number(el.dataset.inputNeed) || 0));
    });
  }

  function syncCombatLive() {
    if (C.route !== 'combat') return;
    const state = C.state;
    const c = state.combat;
    const stats = M.combatStats(state);
    const foe = FOE_BY_ID[c.foe] || FOES[0];
    const hp = clamp(Math.round(c.hp), 1, stats.maxHp);
    const hpPct = clamp((hp / stats.maxHp) * 100, 0, 100);
    const ehp = clamp(Math.round(c.enemyHp), 1, foe.hp);
    const ehpPct = clamp((ehp / foe.hp) * 100, 0, 100);
    const pFill = $('#player-hp-fill');
    const pText = $('#player-hp-text');
    const pBar = $('#player-hp-bar');
    if (pFill) { pFill.style.width = `${hpPct.toFixed(1)}%`; pFill.classList.toggle('is-low', hpPct <= 35); }
    if (pText) pText.textContent = `${fmt(hp)} / ${fmt(stats.maxHp)} HP`;
    if (pBar) { pBar.setAttribute('aria-valuenow', String(hp)); pBar.setAttribute('aria-valuemax', String(stats.maxHp)); }
    const eFill = $('#enemy-hp-fill');
    const eText = $('#enemy-hp-text');
    const eBar = $('#enemy-hp-bar');
    if (eFill) eFill.style.width = `${ehpPct.toFixed(1)}%`;
    if (eText) eText.textContent = `${fmt(ehp)} / ${fmt(foe.hp)}`;
    if (eBar) eBar.setAttribute('aria-valuenow', String(ehp));

    const styleId = stats.styleId;
    const skill = c.skills[styleId];
    const need = M.xpToNext(skill.level);
    const xpFill = $('#combat-xp-fill');
    const xpText = $('#combat-xp-text');
    const xpBar = $('#combat-xp-bar');
    const xpLvl = $('#combat-style-level');
    if (xpFill) xpFill.style.width = `${C.xpPct(skill).toFixed(1)}%`;
    if (xpText) xpText.textContent = skill.level >= MAX_LEVEL ? 'Peak reached' : `${fmt(skill.xp)} / ${fmt(need)} XP`;
    if (xpBar) { xpBar.setAttribute('aria-valuenow', String(skill.level >= MAX_LEVEL ? 1 : skill.xp)); xpBar.setAttribute('aria-valuemax', String(need || 1)); }
    if (xpLvl) xpLvl.textContent = String(skill.level);

    ['potion1', 'potion2'].forEach((slotId, i) => {
      const id = state.inventory.equipped[slotId];
      const count = id && POTIONS[id] ? (state.inventory.potions[id] || 0) : 0;
      const el = $(`#belt-mini-${i + 1}`);
      if (el) el.textContent = count > 0 ? String(count) : '–';
      const parent = el ? el.parentElement : null;
      if (parent) parent.title = id && POTIONS[id] ? `${POTIONS[id].name} ×${count}` : `Potion ${i === 0 ? 'I' : 'II'} empty`;
    });
  }

  function playGatherFx(r) {
    const node = $('#node-btn');
    if (!node) return;
    const def = SKILLS[r.skillId];
    const index = def.tiers.indexOf(r.tier);
    const palette = M.tierPalette(r.skillId, Math.max(0, index));
    if (r.broke) {
      node.classList.remove('is-hit', 'is-break', 'is-respawn');
      void node.offsetWidth;
      node.classList.add('is-break');
      spawnShards(palette);
      later(() => {
        if (!node.isConnected || node.dataset.tier !== r.tierId) return;
        node.classList.remove('is-break');
        node.classList.add('is-respawn');
        syncNodeHudCurrent();
        later(() => node.classList.remove('is-respawn'), 380);
      }, 250);
    } else {
      node.classList.remove('is-hit', 'is-break', 'is-respawn');
      void node.offsetWidth;
      node.classList.add('is-hit');
      if (r.isCrit) spawnShards(palette);
      later(() => node.classList.remove('is-hit'), 200);
    }
  }

  function playCombatFx(r) {
    const style = STYLES[r.styleId] || STYLES.swords;
    const palette = { gem: style.accent, gemLight: '#ffffff', base: style.accent, light: style.accent, glow: style.accent };
    const foeEl = $('#foe-art');
    if (foeEl) {
      foeEl.classList.remove('is-hit', 'is-crit-hit', 'is-defeated', 'is-respawn');
      void foeEl.offsetWidth;
      if (r.enemyDefeated) {
        foeEl.classList.add('is-defeated');
        spawnShards(palette);
        later(() => {
          if (!foeEl.isConnected) return;
          foeEl.classList.remove('is-defeated');
          foeEl.classList.add('is-respawn');
          later(() => foeEl.classList.remove('is-respawn'), 360);
        }, 300);
      } else {
        foeEl.classList.add('is-hit');
        if (r.crit) { foeEl.classList.add('is-crit-hit'); spawnShards(palette); }
        later(() => foeEl.classList.remove('is-hit', 'is-crit-hit'), 260);
      }
    }
    const player = $('#player-hud');
    if (player && (r.enemyHit > 0 || r.defeated)) {
      player.classList.remove('is-hit', 'is-defeated');
      void player.offsetWidth;
      player.classList.add(r.defeated ? 'is-defeated' : 'is-hit');
      later(() => player.classList.remove('is-hit', 'is-defeated'), 320);
    }
  }

  function spawnGatherPopups(r) {
    if (r.isCrit) spawnPopup(`Critical! +${r.yieldBase} ${r.tierName}`, 'is-crit', { x: rand(-8, 8), y: -34, dx: rand(-10, 10) });
    else spawnPopup(`+${r.yieldBase} ${r.tierName}`, '', { x: rand(-45, 45), y: rand(-8, 20) });
    spawnPopup(`+${r.xpGain} XP`, 'is-xp', { x: rand(-58, 58), y: rand(8, 36), dx: rand(-14, 14) });
    if (r.broke) {
      spawnPopup(`+${r.bonus} bonus ${r.tierName}`, 'is-bonus', { x: rand(-35, 35), y: rand(18, 38), dx: rand(-16, 16) });
      spawnPopup(`Node broken! +${r.bonusXp} XP`, 'is-bonus', { x: rand(-20, 20), y: 48, dx: rand(-8, 8) });
    }
  }

  function spawnCombatPopups(r) {
    if (r.potionUsed) spawnPopup(`+${r.potionUsed.heal} HP potion`, 'is-heal', { x: rand(-10, 10), y: 112, dx: rand(-8, 8) });
    if (r.lifesteal > 0) spawnPopup(`+${r.lifesteal} HP siphon`, 'is-heal', { x: rand(-30, 30), y: 68, dx: rand(-8, 8) });
    if (r.crit) spawnPopup(`Critical! −${r.dmg}`, 'is-crit', { x: rand(-10, 10), y: -64, dx: rand(-12, 12) });
    else spawnPopup(`−${r.dmg}`, 'is-dmg', { x: rand(-44, 44), y: rand(-58, -36), dx: rand(-14, 14) });
    if (r.enemyDefeated) {
      spawnPopup(`Defeated! +${fmt(r.goldGain)}g · +${fmt(r.xpGain)} XP`, 'is-kill', { x: 0, y: -96, dx: rand(-10, 10) });
      if (r.gearDrop) spawnPopup(`${r.gearDrop.salvaged ? 'Pack full — sold' : 'Found'} ${r.gearDrop.name}${r.gearDrop.salvaged ? ` +${r.gearDrop.value}g` : ''}`, 'is-loot', { x: rand(-20, 20), y: 10, dx: rand(-8, 8) });
      if (r.potionDrop) spawnPopup(`Found ${r.potionDrop.name}`, 'is-potion', { x: rand(-30, 30), y: 36, dx: rand(-8, 8) });
    }
    if (r.enemyHit > 0) spawnPopup(`−${r.enemyHit} HP`, 'is-hurt', { x: rand(-20, 20), y: 148, dx: rand(-8, 8) });
    if (r.defeated) spawnPopup(`Defeated! −${fmt(r.goldLost)} gold`, 'is-hurt', { x: 0, y: 30, dx: 0 });
  }

  /* ------------------------------------------------------------
     Live tick handling
     ------------------------------------------------------------ */

  function queueUnlock(skillId, tierId, level) {
    const key = `${skillId}:${tierId}`;
    if (pendingUnlocks.some((u) => u.key === key)) return;
    pendingUnlocks.push({ key, skillId, tierId, level });
  }

  function queueUnlocksFromResults(results) {
    results.forEach((r) => {
      if (r.kind === 'gather' && r.unlocked && r.unlocked.length) {
        r.unlocked.forEach((t) => queueUnlock(r.skillId, t.id, t.req));
      }
    });
  }

  function queueUnlocksFromOffline(summary) {
    if (!summary) return;
    Object.keys(summary.gather).forEach((skillId) => {
      summary.gather[skillId].unlocks.forEach((u) => queueUnlock(skillId, u.tierId, u.level));
    });
  }

  function newFoeAtLevel(level) {
    return FOES.find((f) => f.req === level) || null;
  }

  function summarizeCatchUp(results) {
    let xp = 0, items = 0, gold = 0, kills = 0, breaks = 0;
    results.forEach((r) => {
      if (r.kind === 'gather') {
        xp += r.xpGain + r.bonusXp; items += r.totalItems; if (r.broke) breaks += 1;
      } else {
        xp += r.xpGain; gold += r.goldGain; kills += r.kills;
      }
    });
    const parts = [`+${fmt(xp)} XP`];
    if (items > 0) parts.push(`+${fmt(items)} goods`);
    if (breaks > 0) parts.push(`${breaks} node${breaks === 1 ? '' : 's'} broken`);
    if (kills > 0) parts.push(`${kills} foe${kills === 1 ? '' : 's'} defeated`);
    if (gold > 0) parts.push(`+${fmt(gold)} gold`);
    return parts.join(' · ');
  }

  function handleLiveTicks(results) {
    if (!results || !results.length) return;
    const state = C.state;
    queueUnlocksFromResults(results);

    if (results.length > 1) {
      const structural = results.some((r) => r.leveled || (r.unlocked && r.unlocked.length) || needsRerender(r));
      const goldGain = results.reduce((s, r) => s + (r.goldGain || 0), 0);
      if (structural) renderPreservingScroll(); else syncLiveFromState(results[results.length - 1]);
      syncChrome(goldGain > 0);
      pulseTaskBanner();
      const blocked = results.find((r) => r.blocked);
      if (blocked) blockedToast(blocked);
      if (!runtimeModalQuiet()) showToast('hourglass', `Caught up on ${results.length} idle actions`, summarizeCatchUp(results));
      flushUnlocks();
      return;
    }

    const r = results[0];
    const modalQuiet = runtimeModalQuiet();
    const unlockedTier = r.kind === 'gather' && r.unlocked && r.unlocked.length > 0;
    const structural = r.leveled || unlockedTier || needsRerender(r);

    if (structural) renderPreservingScroll();

    // Visual + audio feedback belongs to the skill that is actually being
    // trained: a mining tick never animates the butcher's block you happen
    // to be looking at. The task banner pulses instead.
    if (!modalQuiet) {
      if (r.kind === 'gather') {
        if (r.blocked) {
          blockedToast(r);
        } else if (C.route === r.skillId) {
          if (r.broke) sfx('break'); else if (r.isCrit) sfx('crit'); else sfx('hit');
          spawnGatherPopups(r);
          if (!unlockedTier) playGatherFx(r);
        } else {
          pulseTaskBanner();
        }
      } else if (C.route === 'combat') {
        if (r.defeated) sfx('error');
        else if (r.enemyDefeated) sfx('break');
        else {
          sfx('foe-' + r.foeId);
          if (r.crit) sfx('crit');
        }
        if (r.potionUsed) sfx('potion');
        spawnCombatPopups(r);
        playCombatFx(r);
      } else {
        pulseTaskBanner();
      }
    } else {
      pulseTaskBanner();
    }

    syncLiveFromState(r, unlockedTier);

    // Toasts for notable outcomes
    if (r.kind === 'gather') {
      if (r.leveled && !unlockedTier) {
        const def = SKILLS[r.skillId];
        const next = C.nextTierFor(r.skillId, r.levelAfter);
        showToast('bolt', `Level ${r.levelAfter}!`, `${def.name} reached level ${r.levelAfter}. ${next ? `${next.name} unlocks at level ${next.req}.` : 'Every tier is already unlocked.'}`);
        sfx('level');
      }
    } else {
      if (r.leveled) {
        const newFoe = newFoeAtLevel(r.styleLevel);
        showToast('bolt', `${r.styleName} level ${r.styleLevel}!`, `${r.styleName} is now level ${r.styleLevel}.${newFoe ? ` New quarry available: ${newFoe.name}.` : ' Keep training to unlock tougher quarry.'}`);
        sfx('level');
      }
      if (r.defeated) {
        showToast('skull', 'Defeated — but not done', `You were overcome by ${r.foeName}${r.goldLost > 0 ? ` and lost ${fmt(r.goldLost)} gold` : ''}. You wake at full health to fight again.`);
      }
      if (r.gearDrop) {
        showToast('pack', 'Gear found', `${r.gearDrop.name} (${r.gearDrop.rarity}) ${r.gearDrop.salvaged ? `could not fit in your pack and sold for ${r.gearDrop.value} gold.` : 'was added to your pack.'}`);
      }
      if (r.potionDrop) {
        showToast('potion', 'Potion found', `${r.potionDrop.name} was added to your pack.`);
      }
      syncChrome(!!(r.goldGain || (r.gearDrop && r.gearDrop.salvaged)));
    }

    flushUnlocks();
  }

  function runtimeModalQuiet() { return C.runtime.modalOpen; }

  // Every completed interval pulses the running-task banner: a quick flash
  // on the bar and a little hop from the task icon, wherever you are.
  function pulseTaskBanner() {
    const banner = $('.task-banner');
    if (!banner) return;
    banner.classList.remove('is-tick');
    void banner.offsetWidth;
    banner.classList.add('is-tick');
    later(() => banner.classList.remove('is-tick'), 720);
  }

  const blockedToastAt = {};
  function blockedToast(r) {
    if (!r || !r.blocked || !r.missing || !r.missing.length) return;
    const key = r.skillId;
    const now = Date.now();
    if (now - (blockedToastAt[key] || 0) < 30000) return;
    blockedToastAt[key] = now;
    const m = r.missing[0];
    showToast('info', `Out of ${m.name}`, `Your ${SKILLS[r.skillId].name} task needs ${m.need} × ${m.name} per action. It keeps waiting and resumes the moment your satchel has more.`);
  }

  function needsRerender(r) {
    // The camp overview shows live task, haul, XP and purse values, so refresh it on every tick.
    if (C.route === 'camp') return true;
    if (C.route === 'inventory') {
      return r.kind === 'combat' && !!(r.gearDrop || r.potionDrop || r.potionUsed || r.defeated);
    }
    return false;
  }

  function syncLiveFromState(r, afterUnlock) {
    const route = C.route;
    if (r && r.kind === 'gather') {
      if (route === r.skillId) {
        syncGatherStatsUi(r.skillId);
        if (!afterUnlock) {
          const s = C.state.skills[r.skillId];
          const tier = M.tierById(r.skillId, r.tierId) || C.bestUnlocked(r.skillId, s.level);
          if (tier) updateNodeHpUi(tier, r.broke ? 0 : C.ensureNodeHp(r.skillId, tier));
        } else {
          syncNodeHudCurrent();
        }
      }
      return;
    }
    if (route === 'combat') {
      // Re-rendering already refreshed everything; otherwise update the live HUD.
      if (!afterUnlock) syncCombatLive();
    } else if (route === 'camp' || route === 'inventory') {
      // Structural changes already re-rendered; gold is synced by the caller.
      if (!r) updateClocks();
    }
  }

  /* ------------------------------------------------------------
     Idle clock
     ------------------------------------------------------------ */

  function updateClocks(now) {
    now = now || Date.now();
    const act = C.state.action;
    const texts = $$('[data-clock="text"]');
    const bars = $$('[data-clock="bar"]');
    if (C.route === 'leaderboard' && App.net) {
      const netEl = $('[data-net-synced]');
      if (netEl) netEl.textContent = App.net.syncedText();
    }
    if (!act || !act.nextAt) {
      texts.forEach((el) => { el.textContent = 'Not running'; });
      bars.forEach((el) => { el.style.width = '0%'; });
      return;
    }
    const total = Math.max(1, act.intervalMs || 1);
    const remaining = clamp(act.nextAt - now, 0, total);
    const secs = (remaining / 1000).toFixed(1);
    const pct = clamp(((total - remaining) / total) * 100, 0, 100);
    texts.forEach((el) => { el.textContent = `${secs}s`; });
    bars.forEach((el) => { el.style.width = `${pct.toFixed(1)}%`; });
  }

  function processAndHandle() {
    const results = C.processDue();
    if (results && results.length) handleLiveTicks(results);
    updateClocks();
    if (App.net) App.net.tick();
  }

  function toggleStorage() {
    App.views.storageOpen = App.views.storageOpen === false;
    sfx('select');
    hideTip();
    renderPreservingScroll();
  }

  /* ------------------------------------------------------------
     Hover tooltips — inventory squares tell you what they are
     ------------------------------------------------------------ */

  const GEAR_SLOT_BLURB = {
    handR: 'Your main hand. Holds the tool your trade needs — mining asks for a pickaxe, timber an axe, and so on.',
    handL: 'Your off hand. Holds a second tool — handy for carrying the spear along with your hunting bow.',
    helmet: 'Head armour that soaks heavy blows to the skull.',
    shoulder: 'Padded shoulders that spread the impact of a hit.',
    chest: 'Body armour — your main layer of protection.',
    hands: 'Gloves that steady your grip and add a little attack.',
    belt: 'A sturdy belt with room for pouches and vials.',
    boots: 'Deepwood boots for long, muddy treks.',
    ring: 'A ring with a faint enchantment woven into the band.',
    trinket: 'A lucky charm. Luck raises the chance of rare finds.'
  };

  let tipEl = null;
  let tipCell = null;

  function ensureTip() {
    if (tipEl) return tipEl;
    tipEl = document.createElement('div');
    tipEl.className = 'inv-tip';
    tipEl.hidden = true;
    tipEl.setAttribute('role', 'tooltip');
    document.body.appendChild(tipEl);
    tipEl.addEventListener('click', (e) => {
      const btn = e.target.closest ? e.target.closest('[data-action]') : null;
      if (!btn) return;
      e.preventDefault();
      if (btn.dataset.action === 'sell-gear') sellGear(btn.dataset.uid);
      else if (btn.dataset.action === 'sell-item') sellItem(btn.dataset.sellItem);
      hideTip();
    });
    return tipEl;
  }

  function hideTip() {
    if (tipEl) tipEl.hidden = true;
    tipCell = null;
  }

  function tipContent(el) {
    const inv = C.state.inventory;
    if (el.dataset.tipUid) {
      const owned = inv.gear.find((g) => g.uid === el.dataset.tipUid);
      const item = owned && ITEMS[owned.baseId];
      if (!item) return null;
      const rarity = M.RARITY[item.tier] || M.RARITY[1];
      const equippedSlot = GEAR_SLOTS.find((s) => inv.equipped[s] === owned.uid);
      const isTool = item.slot === 'tool';
      const rows = [`<strong style="color:${rarity.color}">${item.name}</strong>`];
      const kindLine = item.weapon
        ? `Weapon · Sets your style to ${STYLES[item.weapon].name} · Tier ${item.tier} · ${rarity.name}`
        : `Tool · ${item.twoHanded ? 'Two-handed' : 'One-handed'} · Tier ${item.tier} · ${rarity.name}`;
      rows.push(`<span class="tip-sub">${kindLine}</span>`);
      rows.push(`<span class="tip-desc">${item.desc || GEAR_SLOT_BLURB[item.slot] || ''}</span>`);
      if (!isTool) rows.push(`<span class="tip-stats">${V.statParts(item.stats).join(' · ')}</span>`);
      if (isTool && !item.weapon) rows.push(`<span class="tip-warn">Guild tool — can't train combat</span>`);
      rows.push(`<span class="tip-hint">${equippedSlot ? 'Click the slot to unequip' : `Click to equip${item.twoHanded ? ' — fills both hands' : ''}`}</span>`);
      if (!isTool && !equippedSlot) rows.push(`<button class="btn btn-ghost btn-sm" type="button" data-action="sell-gear" data-uid="${owned.uid}" aria-label="Sell ${item.name}">Sell · +${fmt(item.value)}g</button>`);
      return rows.join('');
    }
    if (el.dataset.tipPotion) {
      const p = POTIONS[el.dataset.tipPotion];
      if (!p) return null;
      const qty = inv.potions[p.id] || 0;
      const herbTier = SKILLS.foraging.tiers.find((t) => t.id === p.herb);
      return `<strong style="color:${p.color}">${p.name}</strong>
        <span class="tip-sub">Potion · Tier ${p.tier} · ×${fmt(qty)} brewed</span>
        <span class="tip-desc">Heals ${fmt(p.heal)} HP from the belt — sipped automatically below 50% health in combat.</span>
        <span class="tip-desc">Brewed from ${p.herbCost} × ${herbTier ? herbTier.name : p.herb}.</span>
        <span class="tip-hint">Click to assign it to your potion belt</span>`;
    }
    if (el.dataset.tipGood) {
      const parts = el.dataset.tipGood.split(':');
      const def = SKILLS[parts[0]];
      const tier = def && M.tierById(parts[0], parts[1]);
      if (!def || !tier) return null;
      const idx = def.tiers.indexOf(tier);
      const qty = C.state.skills[parts[0]].resources[tier.id] || 0;
      return `<strong>${M.lootName(parts[0], idx)}</strong>
        <span class="tip-sub">Gathered good · ×${fmt(qty)} in satchel</span>
        <span class="tip-desc">${def.tierBlurbs[idx] || ''} Worth ${tier.value} gold each.</span>
        <button class="btn btn-ghost btn-sm" type="button" data-action="sell-item" data-sell-item="${parts[0]}:${tier.id}" aria-label="Sell all ${M.lootName(parts[0], idx)}">Sell all · +${fmt(qty * tier.value)}g</button>`;
    }
    return null;
  }

  function positionTip(cell) {
    const tip = ensureTip();
    const r = cell.getBoundingClientRect();
    tip.style.visibility = 'hidden';
    tip.hidden = false;
    const tw = tip.offsetWidth;
    const th = tip.offsetHeight;
    let left = clamp(r.left, 8, window.innerWidth - tw - 8);
    let top = r.bottom + 8;
    if (top + th > window.innerHeight - 8) top = Math.max(8, r.top - th - 8);
    tip.style.left = `${Math.round(left)}px`;
    tip.style.top = `${Math.round(top)}px`;
    tip.style.visibility = '';
  }

  function showTip(cell) {
    const html = tipContent(cell);
    if (!html) { hideTip(); return; }
    tipCell = cell;
    ensureTip().innerHTML = html;
    positionTip(cell);
  }

  function bindTips() {
    const selector = '[data-tip-uid],[data-tip-potion],[data-tip-good]';
    // Document-level so the tooltip also hides when the pointer leaves the view.
    document.addEventListener('mouseover', (e) => {
      if (tipEl && tipEl.contains(e.target)) return; // hovering the tooltip itself keeps it open
      const cell = e.target.closest ? e.target.closest(selector) : null;
      if (cell) {
        if (cell !== tipCell) showTip(cell);
        return;
      }
      if (tipCell) hideTip();
    });
    document.addEventListener('focusin', (e) => {
      const cell = e.target.closest ? e.target.closest(selector) : null;
      if (cell && cell !== tipCell) showTip(cell);
    });
    document.addEventListener('focusout', () => { hideTip(); });
    window.addEventListener('scroll', hideTip, { passive: true });
    window.addEventListener('resize', hideTip, { passive: true });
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
    const runtime = C.runtime;
    runtime.modalOpen = true;
    runtime.modalDismissible = o.dismissible !== false;
    runtime.modalKind = o.kind || null;
    runtime.modalReturnFocus = o.returnFocus || null;
    C.els.modalRoot.hidden = false;
    C.els.modalRoot.innerHTML = html;
    later(() => {
      if (!runtime.modalOpen) return;
      const modal = $('.modal', C.els.modalRoot);
      const target = (modal && ($('[data-autofocus]', modal) || $('button:not([disabled])', modal))) || null;
      if (target) { try { target.focus({ preventScroll: true }); } catch (err) { /* noop */ } }
    }, 35);
  }

  function closeModal(silent) {
    const runtime = C.runtime;
    if (!runtime.modalOpen) return;
    const returnSel = runtime.modalReturnFocus;
    const wasOffline = runtime.modalKind === 'offline';
    runtime.modalOpen = false;
    runtime.modalKind = null;
    runtime.modalDismissible = true;
    runtime.modalReturnFocus = null;
    C.els.modalRoot.hidden = true;
    C.els.modalRoot.innerHTML = '';
    if (wasOffline) runtime.offlineReportOpen = false;
    if (silent) return;
    let target = returnSel ? $(returnSel) : null;
    if (!target && SKILLS[C.route]) target = $('#toggle-action-btn');
    if (target) { try { target.focus({ preventScroll: true }); } catch (err) { /* noop */ } }
    later(flushUnlocks, 180);
  }

  function flushUnlocks() {
    const runtime = C.runtime;
    if (runtime.modalOpen || !pendingUnlocks.length) return;
    const next = pendingUnlocks.shift();
    const tier = M.tierById(next.skillId, next.tierId);
    const def = SKILLS[next.skillId];
    if (!tier || !def) { flushUnlocks(); return; }
    const html = modalShell(V.unlockModalHtml(next.skillId, tier, next.level), {
      className: 'is-unlock', labelledBy: 'modal-title'
    });
    showModal(html, { kind: 'unlock', returnFocus: SKILLS[next.skillId] ? '#toggle-action-btn' : '#view' });
  }

  function openOfflineModal(summary) {
    const runtime = C.runtime;
    runtime.offlineReportOpen = true;
    showModal(modalShell(V.offlineModalHtml(summary), { className: 'is-wide', labelledBy: 'modal-title' }), {
      kind: 'offline', returnFocus: '#view'
    });
  }

  /* ------------------------------------------------------------
     Gathering actions
     ------------------------------------------------------------ */

  function selectTier(tierId) {
    const skillId = C.route;
    const state = C.state;
    const def = SKILLS[skillId];
    if (!def) return;
    const s = state.skills[skillId];
    const tier = M.tierById(skillId, tierId);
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
    s.selected = tier.id;
    C.ensureNodeHp(skillId, tier);
    const act = state.action;
    if (act && act.type === 'gather' && act.skillId === skillId) {
      C.beginAction({ type: 'gather', skillId, tierId: tier.id });
    } else {
      saveNow();
    }
    sfx('select');
    renderPreservingScroll();
  }

  function toggleGather(skillId, tierId) {
    const state = C.state;
    const def = SKILLS[skillId];
    if (!def) return;
    const s = state.skills[skillId];
    let tier = M.tierById(skillId, tierId);
    if (!tier || tier.req > s.level) tier = C.bestUnlocked(skillId, s.level);
    const act = state.action;
    if (act && act.type === 'gather' && act.skillId === skillId && act.tierId === tier.id) {
      C.stopAction();
      sfx('select');
      renderPreservingScroll();
      return;
    }
    // Starting a trade requires standing in the right place…
    const nav = state.navigation;
    const terrain = M.terrainAt(nav.x, nav.y);
    if (!M.gatherAllowed(skillId, terrain)) {
      sfx('error');
      showToast('compass', 'Wrong spot on the map', `${def.name} needs ${M.GATHER_PLACE[skillId]}. Open your Navigation map and walk there.`);
      return;
    }
    // …and the right tool equipped in a hand slot.
    const tool = C.equippedTool(skillId);
    if (!tool) {
      const req = M.TOOL_REQ_LABEL[skillId] || 'tool';
      sfx('error');
      showToast('hand', `No ${req} equipped`, `${def.name} needs ${req.startsWith('a') ? 'an' : 'a'} ${req} in a hand slot. Open your Inventory and equip one from storage.`);
      return;
    }
    s.selected = tier.id;
    C.ensureNodeHp(skillId, tier);
    C.beginAction({ type: 'gather', skillId, tierId: tier.id });
    sfx('select');
    renderPreservingScroll();
  }

  function stopTask() {
    if (!C.state.action) return;
    C.stopAction();
    sfx('select');
    renderPreservingScroll();
  }

  /* ------------------------------------------------------------
     Navigation — walking the Deepwood map
     ------------------------------------------------------------ */

  let navWalkTimer = null;
  let navExploreTimer = null;
  let navExploreTick = null;

  function stopNavExplore() {
    if (navExploreTimer) { clearTimeout(navExploreTimer); navExploreTimer = null; }
    if (navExploreTick) { clearInterval(navExploreTick); navExploreTick = null; }
    const box = document.getElementById('nav-explore');
    if (box) box.hidden = true;
  }

  function moveTokenDom() {
    const nav = C.state.navigation;
    const token = document.getElementById('nav-token');
    if (!token || !nav) return;
    const R = M.NAV.radius;
    const step = 100 / (2 * R + 1);
    token.style.left = `${((nav.x + R) + 0.5) * step}%`;
    token.style.top = `${((nav.y + R) + 0.5) * step}%`;
  }

  function updateNavHud() {
    moveTokenDom();
    const nav = C.state.navigation;
    if (!nav) return;
    const loc = document.getElementById('nav-loc');
    if (loc) loc.textContent = `${M.TERRAIN_LABEL[M.terrainAt(nav.x, nav.y)]} (${nav.x}, ${nav.y})`;
    $$('.nav-tile').forEach((tile) => {
      const x = Number(tile.dataset.x);
      const y = Number(tile.dataset.y);
      const adj = Math.abs(x - nav.x) + Math.abs(y - nav.y) === 1;
      tile.classList.toggle('is-step', adj);
    });
    const can = document.getElementById('nav-can');
    if (can) {
      const terrain = M.terrainAt(nav.x, nav.y);
      const ok = Object.keys(SKILLS).filter((id) => M.gatherAllowed(id, terrain));
      can.innerHTML = ok.length
        ? ok.map((id) => `<span class="nav-can-chip">${icon(SKILLS[id].icon)}${SKILLS[id].name}</span>`).join('')
        : '<span class="nav-can-chip">Rest here</span>';
    }
  }

  /* Standing on an unexplored tile charts it after 3 seconds. */
  function startNavExplore() {
    stopNavExplore();
    const nav = C.state.navigation;
    if (!nav) return;
    if (nav.visited[`${nav.x},${nav.y}`]) return;
    const secs = (M.NAV && M.NAV.exploreSeconds) || 3;
    const box = document.getElementById('nav-explore');
    if (box) box.hidden = false;
    const started = Date.now();
    navExploreTick = setInterval(() => {
      const fill = document.getElementById('nav-explore-fill');
      const label = document.getElementById('nav-explore-label');
      const p = Math.min(100, ((Date.now() - started) / (secs * 1000)) * 100);
      if (fill) fill.style.width = `${p.toFixed(1)}%`;
      if (label) label.textContent = `Charting ${M.TERRAIN_LABEL[M.terrainAt(nav.x, nav.y)]} (${nav.x}, ${nav.y})… ${Math.round(p)}%`;
    }, 100);
    navExploreTimer = setTimeout(() => {
      navExploreTimer = null;
      if (navExploreTick) { clearInterval(navExploreTick); navExploreTick = null; }
      const res = C.exploreCurrentTile();
      if (box) box.hidden = true;
      if (res.explored) {
        if (res.leveled) {
          sfx('level');
          showToast('sparkle', 'Sailing level up', `Your Sailing is now level ${C.state.navigation.level}.`);
        } else {
          sfx('select');
          showToast('compass', 'Charted!', `${M.TERRAIN_LABEL[res.terrain]} (${res.x}, ${res.y}) — +${res.xpGain} Sailing XP.`);
        }
        if (C.route === 'navigation') renderPreservingScroll();
      }
    }, secs * 1000);
  }

  function navWalkTo(tx, ty) {
    const nav = C.state.navigation;
    if (!nav) return;
    const R = M.NAV.radius;
    tx = Math.round(Number(tx));
    ty = Math.round(Number(ty));
    if (!Number.isFinite(tx) || !Number.isFinite(ty) || Math.abs(tx) > R || Math.abs(ty) > R) return;
    if (navWalkTimer) return; // already walking
    // Fast travel: charted ground is known territory — glide there in 1s
    // no matter how far it is. Uncharted ground must be walked frontier-style.
    if (nav.visited[`${tx},${ty}`]) {
      const destTerrain = M.terrainAt(tx, ty);
      if (!M.canStand(destTerrain)) {
        sfx('error');
        showToast('compass', 'Open sea', 'You can look at the water all you want — you\'ll need a boat to sail it (coming soon).');
        return;
      }
      stopNavExplore();
      nav.x = tx;
      nav.y = ty;
      C.saveSoon();
      const token = document.getElementById('nav-token');
      if (token) token.style.transition = 'left 1s linear, top 1s linear';
      updateNavHud();
      sfx('select');
      setTimeout(() => {
        if (token) token.style.transition = '';
        updateNavHud();
      }, 1050);
      return;
    }
    const path = [];
    let sx = nav.x;
    const sy = nav.y;
    while (sx !== tx) { sx += Math.sign(tx - sx); path.push([sx, sy]); }
    let cy = sy;
    while (cy !== ty) { cy += Math.sign(ty - cy); path.push([sx, cy]); }
    if (!path.length) { startNavExplore(); return; }
    stopNavExplore();
    let i = 0;
    const stepOnce = () => {
      if (i >= path.length) {
        navWalkTimer = null;
        updateNavHud();
        startNavExplore();
        return;
      }
      const [x, y] = path[i++];
      const res = C.navStepTo(x, y);
      if (res.moved) {
        updateNavHud();
        if (res.blocked === 'sea') {
          navWalkTimer = null;
          sfx('error');
          showToast('compass', 'Open sea', 'Your guild stops at the shore — you will need a boat to sail further (coming soon).');
          startNavExplore();
          return;
        }
        sfx('step');
        navWalkTimer = setTimeout(stepOnce, Math.max(200, ((M.NAV && M.NAV.stepSeconds) || 1) * 1000));
      } else if (res.blocked === 'frontier') {
        navWalkTimer = null;
        sfx('error');
        showToast('compass', 'Chart this ground first', 'Your guild won\'t wander into the unknown. Stand still and chart this tile (3s) — then the frontier grows.');
        startNavExplore();
        return;
      } else {
        navWalkTimer = null;
      }
    };
    stepOnce();
  }

  /* ------------------------------------------------------------
     Keeper tile editor helpers
     ------------------------------------------------------------ */

  function exportTileOverrides() {
    const data = M.getTileOverrides();
    const json = JSON.stringify(data);
    const lines = Object.keys(data).sort().map((k) => `    '${k}': '${data[k]}'`).join(',\n');
    const snippet = Object.keys(data).length
      ? `  const TILE_OVERRIDES = {\n${lines}\n  };`
      : '  const TILE_OVERRIDES = {};';
    const full = `Paste this into content-map.js (replacing the TILE_OVERRIDES constant), then push:\n\n${snippet}`;
    showModal(modalShell(`<div class="modal-head">
        <div><span class="eyebrow"><span class="dot"></span>Keeper tools</span><h2 id="modal-title">Tile overrides</h2></div>
        <button class="modal-close" type="button" data-modal-close aria-label="Close">${icon('close')}</button>
      </div>
      <div class="modal-body">
        <p class="info-desc">${Object.keys(data).length} painted tiles. Copy the block below into <strong>content-map.js</strong> and push so every player gets this map.</p>
        <textarea class="tile-export-box" readonly onclick="this.select()">${json}</textarea>
        <p class="info-desc" style="margin-top:10px">Or the formatted constant:</p>
        <textarea class="tile-export-box" readonly style="height:180px" onclick="this.select()">${snippet.replace(/</g, '&lt;')}</textarea>
      </div>`), { kind: 'tiles', labelledBy: 'modal-title' });
    try { if (navigator.clipboard) navigator.clipboard.writeText(full).catch(() => {}); } catch (err) { /* clipboard optional */ }
  }

  function clearTileOverrides() {
    Object.keys(M.getTileOverrides()).forEach((k) => {
      const [x, y] = k.split(',');
      M.setTileOverride(x, y, null);
    });
    renderPreservingScroll();
    showToast('hammer', 'Tiles cleared', 'All painted overrides removed — back to the built-in map.');
  }

  /* ------------------------------------------------------------
     Keeper debug account — instant actions, maxed skills
     ------------------------------------------------------------ */

  function maybeApplyDebugPowers() {
    if (!App.net || typeof App.net.isDebug !== 'function' || !App.net.isDebug()) return;
    const st = C.state;
    st.debug = true;
    // Keeper sees the whole island charted — no fog, full fast travel.
    const R = (M.NAV && M.NAV.radius) || 7;
    const nav = st.navigation;
    if (nav) {
      for (let x = -R; x <= R; x++) {
        for (let y = -R; y <= R; y++) nav.visited[`${x},${y}`] = 1;
      }
    }
    if (st.debugApplied) return;
    st.debugApplied = true;
    C.enableDebug();
    SKILL_ORDER.forEach((id) => { st.skills[id].level = M.MAX_LEVEL; st.skills[id].xp = 0; });
    STYLE_ORDER.forEach((id) => { st.combat.skills[id].level = M.MAX_LEVEL; st.combat.skills[id].xp = 0; });
    st.navigation.level = M.MAX_LEVEL;
    st.navigation.xp = 0;
    st.combat.rank = M.MAX_LEVEL;
    Object.keys(st.skills).forEach((id) => { st.skills[id].tool = M.TOOL_MAX; });
    C.saveNow();
    showToast('sparkle', 'Keeper mode on', 'Interval ×fast, every skill maxed, tile editor unlocked.');
    renderRoute();
  }

  function upgradeTool() {
    const state = C.state;
    const def = SKILLS[C.route];
    if (!def) return;
    const s = state.skills[C.route];
    const cost = M.toolCost(s.tool);
    if (cost == null) return;
    if (state.gold < cost) {
      sfx('error');
      showToast('coin', 'Not enough gold', `${def.toolName} tempering costs ${fmt(cost)} gold. Sell some goods from your satchel first.`);
      return;
    }
    state.gold -= cost;
    s.tool += 1;
    saveNow();
    sfx('upgrade');
    showToast('hammer', `${def.toolName} tempered`, `Temper level ${s.tool}: +${Math.round(s.tool * M.TOOL_XP_BONUS * 100)}% action XP and +${s.tool} bonus ${def.collectionOne}${s.tool === 1 ? '' : 's'} per broken node.`);
    renderPreservingScroll();
    syncChrome(true);
    const btn = $('[data-action="upgrade-tool"]');
    if (btn) btn.focus({ preventScroll: true });
  }

  /* ------------------------------------------------------------
     Combat actions
     ------------------------------------------------------------ */

  function toggleCombat() {
    const state = C.state;
    const c = state.combat;
    const foe = FOE_BY_ID[c.foe] || FOES[0];
    const hands = C.equippedCombatStyle();
    const act = state.action;
    const styleId = (act && act.type === 'combat' && act.style) ? act.style : (hands.blocked ? c.style : hands.style);
    if (act && act.type === 'combat' && act.style === styleId && act.foeId === foe.id) {
      C.stopAction();
      sfx('select');
      renderPreservingScroll();
      return;
    }
    // Combat only happens where beasts live — the Slime Swamp, for now.
    const nav = state.navigation;
    const terrain = M.terrainAt(nav.x, nav.y);
    if (!M.combatAllowed(terrain)) {
      sfx('error');
      showToast('compass', 'No beasts here', 'The slimes fester in the Slime Swamp, south of town. Walk there on your Sailing map to fight.');
      return;
    }
    // Guild tools can't fight — only weapons (or empty hands → Unarmed) may train.
    if (hands.blocked) {
      sfx('error');
      showToast('hand', 'Tools can\'t fight', `${hands.item.name} is a guild tool, not a weapon. Empty your hands to train Unarmed, or equip a sword, dagger or staff.`);
      return;
    }
    c.style = hands.style;
    if (!STYLES[c.style]) c.style = 'unarmed';
    const stats = M.combatStats(state);
    if (!Number.isFinite(c.hp) || c.hp <= 0) c.hp = stats.maxHp;
    c.hp = clamp(Math.round(c.hp), 1, stats.maxHp);
    if (!Number.isFinite(c.enemyHp) || c.enemyHp <= 0 || c.enemyHp > foe.hp) c.enemyHp = foe.hp;
    C.beginAction({ type: 'combat', style: c.style, foeId: foe.id });
    sfx('select');
    renderPreservingScroll();
  }

  function selectStyle(styleId) {
    const state = C.state;
    const c = state.combat;
    if (!STYLES[styleId] || c.style === styleId) return;
    c.style = styleId;
    const newStats = M.combatStats(state);
    // Keep the same absolute health when the style changes — no free healing.
    c.hp = clamp(Math.round(c.hp) || 1, 1, newStats.maxHp);
    const act = state.action;
    if (act && act.type === 'combat') {
      C.beginAction({ type: 'combat', style: styleId, foeId: c.foe });
    } else {
      saveNow();
    }
    sfx('select');
    renderPreservingScroll();
  }

  function selectFoe(foeId) {
    const state = C.state;
    const c = state.combat;
    const foe = FOE_BY_ID[foeId];
    if (!foe) return;
    const rank = M.combatRank(state);
    if (foe.req > rank) {
      sfx('error');
      const card = $(`.foe-card[data-foe="${foeId}"]`);
      if (card) {
        card.classList.remove('is-denied');
        void card.offsetWidth;
        card.classList.add('is-denied');
        later(() => card.classList.remove('is-denied'), 460);
      }
      showToast('lock', `${foe.name} is out of reach`, `Reach combat rank ${foe.req} with any style to unlock ${foe.name}. Your rank is ${rank}.`);
      return;
    }
    if (c.foe === foe.id) return;
    c.foe = foe.id;
    c.enemyHp = foe.hp;
    const act = state.action;
    if (act && act.type === 'combat') {
      C.beginAction({ type: 'combat', style: STYLES[c.style] ? c.style : 'swords', foeId: foe.id });
    } else {
      saveNow();
    }
    sfx('select');
    renderPreservingScroll();
  }

  function sipPotion() {
    const potion = C.autoDrinkPotion(true);
    if (!potion) {
      sfx('error');
      showToast('potion', 'No potion to drink', 'You are either at full health or have no potion assigned to your belt slots. Brew and assign potions in your Pack.');
      return;
    }
    saveNow();
    sfx('potion');
    showToast('potion', 'Potion drunk', `${potion.name} restored ${fmt(potion.heal)} HP. ${potion.remaining > 0 ? `${potion.remaining} left.` : 'That was the last one in that slot.'}`);
    renderPreservingScroll();
  }

  /* ------------------------------------------------------------
     Inventory & equipment actions
     ------------------------------------------------------------ */

  function reconcileCombatHp(oldMax) {
    const c = C.state.combat;
    const newStats = M.combatStats(C.state);
    // Keep the same absolute health when gear changes — swapping weapons
    // mid-fight must never heal the player. Only clamp to the new maximum.
    c.hp = clamp(Math.round(c.hp) || 1, 1, newStats.maxHp);
  }

  function equipGear(uid) {
    const state = C.state;
    const inv = state.inventory;
    const owned = inv.gear.find((g) => g.uid === uid);
    if (!owned) return;
    const item = ITEMS[owned.baseId];
    if (!item) return;
    // Two-handed items occupy both hand slots at once; one-handed items
    // take the first free hand (replacing right first when both are full).
    if (item.twoHanded) {
      inv.equipped.handR = owned.uid;
      inv.equipped.handL = owned.uid;
    } else {
      const rUid = inv.equipped.handR;
      const lUid = inv.equipped.handL;
      [rUid, lUid].forEach((uid2) => {
        if (uid2 && uid2 !== owned.uid) {
          const g2 = inv.gear.find((x) => x.uid === uid2);
          const it2 = g2 && ITEMS[g2.baseId];
          if (it2 && it2.twoHanded) { inv.equipped.handR = null; inv.equipped.handL = null; }
        }
      });
      const target = !inv.equipped.handR ? 'handR' : (!inv.equipped.handL ? 'handL' : 'handR');
      inv.equipped[target] = owned.uid;
    }
    const oldMax = M.combatStats(state).maxHp;
    reconcileCombatHp(oldMax);
    saveNow();
    sfx('upgrade');
    renderPreservingScroll();
  }

  function unequipGear(slotId) {
    const state = C.state;
    if (!GEAR_SLOTS.includes(slotId)) return;
    if (!state.inventory.equipped[slotId]) return;
    const oldMax = M.combatStats(state).maxHp;
    // Two-handed items are held in both hands — taking one off clears both.
    const uid = state.inventory.equipped[slotId];
    const owned = state.inventory.gear.find((g) => g.uid === uid);
    const item = owned && ITEMS[owned.baseId];
    if (item && item.twoHanded && (slotId === 'handR' || slotId === 'handL')) {
      state.inventory.equipped.handR = null;
      state.inventory.equipped.handL = null;
    } else {
      state.inventory.equipped[slotId] = null;
    }
    reconcileCombatHp(oldMax);
    saveNow();
    sfx('select');
    renderPreservingScroll();
  }

  function sellGear(uid) {
    const state = C.state;
    const inv = state.inventory;
    const idx = inv.gear.findIndex((g) => g.uid === uid);
    if (idx < 0) return;
    const owned = inv.gear[idx];
    const item = ITEMS[owned.baseId];
    if (!item) return;
    if (item.unsellable || item.slot === 'tool') {
      sfx('error');
      showToast('hand', 'Guild-issue tool', `${item.name} is yours for keeps — guild tools can't be sold.`);
      return;
    }
    const oldMax = M.combatStats(state).maxHp;
    GEAR_SLOTS.forEach((slotId) => { if (inv.equipped[slotId] === uid) inv.equipped[slotId] = null; });
    inv.gear.splice(idx, 1);
    state.gold += item.value;
    state.stats.goldEarned += item.value;
    reconcileCombatHp(oldMax);
    saveNow();
    sfx('coin');
    syncChrome(true);
    showToast('coin', 'Gear sold', `${item.name} → +${fmt(item.value)} gold.`, 'gold');
    renderPreservingScroll();
  }

  function equipPotion(potionId, slotId) {
    const state = C.state;
    const inv = state.inventory;
    if (!['potion1', 'potion2'].includes(slotId)) return;
    if (!POTIONS[potionId] || (inv.potions[potionId] || 0) <= 0) {
      sfx('error');
      showToast('potion', 'None brewed yet', `Brew ${POTIONS[potionId] ? POTIONS[potionId].name : 'a potion'} first using herbs from Foraging.`);
      return;
    }
    if (inv.equipped[slotId] === potionId) return;
    inv.equipped[slotId] = potionId;
    saveNow();
    sfx('select');
    renderPreservingScroll();
  }

  function clearPotion(slotId) {
    if (!['potion1', 'potion2'].includes(slotId)) return;
    if (!C.state.inventory.equipped[slotId]) return;
    C.state.inventory.equipped[slotId] = null;
    saveNow();
    sfx('select');
    renderPreservingScroll();
  }

  function brewPotion(potionId) {
    const state = C.state;
    const inv = state.inventory;
    const p = POTIONS[potionId];
    if (!p) return;
    const s = state.skills.foraging;
    const qty = s.resources[p.herb] || 0;
    const herbTier = SKILLS.foraging.tiers.find((t) => t.id === p.herb);
    const herbLabel = herbTier ? herbTier.name : p.herb;
    if (qty < p.herbCost) {
      sfx('error');
      showToast('sprout', 'Not enough herbs', `${p.name} needs ${p.herbCost} × ${herbLabel}. You have ${fmt(qty)}. Start a Foraging task to gather more.`);
      return;
    }
    s.resources[p.herb] = qty - p.herbCost;
    inv.potions[potionId] = (inv.potions[potionId] || 0) + 1;
    let autoSlot = null;
    if (!inv.equipped.potion1) { inv.equipped.potion1 = potionId; autoSlot = 'Potion I'; }
    else if (!inv.equipped.potion2) { inv.equipped.potion2 = potionId; autoSlot = 'Potion II'; }
    saveNow();
    sfx('upgrade');
    showToast('potion', 'Potion brewed', `${p.name} added to your pack (${p.herbCost} ${herbLabel} used).${autoSlot ? ` Auto-assigned to ${autoSlot}.` : ''}`);
    renderPreservingScroll();
  }

  /* ------------------------------------------------------------
     Satchel, help & reset
     ------------------------------------------------------------ */

  function refreshBackground() {
    if (!C.runtime.modalOpen) return;
    renderPreservingScroll();
  }

  function openSatchel(refresh) {
    const runtime = C.runtime;
    if (refresh && runtime.modalOpen && runtime.modalKind === 'satchel') {
      C.els.modalRoot.innerHTML = modalShell(V.satchelHtml(), { className: 'is-wide', labelledBy: 'modal-title', noAnim: true });
      refreshBackground();
      return;
    }
    if (runtime.modalOpen) return;
    const html = modalShell(V.satchelHtml(), { className: 'is-wide', labelledBy: 'modal-title', noAnim: runtime.modalKind === 'satchel' });
    showModal(html, { kind: 'satchel', returnFocus: '#satchel-btn' });
  }

  function sellItem(key) {
    const state = C.state;
    const parts = String(key).split(':');
    const skillId = parts[0];
    const tierId = parts[1];
    const def = SKILLS[skillId];
    const s = state.skills[skillId];
    if (!def || !s) return;
    const tier = M.tierById(skillId, tierId);
    if (!tier) return;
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
  }

  function sellAll() {
    const state = C.state;
    const inv = C.getInventory();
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
  }

  function openHelp() {
    if (C.runtime.modalOpen) return;
    showModal(modalShell(V.helpHtml(), { labelledBy: 'modal-title' }), { kind: 'help', returnFocus: '#help-btn' });
  }

  function openResetConfirm() {
    showModal(modalShell(V.resetConfirmHtml(), { labelledBy: 'modal-title' }), { kind: 'reset', returnFocus: '#help-btn' });
  }

  function resetProgress() {
    pendingUnlocks.length = 0;
    C.state = M.freshState();
    C.runtime.nodeHp = {};
    C.runtime.offlineSummary = null;
    saveNow();
    closeModal(true);
    C.setRoute('camp');
    if (parseHash() !== 'camp') {
      try { location.hash = '#/camp'; } catch (err) { /* file:// may restrict history */ }
    }
    renderRoute();
    syncChrome();
    showToast('sprout', 'A fresh start', 'Your guild progress has been reset. Iron is waiting in the mines.');
  }

  /* ------------------------------------------------------------
     Events
     ------------------------------------------------------------ */

  function handleModalKeydown(e) {
    const runtime = C.runtime;
    if (!runtime.modalOpen) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      if (runtime.modalDismissible) closeModal();
      return;
    }
    if (e.key === 'Tab') {
      const modal = $('.modal', C.els.modalRoot);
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

  function onModalClick(e) {
    const runtime = C.runtime;
    if (e.target === C.els.modalRoot) {
      if (runtime.modalDismissible) closeModal();
      return;
    }
    const sellItemBtn = e.target.closest('[data-sell-item]');
    if (sellItemBtn) { e.preventDefault(); sellItem(sellItemBtn.dataset.sellItem); return; }
    if (e.target.closest('[data-sell-all]')) { e.preventDefault(); sellAll(); return; }
    if (e.target.closest('[data-reset-request]')) { e.preventDefault(); openResetConfirm(); return; }
    if (e.target.closest('[data-confirm-reset]')) { e.preventDefault(); resetProgress(); return; }
    if (e.target.closest('[data-action="restore-cloud"]')) { e.preventDefault(); performCloudRestore(); return; }
    const closer = e.target.closest('[data-modal-close]');
    if (closer) { e.preventDefault(); closeModal(); }
  }

  function onViewClick(e) {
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
    switch (action) {
      case 'toggle-gather': toggleGather(actionBtn.dataset.skill || C.route, actionBtn.dataset.tier); break;
      case 'toggle-combat': toggleCombat(); break;
      case 'nav-goto':
        if (App.views.navEditorTool && App.net.isDebug()) {
          const tool = App.views.navEditorTool;
          M.setTileOverride(actionBtn.dataset.x, actionBtn.dataset.y, tool === 'default' ? null : tool);
          sfx('select');
          updateNavHud();
          renderPreservingScroll();
          break;
        }
        stopNavExplore(); navWalkTo(actionBtn.dataset.x, actionBtn.dataset.y); break;
      case 'nav-editor-tool': App.views.navEditorTool = actionBtn.dataset.tool; hideTip(); renderPreservingScroll(); break;
      case 'nav-editor-export': exportTileOverrides(); break;
      case 'nav-editor-clear': clearTileOverrides(); break;
      case 'stop-task': stopTask(); break;
      case 'select-tier': selectTier(actionBtn.dataset.tier); break;
      case 'upgrade-tool': upgradeTool(); break;
      case 'select-style': selectStyle(actionBtn.dataset.style); break;
      case 'select-foe': selectFoe(actionBtn.dataset.foe); break;
      case 'sip-potion': sipPotion(); break;
      case 'equip-gear': equipGear(actionBtn.dataset.uid); break;
      case 'unequip-gear': unequipGear(actionBtn.dataset.slot); break;
      case 'sell-gear': sellGear(actionBtn.dataset.uid); break;
      case 'equip-potion': equipPotion(actionBtn.dataset.potion, actionBtn.dataset.slot); break;
      case 'clear-potion': clearPotion(actionBtn.dataset.slot); break;
      case 'brew-potion': brewPotion(actionBtn.dataset.potion); break;
      case 'toggle-storage': toggleStorage(); break;
      case 'net-refresh': if (App.net) App.net.refresh(true); break;
      case 'net-save-name': if (App.net) App.net.saveName(); break;
      case 'net-toggle-sync': if (App.net) App.net.toggleSync(); break;
      case 'net-sign-in': if (App.net) App.net.signIn(); break;
      case 'net-sign-out': if (App.net) App.net.signOut(); break;
      case 'net-restore': openCloudRestoreModal(); break;
      default: break;
    }
  }

  function onKeyDown(e) {
    if (C.runtime.modalOpen) handleModalKeydown(e);
  }

  function onVisibilityChange() {
    if (document.hidden) {
      hiddenAt = Date.now();
      saveNow();
      return;
    }
    const away = hiddenAt ? Date.now() - hiddenAt : 0;
    hiddenAt = 0;
    if (away > 30000 && C.state.action) {
      const summary = C.applyOffline();
      if (summary) {
        if (App.net) App.net.submit(true);
        queueUnlocksFromOffline(summary);
        if (C.route !== 'inventory') renderPreservingScroll(); else syncChrome();
        syncChrome();
        if (!C.runtime.modalOpen) openOfflineModal(summary);
        return;
      }
    }
    processAndHandle();
  }

  function bindGlobalEvents() {
    const els = C.els;
    window.addEventListener('hashchange', onRouteChange);

    $$('[data-view]').forEach((btn) => {
      if (btn.closest('#view') || btn.closest('#modal-root')) return;
      btn.addEventListener('click', () => navigate(btn.dataset.view, { top: btn.classList.contains('brand') }));
    });
    els.satchelBtn.addEventListener('click', () => { if (!C.runtime.modalOpen) { sfx('select'); openSatchel(false); } });
    els.helpBtn.addEventListener('click', () => { if (!C.runtime.modalOpen) { sfx('select'); openHelp(); } });
    els.soundBtn.addEventListener('click', () => {
      C.state.settings.sound = !C.state.settings.sound;
      saveNow();
      syncChrome();
      if (C.state.settings.sound) sfx('coin');
      showToast(C.state.settings.sound ? 'sparkle' : 'info', C.state.settings.sound ? 'Sound on' : 'Sound off', C.state.settings.sound ? 'Idle ticks, level-ups and coin sounds are back.' : 'The deepwood is quiet for now.');
    });

    els.view.addEventListener('click', onViewClick);
    els.modalRoot.addEventListener('click', onModalClick);
    bindTips();
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('pagehide', () => { saveNow(); if (App.net) App.net.submit(true, 'unload'); });
    window.addEventListener('beforeunload', () => { saveNow(); if (App.net) App.net.submit(true, 'unload'); });
    document.addEventListener('visibilitychange', onVisibilityChange);
  }

  /* ------------------------------------------------------------
     Boot
     ------------------------------------------------------------ */

  async function init() {
    const els = C.els;
    els.view = $('#view');
    els.topGold = $('#top-gold');
    els.goldChip = $('.gold-chip');
    els.satchelBtn = $('#satchel-btn');
    els.soundBtn = $('#sound-btn');
    els.helpBtn = $('#help-btn');
    els.modalRoot = $('#modal-root');
    els.toastStack = $('#toast-stack');
    if (!els.view) return;

    C.setRoute(parseHash());
    bindGlobalEvents();
    if (App.net) {
      App.net.render = renderPreservingScroll;
      App.net.onAuthChange = onAuthChange;
    }

    // If Google redirected back with an access token, adopt the identity
    // before any gate/engine logic runs.
    let googleReturn = false;
    if (App.net && typeof App.net.handleGoogleRedirect === 'function') {
      googleReturn = (await App.net.handleGoogleRedirect()) === true;
    }

    // The login gate: until the player signs in, the camp stays
    // closed and the idle engine doesn't even start.
    if (App.net && App.net.gateActive()) {
      showGate();
      return;
    }
    maybeApplyDebugPowers();
    startEngine(googleReturn);
  }

  /* ------------------------------------------------------------
     Login gate
     ------------------------------------------------------------ */

  const BRAND_MARK = `<svg viewBox="0 0 48 48" fill="none">
      <path d="M24 3 42 13.5v21L24 45 6 34.5v-21L24 3Z" fill="#163a29" stroke="#7fbf6a" stroke-width="2"/>
      <path d="M24 12c-6 3-10 8-12 14 4-2 8-3 12-3s8 1 12 3c-2-6-6-11-12-14Z" fill="#b9e68b"/>
      <path d="M24 13v22" stroke="#e8f7cf" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M24 35c0 3-3 5-6 5 1-3 3-5 6-5Zm0 0c0 3 3 5 6 5-1-3-3-5-6-5Z" fill="#7fbf6a"/>
    </svg>`;

  function showGate() {
    stopEngine();
    saveNow();
    const gate = document.getElementById('gate-root');
    if (!gate) { startEngine(); return; }
    document.body.classList.add('is-gated');
    document.title = 'Sign in — Mossword';
    const reason = App.net.gateReason();
    if (reason === 'unlinked') {
      gate.hidden = false;
      gate.innerHTML = `<div class="gate-card">
        <span class="gate-mark" aria-hidden="true">${BRAND_MARK}</span>
        <h1>Welcome to <em>Mossword</em></h1>
        <p>The guild keeper has not linked the account server yet, so the camp gate stays shut. Deploy the leaderboard Sheet (steps in the README) and paste its URL into <code>game-net.js</code> to open it.</p>
        <p class="gate-status">The gate reopens once the account server is linked.</p>
        <p class="gate-note">Mossword keeps your progress in this browser. Linking the server additionally gives every player an email account with a verified cloud save and a global leaderboard entry.</p>
      </div>`;
      return;
    }
    gate.hidden = false;
    let tab = 'signin';
    const render = () => {
      gate.innerHTML = `<div class="gate-card">
        <span class="gate-mark" aria-hidden="true">${BRAND_MARK}</span>
        <h1>Welcome to <em>Mossword</em></h1>
        <p class="gate-lead">Create a free account with your email — your progress is tied to it, backed up to the cloud, and follows you to any device.</p>
        <div class="gate-tabs">
          <button class="gate-tab ${tab === 'signin' ? 'is-on' : ''}" type="button" data-gate-tab="signin">Sign in</button>
          <button class="gate-tab ${tab === 'register' ? 'is-on' : ''}" type="button" data-gate-tab="register">Create account</button>
        </div>
        <form class="gate-form" id="gate-form" novalidate>
          <label class="gate-field"><span>Email</span><input id="gate-email" type="email" autocomplete="email" placeholder="you@example.com"></label>
          <label class="gate-field"><span>Password</span><input id="gate-pass" type="password" autocomplete="${tab === 'signin' ? 'current-password' : 'new-password'}" placeholder="At least 6 characters"></label>
          <div id="gate-extra" ${tab === 'register' ? '' : 'hidden'}>
            <label class="gate-field"><span>Confirm password</span><input id="gate-pass2" type="password" autocomplete="new-password" placeholder="Repeat your password"></label>
            <label class="gate-field"><span>Guild name <small>(optional)</small></span><input id="gate-name" type="text" maxlength="20" placeholder="Nameless Guild"></label>
          </div>
          <p class="gate-status" id="gate-status"></p>
          <button class="btn btn-primary gate-btn" id="gate-submit" type="submit">${tab === 'signin' ? 'Enter the camp' : 'Create account'}</button>
        </form>
        <div class="gate-or"><span>or</span></div>
        ${App.net.hasGoogle() ? `<button class="btn btn-ghost gate-btn" type="button" data-gate-google>${icon('sparkle')} Sign in with Google</button>` : ''}
        <p class="gate-note">Email accounts and Google accounts are kept separately. Forgot your password? The keeper can reset it in the leaderboard Sheet.</p>
      </div>`;
      gate.querySelectorAll('[data-gate-tab]').forEach((b) => {
        b.addEventListener('click', () => { tab = b.dataset.gateTab; render(); });
      });
      const form = gate.querySelector('#gate-form');
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = gate.querySelector('#gate-email').value.trim();
        const pass = gate.querySelector('#gate-pass').value;
        const status = gate.querySelector('#gate-status');
        const btn = gate.querySelector('#gate-submit');
        status.textContent = tab === 'signin' ? 'Signing in…' : 'Creating your account…';
        btn.disabled = true;
        const done = (err) => {
          btn.disabled = false;
          if (err) status.textContent = err;
        };
        if (tab === 'signin') {
          App.net.loginAccount(email, pass, done);
        } else {
          const pass2 = gate.querySelector('#gate-pass2').value;
          if (pass !== pass2) { status.textContent = 'The two passwords do not match.'; btn.disabled = false; return; }
          if (pass.length < 6) { status.textContent = 'Password must be at least 6 characters.'; btn.disabled = false; return; }
          const name = gate.querySelector('#gate-name').value.trim();
          App.net.registerAccount(email, pass, name || undefined, done);
        }
      });
      const gbtn = gate.querySelector('[data-gate-google]');
      if (gbtn) {
        gbtn.addEventListener('click', () => {
          gbtn.disabled = true;
          App.net.signIn();
          later(() => { if (gbtn.isConnected) gbtn.disabled = false; }, 1200);
        });
      }
      const first = gate.querySelector('#gate-email');
      if (first) first.focus({ preventScroll: true });
    };
    render();
  }

  function hideGate() {
    const gate = document.getElementById('gate-root');
    if (gate) { gate.hidden = true; gate.innerHTML = ''; }
    document.body.classList.remove('is-gated');
  }

  function onAuthChange() {
    maybeApplyDebugPowers();
    if (App.net && App.net.gateActive()) { showGate(); return; }
    if (!engineOn) startEngine();
    else { renderRoute(); syncChrome(); }
  }

  /* ------------------------------------------------------------
     Engine start/stop
     ------------------------------------------------------------ */

  function startEngine(justSignedIn) {
    if (engineOn) return;
    engineOn = true;
    hideGate();
    // Offline progress is resolved before the first paint so the page shows current numbers.
    const offline = C.applyOffline();
    if (offline) queueUnlocksFromOffline(offline);
    renderRoute();
    syncChrome();
    if (!window.location.hash) {
      try { history.replaceState(null, '', '#/camp'); } catch (err) { /* file:// may restrict history */ }
    }

    if (offline) {
      later(() => { if (!C.runtime.modalOpen) openOfflineModal(offline); }, 260);
      if (App.net) App.net.submit(true);
    } else {
      const results = C.processDue();
      if (results && results.length) handleLiveTicks(results);
      if (App.net) App.net.tick();
    }

    engineTimers.push(setInterval(processAndHandle, 200));
    engineTimers.push(setInterval(() => updateClocks(), 100));
    if (justSignedIn && App.net) {
      showToast('sparkle', 'Signed in with Google', `Welcome, ${App.net.authState().name || App.net.authState().email}. Your progress is bound to your account.`);
      if (App.net.submit) App.net.submit(true);
      else later(maybeOfferCloudRestore, 600);
    } else if (App.net && App.net.cloudInfo) {
      later(maybeOfferCloudRestore, 600);
    }
  }

  function stopEngine() {
    engineTimers.forEach((id) => clearInterval(id));
    engineTimers.length = 0;
    engineOn = false;
  }

  function withCloudSave(cb) {
    // The login response may already carry the cloud save; otherwise fetch it.
    if (App.net && App.net.pendingCloud) {
      const pending = App.net.pendingCloud;
      App.net.pendingCloud = null;
      cb(pending);
      return;
    }
    if (App.net && typeof App.net.cloudInfo === 'function') App.net.cloudInfo(cb);
    else cb(null);
  }

  function maybeOfferCloudRestore() {
    if (!App.net) return;
    withCloudSave((cloud) => {
      if (!cloud || !cloud.save) return;
      let parsed;
      try { parsed = JSON.parse(cloud.save); } catch (err) { return; }
      if (!parsed || parsed.version !== 2) return;
      const st = C.state;
      const localTime = st.lastSeen || 0;
      const cloudTime = parsed.lastSeen || 0;
      // A fresh browser (never played) adopts the cloud save silently.
      const freshLocal = st.stats.strikes === 0 && st.stats.kills === 0 && st.gold === 0 &&
        SKILL_ORDER.every((id) => (st.skills[id] && st.skills[id].level) === 1);
      if (freshLocal && (parsed.stats.strikes > 0 || parsed.gold > 0 || SKILL_ORDER.some((id) => (parsed.skills[id] && parsed.skills[id].level) > 1))) {
        if (App.net.applyCloudSave(cloud.save)) {
          renderRoute();
          syncChrome();
          showToast('sparkle', 'Cloud save restored', 'Your account\'s progress is back on this device.');
        }
        return;
      }
      if (cloudTime <= localTime + 30000) return; // local progress is current or newer
      openCloudRestoreModal();
    });
  }

  function cloudRestoreModalHtml(cloudTime, localTime) {
    const fmtT = (t) => (t ? `${C.formatDuration(Math.max(0, Date.now() - t))} ago` : 'unknown time');
    return `<div class="modal-head">
        <div><span class="eyebrow"><span class="dot"></span>Cloud save</span><h2 id="modal-title">Restore your guild?</h2></div>
        <button class="modal-close" type="button" data-modal-close aria-label="Close restore dialog">${icon('close')}</button>
      </div>
      <div class="modal-body">
        <p class="info-desc" style="font-size:.9rem">A cloud save bound to your Google account was found.</p>
        <div class="cloud-compare">
          <div><span>Cloud save</span><strong>${fmtT(cloudTime)}</strong></div>
          <div><span>This device</span><strong>${fmtT(localTime)}</strong></div>
        </div>
        <p class="info-desc" style="font-size:.84rem">Restoring replaces the progress on this device with the cloud copy. Everything saved since (levels, gold, gear, your idle task) would be replaced.</p>
        <div class="modal-actions">
          <button class="btn btn-ghost" type="button" data-modal-close data-autofocus>Keep this device's progress</button>
          <button class="btn btn-primary" type="button" data-action="restore-cloud">Restore cloud save</button>
        </div>
      </div>`;
  }

  function openCloudRestoreModal() {
    if (!App.net || !App.net.signedIn || !App.net.signedIn()) {
      showToast('info', 'Sign in first', 'Cloud saves are bound to your account.');
      return;
    }
    withCloudSave((cloud) => {
      if (!cloud || !cloud.save) {
        showToast('info', 'No cloud save yet', 'Your progress is uploaded with your next sync — give it a minute of play time.');
        return;
      }
      let parsed;
      try { parsed = JSON.parse(cloud.save); } catch (err) { parsed = null; }
      if (!parsed || parsed.version !== 2) {
        showToast('info', 'Cloud save unavailable', 'That copy could not be read. Your local progress is untouched.');
        return;
      }
      showModal(modalShell(cloudRestoreModalHtml(parsed.lastSeen || 0, C.state.lastSeen || 0), { labelledBy: 'modal-title' }));
    });
  }

  function performCloudRestore() {
    withCloudSave((cloud) => {
      if (!cloud || !cloud.save) {
        showToast('info', 'Cloud save unavailable', 'Nothing was changed — your current progress is intact.');
        return;
      }
      if (App.net.applyCloudSave(cloud.save)) {
        closeModal(true);
        C.setRoute(parseHash());
        renderRoute();
        syncChrome();
        showToast('sparkle', 'Cloud save restored', 'Your guild is back exactly as the cloud copy left it.');
      } else {
        showToast('info', 'That cloud save looks broken', 'Kept your current progress instead.');
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  /* ------------------------------------------------------------
     Debug / automated-check surface
     ------------------------------------------------------------ */

  window.MosswordGame = {
    get state() { return C.state; },
    get route() { return C.route; },
    get pendingUnlocks() { return pendingUnlocks.slice(); },
    navigate, selectTier, toggleGather, toggleCombat, stopTask, upgradeTool,
    selectStyle, selectFoe, sipPotion,
    equipGear, unequipGear, sellGear, equipPotion, clearPotion, brewPotion,
    openSatchel, openHelp, resetProgress, saveNow, xpPct: C.xpPct,
    processNow: processAndHandle, applyOffline: C.applyOffline,
    debugAddXp(skillId, amount) { const r = C.addXp(skillId, amount); renderRoute(); return r; }
  };
})();
