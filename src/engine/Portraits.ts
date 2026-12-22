// ============================================================
// Portraits 2.0 — Malarskie portrety SVG (140×168, data-URL cache)
// Stylistyka Baldur's Gate EE: dąb, brąz, futra, fibule, bursztyn,
// wielowarstwowy światłocień, refleksy w oczach i rim light.
// 100% lokalne, zero zewnętrznych obrazków.
// ============================================================

interface PortraitSpec {
  bg1: string;
  bg2: string;
  rim: string;
  skin: string;
  skinShade: string;
  hair: string;
  cloak: string;
  accent: string;
  beard?: boolean;
  braids?: boolean;
  wreath?: boolean;
  amber?: boolean;
  spirit?: boolean;
  antlers?: boolean;
  hood?: boolean;
  scar?: boolean;
  helmet?: boolean;
  roman?: boolean;
  blind?: boolean;
  fur?: boolean;
}

const SPECS: Record<string, PortraitSpec> = {
  // Bohaterowie (8 wariantów)
  hero_m1: { bg1: '#4d2e17', bg2: '#140c07', rim: '#ffbe55', skin: '#dfb891', skinShade: '#b5885e', hair: '#4a311f', cloak: '#703524', accent: '#e0a943', beard: true, amber: true, fur: true },
  hero_m2: { bg1: '#233f4a', bg2: '#0e171c', rim: '#8ce0f0', skin: '#e6c09c', skinShade: '#bd9066', hair: '#a67f4c', cloak: '#2c4f5c', accent: '#e8c77b', beard: true, hood: true },
  hero_m3: { bg1: '#2a4024', bg2: '#0f160d', rim: '#b8de78', skin: '#d9ad84', skinShade: '#ad8058', hair: '#3b281c', cloak: '#37522c', accent: '#c5d66e', scar: true, fur: true },
  hero_m4: { bg1: '#473020', bg2: '#171009', rim: '#f5a642', skin: '#e3bb93', skinShade: '#b88c62', hair: '#c9a66b', cloak: '#573624', accent: '#f0a63a', helmet: true, beard: true, fur: true },
  hero_f1: { bg1: '#45283b', bg2: '#140c12', rim: '#9ef0e8', skin: '#ebc7a4', skinShade: '#c49972', hair: '#59331f', cloak: '#4f324d', accent: '#8cd4c9', braids: true, amber: true },
  hero_f2: { bg1: '#284030', bg2: '#0e1711', rim: '#f2d982', skin: '#edd0b0', skinShade: '#c7a078', hair: '#bd914b', cloak: '#2f5c40', accent: '#f5cf78', braids: true, wreath: true },
  hero_f3: { bg1: '#4a2e1c', bg2: '#160e09', rim: '#ff9d3b', skin: '#e6be9a', skinShade: '#ba8e66', hair: '#2e1f16', cloak: '#6e3424', accent: '#f0a135', braids: true, scar: true, fur: true },
  hero_f4: { bg1: '#263a4a', bg2: '#0d141c', rim: '#e0c078', skin: '#ebd0b3', skinShade: '#c29c76', hair: '#7a4526', cloak: '#2c4c5e', accent: '#dfc072', hood: true, amber: true },

  // Towarzysze
  comp_boruta: { bg1: '#542419', bg2: '#170a07', rim: '#ff8a47', skin: '#d6a47c', skinShade: '#a67650', hair: '#302018', cloak: '#732c22', accent: '#e0a943', beard: true, scar: true, helmet: true, fur: true },
  comp_dobroslawa: { bg1: '#1d4045', bg2: '#0a1618', rim: '#8cf7ec', skin: '#ebd0b0', skinShade: '#c29b76', hair: '#4a2f1c', cloak: '#295961', accent: '#96ede2', braids: true, wreath: true, amber: true },
  comp_radosz: { bg1: '#2e4021', bg2: '#10170b', rim: '#d9e878', skin: '#e0b48c', skinShade: '#b5875e', hair: '#7a522c', cloak: '#36522a', accent: '#ccd96e', hood: true, fur: true },

  // Kluczowi NPC
  npc_wszebor: { bg1: '#273a45', bg2: '#0c1217', rim: '#ffcb6b', skin: '#d4ad89', skinShade: '#ab825e', hair: '#ded9cc', cloak: '#2d505e', accent: '#f5ce78', beard: true, hood: true, amber: true },
  npc_ziemowit: { bg1: '#4d2e1c', bg2: '#140d08', rim: '#f5b84d', skin: '#d6a880', skinShade: '#ab7d56', hair: '#aba396', cloak: '#6e3424', accent: '#e8b048', beard: true, amber: true, fur: true },
  npc_bogumil: { bg1: '#5c2814', bg2: '#1a0a05', rim: '#ff8f38', skin: '#cc946c', skinShade: '#9c6844', hair: '#3b2416', cloak: '#573624', accent: '#f08238', beard: true },
  npc_jagna: { bg1: '#26422e', bg2: '#0c1710', rim: '#a3ebca', skin: '#deb896', skinShade: '#b58d6a', hair: '#948d82', cloak: '#35593c', accent: '#9ee0be', braids: true, wreath: true },
  npc_milorad: { bg1: '#453421', bg2: '#150f0a', rim: '#e6c98a', skin: '#d1b394', skinShade: '#a88a6c', hair: '#e3ded3', cloak: '#54402a', accent: '#dec282', beard: true, blind: true },
  npc_radomila: { bg1: '#4a3026', bg2: '#170f0c', rim: '#f0d5aa', skin: '#e3bd98', skinShade: '#b8906b', hair: '#6b4028', cloak: '#704439', accent: '#e8d0a6', braids: true, amber: true },
  npc_woodcutter: { bg1: '#40301e', bg2: '#120d08', rim: '#cfa168', skin: '#d9a980', skinShade: '#ad7f56', hair: '#4f3521', cloak: '#614329', accent: '#bd925d', beard: true, fur: true },
  npc_fisher: { bg1: '#243a40', bg2: '#0c1417', rim: '#9fd0d9', skin: '#d6ac8a', skinShade: '#ab8260', hair: '#6e5c4a', cloak: '#3d5259', accent: '#a6c9cf', beard: true },
  npc_lug: { bg1: '#4d2a1c', bg2: '#140b08', rim: '#f0a64d', skin: '#d9a680', skinShade: '#ad7a54', hair: '#2e1d14', cloak: '#6e3d2a', accent: '#e09e4a', scar: true, fur: true },
  npc_tadek: { bg1: '#3d3325', bg2: '#120e0a', rim: '#e0cfa9', skin: '#e6c29e', skinShade: '#bd9772', hair: '#875b30', cloak: '#614f3d', accent: '#dac8a6' },
  npc_roman: { bg1: '#5c1f1a', bg2: '#1a0908', rim: '#f2cd7c', skin: '#e0b491', skinShade: '#b58a66', hair: '#2e2018', cloak: '#822720', accent: '#ebc77a', roman: true },
  npc_bandit: { bg1: '#3d2a20', bg2: '#100b08', rim: '#cf5748', skin: '#cf9e76', skinShade: '#a1724c', hair: '#241913', cloak: '#45382b', accent: '#c44d3f', beard: true, scar: true },
  npc_mscislaw: { bg1: '#5c2612', bg2: '#1a0a04', rim: '#ff8a38', skin: '#c99068', skinShade: '#996440', hair: '#402719', cloak: '#522c1e', accent: '#f08238', beard: true, amber: true },

  // Duchy i bossowie
  npc_leszy: { bg1: '#1a381d', bg2: '#071008', rim: '#8ce89d', skin: '#738564', skinShade: '#4a593f', hair: '#2c4a28', cloak: '#2c4a26', accent: '#a3ebaf', spirit: true, antlers: true, fur: true },
  npc_rusalka: { bg1: '#1b444d', bg2: '#071518', rim: '#a3fcff', skin: '#bce0e3', skinShade: '#84aeb3', hair: '#3d6f78', cloak: '#4c94a1', accent: '#c4fbff', spirit: true, wreath: true, braids: true },
  npc_zlowieslaw: { bg1: '#301936', bg2: '#0b050d', rim: '#66ffe0', skin: '#a8a0ad', skinShade: '#706875', hair: '#241f29', cloak: '#291e30', accent: '#66ffe0', spirit: true, hood: true, beard: true },

  // Przechodnie
  npc_guard: { bg1: '#42301e', bg2: '#120d08', rim: '#d9ac59', skin: '#d9aa82', skinShade: '#ad8058', hair: '#453020', cloak: '#4f3524', accent: '#d1a24f', helmet: true },
  npc_woman: { bg1: '#473325', bg2: '#140e0a', rim: '#f0dcba', skin: '#e6c29d', skinShade: '#bd9772', hair: '#6b4228', cloak: '#78553f', accent: '#eddbb8', braids: true },
  npc_woman2: { bg1: '#422c21', bg2: '#120c09', rim: '#d49d70', skin: '#e8c4a2', skinShade: '#bf9975', hair: '#3b2618', cloak: '#6b4735', accent: '#cc9568', braids: true },
  npc_merchant: { bg1: '#4a351c', bg2: '#150e08', rim: '#ffbe47', skin: '#ddb38c', skinShade: '#b38962', hair: '#593b21', cloak: '#614328', accent: '#f0a135', beard: true, amber: true, fur: true },
  npc_traveler: { bg1: '#383324', bg2: '#100e0a', rim: '#d6b676', skin: '#d9ab84', skinShade: '#ad805a', hair: '#4f3a25', cloak: '#4d4634', accent: '#d1b06e', hood: true },
};

const cache = new Map<string, string>();

export function getPortraitUrl(portraitId: string): string {
  const cached = cache.get(portraitId);
  if (cached) return cached;

  const s = SPECS[portraitId] ?? SPECS.hero_m1;
  const eyeColor = s.spirit ? '#a8fff6' : s.blind ? '#dcd8ce' : '#1f150d';
  const idClean = portraitId.replace(/[^a-z0-9]/gi, '');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 168" width="140" height="168">
    <defs>
      <radialGradient id="bg${idClean}" cx="48%" cy="34%" r="72%">
        <stop offset="0%" stop-color="${s.bg1}"/>
        <stop offset="70%" stop-color="${s.bg2}"/>
        <stop offset="100%" stop-color="#070504"/>
      </radialGradient>
      <linearGradient id="sk${idClean}" x1="25%" y1="10%" x2="80%" y2="95%">
        <stop offset="0%" stop-color="${s.skin}"/>
        <stop offset="100%" stop-color="${s.skinShade}"/>
      </linearGradient>
      <linearGradient id="cl${idClean}" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${s.cloak}"/>
        <stop offset="100%" stop-color="#120c08"/>
      </linearGradient>
      <radialGradient id="rim${idClean}" cx="35%" cy="30%" r="60%">
        <stop offset="0%" stop-color="${s.rim}" stop-opacity="0.34"/>
        <stop offset="100%" stop-color="${s.rim}" stop-opacity="0"/>
      </radialGradient>
    </defs>

    <!-- Malarskie tło z aureolą -->
    <rect width="140" height="168" fill="url(#bg${idClean})"/>
    <circle cx="68" cy="64" r="52" fill="url(#rim${idClean})"/>

    <!-- Poroże Leszego -->
    ${s.antlers ? `<path d="M44 50 Q24 28 14 10 M28 24 L35 12 M96 50 Q116 28 126 10 M112 24 L105 12" stroke="#785a38" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="16" cy="12" r="4" fill="#73b856"/><circle cx="124" cy="12" r="4" fill="#73b856"/>` : ''}

    <!-- Kaptur z tyłu -->
    ${s.hood ? `<path d="M28 122 Q24 26 70 18 Q116 26 112 122 L96 108 Q96 42 70 36 Q44 42 44 108 Z" fill="url(#cl${idClean})" stroke="#120b06" stroke-width="2"/>` : ''}

    <!-- Płaszcz i barki -->
    <path d="M4 168 Q12 112 70 102 Q128 112 136 168 Z" fill="url(#cl${idClean})" stroke="#120b06" stroke-width="2.5"/>
    <!-- Futrzany kołnierz -->
    ${s.fur ? `<path d="M20 116 Q46 98 70 108 Q94 98 120 116 Q116 130 70 124 Q24 130 20 116 Z" fill="#6b5846" stroke="#2e241b" stroke-width="1.8"/>` : ''}
    <!-- Haftowana krajka i brązowa fibula -->
    <path d="M32 114 Q70 134 108 114" fill="none" stroke="${s.accent}" stroke-width="3.2" opacity="0.9"/>
    <circle cx="48" cy="120" r="6" fill="#d4a65a" stroke="#3d2814" stroke-width="1.5"/>
    <circle cx="48" cy="120" r="2.2" fill="${s.rim}"/>
    ${s.roman ? `<path d="M22 122 L56 108 L64 134 L22 146 Z" fill="#a83226" stroke="${s.accent}" stroke-width="2.5"/>` : ''}

    <!-- Szyja z cieniem -->
    <rect x="57" y="88" width="26" height="28" rx="6" fill="${s.skinShade}"/>
    <path d="M58 92 Q70 104 82 92 L82 104 Q70 112 58 104 Z" fill="#2e1b0f" opacity="0.28"/>

    <!-- Sznur lśniących bursztynów -->
    ${s.amber ? `<path d="M46 116 Q70 132 94 116" fill="none" stroke="#5c3a1e" stroke-width="1.5"/><circle cx="52" cy="121" r="4.5" fill="#e89b2d"/><circle cx="63" cy="126" r="5.5" fill="#ffbe55"/><circle cx="77" cy="126" r="5.5" fill="#e89b2d"/><circle cx="88" cy="121" r="4.5" fill="#ffbe55"/><circle cx="61" cy="124" r="1.4" fill="#fff3cc"/><circle cx="75" cy="124" r="1.4" fill="#fff3cc"/>` : ''}

    <!-- Warkocze -->
    ${s.braids ? `<path d="M41 72 Q32 102 38 136" stroke="${s.hair}" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M99 72 Q108 102 102 136" stroke="${s.hair}" stroke-width="10" fill="none" stroke-linecap="round"/>` : ''}

    <!-- Głowa z wielowarstwowym cieniowaniem -->
    <ellipse cx="70" cy="68" rx="27" ry="33" fill="url(#sk${idClean})" stroke="#2b1b11" stroke-width="1.4"/>
    <!-- Światło krawędziowe na twarzy (rim light) -->
    <path d="M46 52 Q42 70 50 88" fill="none" stroke="${s.rim}" stroke-width="2" opacity="0.35"/>

    <!-- Włosy -->
    <path d="M41 64 Q41 30 70 30 Q99 30 99 64 Q90 44 70 44 Q50 44 41 64 Z" fill="${s.hair}"/>
    ${s.wreath ? `<path d="M39 50 Q70 36 101 50" stroke="#4f944a" stroke-width="5" fill="none"/><circle cx="52" cy="46" r="4.2" fill="#f5de7a"/><circle cx="70" cy="43" r="4.6" fill="#ffaa33"/><circle cx="88" cy="46" r="4.2" fill="#f5de7a"/>` : ''}
    ${s.helmet ? `<path d="M39 62 Q40 28 70 26 Q100 28 101 62 L92 59 Q84 46 70 46 Q56 46 48 59 Z" fill="#706c65" stroke="#241f1c" stroke-width="2"/><rect x="67" y="45" width="6" height="22" rx="1" fill="#8f8a80"/>` : ''}

    <!-- Broda -->
    ${s.beard ? `<path d="M45 78 Q46 112 70 116 Q94 112 95 78 Q82 88 70 85 Q58 88 45 78 Z" fill="${s.hair}" stroke="#1a110b" stroke-width="1"/>` : ''}

    <!-- Brwi, oczy z blikiem, nos, usta -->
    <path d="M51 60 Q58 57 65 61 M75 61 Q82 57 89 60" stroke="${s.hair}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    <ellipse cx="58" cy="67" rx="4.2" ry="3" fill="${eyeColor}"/>
    <ellipse cx="82" cy="67" rx="4.2" ry="3" fill="${eyeColor}"/>
    ${s.spirit
      ? `<circle cx="58" cy="67" r="8" fill="${s.accent}" opacity="0.32"/><circle cx="82" cy="67" r="8" fill="${s.accent}" opacity="0.32"/>`
      : `<circle cx="56.5" cy="65.8" r="1.2" fill="#ffffff" opacity="0.88"/><circle cx="80.5" cy="65.8" r="1.2" fill="#ffffff" opacity="0.88"/>`}
    <path d="M70 67 L67 79 L73 79" stroke="#4a311f" stroke-width="1.5" fill="none" opacity="0.58" stroke-linecap="round"/>
    <path d="M61 88 Q70 91 79 88" stroke="#5c2d20" stroke-width="2" fill="none" stroke-linecap="round"/>
    ${s.scar ? `<path d="M82 52 L87 82" stroke="#a33c32" stroke-width="2.2" opacity="0.82" stroke-linecap="round"/>` : ''}

    <!-- Rzeźbiona brązowa ramka z narożnymi nitami -->
    <rect x="2" y="2" width="136" height="164" rx="4" fill="none" stroke="#9c743a" stroke-width="4"/>
    <rect x="5.5" y="5.5" width="129" height="157" rx="2" fill="none" stroke="#e0b566" stroke-width="1" opacity="0.65"/>
    <circle cx="9" cy="9" r="2.2" fill="#e0b566"/><circle cx="131" cy="9" r="2.2" fill="#e0b566"/>
    <circle cx="9" cy="159" r="2.2" fill="#e0b566"/><circle cx="131" cy="159" r="2.2" fill="#e0b566"/>
  </svg>`;

  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  cache.set(portraitId, url);
  return url;
}
