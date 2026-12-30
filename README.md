# Mossword — Deepwood Guild

A cozy, dark-green **idle** browser game about seven linked gathering trades, three combat styles, gear and potions — gated behind a quick **email account** (with optional Google sign-in) that protects your save and your spot on the global leaderboard. No build step, no dependencies, no server code.

**Play online:** https://cdtorresq-design.github.io/mossword/

Sign in with Google and your progress is bound to your account: a verified **cloud save** follows you to any device, and only you can update your row on the **global leaderboard**.

## How to play

- **Sign in first.** The camp gate asks for a Google login before the game starts. Local progress still lives in your browser; signing in additionally keeps the cloud copy and your leaderboard row.
- **It is an idle game.** Start a task once and it runs by itself. Every action resolves on a fixed timer that scales with the tier — **3 seconds at the first tier, plus half a second for every tier after** (the interval is shown on the tier list and in the worksite header; the progress bar runs without a seconds readout). A task keeps running while you visit other tabs, and a banner at the top of every screen shows the current task, its countdown, and pulses every time an action completes.
- **Progression is steep.** Reaching **level 100** takes exactly **20,000,000 XP per skill** — each level needs a little more than the last (~2,041 XP for level 2, growing to ~402,000 for the final step into level 100).
- The **green pickaxe in the top bar** opens the Mining interface. **Iron is always the first ore** and is selected by default.
- Each tick damages the node and awards XP plus goods. A **critical strike** deals 2 damage, gives extra goods and boosts XP.
- Emptying a node's integrity bar **breaks** it for bonus goods and a burst of XP; the node then respawns.
- **Every 5 levels** unlocks a new tier for gathering skills, and the running task switches to the new tier automatically.
- **The world is an island.** The **Sailing** tab opens a 15×15 tiled map painted over an island artwork — **Deepwood Town at (0, 0)** on the green heart, a sandy **coast** ring around it and the **open sea** beyond (visible but impassable — a boat will come later). Press any tile and your guild walks there at **1 second per tile**; standing on an uncharted tile **charts it in 3 seconds**, and fresh ground pays the most Sailing XP (+25 plus 10 per tile of distance from town). Uncharted tiles show a **"?"** and the **frontier only grows one tile at a time** — you can't cross uncharted ground, so chart, then advance. More islands will be charted in future updates.
- **Location matters.** *(Keeper note: the cdtorresq@gmail.com account gets debug powers — near-instant actions, maxed skills and a tile-painting editor on the Sailing map, plus an export button to ship tile changes to all players.)* **Mining** only works on the **Old Quarry** (the eastern hill), **Hunting** on any wild tile — forest, shore or quarry (never town, the swamps or the Demonic Tree) — and **Combat** only in the **Slime Swamp** (the pond lands south of town), and **Timber and Herbs** anywhere in the **forest**. Butcher, Cooking and Smithing are processing trades — they work anywhere. Trade pages show where you are and what belongs there; when you're in the wrong spot the start button becomes a **"Walk to…"** shortcut into the map.
- Open the **satchel** (bag icon) to sell gathered goods for gold. Every trade page also keeps a small **satchel box** as its first panel (top-left) listing each tier's loot with live counts.
- **Tools are real gear.** Each trade needs the right tool equipped in a hand slot — Mining a **pickaxe**, Timber an **axe**, Herbs a **herb sack**, Hunting a **bow or spear**, Butcher a **butcher knife**, Cooking a **cooking knife**, Smithing a **hammer**. Pickaxes, axes, longbows and spears are **two-handed** and fill both hand slots. Every player gets a base tool of each kind; nothing is ever auto-equipped — open the **Inventory** tab (next to Mining in the top bar), click the tool in **Storage & Inventory**, and it goes into your hands. The worksite shows an **"In your hand"** cell under the action button; without the right tool the start button stays locked.
- The **Inventory** page: an **Equipment** box on top (Right hand and Left hand first, then armour, rings, trinkets and the potion belt — click anything worn to take it off), a **Storage & Inventory** toggle below it revealing a grid of squares — hover any square to see what it is (and sell it); click gear or a tool to equip. Potions are brewed from the bar above the grid.
- Spend gold at the **Guild Smithy** inside any gathering skill view to temper your tool. Each temper level adds **+20% action XP** and **+1 bonus good per broken node** (max level 5).
- The **?** button explains the controls and has a two-step **Reset progress** option. Press `Esc` to close any window. The mute toggle is in the top bar.

### The gathering chain

The trades feed each other. Processing skills consume their source's goods — **3 raw inputs become 1 product** per action — and a processing task that runs out of inputs simply waits, then resumes on its own once you restock.

- **Hunting → Butcher:** 3 game (rabbit, pheasant, fox…) become 1 cut (haunch, breast, ribs…).
- **Butcher → Cooking:** 3 cuts become 1 hearty meal (trail skewer, glade stew, wyrm banquet…).
- **Mining → Smithing:** 3 ore become 1 bar (iron bar, silver bar, runite bar…).

| Level | Mining | Woodcutting | Foraging | Hunting | Butcher | Cooking | Smithing |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Iron | Oak | Mossleaf | Rabbit | Rabbit Haunch | Trail Skewer | Iron Bar |
| 5 | Silver | Birch | Dewbloom | Pheasant | Pheasant Breast | Glade Stew | Silver Bar |
| 10 | Gold | Willow | Glowcap | Fox | Fox Ribs | Ember Roast | Gold Bar |
| 15 | Mithril | Maple | Sagefern | Boar | Boar Shoulder | Warden’s Pie | Mithril Bar |
| 20 | Adamantite | Yew | Moonpetal | Stag | Stag Haunch | Moonfeast | Adamantite Bar |
| 25 | Cobalt | Elderwood | Starbloom | Owlbear | Owlbear Flank | Wyrm Banquet | Runite Bar |
| 30 | Limonite | — | — | — | — | — | — |
| 35 | Siderite | — | — | — | — | — | — |
| 40 | Stibnite | — | — | — | — | — | — |
| 45 | Obsidian | — | — | — | — | — | — |
| 50 | Crystalum | — | — | — | — | — | — |

## Combat

Open the **Combat** tab to fight in the Mossring Arena. Combat is also idle: an exchange happens on the same tier-scaled timer (3s at the first quarry, +0.5s per tier) until you stop or switch tasks.

- **Your weapon sets your style.** Equip a **Sword** → Swords, a **Dagger** → Daggers, a **Staff** → Staves. Empty both hands → **Unarmed**. Guild tools (pickaxe, axe, sack, bow, spear, knives, hammer) are tagged as non-weapons and **can't train combat** — empty your hands or equip a weapon first.
- **Combat happens where the beasts live.** For now that is the **Slime Swamp** (the pond lands south of town): **Moss Slime** (rank 1), **Slimeling** (5), **Amber Slime** (10) and the **Zombie Slime** (15). Each creature squeals in its own way when struck — wet squishes for the slimes, a low groan for the zombie. The **Thicket Boar, Gloomfang Wolf, Bog Troll, Grave Knight and Dusk Wyrm** wait in future areas.
- **Four styles, each leveling on its own:**
  - **Unarmed** — fists and grit, always available with empty hands.
  - **Swords** — balanced damage and crits.
  - **Daggers** — lower base damage, far higher crit chance and crit damage.
  - **Staves** — heavy hits that siphon 15% of damage back as health.
- Every player starts with a base sword, dagger and staff alongside the base tools.
- **Combat rank** is your highest style level. New **quarry** unlocks by rank:

| Rank | Quarry | HP | Damage |
| --- | --- | --- | --- |
| 1 | Moss Slime | 24 | 4 |
| 5 | Thicket Boar | 60 | 7 |
| 10 | Gloomfang Wolf | 125 | 12 |
| 15 | Bog Troll | 240 | 18 |
| 20 | Grave Knight | 430 | 27 |
| 25 | Dusk Wyrm | 760 | 40 |

- Defeating a foe grants gold, style XP, a chance at **gear loot** and a chance at a **potion drop**. Lucky gear raises loot, gold and potion chances.
- When a foe falls, another of the same kind steps in; the fight keeps going. Defeat knocks off 5% of your gold, refills your health and resets the fight — the task keeps running.
- **Potion belt:** two potion slots (`potion1`, `potion2`) are drunk automatically as soon as you are at or below **50% health**, starting with slot I. You can also press **Sip a potion now** to drink one above that threshold.
- Switch style or quarry at any time, even mid-fight.

## Pack & equipment

- **Equipment slots (14):** helmet, shoulder, chest, hands, belt, boots, **4 rings**, **2 trinkets**, and **2 potion belt slots**.
- Gear comes in 6 tiers per slot type (Common → Mythic) and grants Attack, Defence, Health, Crit and/or Luck.
- The pack holds up to **120 gear pieces**; loot found while full is salvaged straight into gold. Anything equipped can be sold from the pack, and spare gear sells for its gold value.
- **Brewing:** every potion costs **2 herbs** of one kind from Foraging. Brewing adds the potion to your pack and fills an empty belt slot automatically.

| Potion | Herbs | Heal |
| --- | --- | --- |
| Mossleaf Salve | 2 × Mossleaf | 25 |
| Dewbloom Tonic | 2 × Dewbloom | 60 |
| Glowcap Elixir | 2 × Glowcap | 130 |
| Sagefern Draught | 2 × Sagefern | 270 |
| Moonpetal Flask | 2 × Moonpetal | 560 |
| Starbloom Cordial | 2 × Starbloom | 1,050 |

## Offline progress

- Close the tab or put your device to sleep and the guild keeps working. When you return, a **welcome-back report** sums up what your running task did: goods, XP, levels, unlocks, kills, gold, gear and potions used.
- Offline progress is capped at **8 hours** (and 6,000 ticks). Leaving a tab in the background for more than 30 seconds applies the same catch-up when you come back, so a running task is never silently paused.

## Global leaderboard & cloud save

The 🏆 trophy in the top bar opens a worldwide board ranked by **total gathering level** (then combat rank, then kills). While signed in and syncing, every player's progress uploads automatically — roughly once a minute while playing, after long absences, and when the tab closes — so the board is always a live snapshot of everyone's current guild.

- **Accounts are email + password**, Melvor-style: players register on the camp gate, and progress is tied to that email account. Passwords are stored only as salted, stretched SHA-256 hashes; every upload carries a **session token** the server issued at login, and the Sheet backend accepts a write only from the row's own session — nobody can update another player's score.
- **Cloud save:** each upload also stores the full save under the account. The board's "Your entry" panel has a **Restore** button, a newer cloud copy found on sign-in prompts a restore dialog, and a fresh browser adopts the account's cloud save automatically. Only the owning session can read the save back.
- **Sign in with Google** remains available as an alternative on the gate (optional; needs an OAuth client ID). If someone registers with their Gmail address, signing in with Google lands on the same row.
- Scores show a guild name (up to 20 letters, defaults to the email prefix); any player can pause syncing, and signing out re-locks the camp gate.
- **Forgot password:** the keeper edits the account's row in the Sheet (clear the `salt`/`hash`/`session` cells or delete the row) so the player can register again.

### One-time setup (~5 minutes, only you can do this)

The account system lives in your Google Sheet — GitHub Pages itself can't store anything:

1. Create a Google Sheet (e.g. "Mossword leaderboard").
2. **Extensions → Apps Script**, delete the sample code, paste the contents of [`apps-script/Code.gs`](apps-script/Code.gs), save.
3. **Deploy → New deployment → Web app** with *Execute as: Me* and *Who has access: Anyone*. Authorise and copy the Web app URL (it ends in `/exec`).
4. Paste that URL into `ENDPOINT` at the top of [`game-net.js`](game-net.js), commit and push.

That's it — email registration and sign-in now work with no further setup.

**Optional — the Google sign-in button:** already configured and published (client "Mossword Web" in the `Mossword` Cloud project, app in production). Google sign-in uses a full-page redirect flow (no popups), works for any Google account, and lands on the same row if the player registered with their Gmail address.

Note the board still can't stop a signed-in player from *playing badly on purpose* — it guarantees each row is written only by its own account.

## Features

- Six gathering skills — **Mining, Woodcutting, Foraging, Hunting, Butcher, Cooking, Smithing** — each with six unlockable tiers, unique SVG nodes and scenes, linked in a conversion chain (3 game → 1 cut → 1 meal; 3 ore → 1 bar).
- **Google sign-in gate**: the camp opens only for signed-in players, binding progress to their account.
- Dedicated **Combat** tab with three leveling styles, six quarry tiers, arena art, floating damage/heal/loot numbers and hit effects.
- Full **inventory**: equipment slots, pack, gear swapping, selling, potion brewing and belt assignment.
- **Global leaderboard** backed by a Google Sheet, gated by Google sign-in with server-verified identity; automatic background syncing, an opt-out, and a restorable full cloud save.
- Idle engine with tier-scaled ticks (3s + 0.5s per tier), live task banner, countdown bars and offline reports.
- Hand-drawn inline SVG artwork (nodes, foes, backdrops, icons, hero art, favicon) — no external images.
- Dark-green guild theme, responsive layouts for desktop, tablet and mobile.
- Synthesized WebAudio sound effects (no audio files), with mute.
- Toasts, unlock celebration windows, level-up bursts, reduced-motion support.
- Accessible buttons/labels, focus-trapped modals, live regions and keyboard support.
- Shareable link previews via Open Graph/Twitter meta tags and `og-image.png`.
- Automatic saves (`mossword-save-v1` key) with v1 → v2 migration, validation and recovery from corrupt saves.

## Run locally

Just open `index.html` in a browser, or serve the folder locally:

```powershell
# any static server works; this is a zero-dependency Node option
npx serve .
```

## Share / host

The live copy is hosted with GitHub Pages from the `main` branch. To update it, commit and push:

```powershell
git add .
git commit -m "Update game"
git push
```

GitHub Pages redeploys automatically. The shareable URL is:

```
https://cdtorresq-design.github.io/mossword/
```

## Files

- `index.html` — shell, top bar (camp brand, Mining pickaxe, Inventory, Timber, Herbs, Butcher, Hunting, Smithing, Combat, gold, pack, satchel, sound, help), meta tags and script load order.
- `styles.css` — theme, components, arena, pack, offline report, animations, responsive rules.
- `data.js` — shared rules, base skill definitions (Mining, Woodcutting, Foraging), save key, icons and art helpers.
- `content-skills.js` — complete definitions for the seven gathering trades, their tiers and the conversion chain (`inputs`).
- `content-items.js` — gear tiers, potions, combat styles and quarry.
- `content-state.js` — v2 save state, v1 migration and sanitising (incl. Sailing position), idle timing config, gear/combat stat helpers.
- `content-map.js` — the Sailing skill: the tiled Deepwood island (town at 0,0, the Demonic Tree — dungeon soon — the Slime Swamp, Old Quarry, coast and sea), terrain rules that gate gathering and combat by location, walking/charting costs and boat gating.
- `content-icons.js`, `content-nodes.js`, `content-scenes.js`, `content-foes.js` — extra SVG icons, nodes, backdrops and foes.
- `content-loot.js` — per-tier loot icons and names (Iron Ore, Oak Log, Rabbit Haunch, Trail Skewer, Iron Bar…); used by the trade satchel box, the worksite header, the input requirement and the satchel window.
- `game-core.js` — idle tick engine, XP, loot, potions, offline progress, persistence, audio and toasts.
- `game-views.js`, `game-views2.js` — view rendering for camp, skills, combat, pack, modals and reports.
- `game-net.js` — global leaderboard: Google sign-in (OAuth token client), verified score digest uploads, board fetching and the leaderboard view. Set `ENDPOINT` and `OAUTH_CLIENT_ID` here.
- `game-ui.js` — hash routing, event handling, live timers, modal framework and the `window.MosswordGame` debug/automation surface.
- `apps-script/Code.gs` — paste-ready Google Apps Script backend that stores one row per player in a Google Sheet.
- `favicon.svg`, `og-image.png` — browser icon and social preview image.

## Tuning

- Idle timings live in `content-state.js` (`IDLE`: `minMs`, `maxMs`, `offlineCapMs`, `combatHealThreshold`); tick safety limits (`MAX_OFFLINE_TICKS`) live in `game-core.js`.
- Leaderboard timing lives in `game-net.js`: `SUBMIT_MIN_MS` (throttle between uploads), `HEARTBEAT_MS` (idle re-upload), `BOARD_TTL` (board cache) and `BOARD_MAX` (rows shown). Identity binding and the login gate (`REQUIRE_LOGIN`) live there too — uploads only ever use the signed-in Google account.
- The conversion chain lives in `content-skills.js`: each processing skill's `inputs` array sets `{ skillId, ratio }` (currently 3 → 1 everywhere); source tiers pair by tier slot.
- Gathering tiers, XP, node HP and values live in `content-skills.js`; gear stats, potions, combat styles and quarry live in `content-items.js`.
- Shared numbers live at the top of `data.js`: `xpToNext(level)` (precomputed table totalling exactly 20,000,000 XP from level 1 to 100), `MAX_LEVEL` (100), `TOOL_COSTS`, `TOOL_XP_BONUS`, `CRIT_CHANCE`.
- Every unlock level is the `req` value on its tier entry.
