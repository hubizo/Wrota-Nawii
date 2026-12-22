import type { EnemyKind } from '../types/game';

export interface BestiaryEntry {
  kind: EnemyKind;
  name: string;
  category: 'Bestia' | 'Człowiek' | 'Duch Wód' | 'Upiór Nawii' | 'Boss';
  icon: string;
  weaknesses: string[];
  resistances: string[];
  tactics: string;
  codexId?: string;
}

export const BESTIARY: BestiaryEntry[] = [
  {
    kind: 'wolf',
    name: 'Wilk leśny',
    category: 'Bestia',
    icon: '🐺',
    weaknesses: ['Krwawienie (+20%)', 'Flankowanie (+15%)'],
    resistances: [],
    tactics: 'Poluje watahą — odciągaj pojedyncze sztuki i trzymaj tarczownika na przodzie.',
  },
  {
    kind: 'boar',
    name: 'Odyniec (dzik)',
    category: 'Bestia',
    icon: '🐗',
    weaknesses: ['Krwawienie (+20%)', 'Włócznia i dystans'],
    resistances: [],
    tactics: 'Taranuje z impetem — rozstaw drużynę w szyku i osłabiaj go łukiem przed zwarciem.',
  },
  {
    kind: 'bandit',
    name: 'Rozbójnik ze Szlaku',
    category: 'Człowiek',
    icon: '🗡️',
    weaknesses: ['Krwawienie (+20%)', 'Ogłuszenie i strach'],
    resistances: [],
    tactics: 'Często wspierany przez łuczników — związuj go walką wręcz Borutą.',
  },
  {
    kind: 'bandit_archer',
    name: 'Łucznik bandy',
    category: 'Człowiek',
    icon: '🏹',
    weaknesses: ['Krwawienie (+20%)', 'Natarcie wręcz'],
    resistances: [],
    tactics: 'Zdejmuj go w pierwszej kolejności strzałami Radosza lub błyskawicą.',
  },
  {
    kind: 'shaman',
    name: 'Szeptuch Popiołu',
    category: 'Człowiek',
    icon: '🔮',
    weaknesses: ['Krwawienie (+20%)', 'Przerwanie obrzędu'],
    resistances: [],
    tactics: 'Potrafi leczyć rannych sojuszników — priorytetowy cel na początku starcia!',
  },
  {
    kind: 'utopiec',
    name: 'Utopiec',
    category: 'Duch Wód',
    icon: '💧',
    weaknesses: ['Piorun (+30%, w burzy +45%)'],
    resistances: [],
    tactics: 'Zatruwa i spowalnia przy trzcinach — miej pod ręką balsam z żywokostu.',
    codexId: 'beast_utopiec',
  },
  {
    kind: 'rusalka',
    name: 'Rusałka Marzanna',
    category: 'Duch Wód',
    icon: '🌊',
    weaknesses: ['Piorun (+30%, w burzy +45%)', 'Pokojowy obrzęd'],
    resistances: [],
    tactics: 'Oddanie bursztynowego naszyjnika lub test Czci kończy spór bez rozlewu krwi.',
    codexId: 'beast_rusalka',
  },
  {
    kind: 'leszy',
    name: 'Leszy — Pan Boru',
    category: 'Boss',
    icon: '🦌',
    weaknesses: ['Ogień i wytrwałość'],
    resistances: [],
    tactics: 'Duch puszczy szanuje mądre słowo i miód sycony — pokój daje cenne przymierze.',
    codexId: 'beast_leszy',
  },
  {
    kind: 'poludnica',
    name: 'Południca',
    category: 'Upiór Nawii',
    icon: '☀️',
    weaknesses: ['Święty oręż (+35%)', 'Ogień (+35%)'],
    resistances: ['Krwawienie (−50%)', 'Trucizna (−50%)'],
    tactics: 'Zwykłe ostrza z jadem słabo na nią działają — użyj runy Swarożyca lub reliktu.',
    codexId: 'beast_poludnica',
  },
  {
    kind: 'strzyga',
    name: 'Strzyga / Matka Strzyg',
    category: 'Boss',
    icon: '🦇',
    weaknesses: ['Święty oręż (+35%)', 'Ogień (+35%)'],
    resistances: ['Krwawienie (−50%)', 'Trucizna (−50%)'],
    tactics: 'Nie stosuj trucizny ani krwawienia; w Pieczarze rozbrój najpierw sidła i kolce.',
    codexId: 'beast_strzyga',
  },
  {
    kind: 'draugr',
    name: 'Upiór Kurhanowy',
    category: 'Upiór Nawii',
    icon: '💀',
    weaknesses: ['Święty oręż (+35%)', 'Ogień (+35%)'],
    resistances: ['Krwawienie (−50%)', 'Trucizna (−50%)'],
    tactics: 'Wyjątkowo twardy — otaczaj go z dwóch stron, aby zyskać premię flankowania.',
    codexId: 'beast_draugr',
  },
  {
    kind: 'bies',
    name: 'Bies Bramy Nawii',
    category: 'Upiór Nawii',
    icon: '👹',
    weaknesses: ['Święty oręż (+35%)', 'Ogień (+35%)'],
    resistances: ['Krwawienie (−50%)', 'Trucizna (−50%)'],
    tactics: 'Sieje strach Nawii — użyj kadzidła jałowcowego i Tarczy Mokoszy.',
    codexId: 'beast_bies',
  },
  {
    kind: 'morski_duch',
    name: 'Morski Car',
    category: 'Boss',
    icon: '🔱',
    weaknesses: ['Piorun (+30%, w burzy +45%)', 'Pokojowa ofiara'],
    resistances: [],
    tactics: 'Atakuje z dystansu falą sztormową; rzymskie wino lub wysoka Cześć kończą spór pokojowo.',
    codexId: 'beast_morski_duch',
  },
  {
    kind: 'zlowieslaw',
    name: 'Złowiesław — Pan Popiołu',
    category: 'Boss',
    icon: '☠️',
    weaknesses: ['Święty oręż (+35%)', 'Ogień (+35%)'],
    resistances: ['Krwawienie (−50%)', 'Trucizna (−50%)'],
    tactics: 'W finałowej fazie wpada w szał — trzymaj obrzędy leczące Dobrosławy i Świętą Włócznię Popielną.',
  },
];
