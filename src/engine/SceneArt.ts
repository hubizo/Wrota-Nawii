// ============================================================
// SceneArt 2.0 — Malarskie ilustracje SVG (480×140, data-URL)
// Dedykowana wieloplanowa scena dla KAŻDEGO z 8 spotkań na szlaku
// oraz 3 zakończeń Epilogu. Zero zewnętrznych zasobów, 100% offline.
// ============================================================

const cache = new Map<string, string>();

function makeSvgUrl(key: string, body: string, bgTop: string, bgMid: string, bgBot: string): string {
  const cached = cache.get(key);
  if (cached) return cached;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 140" width="480" height="140">
    <defs>
      <linearGradient id="bg${key}" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="${bgTop}"/>
        <stop offset="55%" stop-color="${bgMid}"/>
        <stop offset="100%" stop-color="${bgBot}"/>
      </linearGradient>
    </defs>
    <rect width="480" height="140" fill="url(#bg${key})"/>
    ${body}
    <rect x="2" y="2" width="476" height="136" fill="none" stroke="#9c743a" stroke-width="3.5"/>
    <rect x="5" y="5" width="470" height="130" fill="none" stroke="#e0b566" stroke-width="0.9" opacity="0.55"/>
    <circle cx="9" cy="9" r="2" fill="#e0b566"/><circle cx="471" cy="9" r="2" fill="#e0b566"/>
    <circle cx="9" cy="131" r="2" fill="#e0b566"/><circle cx="471" cy="131" r="2" fill="#e0b566"/>
  </svg>`;
  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  cache.set(key, url);
  return url;
}

export function getEncounterArtUrl(encId: string): string {
  switch (encId) {
    case 'enc_roman_cart':
      return makeSvgUrl(
        encId,
        `<circle cx="95" cy="36" r="20" fill="#f5cc78" opacity="0.72"/>
         <path d="M0 84 Q120 68 260 80 T480 74 L480 140 L0 140 Z" fill="#3a3326"/>
         <path d="M0 102 Q160 88 320 98 T480 94 L480 140 L0 140 Z" fill="#2e2116"/>
         <polygon points="390,94 415,28 440,94" fill="#1c2418"/><polygon points="430,96 452,42 474,96" fill="#161f14"/>
         <rect x="180" y="54" width="102" height="40" rx="3" fill="#6e4929" stroke="#2e1d10" stroke-width="2" transform="rotate(-11 230 74)"/>
         <circle cx="198" cy="100" r="21" fill="none" stroke="#3d2715" stroke-width="7"/>
         <circle cx="268" cy="90" r="17" fill="none" stroke="#3d2715" stroke-width="6"/>`,
        '#4f4338',
        '#3b2f24',
        '#1f1710',
      );
    case 'enc_wolf_pack':
      return makeSvgUrl(
        encId,
        `<circle cx="372" cy="36" r="24" fill="#ede8d5" opacity="0.88"/>
         <circle cx="372" cy="36" r="44" fill="#b8d0e0" opacity="0.14"/>
         <path d="M0 98 L480 98 L480 140 L0 140 Z" fill="#141e16"/>
         <polygon points="36,102 68,18 100,102" fill="#0d1710"/><polygon points="108,104 136,10 164,104" fill="#121e15"/>
         <polygon points="330,104 358,28 386,104" fill="#0f1a12"/><polygon points="402,102 432,16 462,102" fill="#0d1710"/>
         <circle cx="206" cy="84" r="3.2" fill="#ffd25c"/><circle cx="220" cy="84" r="3.2" fill="#ffd25c"/>
         <circle cx="260" cy="88" r="2.8" fill="#ffd25c"/><circle cx="274" cy="88" r="2.8" fill="#ffd25c"/>
         <circle cx="238" cy="104" r="2.5" fill="#ffbe47"/>`,
        '#192636',
        '#162129',
        '#090e0e',
      );
    case 'enc_old_seer':
      return makeSvgUrl(
        encId,
        `<circle cx="240" cy="70" r="56" fill="#7ce0d4" opacity="0.2"/>
         <path d="M0 96 Q160 84 320 96 T480 92 L480 140 L0 140 Z" fill="#1c1512"/>
         <rect x="234" y="34" width="12" height="64" fill="#4f351e" stroke="#24160a" stroke-width="1.5"/>
         <circle cx="240" cy="30" r="11" fill="#3a2818" stroke="#f0be59" stroke-width="2.2"/>
         <path d="M233 30 L247 30 M240 23 L240 37 M235 25 L245 35 M245 25 L235 35" stroke="#ffd878" stroke-width="1.3"/>
         <ellipse cx="240" cy="94" rx="22" ry="18" fill="#291f2e"/>
         <circle cx="240" cy="72" r="10" fill="#ffbe55" opacity="0.9"/>
         <circle cx="240" cy="72" r="24" fill="#ffaa33" opacity="0.24"/>`,
        '#2b213a',
        '#211829',
        '#0e0a14',
      );
    case 'enc_bog_iron':
      return makeSvgUrl(
        encId,
        `<path d="M0 84 Q120 68 240 84 T480 78 L480 140 L0 140 Z" fill="#264d59"/>
         <path d="M0 102 Q160 90 320 102 T480 96 L480 140 L0 140 Z" fill="#4a3826"/>
         <polygon points="180,100 205,70 232,82 224,108" fill="#78422a" stroke="#2e180e" stroke-width="2"/>
         <polygon points="242,104 264,78 292,88 286,110" fill="#8f4d2e" stroke="#2e180e" stroke-width="2"/>
         <circle cx="244" cy="86" r="24" fill="#ff943d" opacity="0.18"/>`,
        '#38525e',
        '#2b3d42',
        '#1a1c1a',
      );
    case 'enc_lost_pilgrims':
      return makeSvgUrl(
        encId,
        `<path d="M0 90 Q160 72 320 88 T480 82 L480 140 L0 140 Z" fill="#29231d"/>
         <circle cx="240" cy="86" r="46" fill="#ffaa3b" opacity="0.26"/>
         <polygon points="230,96 240,68 250,96" fill="#ffd26b"/>
         <ellipse cx="195" cy="94" rx="10" ry="18" fill="#3d2f24"/><circle cx="195" cy="70" r="7" fill="#d9b595"/>
         <ellipse cx="285" cy="94" rx="10" ry="18" fill="#4d3a2c"/><circle cx="285" cy="70" r="7" fill="#d9b595"/>
         <ellipse cx="215" cy="100" rx="6" ry="12" fill="#523f2e"/><circle cx="215" cy="84" r="5" fill="#e0b892"/>`,
        '#282e3d',
        '#362a26',
        '#14100d',
      );
    case 'enc_abandoned_shrine':
      return makeSvgUrl(
        encId,
        `<circle cx="240" cy="54" r="52" fill="#ffe07d" opacity="0.22"/>
         <path d="M0 94 Q120 76 260 92 T480 84 L480 140 L0 140 Z" fill="#233320"/>
         <polygon points="56,96 86,20 116,96" fill="#172415"/><polygon points="366,96 396,18 426,96" fill="#172415"/>
         <rect x="228" y="34" width="24" height="68" fill="#5c4026" stroke="#291a0d" stroke-width="2"/>
         <polygon points="222,36 240,20 258,36" fill="#47301b"/>
         <path d="M240 46 L240 76 M232 58 L248 58" stroke="#ffe07d" stroke-width="3.2"/>`,
        '#2e4234',
        '#203024',
        '#101a12',
      );
    case 'enc_lug_scout':
      return makeSvgUrl(
        encId,
        `<circle cx="386" cy="40" r="24" fill="#f5c069" opacity="0.78"/>
         <path d="M0 90 Q120 74 260 88 T480 80 L480 140 L0 140 Z" fill="#4a3822"/>
         <path d="M0 108 Q200 94 480 104 L480 140 L0 140 Z" fill="#2b2116"/>
         <ellipse cx="236" cy="84" rx="28" ry="12" fill="#1f1712"/>
         <rect x="256" y="64" width="12" height="22" fill="#1f1712"/>
         <circle cx="234" cy="60" r="7" fill="#1f1712"/>
         <line x1="230" y1="68" x2="256" y2="26" stroke="#1f1712" stroke-width="3"/>`,
        '#5c422c',
        '#423020',
        '#1c140e',
      );
    case 'enc_amber_find':
      return makeSvgUrl(
        encId,
        `<path d="M0 86 Q120 68 240 84 T480 76 L480 140 L0 140 Z" fill="#2c5e6e"/>
         <path d="M0 104 Q160 94 320 106 T480 98 L480 140 L0 140 Z" fill="#59472e"/>
         <circle cx="240" cy="82" r="42" fill="#ffbe47" opacity="0.32"/>
         <polygon points="224,88 242,60 260,82 248,104 222,98" fill="#ffbe47" stroke="#fff3c4" stroke-width="2"/>
         <polygon points="232,84 242,68 248,80" fill="#fff6d1" opacity="0.7"/>`,
        '#365866',
        '#2b4652',
        '#1c292e',
      );
    default:
      return makeSvgUrl(
        `def_${encId}`,
        `<circle cx="350" cy="38" r="20" fill="#f5c969" opacity="0.75"/>
         <path d="M0 90 Q140 68 280 88 T480 80 L480 140 L0 140 Z" fill="#263822"/>
         <path d="M210 140 Q232 94 244 82 Q256 94 282 140 Z" fill="#755c3c"/>
         <polygon points="82,92 108,28 134,92" fill="#182b18"/><polygon points="382,92 408,30 434,92" fill="#182b18"/>`,
        '#4e3d2a',
        '#31281d',
        '#1a1611',
      );
  }
}

export function getChapterArtUrl(chapterId: string): string {
  switch (chapterId) {
    case 'prolog':
      return makeSvgUrl(
        'ch_prolog',
        `<circle cx="380" cy="34" r="18" fill="#e8e2cf" opacity="0.68"/>
         <path d="M0 88 Q120 74 240 86 T480 80 L480 140 L0 140 Z" fill="#1d2219"/>
         <path d="M90 92 L90 62 M100 92 L100 58 M110 92 L110 60 M120 92 L120 56 M360 92 L360 58 M370 92 L370 60 M380 92 L380 56" stroke="#3b2817" stroke-width="6"/>
         <circle cx="240" cy="78" r="46" fill="#6bc9d9" opacity="0.18"/>
         <circle cx="240" cy="84" r="28" fill="#ffaa3b" opacity="0.26"/>
         <polygon points="228,100 240,56 252,100" fill="#ff9d38"/>
         <polygon points="234,100 240,68 246,100" fill="#a8f7ff" opacity="0.82"/>`,
        '#192433',
        '#262930',
        '#110d0a',
      );
    case 'akt1':
      return makeSvgUrl(
        'ch_akt1',
        `<path d="M262 0 L246 42 L262 42 L236 86" fill="none" stroke="#fff099" stroke-width="3.2"/>
         <path d="M0 96 Q120 82 240 94 T480 86 L480 140 L0 140 Z" fill="#182414"/>
         <rect x="226" y="48" width="28" height="58" fill="#3a2717"/>
         <circle cx="212" cy="48" r="34" fill="#1f3b1e"/><circle cx="264" cy="44" r="38" fill="#1a3319"/><circle cx="240" cy="30" r="32" fill="#254524"/>`,
        '#1d2b3b',
        '#1e2e24',
        '#0c140d',
      );
    case 'akt2':
      return makeSvgUrl(
        'ch_akt2',
        `<circle cx="110" cy="34" r="20" fill="#f5cc78" opacity="0.72"/>
         <path d="M0 88 Q160 72 320 86 T480 78 L480 140 L0 140 Z" fill="#2e2519"/>
         <path d="M180 140 Q235 90 250 78 Q270 92 330 140 Z" fill="#6b5133" opacity="0.8"/>
         <rect x="215" y="64" width="44" height="22" rx="3" fill="#4f331c"/><circle cx="222" cy="88" r="8" fill="none" stroke="#2a190d" stroke-width="4"/><circle cx="252" cy="88" r="8" fill="none" stroke="#2a190d" stroke-width="4"/>
         <circle cx="340" cy="64" r="18" fill="#ffbe47" opacity="0.22"/><polygon points="334,70 340,56 346,70" fill="#ffbe47"/>`,
        '#362a26',
        '#291f18',
        '#140f0b',
      );
    case 'akt3':
      return makeSvgUrl(
        'ch_akt3',
        `<circle cx="240" cy="76" r="64" fill="#ff7d2e" opacity="0.24"/>
         <path d="M0 98 L480 98 L480 140 L0 140 Z" fill="#1f140d"/>
         <polygon points="150,104 166,54 196,54 212,104" fill="#4a3122" stroke="#1f120b" stroke-width="2"/>
         <polygon points="268,104 284,48 314,48 330,104" fill="#4a3122" stroke="#1f120b" stroke-width="2"/>
         <circle cx="181" cy="54" r="9" fill="#ffd26b"/><circle cx="299" cy="48" r="10" fill="#ffd26b"/>
         <circle cx="224" cy="36" r="2.2" fill="#ffe08a"/><circle cx="256" cy="28" r="2.6" fill="#ffaa4d"/><circle cx="288" cy="22" r="2" fill="#ffe08a"/>`,
        '#2b1712',
        '#3b1e12',
        '#120906',
      );
    default:
      return makeSvgUrl(
        'ch_akt4',
        `<circle cx="240" cy="64" r="62" fill="#66e0d4" opacity="0.22"/>
         <path d="M0 98 Q120 76 240 94 T480 86 L480 140 L0 140 Z" fill="#12181c"/>
         <rect x="218" y="38" width="44" height="64" fill="none" stroke="#66ffe0" stroke-width="3.2"/>
         <path d="M240 38 L240 102" stroke="#66ffe0" stroke-width="1.4" opacity="0.65"/>
         <polygon points="116,102 126,64 142,64 150,102" fill="#2c3338"/><polygon points="330,102 338,60 356,60 364,102" fill="#2c3338"/>`,
        '#101f26',
        '#142529',
        '#090e12',
      );
  }
}

export function getZoneLoreArtUrl(zoneId: string): string {
  switch (zoneId) {
    case 'preloader':
      return getChapterArtUrl('prolog');
    case 'osada':
      return makeSvgUrl(
        'zl_osada',
        `<circle cx="380" cy="34" r="20" fill="#f5cc78" opacity="0.72"/>
         <path d="M0 90 Q120 76 240 88 T480 82 L480 140 L0 140 Z" fill="#2c3a22"/>
         <path d="M60 94 L60 60 M72 94 L72 56 M84 94 L84 62 M396 94 L396 58 M408 94 L408 62 M420 94 L420 56" stroke="#4a311b" stroke-width="6"/>
         <polygon points="150,92 180,60 210,92" fill="#593c24"/><polygon points="274,92 308,58 342,92" fill="#4f351e"/>
         <circle cx="240" cy="84" r="32" fill="#ffad3b" opacity="0.28"/><polygon points="232,96 240,62 248,96" fill="#ffd26b"/>`,
        '#2d4357',
        '#3a3933',
        '#1b1a14',
      );
    case 'karczma':
    case 'karczma_szlak':
    case 'karczma_ujscie':
      return makeSvgUrl(
        `zl_${zoneId}`,
        `<path d="M0 96 L480 96 L480 140 L0 140 Z" fill="#2b1b11"/>
         <circle cx="240" cy="82" r="60" fill="#ff9e3b" opacity="0.28"/>
         <polygon points="222,102 240,56 258,102" fill="#ffae42"/><polygon points="230,102 240,70 250,102" fill="#fff2bf"/>
         <rect x="110" y="76" width="56" height="26" rx="4" fill="#4a2e19"/><rect x="314" y="76" width="56" height="26" rx="4" fill="#4a2e19"/>
         <rect x="128" y="64" width="12" height="14" fill="#8f5d2a"/><rect x="338" y="64" width="12" height="14" fill="#8f5d2a"/>`,
        zoneId === 'karczma_ujscie' ? '#1c323d' : '#2e1b10',
        zoneId === 'karczma_szlak' ? '#362316' : '#402412',
        '#170d07',
      );
    case 'chata_ziemowita':
    case 'kuznia_wnetrze':
    case 'chata_jagny':
      return makeSvgUrl(
        `zl_${zoneId}`,
        `<path d="M0 98 L480 98 L480 140 L0 140 Z" fill="#2b1d12"/>
         <circle cx="240" cy="80" r="56" fill="${zoneId === 'kuznia_wnetrze' ? '#ff6a1f' : zoneId === 'chata_jagny' ? '#6be088' : '#ffd166'}" opacity="0.24"/>
         <polygon points="220,102 240,58 260,102" fill="${zoneId === 'kuznia_wnetrze' ? '#ff7d33' : zoneId === 'chata_jagny' ? '#7fe89a' : '#ffbe4d'}"/>
         <rect x="148" y="62" width="24" height="40" fill="#4f351e"/><rect x="308" y="62" width="24" height="40" fill="#4f351e"/>`,
        '#241810',
        '#362316',
        '#140c08',
      );
    case 'piwnica_karczmy':
    case 'piwnica_kuzni':
    case 'piwnica_szlaku':
      return makeSvgUrl(
        `zl_${zoneId}`,
        `<path d="M0 0 L480 0 L480 140 L0 140 Z" fill="#120e0b"/>
         <path d="M0 96 L480 96 L480 140 L0 140 Z" fill="#211812"/>
         <circle cx="240" cy="70" r="64" fill="${zoneId === 'piwnica_kuzni' ? '#ff7733' : '#e0a448'}" opacity="0.18"/>
         <rect x="108" y="68" width="38" height="32" rx="6" fill="#4f351e"/>
         <rect x="156" y="72" width="34" height="28" rx="6" fill="#3d2817"/>
         <rect x="296" y="66" width="44" height="34" rx="4" fill="#593c22"/>
         <polygon points="232,76 240,46 248,76" fill="#ffb84d"/>`,
        '#18120e',
        '#120d0a',
        '#090705',
      );
    case 'gaj':
      return getChapterArtUrl('akt1');
    case 'brod':
      return makeSvgUrl(
        'zl_brod',
        `<circle cx="120" cy="36" r="22" fill="#d9eef5" opacity="0.65"/>
         <path d="M0 78 Q120 66 240 80 T480 74 L480 112 L0 112 Z" fill="#285869"/>
         <path d="M0 98 Q120 88 240 102 T480 96 L480 140 L0 140 Z" fill="#263826"/>
         <rect x="180" y="76" width="120" height="8" fill="#5e4023"/>
         <path d="M84 44 Q94 76 80 100 M92 40 Q106 72 96 102 M386 42 Q376 74 390 100" stroke="#365e46" stroke-width="4" fill="none"/>`,
        '#243d4d',
        '#213f4a',
        '#13211a',
      );
    case 'szlak':
      return getChapterArtUrl('akt2');
    case 'dymarki':
      return getChapterArtUrl('akt3');
    case 'leze':
      return makeSvgUrl(
        'zl_leze',
        `<path d="M0 0 L480 0 L480 140 L0 140 Z" fill="#171113"/>
         <path d="M0 98 Q140 76 240 94 T480 86 L480 140 L0 140 Z" fill="#291a1d"/>
         <circle cx="240" cy="68" r="54" fill="#d94e43" opacity="0.22"/>
         <ellipse cx="240" cy="84" rx="84" ry="52" fill="#0d090a"/>
         <circle cx="222" cy="70" r="4" fill="#ff7d6b"/><circle cx="258" cy="70" r="4" fill="#ff7d6b"/>`,
        '#241418',
        '#1a0f12',
        '#0c0708',
      );
    case 'kurhany':
      return getChapterArtUrl('akt4');
    case 'podziemia':
      return makeSvgUrl(
        'zl_podziemia',
        `<circle cx="240" cy="68" r="64" fill="#66e0d4" opacity="0.18"/>
         <path d="M0 98 L480 98 L480 140 L0 140 Z" fill="#161b20"/>
         <polygon points="104,102 118,46 138,46 150,102" fill="#3a3f45"/><circle cx="128" cy="68" r="6" fill="#ffd85c"/>
         <polygon points="218,102 232,38 248,38 262,102" fill="#3a3f45"/><circle cx="240" cy="62" r="6" fill="#66d9ff"/>
         <polygon points="330,102 344,46 364,46 376,102" fill="#3a3f45"/><circle cx="354" cy="68" r="6" fill="#78ffe0"/>`,
        '#111d24',
        '#16242b',
        '#090e12',
      );
    case 'ujscie':
      return makeSvgUrl(
        'zl_ujscie',
        `<circle cx="360" cy="36" r="22" fill="#ffe099" opacity="0.8"/>
         <path d="M0 64 Q160 54 320 66 T480 58 L480 98 L0 98 Z" fill="#2e677d"/>
         <path d="M0 92 Q140 82 280 96 T480 88 L480 140 L0 140 Z" fill="#bfa36f"/>
         <polygon points="150,82 210,82 198,96 162,96" fill="#593c22"/><polygon points="300,88 330,58 360,88" fill="#543820"/>`,
        '#3b6b82',
        '#386578',
        '#594a30',
      );
    case 'baltyk':
      return makeSvgUrl(
        'zl_baltyk',
        `<circle cx="130" cy="34" r="24" fill="#ffe3a3" opacity="0.82"/>
         <path d="M0 66 Q120 56 240 68 T480 62 L480 100 L0 100 Z" fill="#21536b"/>
         <path d="M0 96 Q140 86 280 100 T480 92 L480 140 L0 140 Z" fill="#b89862"/>
         <path d="M220 92 L310 74 L300 94 Z" fill="#4f351e" stroke="#24160a" stroke-width="2"/>
         <line x1="274" y1="42" x2="262" y2="86" stroke="#3b2615" stroke-width="4"/>
         <circle cx="380" cy="84" r="20" fill="#ffbe47" opacity="0.28"/><polygon points="372,92 382,72 392,90" fill="#ffbe47"/>`,
        '#2c5b75',
        '#244e63',
        '#4d3f28',
      );
    default:
      return getChapterArtUrl('prolog');
  }
}

export function getEpilogueArtUrl(endingId: string): string {
  if (endingId === 'redemption') {
    return makeSvgUrl(
      'epi_redemption',
      `<circle cx="240" cy="54" r="76" fill="#ffda82" opacity="0.34"/>
       <circle cx="240" cy="54" r="34" fill="#fff3c4" opacity="0.92"/>
       <path d="M0 100 Q120 78 240 96 T480 90 L480 140 L0 140 Z" fill="#2c3b22"/>
       <ellipse cx="218" cy="90" rx="9" ry="18" fill="#3a2c20"/><circle cx="218" cy="66" r="6.5" fill="#e6be98"/>
       <ellipse cx="262" cy="90" rx="9" ry="18" fill="#2e2a38"/><circle cx="262" cy="66" r="6.5" fill="#d9b492"/>
       <polygon points="234,98 240,66 246,98" fill="#ffae42"/>`,
      '#4f5970',
      '#6b553b',
      '#1e2618',
    );
  }
  if (endingId === 'harmony') {
    return makeSvgUrl(
      'epi_harmony',
      `<circle cx="240" cy="64" r="68" fill="#ffca66" opacity="0.32"/>
       <circle cx="240" cy="64" r="32" fill="#fff0b8" opacity="0.92"/>
       <path d="M0 100 Q120 74 240 94 T480 88 L480 140 L0 140 Z" fill="#273d24"/>
       <path d="M224 96 L240 48 L256 96 Z" fill="#ff942e"/>
       <path d="M232 96 L240 62 L248 96 Z" fill="#fff5cc"/>`,
      '#2d4c61',
      '#283c36',
      '#15211b',
    );
  }
  if (endingId === 'shadow') {
    return makeSvgUrl(
      'epi_shadow',
      `<circle cx="240" cy="62" r="56" fill="#5ce0d4" opacity="0.24"/>
       <circle cx="240" cy="62" r="24" fill="#7ef7eb" opacity="0.72"/>
       <path d="M0 102 Q120 74 240 96 T480 90 L480 140 L0 140 Z" fill="#14101c"/>
       <rect x="224" y="42" width="32" height="58" fill="none" stroke="#66ffe0" stroke-width="3"/>
       <line x1="240" y1="42" x2="240" y2="100" stroke="#66ffe0" stroke-width="1.2" opacity="0.6"/>`,
      '#1f152d',
      '#161021',
      '#08050d',
    );
  }
  return makeSvgUrl(
    'epi_valor',
    `<circle cx="240" cy="66" r="58" fill="#ff7d38" opacity="0.32"/>
     <path d="M0 102 Q120 80 240 98 T480 90 L480 140 L0 140 Z" fill="#241510"/>
     <polygon points="230,98 240,22 250,98" fill="#f5ce75"/>
     <rect x="210" y="70" width="60" height="7" fill="#d4a65a"/>
     <circle cx="240" cy="73" r="5" fill="#fff3cc"/>`,
    '#522818',
    '#331910',
    '#140a07',
  );
}
