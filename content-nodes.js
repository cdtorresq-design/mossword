/* ============================================================
   MOSSWORD — SVG nodes for butcher, hunting and smithing
   ============================================================ */
(function () {
  'use strict';
  const M = window.Mossword;
  const baseNodeArt = M.nodeArt;

  function spark(cx, cy, size, color, opacity) {
    return `<path d="M${cx} ${cy - size}c${size * 0.14} ${size * 0.62} ${size * 0.38} ${size * 0.86} ${size} ${size} -${size * 0.62} ${size * 0.14} -${size * 0.86} ${size * 0.38} -${size} ${size} -${size * 0.14} -${size * 0.62} -${size * 0.38} -${size * 0.86} -${size} -${size} ${size * 0.62} -${size * 0.14} ${size * 0.86} -${size * 0.38} ${size} -${size}Z" fill="${color}" opacity="${opacity == null ? 0.9 : opacity}"/>`;
  }

  function butcherArt(tier, index, p) {
    const rot = [-4, 3, -2, 2, -3, 4][index] || 0;
    return `<svg viewBox="0 0 220 220" aria-hidden="true">
      <ellipse cx="110" cy="190" rx="76" ry="11" fill="#020805" opacity=".55"/>
      <ellipse cx="110" cy="118" rx="88" ry="82" fill="${p.glow}" opacity=".08"/>
      <g transform="rotate(${rot} 110 115)">
        <path d="M168 76c10-15 29-17 37-4 7 11-2 25-17 25-10 0-18-6-20-13Z" fill="${p.bone}"/>
        <path d="M170 76c10-8 22-10 30-4-8-1-16 1-22 8Z" fill="#ffffff" opacity=".45"/>
        <path d="M178 89c8-4 16-6 23-4-7 4-14 7-23 6Z" fill="${p.shade}" opacity=".3"/>
        <path d="M44 108c0-34 30-58 70-58 48 0 82 25 84 62 2 34-26 58-66 60-46 2-86-20-88-64Z" fill="${p.fat}"/>
        <path d="M54 108c1-29 27-50 61-50 43 0 73 22 75 54 2 30-23 50-58 52-40 2-77-17-78-56Z" fill="${p.base2}"/>
        <path d="M64 110c1-24 23-43 52-43 37 0 63 18 65 47 1 26-20 43-50 45-35 2-66-15-67-49Z" fill="${p.base}"/>
        <path d="M66 106c6-20 26-34 54-36-21 6-38 18-46 36-3 7-9 4-8 0Z" fill="${p.light}" opacity=".5"/>
        <path d="M92 79c18-18 49-19 69-7-22-3-42 2-58 14-8 6-16 0-11-7Z" fill="${p.fat}" opacity=".82"/>
        <path d="M146 100c16 10 24 24 24 39-7-13-17-24-32-31-9-4-2-14 8-8Z" fill="${p.fat}" opacity=".7"/>
        <path d="M82 124c12 8 26 11 42 8-14 8-32 8-46 1-8-4-4-14 4-9Z" fill="${p.fat}" opacity=".65"/>
        <path d="M120 126c10-5 20-5 29 0-9 2-18 3-29 0Z" fill="${p.gemLight}" opacity=".7"/>
        <path d="M106 88c6-2 12-2 18 1-7 1-12 2-18-1Zm-18 10c5-3 11-4 16-2-5 2-10 4-16 2Z" fill="${p.fat}" opacity=".65"/>
        <path d="M70 136c10 12 26 18 44 17-18 8-40 3-52-10-5-6 2-13 8-7Z" fill="${p.shade}" opacity=".42"/>
        <path d="M150 96c8-2 15-1 21 3-6 2-14 2-21-3Z" fill="${p.gemLight}" opacity=".8"/>
        <path d="M96 70c4-3 10-4 15-2-4 3-9 4-15 2Z" fill="${p.gemLight}" opacity=".9"/>
      </g>
      <path d="M38 170c10-11 24-13 34-8-7 1-13 4-17 9 8-1 15 1 20 4-13 5-27 3-37-5Z" fill="#5c9a5a"/>
      <path d="M52 162c2-10 10-16 20-17-5 5-8 11-8 18-4 2-8 1-12-1Z" fill="#7dbd70" opacity=".85"/>
      <circle cx="164" cy="160" r="5" fill="${p.shade}" opacity=".8"/><circle cx="176" cy="150" r="4" fill="${p.shade}" opacity=".65"/>
      ${spark(58, 60, 7, p.glow, 0.9)}${spark(176, 132, 5, p.glow, 0.75)}${spark(44, 128, 4, p.glow, 0.55)}
      <circle cx="188" cy="106" r="2" fill="${p.glow}" opacity=".6"/>
    </svg>`;
  }

  function huntingCreature(index, p) {
    const eye = p.eye || '#ffe6a1';
    if (index === 0) { // rabbit
      return `<path d="M86 104C74 78 70 48 80 32c14 14 20 42 16 72ZM134 104c12-26 16-56 6-72-14 14-20 42-16 72Z" fill="${p.base}"/>
        <path d="M88 98C80 78 78 56 84 44c8 12 10 34 8 54ZM132 98c8-20 10-42 4-54-8 12-10 34-8 54Z" fill="${p.light}" opacity=".5"/>
        <ellipse cx="110" cy="128" rx="37" ry="35" fill="${p.base}"/>
        <path d="M110 94c19 0 35 15 37 33-10-14-22-21-37-21s-27 7-37 21c2-18 18-33 37-33Z" fill="${p.light}" opacity=".35"/>
        <ellipse cx="96" cy="122" rx="4.5" ry="5.5" fill="${p.shade}"/><ellipse cx="124" cy="122" rx="4.5" ry="5.5" fill="${p.shade}"/>
        <circle cx="97.5" cy="120.5" r="1.6" fill="${eye}"/><circle cx="125.5" cy="120.5" r="1.6" fill="${eye}"/>
        <path d="M105 136c3-3 7-3 10 0-1 4-3 6-5 6s-4-2-5-6Z" fill="${p.shade}"/>
        <path d="M110 142v6m0 0c-4 4-9 5-13 3m13-3c4 4 9 5 13 3" fill="none" stroke="${p.shade}" stroke-width="2" stroke-linecap="round"/>`;
    }
    if (index === 1) { // pheasant
      return `<path d="M76 148C50 132 40 104 44 78c18 12 32 32 40 56 2 6 0 12-8 14Z" fill="${p.base2}"/>
        <path d="M68 138C52 122 48 102 50 88c10 12 18 28 24 44Z" fill="${p.shade}" opacity=".55"/>
        <path d="M64 132c8-2 14-8 18-16M56 114c8 0 15-4 20-10" fill="none" stroke="${p.gem}" stroke-width="2.5" stroke-linecap="round" opacity=".6"/>
        <ellipse cx="112" cy="142" rx="36" ry="34" fill="${p.base}"/>
        <path d="M112 108c-18 0-32 12-36 28 10-10 22-16 36-16s26 6 36 16c-4-16-18-28-36-28Z" fill="${p.light}" opacity=".4"/>
        <circle cx="116" cy="104" r="24" fill="${p.base2}"/>
        <path d="M104 84c2-12 10-20 22-20-4 6-6 12-6 20M112 82c6-10 16-14 26-10-6 4-10 9-12 16" fill="${p.gem}" opacity=".9"/>
        <path d="M140 102 164 110 140 118Z" fill="${p.gem}"/>
        <circle cx="126" cy="99" r="5.5" fill="${p.shade}"/><circle cx="127.5" cy="97.5" r="1.8" fill="${eye}"/>
        <path d="M96 128c10 8 22 10 34 6-10 8-26 8-38 0-6-4-2-10 4-6Z" fill="${p.light}" opacity=".55"/>
        <path d="M98 158c8 4 18 4 26 0-7 7-19 7-26 0Z" fill="${p.shade}" opacity=".4"/>`;
    }
    if (index === 2) { // fox
      return `<path d="M64 108 56 56l38 28ZM156 108l8-52-38 28Z" fill="${p.base}"/>
        <path d="M68 98 64 68l22 16ZM152 98l4-30-22 16Z" fill="${p.light}" opacity=".55"/>
        <path d="M68 104c0-19 19-32 42-32s42 13 42 32c0 27-20 58-42 74-22-16-42-47-42-74Z" fill="${p.base}"/>
        <path d="M74 118 52 130c14 10 24 10 34 6ZM146 118l22 12c-14 10-24 10-34 6Z" fill="${p.light}" opacity=".8"/>
        <path d="M110 118c-9 14-17 26-8 36 3 3 5 4 8 4s5-1 8-4c9-10 1-22-8-36Z" fill="${p.gemLight}" opacity=".85"/>
        <path d="M84 120c6-4 13-4 18 0-6 1-12 1-18 0Zm34 0c6-4 13-4 18 0-6 1-12 1-18 0Z" fill="${p.shade}"/>
        <circle cx="93" cy="116" r="3.4" fill="${eye}"/><circle cx="127" cy="116" r="3.4" fill="${eye}"/>
        <path d="M104 164c2-3 10-3 12 0-2 4-5 7-6 7s-4-3-6-7Z" fill="${p.shade}"/>
        <path d="M78 98c18-10 46-10 64 0-20-5-44-5-64 0Z" fill="${p.light}" opacity=".45"/>`;
    }
    if (index === 3) { // boar
      return `<path d="M64 100 52 64l34 18ZM156 100l12-36-34 18Z" fill="${p.base2}"/>
        <path d="M62 112c0-30 22-52 48-52s48 22 48 52c0 28-20 54-48 66-28-12-48-38-48-66Z" fill="${p.base}"/>
        <path d="M76 90c10-14 22-20 34-20 12 0 24 6 34 20-16-8-44-8-68 0Z" fill="${p.shade}" opacity=".8"/>
        <path d="M88 68c4-10 10-16 14-18M102 60c2-8 6-14 10-16M118 60c-2-8-6-14-10-16M132 68c-4-10-10-16-14-18" fill="none" stroke="${p.shade}" stroke-width="5" stroke-linecap="round"/>
        <ellipse cx="110" cy="148" rx="25" ry="18" fill="${p.light}"/>
        <ellipse cx="110" cy="148" rx="18" ry="12" fill="${p.base2}"/>
        <ellipse cx="102" cy="148" rx="3" ry="4.5" fill="${p.shade}"/><ellipse cx="118" cy="148" rx="3" ry="4.5" fill="${p.shade}"/>
        <path d="M84 142c-15 2-21-8-17-24 3 11 9 16 21 14ZM136 142c15 2 21-8 17-24-3 11-9 16-21 14Z" fill="${p.gemLight}"/>
        <path d="M88 110c6-3 12-3 16 0-5 2-11 2-16 0Zm28 0c6-3 12-3 16 0-5 2-11 2-16 0Z" fill="${p.shade}"/>
        <circle cx="96" cy="108" r="2.6" fill="${eye}"/><circle cx="124" cy="108" r="2.6" fill="${eye}"/>
        <path d="M92 168c10 6 26 6 36 0-9 10-27 10-36 0Z" fill="${p.shade}" opacity=".45"/>`;
    }
    if (index === 4) { // stag
      return `<path d="M88 86C72 70 66 50 60 24M74 60 46 54M68 46 82 26M96 72 100 44M72 60l10 16M132 86c16-16 22-36 28-62M146 60l28-6M152 46l-14-20M124 72l-4-28M148 60l-10 16" fill="none" stroke="${p.gem}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M88 86C72 70 66 50 60 24M74 60 46 54M68 46 82 26M96 72 100 44M132 86c16-16 22-36 28-62M146 60l28-6M152 46l-14-20M124 72l-4-28" fill="none" stroke="${p.gemLight}" stroke-width="2.2" stroke-linecap="round" opacity=".65"/>
        <path d="M84 86 60 82l6 24 14-6ZM136 86l24-4-6 24-14-6Z" fill="${p.base2}"/>
        <path d="M86 86c-8 2-12 14-8 28 6 24 20 44 32 60 12-16 26-36 32-60 4-14 0-26-8-28-14-8-34-8-48 0Z" fill="${p.base}"/>
        <path d="M110 96c-10 22-14 40-10 58 4 8 7 12 10 16 3-4 6-8 10-16 4-18 0-36-10-58Z" fill="${p.light}" opacity=".55"/>
        <path d="M88 108c6-3 12-3 16 0-5 2-11 2-16 0Zm28 0c6-3 12-3 16 0-5 2-11 2-16 0Z" fill="${p.shade}"/>
        <circle cx="96" cy="106" r="2.8" fill="${eye}"/><circle cx="124" cy="106" r="2.8" fill="${eye}"/>
        <path d="M102 158c2-3 14-3 16 0-2 5-6 8-8 8s-6-3-8-8Z" fill="${p.shade}"/>
        <path d="M96 138c9 5 19 5 28 0-8 7-20 7-28 0Z" fill="${p.shade}" opacity=".35"/>`;
    }
    // owlbear
    return `<path d="M70 82 46 38l44 26ZM150 82l24-44-44 26Z" fill="${p.base2}"/>
      <path d="M72 76 56 48l26 16ZM148 76l16-28-26 16Z" fill="${p.gem}"/>
      <path d="M64 112c0-30 20-52 46-52s46 22 46 52c0 30-18 56-46 66-28-10-46-36-46-66Z" fill="${p.base}"/>
      <path d="M80 92c10-12 20-16 30-16s20 4 30 16c-16-6-44-6-60 0Z" fill="${p.light}" opacity=".45"/>
      <path d="M76 102c-10 10-12 24-4 36 6-8 8-18 6-30ZM144 102c10 10 12 24 4 36-6-8-8-18-6-30Z" fill="${p.gem}" opacity=".8"/>
      <circle cx="90" cy="118" r="16" fill="${p.gemLight}"/><circle cx="130" cy="118" r="16" fill="${p.gemLight}"/>
      <circle cx="90" cy="118" r="11" fill="${p.base2}"/><circle cx="130" cy="118" r="11" fill="${p.base2}"/>
      <circle cx="90" cy="118" r="6.5" fill="${p.shade}"/><circle cx="130" cy="118" r="6.5" fill="${p.shade}"/>
      <circle cx="92.5" cy="115.5" r="2.2" fill="${eye}"/><circle cx="132.5" cy="115.5" r="2.2" fill="${eye}"/>
      <path d="M101 132 110 146 119 132c-2 8-5 13-9 18-4-5-7-10-9-18Z" fill="${p.gem}"/>
      <path d="M110 150v4m0 0c-6 5-12 6-17 4m17-4c6 5 12 6 17 4" fill="none" stroke="${p.shade}" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M76 148c10 4 20 6 34 6s24-2 34-6c-8 12-20 20-34 24-14-4-26-12-34-24Z" fill="${p.base2}" opacity=".55"/>
      <path d="M86 160c7 4 15 6 24 6s17-2 24-6" fill="none" stroke="${p.light}" stroke-width="2.5" stroke-linecap="round" opacity=".5"/>`;
  }

  function huntingArt(tier, index, p) {
    return `<svg viewBox="0 0 220 220" aria-hidden="true">
      <ellipse cx="110" cy="190" rx="72" ry="10" fill="#020805" opacity=".55"/>
      <ellipse cx="110" cy="116" rx="90" ry="84" fill="${p.glow}" opacity=".08"/>
      <circle cx="110" cy="112" r="86" fill="${p.shade}" opacity=".65"/>
      <circle cx="110" cy="112" r="86" fill="none" stroke="${p.glow}" stroke-width="2.5" opacity=".55"/>
      <circle cx="110" cy="112" r="74" fill="#081b12" opacity=".72"/>
      <circle cx="110" cy="112" r="74" fill="none" stroke="${p.gem}" stroke-width="2" stroke-dasharray="3 8" stroke-linecap="round" opacity=".5"/>
      <path d="M38 158c14-8 26-10 38-6-10 2-18 6-24 12 14-2 26 0 36 6-18 6-36 2-50-12ZM182 158c-14-8-26-10-38-6 10 2 18 6 24 12-14-2-26 0-36 6 18 6 36 2 50-12Z" fill="${p.leaf}" opacity=".85"/>
      ${huntingCreature(index, p)}
      ${spark(54, 62, 7, p.glow, 0.9)}${spark(168, 94, 5.5, p.glow, 0.78)}${spark(150, 178, 4.5, p.glow, 0.6)}
      <circle cx="60" cy="170" r="2.2" fill="${p.glow}" opacity=".6"/><circle cx="176" cy="60" r="2" fill="${p.glow}" opacity=".55"/>
    </svg>`;
  }

  function smithingArt(tier, index, p) {
    const stacks = 1 + Math.min(2, Math.floor(index / 2));
    const ingot = (x, y, w, h) => `<g>
      <path d="M${x} ${y}h${w}l10 ${h}H${x - 10}l10 -${h}Z" fill="${p.gem}" transform="skewX(0)"/>
      <path d="M${x} ${y}h${w}l4 ${Math.round(h * 0.45)}H${x - 4}l4 -${Math.round(h * 0.45)}Z" fill="${p.gemLight}"/>
      <path d="M${x - 10} ${y + h}h${w + 20}l-4 9H${x - 6}l-4 -9Z" fill="${p.shade}" opacity=".65"/>
      <path d="M${x + 4} ${y + 2}h${Math.round(w * 0.35)}l2 4H${x + 6}Z" fill="#ffffff" opacity=".5"/>
    </g>`;
    return `<svg viewBox="0 0 220 220" aria-hidden="true">
      <ellipse cx="110" cy="194" rx="82" ry="10" fill="#020805" opacity=".55"/>
      <ellipse cx="110" cy="112" rx="90" ry="84" fill="${p.glow}" opacity=".1"/>
      <ellipse cx="110" cy="132" rx="60" ry="30" fill="${p.ember}" opacity=".16"/>
      <path d="M170 190 148 112" fill="none" stroke="#7a5234" stroke-width="8" stroke-linecap="round"/>
      <path d="M168 184 150 120" fill="none" stroke="#c99562" stroke-width="2" stroke-linecap="round" opacity=".55"/>
      <g transform="rotate(-38 146 100)">
        <rect x="122" y="82" width="48" height="24" rx="5" fill="${p.light}"/>
        <rect x="122" y="82" width="48" height="9" rx="4" fill="#ffffff" opacity=".35"/>
        <rect x="136" y="106" width="16" height="10" rx="2" fill="${p.shade}"/>
      </g>
      ${stacks >= 3 ? ingot(72, 78, 56, 10) : ''}
      ${stacks >= 2 ? ingot(66, 90, 66, 11) : ''}
      ${ingot(74, 104, 64, 12)}
      <path d="M30 136c-12 0-20-7-22-16 14 2 30 2 44 10Z" fill="${p.base}"/>
      <path d="M36 124h140l10-8c-6-14-24-20-46-20H96c-24 0-44 8-52 20l-8 8Z" fill="${p.base2}"/>
      <path d="M40 124h136l4-8H48l-8 8Z" fill="${p.light}" opacity=".7"/>
      <path d="M84 132h52l-9 34h-34l-9-34Z" fill="${p.shade}"/>
      <path d="M90 134h14l-4 30h-8l-2-30Z" fill="${p.base}" opacity=".45"/>
      <path d="M56 190c2-14 16-24 34-24h40c18 0 32 10 34 24v4H56v-4Z" fill="${p.base}"/>
      <path d="M64 188c4-10 14-16 26-16h40c12 0 22 6 26 16H64Z" fill="${p.base2}"/>
      <circle cx="72" cy="90" r="2.2" fill="${p.ember}" opacity=".9"/><circle cx="152" cy="62" r="2.4" fill="${p.ember}" opacity=".8"/>
      <circle cx="96" cy="52" r="1.8" fill="${p.ember}" opacity=".7"/><circle cx="168" cy="138" r="2" fill="${p.ember}" opacity=".65"/>
      ${spark(62, 56, 8, p.glow, 0.9)}${spark(172, 100, 6, p.glow, 0.75)}${spark(46, 152, 4.5, p.glow, 0.55)}
    </svg>`;
  }

  function cookingArt(tier, index, p) {
    const bob = [0, 2, -2, 1, -1, 3][index] || 0;
    return `<svg viewBox="0 0 220 220" aria-hidden="true">
      <ellipse cx="110" cy="192" rx="78" ry="11" fill="#020805" opacity=".55"/>
      <ellipse cx="110" cy="120" rx="86" ry="80" fill="${p.glow}" opacity=".08"/>
      <g transform="translate(0 ${bob})">
        <path d="M60 96c-14 12-22 30-22 48h18c0-14 6-27 16-36Z" fill="${p.potDark}"/>
        <path d="M160 96c14 12 22 30 22 48h-18c0-14-6-27-16-36Z" fill="${p.potDark}"/>
        <path d="M74 88h72c16 0 28 12 28 28v18c0 20-16 34-36 34H82c-20 0-36-14-36-34v-18c0-16 12-28 28-28Z" fill="${p.pot}"/>
        <path d="M74 88h72c16 0 28 12 28 28v8c-6-12-18-18-34-18H80c-16 0-28 6-34 18v-8c0-16 12-28 28-28Z" fill="${p.potLight}" opacity=".8"/>
        <rect x="66" y="82" width="88" height="14" rx="7" fill="${p.potDark}"/>
        <path d="M110 82c-9-7-13-15-11-25 3 7 8 11 14 12-2-8 1-14 7-19 0 9 3 15 9 19 2 5 0 9-5 13Z" fill="${p.potLight}" opacity=".65"/>
        <path d="M84 118c8-6 18-6 26 0-9 3-18 3-26 0Zm32 6c7-5 15-5 22 0-8 2-15 2-22 0Z" fill="${p.foodLight}" opacity=".85"/>
        <path d="M78 126c9 10 21 15 33 15 14 0 26-6 33-15 3 12-12 24-33 24s-37-11-33-24Z" fill="${p.food}"/>
        <path d="M96 130c5 4 11 6 17 6-6 3-13 2-17-6Zm36 2c4 2 8 3 12 2-4 4-10 3-12-2Z" fill="${p.foodLight}"/>
        <circle cx="92" cy="104" r="2" fill="${p.foodLight}" opacity=".8"/><circle cx="132" cy="100" r="1.8" fill="${p.foodLight}" opacity=".7"/>
      </g>
      <path d="M76 186c2-10 9-18 18-22-5 8-6 15-4 22Zm34-4c1-9 7-16 15-20-3 8-3 14 0 20Zm36 2c2-8 8-14 16-17-4 7-5 12-3 17Z" fill="${p.ember}"/>
      <path d="M88 198c4-6 10-9 17-10-4 5-5 8-3 10Zm28-1c3-5 8-8 13-9-2 4-2 7 0 9Z" fill="${p.glow}" opacity=".85"/>
      ${spark(56, 150, 7, p.glow, 0.85)}${spark(172, 96, 6, p.glow, 0.7)}${spark(150, 52, 5, p.glow, 0.6)}
    </svg>`;
  }

  M.nodeArt = function (skillId, tier, index) {
    const p = M.tierPalette(skillId, index);
    if (skillId === 'butcher') return butcherArt(tier, index, p);
    if (skillId === 'hunting') return huntingArt(tier, index, p);
    if (skillId === 'cooking') return cookingArt(tier, index, p);
    if (skillId === 'smithing') return smithingArt(tier, index, p);
    return baseNodeArt(skillId, tier, index);
  };
})();
