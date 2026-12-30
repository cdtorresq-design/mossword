/* ============================================================
   MOSSWORD — quarry artwork for the arena
   ============================================================ */
(function () {
  'use strict';
  const M = window.Mossword;
  const P = {
    slime: { base: '#6fae62', base2: '#4e8a52', light: '#b7e386', shade: '#1d3a2a', glow: '#a8e07f', eye: '#f5ffe8', pupil: '#10241a' },
    slimeling: { base: '#8fce62', base2: '#65a848', light: '#d2f5a2', shade: '#2a4a20', glow: '#d8ff9e', eye: '#fbfff0', pupil: '#1a2a12' },
    amberslime: { base: '#d9a44d', base2: '#a87a34', light: '#ffd98a', shade: '#5c3d14', glow: '#ffcf6e', eye: '#fff6d8', pupil: '#3a2608' },
    zombieslime: { base: '#7a9a62', base2: '#54704a', light: '#b5cc96', shade: '#22301e', glow: '#b8d88a', eye: '#e8f4d0', pupil: '#142012', drool: '#c2d88a', stitch: '#31452a' },
    boar: { base: '#8a674a', base2: '#644838', light: '#c9a078', shade: '#3b2b26', glow: '#e8c472', eye: '#ffd76e', tusk: '#f7ecd0' },
    wolf: { base: '#64757c', base2: '#45545d', light: '#aebec2', shade: '#2a353b', glow: '#9fd8e8', eye: '#ffe38a', tusk: '#f7f2df' },
    troll: { base: '#4f7f57', base2: '#345c42', light: '#8fc27f', shade: '#1d3a2d', glow: '#b7e386', eye: '#ffcf5a', tusk: '#f3e6c4', moss: '#7fb86a', wood: '#6b4a32' },
    knight: { base: '#3f534b', base2: '#2a3b35', light: '#93a89d', shade: '#101c18', glow: '#8fe7a1', eye: '#b7ff9a', bone: '#cbbfa4', plume: '#7a3a3a' },
    wyrm: { base: '#3f6b5c', base2: '#2a4b44', light: '#7fc0a0', shade: '#142824', glow: '#d9b8ff', eye: '#ffd76e', horn: '#cdbb9a', tusk: '#f7f2df' }
  };
  const WRAP_TOP = (p) => `<ellipse cx="110" cy="192" rx="76" ry="11" fill="#020805" opacity=".55"/>
    <ellipse cx="110" cy="116" rx="92" ry="84" fill="${p.glow}" opacity=".12"/>`;

  function slime(p) {
    return `${WRAP_TOP(p)}
      <path d="M34 176c-8-28-2-58 20-80 18-18 42-30 62-30 20 0 40 12 54 32 16 22 22 52 12 80-6 16-34 22-74 22s-68-8-74-24Z" fill="${p.base}"/>
      <path d="M34 176c-8-28-2-58 20-80 10-10 22-18 34-24-16 18-24 42-22 68 2 22 12 40 28 52-22 0-54-4-60-16Z" fill="${p.base2}" opacity=".8"/>
      <path d="M66 122c8-18 24-30 44-36-12 10-20 22-24 38-2 8-22 4-20-2Z" fill="${p.light}" opacity=".5"/>
      <path d="M90 62c10-8 22-12 34-12-4 6-10 10-16 14 10 0 20 2 28 6-14 4-32 2-46-8Z" fill="${p.base2}"/>
      <ellipse cx="136" cy="70" rx="12" ry="6" fill="${p.base2}" opacity=".85" transform="rotate(24 136 70)"/>
      <ellipse cx="86" cy="136" rx="13" ry="15" fill="${p.eye}"/><ellipse cx="132" cy="136" rx="13" ry="15" fill="${p.eye}"/>
      <circle cx="89" cy="139" r="6" fill="${p.pupil}"/><circle cx="135" cy="139" r="6" fill="${p.pupil}"/>
      <circle cx="91" cy="135" r="2.2" fill="#ffffff"/><circle cx="137" cy="135" r="2.2" fill="#ffffff"/>
      <path d="M92 160c10 8 24 8 34 0" fill="none" stroke="${p.shade}" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M74 178c22 8 50 8 72 0" fill="none" stroke="${p.base2}" stroke-width="5" stroke-linecap="round" opacity=".65"/>
      <circle cx="60" cy="86" r="7" fill="${p.light}" opacity=".4"/><circle cx="150" cy="96" r="5" fill="${p.light}" opacity=".35"/>
      <circle cx="170" cy="136" r="2.4" fill="${p.glow}"/><circle cx="48" cy="140" r="2" fill="${p.glow}" opacity=".8"/>`;
  }

  function slimeling(p) {
    return `${WRAP_TOP(p)}
      <path d="M56 178c-6-20-2-42 14-58 13-13 30-22 44-22 15 0 29 9 39 23 12 16 16 38 9 58-4 12-24 16-53 16s-47-6-53-17Z" fill="${p.base}"/>
      <path d="M56 178c-6-20-2-42 14-58 7-7 16-13 24-17-11 13-17 30-15 49 1 16 8 29 20 38-16 0-38-3-43-12Z" fill="${p.base2}" opacity=".8"/>
      <path d="M78 132c6-13 17-22 32-26-9 7-15 16-18 27-1 6-16 3-14-1Z" fill="${p.light}" opacity=".55"/>
      <path d="M96 88c7-6 16-9 24-9-3 4-7 7-11 10 7 0 14 1 20 4-10 3-23 1-33-5Z" fill="${p.base2}"/>
      <ellipse cx="118" cy="64" rx="9" ry="4.5" fill="${p.base2}" opacity=".85" transform="rotate(20 118 64)"/>
      <ellipse cx="92" cy="140" rx="10" ry="12" fill="${p.eye}"/><ellipse cx="126" cy="140" rx="10" ry="12" fill="${p.eye}"/>
      <circle cx="94" cy="143" r="4.6" fill="${p.pupil}"/><circle cx="128" cy="143" r="4.6" fill="${p.pupil}"/>
      <circle cx="95.6" cy="139.6" r="1.8" fill="#ffffff"/><circle cx="129.6" cy="139.6" r="1.8" fill="#ffffff"/>
      <path d="M98 158c7 6 17 6 24 0" fill="none" stroke="${p.shade}" stroke-width="3.6" stroke-linecap="round"/>
      <path d="M74 176c18 6 42 6 60 0" fill="none" stroke="${p.base2}" stroke-width="4.4" stroke-linecap="round" opacity=".6"/>
      <circle cx="64" cy="98" r="5" fill="${p.light}" opacity=".45"/><circle cx="146" cy="104" r="3.6" fill="${p.light}" opacity=".4"/>
      <circle cx="162" cy="140" r="2.2" fill="${p.glow}"/><circle cx="52" cy="146" r="1.9" fill="${p.glow}" opacity=".8"/>
      <circle cx="112" cy="46" r="4" fill="${p.glow}" opacity=".9"/><circle cx="112" cy="52" r="2" fill="${p.glow}" opacity=".6"/>`;
  }

  function zombieslime(p) {
    return `${WRAP_TOP(p)}
      <path d="M30 178c-9-30-1-62 21-84 19-19 44-30 64-28 22 2 44 14 57 36 14 22 18 52 7 76-7 15-36 20-77 18-41-2-66-6-72-18Z" fill="${p.base}"/>
      <path d="M30 178c-9-30-1-62 21-84 11-11 24-19 37-23-17 17-26 42-25 67 1 20 10 36 24 48-24 1-51-5-57-8Z" fill="${p.base2}" opacity=".85"/>
      <path d="M64 128c7-19 24-31 45-36-13 9-21 21-26 36-2 8-21 5-19 0Z" fill="${p.light}" opacity=".5"/>
      <path d="M86 60c10-8 23-11 35-11-4 6-11 10-17 14 11 0 21 2 29 7-15 4-33 1-47-10Z" fill="${p.base2}"/>
      <path d="M150 62c8 0 15 3 20 8-7-1-13 0-19 3 6 2 10 5 14 9-9 1-19-2-25-9-3-4-2-9 10-11Z" fill="${p.light}" opacity=".4"/>
      <ellipse cx="84" cy="134" rx="13" ry="16" fill="${p.eye}"/><circle cx="86" cy="140" r="6" fill="${p.pupil}"/>
      <path d="M124 128c6-4 14-3 17 3 2 5-1 12-8 13-7 1-13-3-13-9 0-3 1-5 4-7Z" fill="${p.eye}"/>
      <circle cx="127" cy="138" r="5.4" fill="${p.pupil}"/>
      <path d="M96 162c12 6 26 5 36-2" fill="none" stroke="${p.stitch}" stroke-width="4" stroke-linecap="round"/>
      <path d="M104 158l-2 9M116 161l-1 9M126 159l1 8" stroke="${p.stitch}" stroke-width="3.4" stroke-linecap="round"/>
      <path d="M40 168c6 8 4 16-2 22M58 176c5 6 4 13-1 18M152 170c5 7 3 15-2 20" stroke="${p.drool}" stroke-width="6" stroke-linecap="round" fill="none" opacity=".85"/>
      <path d="M74 182c24 8 52 8 74 0" fill="none" stroke="${p.base2}" stroke-width="5" stroke-linecap="round" opacity=".6"/>
      <circle cx="58" cy="92" r="6" fill="${p.light}" opacity=".4"/><circle cx="160" cy="98" r="4.6" fill="${p.light}" opacity=".35"/>
      <circle cx="172" cy="140" r="2.4" fill="${p.glow}"/><circle cx="46" cy="146" r="2" fill="${p.glow}" opacity=".75"/>`;
  }

  function boar(p) {
    return `${WRAP_TOP(p)}
      <path d="M62 98 46 52l44 24ZM158 98l16-46-44 24Z" fill="${p.base2}"/>
      <path d="M66 88 56 62l26 14ZM154 88l10-26-26 14Z" fill="${p.base2}" opacity=".7"/>
      <path d="M62 112c0-30 22-52 48-52s48 22 48 52c0 30-20 56-48 68-28-12-48-38-48-68Z" fill="${p.base}"/>
      <path d="M74 94c10-14 22-20 36-20s26 6 36 20c-16-8-56-8-72 0Z" fill="${p.shade}" opacity=".78"/>
      <path d="M86 68c4-10 10-16 14-18M100 60c2-8 6-14 10-16M120 60c-2-8-6-14-10-16M134 68c-4-10-10-16-14-18" fill="none" stroke="${p.shade}" stroke-width="6" stroke-linecap="round"/>
      <path d="M66 128c-12 4-16 16-10 28 4-10 10-16 18-16ZM154 128c12 4 16 16 10 28-4-10-10-16-18-16Z" fill="${p.light}" opacity=".7"/>
      <ellipse cx="110" cy="148" rx="26" ry="19" fill="${p.light}"/>
      <ellipse cx="110" cy="148" rx="19" ry="13" fill="${p.base2}"/>
      <ellipse cx="102" cy="148" rx="3.2" ry="5" fill="${p.shade}"/><ellipse cx="118" cy="148" rx="3.2" ry="5" fill="${p.shade}"/>
      <path d="M84 142c-16 2-22-10-17-26 3 12 9 17 21 15ZM136 142c16 2 22-10 17-26-3 12-9 17-21 15Z" fill="${p.tusk}"/>
      <path d="M84 144c-10 0-15-6-16-15 4 7 8 11 16 11ZM136 144c10 0 15-6 16-15-4 7-8 11-16 11Z" fill="${p.light}" opacity=".7"/>
      <path d="M86 108c6-4 13-4 18 0-6 2-12 2-18 0Zm30 0c6-4 13-4 18 0-6 2-12 2-18 0Z" fill="${p.shade}"/>
      <circle cx="95" cy="108" r="3" fill="${p.eye}"/><circle cx="125" cy="108" r="3" fill="${p.eye}"/>
      <path d="M90 168c12 7 28 7 40 0-10 11-30 11-40 0Z" fill="${p.shade}" opacity=".45"/>
      <path d="M76 76c18-10 50-10 68 0-22-4-46-4-68 0Z" fill="${p.light}" opacity=".35"/>`;
  }

  function wolf(p) {
    return `${WRAP_TOP(p)}
      <path d="M28 202c4-40 26-66 62-72h40c36 6 58 32 62 72Z" fill="${p.base2}"/>
      <path d="M58 106 48 44l46 30ZM162 106l10-62-46 30Z" fill="${p.base}"/>
      <path d="M64 96 58 62l26 18ZM156 96l6-34-26 18Z" fill="${p.light}" opacity=".55"/>
      <path d="M62 108c0-22 20-40 48-40s48 18 48 40c0 26-18 50-34 62l-14 18-14-18c-16-12-34-36-34-62Z" fill="${p.base}"/>
      <path d="M62 122 40 134c14 12 26 14 38 10ZM158 122l22 12c-14 12-26 14-38 10Z" fill="${p.light}" opacity=".8"/>
      <path d="M110 118c-10 16-20 30-9 42 4 4 6 5 9 5s5-1 9-5c11-12 1-26-9-42Z" fill="${p.light}" opacity=".85"/>
      <path d="M82 112c6-5 14-6 21-2-7 2-14 3-21 2Zm35 0c7-4 15-3 21 2-7 1-14 0-21-2Z" fill="${p.shade}"/>
      <ellipse cx="93" cy="112" rx="5" ry="3.6" fill="${p.eye}" transform="rotate(14 93 112)"/><ellipse cx="127" cy="112" rx="5" ry="3.6" fill="${p.eye}" transform="rotate(-14 127 112)"/>
      <path d="M104 162c2-4 10-4 12 0-2 5-5 8-6 8s-4-3-6-8Z" fill="${p.shade}"/>
      <path d="M98 172 96 188l8-8ZM122 172l2 16-8-8Z" fill="${p.tusk}"/>
      <path d="M110 144v14m-8-2c4 3 12 3 16 0" fill="none" stroke="${p.shade}" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M80 82c18-10 42-10 60 0-20-4-40-4-60 0Z" fill="${p.light}" opacity=".4"/>
      <path d="M40 180c14-16 30-24 48-26-16 4-30 14-40 28ZM180 180c-14-16-30-24-48-26 16 4 30 14 40 28Z" fill="${p.light}" opacity=".35"/>`;
  }

  function troll(p) {
    return `${WRAP_TOP(p)}
      <path d="M162 202 152 66" stroke="${p.wood}" stroke-width="15" stroke-linecap="round"/>
      <circle cx="150" cy="54" r="24" fill="${p.wood}"/>
      <circle cx="150" cy="54" r="24" fill="none" stroke="${p.shade}" stroke-width="3" opacity=".5"/>
      <path d="M136 40c6-4 14-4 20 0M132 56h10M158 64h10" stroke="${p.light}" stroke-width="4" stroke-linecap="round" opacity=".4"/>
      <path d="M20 204c2-38 26-66 64-74h52c38 8 62 36 64 74Z" fill="${p.base}"/>
      <path d="M52 148c12-14 32-20 58-20s46 6 58 20c-18 10-38 14-58 14s-40-4-58-14Z" fill="${p.light}" opacity=".35"/>
      <path d="M28 196c8-22 22-36 42-42-6 12-8 26-6 42ZM192 196c-8-22-22-36-42-42 6 12 8 26 6 42Z" fill="${p.base2}"/>
      <path d="M54 164c10-10 24-10 34 0-8 8-24 8-34 0ZM132 164c10-10 24-10 34 0-8 8-24 8-34 0Z" fill="${p.moss}" opacity=".75"/>
      <path d="M74 84 56 70l18-4 12 14ZM146 84l18-14-18-4-12 14Z" fill="${p.base}"/>
      <path d="M76 86c0-26 14-46 34-46s34 20 34 46c0 26-14 46-34 54-20-8-34-28-34-54Z" fill="${p.base}"/>
      <path d="M78 82c8-14 20-22 32-22s24 8 32 22c-14-8-50-8-64 0Z" fill="${p.shade}" opacity=".7"/>
      <path d="M84 118c12 12 40 12 52 0 4 14-8 32-26 36-18-4-30-22-26-36Z" fill="${p.base2}"/>
      <path d="M88 128c12 6 32 6 44 0" fill="none" stroke="${p.shade}" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M88 142c2-8 8-8 12 0 2 10-2 22-10 28ZM132 142c-2-8-8-8-12 0-2 10 2 22 10 28Z" fill="${p.tusk}"/>
      <ellipse cx="95" cy="104" rx="5.5" ry="4" fill="${p.eye}"/><ellipse cx="125" cy="104" rx="5.5" ry="4" fill="${p.eye}"/>
      <circle cx="96" cy="104" r="1.8" fill="${p.shade}"/><circle cx="124" cy="104" r="1.8" fill="${p.shade}"/>
      <path d="M90 88c5-3 11-3 15 0M115 88c5-3 11-3 15 0" fill="none" stroke="${p.shade}" stroke-width="4" stroke-linecap="round"/>
      <ellipse cx="110" cy="114" rx="7" ry="5" fill="${p.shade}" opacity=".55"/>
      <circle cx="76" cy="64" r="2.2" fill="${p.glow}" opacity=".7"/><circle cx="148" cy="96" r="2" fill="${p.glow}" opacity=".6"/>`;
  }

  function knight(p) {
    return `${WRAP_TOP(p)}
      <path d="M24 204c2-34 24-58 58-66h56c34 8 56 32 58 66Z" fill="${p.base2}"/>
      <path d="M52 158c10-18 28-26 58-26s48 8 58 26c-18 12-38 18-58 18s-40-6-58-18Z" fill="${p.base}"/>
      <path d="M34 128c-10 18-12 40-8 58 10-16 22-28 38-34-10-8-20-16-30-24ZM186 128c10 18 12 40 8 58-10-16-22-28-38-34 10-8 20-16 30-24Z" fill="${p.base}"/>
      <path d="M92 128v42M128 128v42" stroke="${p.shade}" stroke-width="5" opacity=".6"/>
      <circle cx="110" cy="146" r="8" fill="none" stroke="${p.glow}" stroke-width="2.5" opacity=".8"/>
      <path d="M70 78c0-28 16-46 40-46s40 18 40 46v28c0 22-16 38-40 44-24-6-40-22-40-44Z" fill="${p.base}"/>
      <path d="M104 30c-4-14 4-24 18-26-8 8-8 16-4 26Z" fill="${p.plume}"/>
      <path d="M70 64C54 54 44 38 42 20c14 10 24 24 30 42ZM150 64c16-10 26-26 28-44-14 10-24 24-30 42Z" fill="${p.bone}"/>
      <path d="M82 80c8-8 20-12 28-12s20 4 28 12v16c0 8-4 16-10 22l-9-8-9 10-9-10-9 8c-6-6-10-14-10-22Z" fill="${p.shade}"/>
      <path d="M86 88c6-4 14-5 20-2-6 4-14 6-20 2ZM134 88c-6-4-14-5-20-2 6 4 14 6 20 2Z" fill="${p.eye}"/>
      <path d="M110 66v56M100 66c-4 8-4 16 0 22M120 66c4 8 4 16 0 22" fill="none" stroke="${p.light}" stroke-width="3" stroke-linecap="round" opacity=".75"/>
      <path d="M70 108c-8 8-14 16-18 26M150 108c8 8 14 16 18 26" fill="none" stroke="${p.light}" stroke-width="3.5" stroke-linecap="round" opacity=".6"/>
      <path d="M30 190 22 88l16-6 10 14-6 96Z" fill="${p.light}"/>
      <path d="M22 84 18 64l22 14-2 8Z" fill="${p.bone}"/>
      <path d="M30 148Z" fill="none"/>
      <path d="M30 190 22 88l10 10-2 92Z" fill="#ffffff" opacity=".18"/>
      <circle cx="106" cy="118" r="2.2" fill="${p.glow}" opacity=".8"/><circle cx="114" cy="118" r="2.2" fill="${p.glow}" opacity=".8"/>
      <circle cx="64" cy="78" r="2" fill="${p.glow}" opacity=".5"/><circle cx="160" cy="60" r="2.4" fill="${p.glow}" opacity=".5"/>`;
  }

  function wyrm(p) {
    return `${WRAP_TOP(p)}
      <path d="M2 78C20 36 58 16 104 24 82 36 64 56 54 82 34 76 16 74 2 78Z" fill="${p.base2}"/>
      <path d="M218 78c-18-42-56-62-102-54 22 12 40 32 50 58 20-6 38-8 52-4Z" fill="${p.base2}"/>
      <path d="M24 64C42 40 68 28 96 30M30 62 58 44M38 58 44 36M176 64c-18-24-44-36-72-34M170 62l-28-18M162 58l-6-22" fill="none" stroke="${p.light}" stroke-width="5" stroke-linecap="round" opacity=".5"/>
      <path d="M64 204c4-34 18-58 46-72 28 14 42 38 46 72Z" fill="${p.base2}"/>
      <path d="M86 188c8-6 40-6 48 0M82 174c10-6 46-6 56 0" fill="none" stroke="${p.light}" stroke-width="4" stroke-linecap="round" opacity=".45"/>
      <path d="M72 70C56 54 48 32 52 14c14 12 22 28 26 46ZM148 70c16-16 24-38 20-56-14 12-22 28-26 46Z" fill="${p.horn}"/>
      <path d="M84 60c4-14 2-28-4-40M136 60c-4-14-2-28 4-40" fill="none" stroke="${p.shade}" stroke-width="3" stroke-linecap="round" opacity=".4"/>
      <path d="M62 114c0-36 20-62 48-62s48 26 48 62c0 26-14 50-36 66l-12 12-12-12c-22-16-36-40-36-66Z" fill="${p.base}"/>
      <path d="M74 92c8-14 20-24 36-26-10 8-16 18-18 30-4 6-20 2-18-4Z" fill="${p.light}" opacity=".45"/>
      <path d="M84 84c10-5 22-6 34-2-6 4-12 6-18 6-6 0-11 0-16-4Z" fill="${p.shade}"/>
      <path d="M78 100c8-6 18-6 24 0-8 3-16 3-24 0ZM142 100c-8-6-18-6-24 0 8 3 16 3 24 0Z" fill="${p.eye}"/>
      <path d="M88 99c2 0 4 1 6 2-2 1-4 1-6-2ZM132 99c-2 0-4 1-6 2 2 1 4 1 6-2Z" fill="${p.shade}"/>
      <ellipse cx="110" cy="126" rx="14" ry="10" fill="${p.base2}"/>
      <ellipse cx="104" cy="126" rx="2.6" ry="3.6" fill="${p.shade}"/><ellipse cx="116" cy="126" rx="2.6" ry="3.6" fill="${p.shade}"/>
      <path d="M84 146c14 16 38 16 52 0 6 12-8 28-26 34-18-6-32-22-26-34Z" fill="${p.shade}"/>
      <path d="M88 152l5 10 5-8ZM100 158l5 10 5-10ZM112 160l5 8 5-10ZM124 152l4 9 4-9Z" fill="${p.tusk}"/>
      <path d="M92 112c12 3 24 3 36 0M96 118c9 2 19 2 28 0" fill="none" stroke="${p.light}" stroke-width="2.6" stroke-linecap="round" opacity=".55"/>
      <circle cx="56" cy="98" r="2.6" fill="${p.glow}" opacity=".7"/><circle cx="170" cy="120" r="2.2" fill="${p.glow}" opacity=".6"/><circle cx="40" cy="128" r="1.8" fill="${p.glow}" opacity=".45"/>`;
  }

  const DRAW = { slime, slimeling, amberslime: slime, zombieslime, boar, wolf, troll, knight, wyrm };
  M.foeArt = function (foeId) {
    const fn = DRAW[foeId] || slime;
    return `<svg viewBox="0 0 220 220" aria-hidden="true">${fn(P[foeId] || P.slime)}</svg>`;
  };
})();
