/* ============================================================
   MOSSWORD — extra 24px stroke icons
   ============================================================ */
(function () {
  'use strict';
  const M = window.Mossword;
  const baseIcon = M.icon;
  const S = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
  const F = 'fill="currentColor" stroke="none"';
  const EXTRA = {
    cleaver: `<path d="M5 4h10l3.5 4.5V15H9.5L5 20V4Z" ${S}/><circle cx="14.5" cy="9" r="1.4" ${F}/><path d="M5 15h12" ${S}/>`,
    bow: `<path d="M6 3c7 4 9 7 9 9s-2 5-9 9M6 3v18M3 12h16m-4-4 4 4-4 4" ${S}/>`,
    sword: `<path d="M14.5 17.5 3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2" ${S}/>`,
    swords: `<path d="M4 4l11.5 11.5M20 4 8.5 15.5M4 4l1 4 4 1M20 4l-1 4-4 1M7 16l-3 4M5 18l2 2M17 16l3 4M19 18l-2 2" ${S}/>`,
    dagger: `<path d="M20 4 10 14M20 4l-1.5 5-2 2-2-2-2 2M10 14l4 4M10 14l-3 2.5M7 16.5l3 3M5 21l2-2" ${S}/>`,
    staff: `<path d="M5 21 16.5 6" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/><circle cx="18.3" cy="4.2" r="2.8" ${S}/><path d="M13.5 4.5h.01M20.5 9.5h.01" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>`,
    heart: `<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10Z" ${S}/>`,
    shield: `<path d="M12 3 5 6v6c0 4 3 7 7 9 4-2 7-5 7-9V6l-7-3Z" ${S}/><path d="m9 12 2.2 2.2L15 10.4" ${S}/>`,
    helmet: `<path d="M4 16a8 8 0 0 1 16 0v1H4v-1ZM4 13h16M12 6v7" ${S}/>`,
    shoulder: `<path d="M4 15c0-5 3-8 8-8s8 3 8 8l-3 1c-1-3-2-4-5-4s-4 1-5 4l-3-1Z" ${S}/><path d="M8 16v4M16 16v4" ${S}/>`,
    chest: `<path d="M8 4h8l3 4-2 3-1-1v10H8V10l-1 1-2-3 3-4Z" ${S}/><path d="M12 4v16M9 11h6" ${S}/>`,
    hands: `<path d="M7 13V6.5a1.5 1.5 0 0 1 3 0V11m0-6.5V4.5a1.5 1.5 0 0 1 3 0V11m0-5.5a1.5 1.5 0 0 1 3 0V12m0-4.5a1.5 1.5 0 0 1 3 0V15c0 3.3-2.2 5.5-5.5 5.5H12c-2.5 0-4-.8-5.2-3L4 13.4a1.6 1.6 0 0 1 2.6-1.8L7 13" ${S}/>`,
    belt: `<rect x="3" y="9" width="18" height="6" rx="1.5" ${S}/><rect x="9.5" y="8" width="5" height="8" rx="1.5" ${S}/><path d="M16.5 12h.01M19 12h.01" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>`,
    boots: `<path d="M5 4h6v8l6 3c2 1 3 2.5 3 4H5V4Z" ${S}/><path d="M11 4v7M8 9h3" ${S}/>`,
    ring: `<circle cx="12" cy="14.5" r="5.5" ${S}/><path d="m8.5 6.5 3.5-3 3.5 3-3.5 4-3.5-4Z" ${S}/>`,
    trinket: `<path d="M7 3c0 4 2 6 5 6s5-2 5-6" ${S}/><circle cx="12" cy="15" r="5" ${S}/><path d="m12 12.3.8 1.7 1.9.3-1.4 1.3.4 1.9-1.7-.9-1.7.9.4-1.9-1.4-1.3 1.9-.3.8-1.7Z" ${F}/>`,
    potion: `<path d="M9 3h6M10 3v5l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3M7.5 15h9" ${S}/><circle cx="11" cy="18" r="1.1" ${F}/>`,
    play: `<path d="M8 5.5v13l11-6.5-11-6.5Z" ${F}/>`,
    pause: `<rect x="7" y="5" width="3.5" height="14" rx="1" ${F}/><rect x="13.5" y="5" width="3.5" height="14" rx="1" ${F}/>`,
    stop: `<rect x="6" y="6" width="12" height="12" rx="2.5" ${F}/>`,
    hourglass: `<path d="M7 3h10M7 21h10M8 3c0 5 4 6 4 9s-4 4-4 9M16 3c0 5-4 6-4 9s4 4 4 9" ${S}/>`,
    skull: `<path d="M12 3a8 8 0 0 0-8 8c0 3 1.5 5 3.5 6.2V20h9v-2.8C18.5 16 20 14 20 11a8 8 0 0 0-8-8Z" ${S}/><circle cx="9" cy="11.5" r="1.6" ${F}/><circle cx="15" cy="11.5" r="1.6" ${F}/><path d="M10 20v-2.5m4 2.5v-2.5" ${S}/>`,
    pack: `<path d="M7 8V6a5 5 0 0 1 10 0v2" ${S}/><rect x="4" y="8" width="16" height="13" rx="3" ${S}/><path d="M8 13h8v4H8z" ${S}/>`,
    anvil: `<path d="M3 7h15l2 3h1c0 3-2.5 5-6 5h-3l1 4H8l1-4H7c-2 0-4-1-4-4V7Zm4 12h10" ${S}/>`,
    flame: `<path d="M12 3c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-4 2.5-5.5C10 10 10.5 12 12 13c0-4-.5-7 0-10Z" ${S}/>`,
    compass: `<circle cx="12" cy="12" r="9" ${S}/><path d="m15.5 8.5-2.2 5-4.8 2 2.2-5z" ${S}/><path d="M12 2.2v1.6M12 20.2v1.6M2.2 12h1.6M20.2 12h1.6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>`,
    tent: `<path d="M3.5 20 12 4.5 20.5 20 Z" ${S}/><path d="M12 4.5 V20 M12 13 8.2 20 M12 13 L15.8 20" ${S}/>`,
    spear: `<path d="M4 20 13.5 10.5M11 12.5l2.5 2.5" ${S}/><path d="M12.5 11 19 4.5l-1 6.5-3.5 1.5z" ${S}/><path d="M17.5 6.5l.01.01" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>`,
    sack: `<path d="M9.5 7h5l2.6 7.4A6.6 6.6 0 0 1 12 21a6.6 6.6 0 0 1-5.1-6.6z" ${S}/><path d="M9.5 7 11 4h2l1.5 3" ${S}/><path d="M12 12.5c1.6.4 2.6 1.4 3 3" ${S}/>`,
    knife: `<path d="M4 20 11 13" ${S}/><path d="M11 13 18.5 5.5c1 2.8.3 5.6-2 7.9L13.5 16z" ${S}/><path d="M4.5 19.5 6 21l2-2-1.5-1.5z" ${S}/>`,
    hand: `<path d="M8.5 13V6.8a1.5 1.5 0 0 1 3 0V11m0-4.6V4.8a1.5 1.5 0 0 1 3 0V11m0-3.2a1.5 1.5 0 0 1 3 0V14c0 3.5-2.2 6-5.6 6-2.6 0-4.2-.9-5.4-3.1L5 13.6a1.6 1.6 0 0 1 2.6-1.8l.9 1.2" ${S}/>`
  };
  M.icon = function (name, cls) {
    if (!EXTRA[name]) return baseIcon(name, cls);
    return `<svg viewBox="0 0 24 24" ${cls ? `class="${cls}" ` : ''}aria-hidden="true">${EXTRA[name]}</svg>`;
  };
})();
