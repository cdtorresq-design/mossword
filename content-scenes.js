/* ============================================================
   MOSSWORD — scene backdrops for the new skills & arena
   ============================================================ */
(function () {
  'use strict';
  const M = window.Mossword;
  const baseScene = M.sceneArt;

  function butcherScene() {
    return `<svg class="scene-backdrop" viewBox="0 0 800 520" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <radialGradient id="bs-glow" cx="50%" cy="48%" r="60%"><stop offset="0" stop-color="#f2a070" stop-opacity=".24"/><stop offset="1" stop-color="#08140e" stop-opacity="0"/></radialGradient>
        <linearGradient id="bs-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a2e20"/><stop offset="1" stop-color="#0a1a12"/></linearGradient>
        <linearGradient id="bs-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd9a8" stop-opacity=".18"/><stop offset="1" stop-color="#ffd9a8" stop-opacity="0"/></linearGradient>
      </defs>
      <rect width="800" height="520" fill="url(#bs-wall)"/>
      <rect width="800" height="520" fill="url(#bs-glow)"/>
      <g opacity=".55" fill="#0d2117">
        <rect x="0" y="0" width="800" height="16"/><rect x="54" y="20" width="22" height="320"/><rect x="242" y="20" width="18" height="300"/>
        <rect x="548" y="20" width="18" height="300"/><rect x="726" y="20" width="22" height="320"/>
        <path d="M54 60h716v14H54zM54 168h716v12H54z"/>
      </g>
      <g opacity=".5" fill="#163223">
        <path d="M76 34h166v14H76zM260 98h288v12H260zM566 34h160v14H566z"/>
      </g>
      <rect x="300" y="66" width="200" height="170" rx="8" fill="#163c2a" opacity=".7"/>
      <rect x="312" y="78" width="176" height="146" rx="4" fill="#0a1f15"/>
      <path d="M312 224V78h176v146ZM312 80l176 142M488 80 312 222" fill="none" stroke="#2b5a3e" stroke-width="5" opacity=".7"/>
      <rect x="384" y="70" width="32" height="162" fill="#08170f" opacity=".45"/>
      <g stroke="#0c1e15" stroke-width="5" stroke-linecap="round">
        <path d="M150 60v74M182 60v96M214 60v68M586 60v88M618 60v70M654 60v104"/>
      </g>
      <g>
        <path d="M134 134c8-20 26-22 38-8 10 12 14 36 8 58-6 24-22 38-38 34-16-4-22-28-18-52 2-12 4-22 10-32Z" fill="#b8564b"/>
        <path d="M144 140c4-14 16-18 24-8 6 8 8 24 5 38-3 16-12 26-21 23-9-3-13-19-11-35 1-6 1-12 3-18Z" fill="#d97a64" opacity=".7"/>
        <path d="M170 64v76" stroke="#c9a66b" stroke-width="3"/>
        <path d="M170 104c8-6 18-2 20 8 2 8-2 14-8 18M170 122c-8-4-16 0-18 8-2 6 0 12 6 16" fill="none" stroke="#e6cfa1" stroke-width="5" stroke-linecap="round"/>
        <path d="M204 146c16-8 34-2 42 14 8 18 2 42-14 52-16 8-32-2-38-22-6-18-2-36 10-44Z" fill="#a8494c"/>
        <path d="M212 156c10-6 22-2 26 10 4 12 0 28-10 34-10 6-20-2-24-14-4-12-2-24 8-30Z" fill="#cf6a62" opacity=".7"/>
        <path d="M586 148c10-6 22-4 28 6 6 12 2 30-8 42-10 10-24 10-32 0-8-12-6-34 4-44 2-2 5-4 8-4Z" fill="#b8564b"/>
        <path d="M618 150c12-4 24 4 28 18 4 14-2 28-12 32-10 4-20-6-24-20-4-12 0-26 8-30Z" fill="#d97a64" opacity=".75"/>
        <path d="M654 150c8-4 18 0 22 10 4 12 0 26-8 32-10 6-20-2-22-14-4-10 0-22 8-28Z" fill="#a8494c"/>
        <path d="M586 70v78M618 70v68M654 70v80" stroke="#c9a66b" stroke-width="3"/>
      </g>
      <g fill="#2f6a45" opacity=".9">
        <path d="M84 96c8-16 24-24 42-22-8 4-14 10-16 18 10-2 18 0 24 6-14 8-34 8-50-2Z"/>
        <path d="M706 96c8-16 24-24 42-22-8 4-14 10-16 18 10-2 18 0 24 6-14 8-34 8-50-2Z"/>
      </g>
      <path d="M330 0h140L408 520H392Z" fill="url(#bs-beam)" opacity=".6"/>
      <path d="M0 430h800v90H0Z" fill="#071810"/>
      <path d="M0 446c120-16 250-16 400-4 150 12 270 12 400-8v86H0Z" fill="#0a2116"/>
      <g fill="#05130d">
        <path d="M0 520V420h46v100Zm92 0v-72h38v72Zm622 0v-94h44v94Zm86 0v-64h30v64Z"/>
        <path d="M40 406h150v20H40zM610 400h160v20H610z"/>
      </g>
      <g opacity=".7" fill="#f0b98a"><circle cx="120" cy="300" r="2.4"/><circle cx="250" cy="270" r="1.8"/><circle cx="560" cy="286" r="2.2"/><circle cx="690" cy="320" r="1.6"/></g>
    </svg>`;
  }

  function huntingScene() {
    return `<svg class="scene-backdrop" viewBox="0 0 800 520" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <radialGradient id="hs-glow" cx="62%" cy="30%" r="56%"><stop offset="0" stop-color="#e8d39a" stop-opacity=".26"/><stop offset="1" stop-color="#07160f" stop-opacity="0"/></radialGradient>
        <linearGradient id="hs-haze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8c472" stop-opacity="0"/><stop offset=".68" stop-color="#d8b56e" stop-opacity=".14"/><stop offset="1" stop-color="#07160f" stop-opacity="0"/></linearGradient>
      </defs>
      <rect width="800" height="520" fill="#07160f"/>
      <rect width="800" height="520" fill="url(#hs-glow)"/>
      <circle cx="580" cy="112" r="52" fill="#fff3c9" opacity=".85"/>
      <circle cx="600" cy="102" r="48" fill="#0a1d14" opacity=".78"/>
      <g fill="#0b281b" opacity=".85">
        <path d="M0 360V190l24-42-6 38 30-72 26 70 22-32 16 56 26-38 20 44 20-22 14 52 22-34 18 40 26-28 18 44 24-32 12 32Z"/>
        <path d="M800 360V170l-26-40 8 42-34-76-26 78-24-32-18 58-28-38-20 48-18-26-16 56-20-36-20 44-22-30-16 46Z"/>
      </g>
      <g fill="#143d29" opacity=".85">
        <path d="M96 400V286l-14-26 6 26-22-44-18 54-16-20-12 40-16-22-8 30Z"/>
        <path d="M706 404V280l16-28-6 28 24-46 20 56 18-22 12 42 18-24 10 34Z"/>
      </g>
      <rect y="190" width="800" height="230" fill="url(#hs-haze)"/>
      <path d="M392 520c22-68 54-112 118-150 26-16 46-38 56-68 4 34-6 62-26 86 26-6 48-20 66-42-4 32-20 58-48 80 32-4 62-14 90-32-30 42-76 76-140 96-42 14-66 26-80 30Z" fill="#0b2117" opacity=".85"/>
      <path d="M0 376c112-26 208-26 318-8 44 8 78 12 114 12 74 0 140-14 214-24 88-12 140-8 154-6v170H0Z" fill="#0a2217"/>
      <path d="M0 446c142-18 258-14 400 0 142 14 260 16 400-6v80H0Z" fill="#071910"/>
      <path d="M300 520c22-22 76-42 132-40 30 2 52 10 70 22 22 14 42 22 70 28l14 10H290Z" fill="#173724" opacity=".8"/>
      <g fill="#06160e">
        <path d="M0 520V388c22-10 42-6 56 10 10 12 16 30 20 50 4 20 10 42 24 62l10 10Zm800 0V380c-24-12-46-6-60 12-12 16-16 36-18 60-2 24-8 46-22 68Z"/>
      </g>
      <g fill="#0f3523">
        <path d="M66 520c4-22-2-40 10-58 6 8 10 16 11 28 6-10 14-16 24-20-4 20-10 34-18 50Z"/>
        <path d="M724 520c-4-22 2-38-8-56-7 8-11 16-12 26-6-8-14-14-24-18 4 20 10 34 18 48Z"/>
      </g>
      <g fill="#0a2116" opacity=".9">
        <path d="M284 428c10-24 26-40 48-50-4 14-10 26-20 36 12-4 24-4 36 0-14 12-30 20-48 22Z"/>
        <path d="M542 390c10-20 24-34 44-42-4 12-10 22-18 30 10-2 20-2 30 2-12 10-26 16-42 18Z"/>
      </g>
      <g opacity=".75" fill="#f2d38a"><circle cx="112" cy="82" r="2.4"/><circle cx="240" cy="140" r="1.6"/><circle cx="420" cy="70" r="2"/><circle cx="690" cy="160" r="2.2"/><circle cx="350" cy="170" r="1.5"/><circle cx="500" cy="196" r="1.8"/><circle cx="130" cy="210" r="1.4"/></g>
    </svg>`;
  }

  function smithingScene() {
    return `<svg class="scene-backdrop" viewBox="0 0 800 520" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <radialGradient id="ss-glow" cx="50%" cy="58%" r="62%"><stop offset="0" stop-color="#ff9a4a" stop-opacity=".34"/><stop offset=".55" stop-color="#c25a2d" stop-opacity=".12"/><stop offset="1" stop-color="#06130d" stop-opacity="0"/></radialGradient>
        <radialGradient id="ss-fire" cx="50%" cy="62%" r="55%"><stop offset="0" stop-color="#ffe3a1" stop-opacity=".95"/><stop offset=".35" stop-color="#ff9d4a" stop-opacity=".85"/><stop offset=".7" stop-color="#b8401f" stop-opacity=".55"/><stop offset="1" stop-color="#3a120a" stop-opacity="0"/></radialGradient>
        <linearGradient id="ss-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#14251a"/><stop offset="1" stop-color="#08150f"/></linearGradient>
        <linearGradient id="ss-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb86e" stop-opacity=".16"/><stop offset="1" stop-color="#ffb86e" stop-opacity="0"/></linearGradient>
      </defs>
      <rect width="800" height="520" fill="url(#ss-wall)"/>
      <rect width="800" height="520" fill="url(#ss-glow)"/>
      <g fill="#0a1b13" opacity=".85">
        <path d="M0 0h800v58H0z"/><path d="M44 0h26v420H44zM730 0h26v420h-26z"/>
        <path d="M0 296c40-38 86-58 140-58h520c54 0 100 20 140 58v128H0Z" opacity=".55"/>
      </g>
      <g fill="#183424" opacity=".85">
        <path d="M92 70h150v18H92zM572 70h140v18H572zM88 196h130v16H88zM590 190h124v16H590z"/>
        <path d="M112 88h18v130h-18zM614 88h18v118h-18zM88 260h130v14H88zM590 260h124v14H590z"/>
      </g>
      <g>
        <path d="M318 420V248c0-64 32-112 82-112s82 48 82 112v172Z" fill="#1c2f25"/>
        <path d="M336 420V256c0-50 26-98 64-98s64 48 64 98v164Z" fill="#0a170f"/>
        <path d="M360 420V292c0-24 16-44 40-44s40 20 40 44v128Z" fill="url(#ss-fire)"/>
        <path d="M366 420c2-42 8-78 22-104 4 16 12 28 20 38 6-20 12-36 22-52 10 22 14 46 16 74 2 16 2 30 2 44Z" fill="#ffb15e" opacity=".7"/>
        <path d="M348 420V252c0-46 22-88 52-94-36 18-56 58-56 100v162Z" fill="#2e4a3a" opacity=".7"/>
        <path d="M306 420V232l12-20v208ZM482 420V212l12 20v188Z" fill="#263f31"/>
      </g>
      <g>
        <path d="M552 160h74v14h-74zM566 112h46v14h-46zM572 74h34v8h-30z"/>
        <path d="M586 174h8v70h-8zM610 174h8v52h-8z"/>
        <path d="M578 244h38l-8 26h-22Z" fill="#3a5646"/>
      </g>
      <g opacity=".8">
        <circle cx="400" cy="386" r="4" fill="#ffe3a1"/><circle cx="362" cy="340" r="2.6" fill="#ffb15e"/><circle cx="444" cy="326" r="3" fill="#ffb15e"/>
        <circle cx="420" cy="276" r="2.2" fill="#ffe3a1"/><circle cx="378" cy="300" r="1.8" fill="#ffb15e"/><circle cx="436" cy="368" r="2.4" fill="#ffd27a"/>
        <circle cx="310" cy="220" r="2" fill="#ffb15e" opacity=".6"/><circle cx="498" cy="196" r="2.2" fill="#ffb15e" opacity=".55"/><circle cx="276" cy="150" r="1.6" fill="#ffd27a" opacity=".55"/>
      </g>
      <path d="M330 0h140L408 520H392Z" fill="url(#ss-beam)" opacity=".55"/>
      <path d="M0 432h800v88H0Z" fill="#07150e"/>
      <path d="M0 452c130-18 256-16 402-4 150 12 264 10 398-10v82H0Z" fill="#0a1e14"/>
      <g fill="#04110b">
        <path d="M64 520c2-30 16-48 42-56 16 28 14 40 4 56Zm610 2c-4-34 8-54 34-64 18 26 18 44 8 64Z"/>
      </g>
      <g fill="#0a1e14" opacity=".85">
        <path d="M620 520c0-24 10-40 28-48 6 20 4 34-4 48Zm-480 0c-2-22-10-38-26-46-6 18-4 32 4 46Z"/>
      </g>
    </svg>`;
  }

  function combatScene() {
    return `<svg class="scene-backdrop" viewBox="0 0 800 520" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <radialGradient id="cs-glow" cx="50%" cy="42%" r="60%"><stop offset="0" stop-color="#9fd28a" stop-opacity=".22"/><stop offset=".55" stop-color="#3c7a55" stop-opacity=".1"/><stop offset="1" stop-color="#06130d" stop-opacity="0"/></radialGradient>
        <linearGradient id="cs-haze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a8d977" stop-opacity="0"/><stop offset=".7" stop-color="#6fae78" stop-opacity=".14"/><stop offset="1" stop-color="#07160f" stop-opacity="0"/></linearGradient>
      </defs>
      <rect width="800" height="520" fill="#07160f"/>
      <rect width="800" height="520" fill="url(#cs-glow)"/>
      <circle cx="400" cy="176" r="92" fill="#d9f5c0" opacity=".1"/>
      <circle cx="400" cy="176" r="62" fill="#e6f8d2" opacity=".16"/>
      <g fill="#0a2016" opacity=".85">
        <path d="M0 360V180l32-50-8 44 42-84 34 82 28-40 22 64 30-44 26 52 24-28 18 60 28-42 22 50 28-34 20 48 30-38 18 42 26-30 16 46Z"/>
        <path d="M800 360V170l-30-48 8 46-40-82-36 84-26-36-22 62-30-42-26 56-24-24-18 58-28-40-22 48-28-32-20 46-30-40-16 40Z"/>
      </g>
      <g fill="#123322" opacity=".9">
        <path d="M94 376V150h34v-18h24v18h16v-34h30v34h20v226Z"/>
        <path d="M96 136c22-10 44-10 66 0-10 8-22 12-34 12s-24-4-32-12Z"/>
        <path d="M640 376V170h30v-16h22v16h14v-30h28v30h18v206Z"/>
        <path d="M642 156c20-10 40-10 60 0-10 8-20 10-30 10s-20-2-30-10Z"/>
        <path d="M170 376V194l8-14v-20h18v34l8 14v168ZM604 376V182l8-14v-18h16v32l8 14v180Z"/>
      </g>
      <rect y="200" width="800" height="220" fill="url(#cs-haze)"/>
      <g fill="#0d2a1c" opacity=".85">
        <path d="M0 420V310c42-26 86-26 128-4 24 12 40 34 48 70 6 24 18 46 38 66H0Z"/>
        <path d="M800 420V300c-46-22-92-20-134 4-24 14-38 38-46 76-6 24-18 44-38 62h218Z"/>
      </g>
      <g fill="#0a2318" opacity=".9">
        <path d="M196 390c14-36 36-60 66-74-8 16-14 32-16 50 14-14 30-22 48-26-16 22-36 40-60 52Z"/>
        <path d="M604 390c-14-36-36-60-66-74 8 16 14 32 16 50-14-14-30-22-48-26 16 22 36 40 60 52Z"/>
      </g>
      <path d="M0 420c110-22 216-24 316-10 58 8 110 8 168 0 100-14 206-12 316 10v100H0Z" fill="#0a2117"/>
      <ellipse cx="400" cy="436" rx="270" ry="42" fill="#143525" opacity=".7"/>
      <ellipse cx="400" cy="438" rx="210" ry="30" fill="#1a4230" opacity=".55"/>
      <path d="M0 474c140-14 262-10 400 0 140 10 262 8 400-12v58H0Z" fill="#06150e"/>
      <g fill="#b7e386" opacity=".55">
        <path d="M86 336c8-4 16-2 22 6-8 0-16-2-22-6Zm626 8c8-6 18-6 26-2-8 4-16 6-26 2Z"/>
      </g>
      <g opacity=".8" fill="#d2f5a2"><circle cx="128" cy="86" r="2.2"/><circle cx="250" cy="52" r="1.6"/><circle cx="560" cy="60" r="2.4"/><circle cx="690" cy="110" r="1.8"/><circle cx="470" cy="96" r="1.5"/><circle cx="322" cy="112" r="1.7"/><circle cx="206" cy="150" r="1.4"/><circle cx="620" cy="170" r="1.6"/></g>
    </svg>`;
  }

  function cookingScene() {
    return `<svg class="scene-backdrop" viewBox="0 0 800 520" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <radialGradient id="ck-glow" cx="50%" cy="52%" r="58%"><stop offset="0" stop-color="#ff9d5e" stop-opacity=".22"/><stop offset="1" stop-color="#08140e" stop-opacity="0"/></radialGradient>
        <linearGradient id="ck-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a1a12"/><stop offset="1" stop-color="#1c1710"/></linearGradient>
        <linearGradient id="ck-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd9a8" stop-opacity=".14"/><stop offset="1" stop-color="#ffd9a8" stop-opacity="0"/></linearGradient>
      </defs>
      <rect width="800" height="520" fill="url(#ck-sky)"/>
      <rect width="800" height="520" fill="url(#ck-glow)"/>
      <g opacity=".5" fill="#0d2117">
        <path d="M0 84c120-26 260-30 400-14s280 24 400 10v-70H0Z"/>
        <path d="M0 150c150-18 300-16 460-2s220 14 340 6v-40c-140 10-280 8-420-6S120 96 0 106Z"/>
      </g>
      <g opacity=".55" fill="#163223">
        <path d="M40 120c30-6 60-4 90 4-30 6-60 6-90-4Zm640 20c30-8 64-8 96 0-32 8-64 8-96 0Zm-180-40c24-4 48-2 70 4-24 6-48 4-70-4Z"/>
        <path d="M120 60h180v12H120zM520 44h220v10H520z"/>
      </g>
      <g opacity=".8" fill="#ff8d4d">
        <path d="M356 462c8-16 26-22 44-18-10 8-14 16-12 26-12-4-24-6-32-8Z"/>
        <path d="M396 470c6-12 20-16 34-14-8 6-10 12-9 20-9-3-17-4-25-6Z"/>
        <path d="M438 462c10-14 26-18 42-14-10 8-14 14-13 24-10-4-20-7-29-10Z"/>
      </g>
      <ellipse cx="400" cy="498" rx="150" ry="16" fill="#ff9d5e" opacity=".14"/>
      <g opacity=".8" fill="#d2f5a2"><circle cx="130" cy="90" r="2.2"/><circle cx="256" cy="56" r="1.6"/><circle cx="556" cy="64" r="2.4"/><circle cx="688" cy="112" r="1.8"/><circle cx="470" cy="98" r="1.5"/><circle cx="320" cy="114" r="1.7"/></g>
    </svg>`;
  }

  M.sceneArt = function (kind) {
    if (kind === 'butcher') return butcherScene();
    if (kind === 'hunting') return huntingScene();
    if (kind === 'cooking') return cookingScene();
    if (kind === 'smithing') return smithingScene();
    if (kind === 'combat') return combatScene();
    return baseScene(kind);
  };
})();
