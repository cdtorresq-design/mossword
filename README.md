# Mossword — Deepwood Guild

A cozy, dark-green browser game about mining, woodcutting and foraging. No build step, no dependencies, no server code — just open the page and play.

**Play online:** https://cdtorresq-design.github.io/mossword/

Send that link to a friend. Progress is saved automatically in each player's browser with `localStorage`, so everyone gets their own save.

## How to play

- The **green pickaxe in the top bar** opens the Mining interface. **Iron is always the first ore** and is selected by default.
- **Click and hold** the node (or hold the action button, or hold `Space`) to keep swinging. Release to stop.
- Every strike damages the node and awards XP plus goods. A **critical strike** deals 2 damage, gives extra goods and boosts XP.
- Emptying a node's integrity bar **breaks** it for bonus goods and a burst of XP.
- **Every 5 levels** unlocks a new tier:

| Level | Mining | Woodcutting | Foraging |
| --- | --- | --- | --- |
| 1 | Iron | Oak | Mossleaf |
| 5 | Silver | Birch | Dewbloom |
| 10 | Gold | Willow | Glowcap |
| 15 | Mithril | Maple | Sagefern |
| 20 | Adamantite | Yew | Moonpetal |
| 25 | Runite | Elderwood | Starbloom |

- Open the **satchel** (bag icon) to sell goods for gold.
- Spend gold at the **Guild Smithy** inside any skill view to temper your tool. Each temper level adds **+20% strike XP** and **+1 bonus good per broken node** (max level 5).
- The **?** button explains controls and has a two-step **Reset progress** option.
- Press `Esc` to close any window. The mute toggle is in the top bar.

## Features

- Three complete skills: **Mining**, **Woodcutting**, **Foraging** — each with six unlockable tiers, unique SVG art and its own scene.
- Hand-drawn inline SVG nodes, cave/forest/glade backdrops, pickaxe hero illustration and favicon (no external images).
- Dark-green guild theme, responsive layouts for desktop, tablet and mobile.
- Synthesized WebAudio sound effects (no audio files), with mute.
- Toasts, unlock celebration windows, floating strike numbers, shard bursts, reduced-motion support.
- Accessible buttons/labels, keyboard controls, focus-trapped modals and live regions.
- Shareable link previews via Open Graph/Twitter meta tags and `og-image.png`.
- Automatic saves (`mossword-save-v1` key) with validation and recovery from corrupt saves.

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

- `index.html` — shell, top bar (camp, pickaxe/Mining, timber, herbs, gold, satchel, sound, help), meta tags.
- `styles.css` — theme, components, animations, responsive rules.
- `data.js` — game rules, skill/tier definitions, save loading/sanitising, SVG icons and artwork.
- `game.js` — view rendering, interaction, hold-to-repeat, XP/levels, modal system, selling, upgrades, audio and persistence.
- `favicon.svg`, `og-image.png` — browser icon and social preview image.

## Tuning

Most numbers live at the top of `data.js`: `xpToNext(level)`, `TOOL_COSTS`, `TOOL_XP_BONUS`, `HOLD_MS`, `CRIT_CHANCE`, and the per-tier `req`, `xp`, `hp`, `bonus`, and `value` fields. Unlock levels are the `req` values on each tier.
