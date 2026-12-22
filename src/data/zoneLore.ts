// ============================================================
// Podania Preloadera oraz 11 Krain Dorzecza Wisły (I w. n.e.)
// Wyświetlane przy pierwszym uruchomieniu, pierwszym wejściu do
// lokalizacji oraz do ponownego obejrzenia w Menu.
// ============================================================

import type { ZoneId } from '../types/game';

export interface ZoneLoreEntry {
  id: ZoneId | 'preloader';
  kicker: string;
  title: string;
  subtitle: string;
  quote: string;
  story: string;
}

export const PRELOADER_TIPS: string[] = [
  'Kto pod nogi nie patrzy, ten na brodzie orze — wypatruj pułapek pod mchem.',
  'W czasie burzy piorun bije dwa razy mocniej w wodne upiory i topielców.',
  'Święte żelazo z dymarek i Runa Swarożyca palą upiory Nawii żywym ogniem.',
  'Mądry wędrowiec nie od razu sięga po topór — słowo potrafi uciszyć i Leszego, i Rusałkę.',
  'Kupcy noszą złoty krąg pod stopami; prawy przycisk otwiera szybki targ.',
];

export const INTRO_PRELOADER_LORE: ZoneLoreEntry = {
  id: 'preloader',
  kicker: 'DAWNE PODANIE · OK. 78 ROKU N.E.',
  title: 'Nim pierwsze słowo padnie przy Zniczu',
  subtitle: 'Opowieść znad Wisły, zapisana w popiele i bursztynie',
  quote: '„Ziemia pamięta dłużej niż człowiek — a ogień pamięta najdłużej.”',
  story:
    'Dawno temu, gdy na południu za górami rosły kamienne mury Rzymu, między lasami a słonym morzem żyły rody Wenedów. ' +
    'Paliły święty Znicz na placach grodów, wyławiały złocisty jantar po sztormach i topiły żelazo w glinianych dymarkach.\n\n' +
    'Starsi powiadali, że póki ogień Swarożyca jasno trzaska, żywi chodzą w świetle, a przodkowie śpią spokojnie pod kurhanami. ' +
    'Lecz tej jesieni w Grodzie Wiszno płomień zbladł… i nikt nie wiedział, czy to zima idzie zbyt wcześnie, czy czyjaś ręka targa nici losu.',
};

export const ZONE_LORE_INTROS: Record<ZoneId, ZoneLoreEntry> = {
  osada: {
    id: 'osada',
    kicker: 'PIERWSZE WEJŚCIE · GRÓD WISZNO',
    title: 'Gród Wiszno',
    subtitle: 'Palisada, półziemianki i słabnący Znicz',
    quote: '„Pod dębowym dachem chleb pachnie najcieplej — póki straż na wale nie zasypia.”',
    story:
      'Za wysoką palisadą z dębowych bali kręci się codzienne życie dorzecza Wisły. Kowal Bogumił bije w kowadło, zielarka Jagna suszy wiązki bylicy, a ślepy gęślarz Milorad wsłuchuje się w wiatr od północy. ' +
      'W samym środku placu płonie święty Znicz — serce całego rodu.',
  },
  karczma: {
    id: 'karczma',
    kicker: 'PIERWSZE WEJŚCIE · WNĘTRZE',
    title: 'Chata Biesiadna „Pod Dębem”',
    subtitle: 'Miód sycony, ciepłe ławy i stare gawędy',
    quote: '„Co w borze zamarznie, to przy palenisku w pieśń się rozpuści.”',
    story:
      'Gospodyni Bolesława leje miód tak gęsty, że łyżka staje, a z żaru bije zapach podpłomyków z solą. ' +
      'W kącie siedzi stary Szymon Gawędziarz — mówi szeptem, lecz zna zagadki starsze od niejednego kurhanu.',
  },
  gaj: {
    id: 'gaj',
    kicker: 'PIERWSZE WEJŚCIE · ŚWIĘTY GAJ',
    title: 'Święty Gaj Peruna',
    subtitle: 'Prastare dęby, mech i gniew puszczy',
    quote: '„Nie rąb dębu, któremu nie oddałeś pokłonu — bo korzenie mają długą pamięć.”',
    story:
      'Tu niebo rozmawia z ziemią przez korony dębów rażonych gromem. Drwale Wiszna boją się postawić stopę głębiej w bór, bo odkąd zniknął rzeźbiony Idol Peruna, między pniami snuje się rozeźlony Leszy.',
  },
  brod: {
    id: 'brod',
    kicker: 'PIERWSZE WEJŚCIE · RZEKA WISŁA',
    title: 'Bród na Wiśle',
    subtitle: 'Drewniana kładka, wierzby i mgła nad nurtem',
    quote: '„Kto po zmroku w wierzby zagląda, ten wraca bez sieci — albo bez portek.”',
    story:
      'W tym zakolu potężna Wisła zwalnia na tyle, by dało się przejść z brzegu na brzeg. Rybacy klną na porwane sieci, lecz za kładką, wśród trzcin i błędnych ogników, kryje się więcej niż tylko Utopce.',
  },
  szlak: {
    id: 'szlak',
    kicker: 'PIERWSZE WEJŚCIE · TRAKT KUPIECKI',
    title: 'Szlak Bursztynowy',
    subtitle: 'Rzymskie wozy, denary i zbójeckie zasadzki',
    quote: '„Gdzie srebro brzęczy na wozie, tam i wilk dwunożny z lasu wychodzi.”',
    story:
      'Pradawny trakt łączący Słone Morze z warowniami nad Dunajem. Wozy z Noricum wiozą wino w amforach i hartowaną stal — lecz odkąd banda Gniewka zagrodziła drogę, każdy dzień zwłoki pachnie zdradą.',
  },
  dymarki: {
    id: 'dymarki',
    kicker: 'PIERWSZE WEJŚCIE · POLANA HUTNICZA',
    title: 'Polana Dymarek',
    subtitle: 'Gliniane piece, mielerze i ruda darniowa',
    quote: '„Z błota i ognia rodzi się miecz — jeśli ktoś popiołu nie zatruje.”',
    story:
      'Dzień i noc buchają tu dymem gliniane piece hutnika Mścisława. Wypalają węgiel drzewny, dmą w miechy i wyciągają gąbczastą łupkę żelaza. Ale od kilku dni ogień świeci chorobliwą zielenią…',
  },
  leze: {
    id: 'leze',
    kicker: 'PIERWSZE WEJŚCIE · PIECZARA',
    title: 'Pieczara Strzygi',
    subtitle: 'Wilgotne leże pod wzgórzem Dymarek',
    quote: '„Dwie dusze ma strzyga — jedną głodną krwi, drugą głodną ciszy.”',
    story:
      'Pod splątanymi korzeniami martwych sosen otwiera się mroczna jama. Ściany kapią zimną wodą, pod stopami chrzęszczą stare kości i kłusownicze sidła, a w głębi czeka Matka Strzyg.',
  },
  kurhany: {
    id: 'kurhany',
    kicker: 'PIERWSZE WEJŚCIE · NEKROPOLIA PRZODKÓW',
    title: 'Kurhany Przodków',
    subtitle: 'Kamienny krąg i granica między Jawią a Nawią',
    quote: '„Ciszej mówcie przy kopcach, bo ziemia tutaj oddycha wspomnieniami.”',
    story:
      'Od pokoleń chowano tu popielnice wojów i starszych rodu. Mgła unosi się nisko nad ziemnymi nasypami, a w środku kamiennego kręgu czeka człowiek, który postanowił rozewrzeć Bramę Nawii.',
  },
  podziemia: {
    id: 'podziemia',
    kicker: 'PIERWSZE WEJŚCIE · LOCH',
    title: 'Podziemia Wielkiego Kurhanu',
    subtitle: 'Grobowiec Księcia Wenedów i zagadka trzech run',
    quote: '„Słońce budzi dzień, Grom łamie ciszę, a Nawia zamyka pieczęć.”',
    story:
      'Chłodne kamienne komory wykute pod Wielkim Kurhanem. Trzy menhiry strzegą tu skarbca sprzed pięciu pokoleń — a w ciemności czuwają upiory, które dawno zapomniały, że bitwa już się skończyła.',
  },
  ujscie: {
    id: 'ujscie',
    kicker: 'PIERWSZE WEJŚCIE · OSADA BURSZTYNNIKÓW',
    title: 'Ujście Wisły',
    subtitle: 'Łachy piasku, mewy i handlarze Estów',
    quote: '„Kiedy północny wiatr dmie, samo morze płaci złotem tym, którzy wstaną przed świtem.”',
    story:
      'Tu szeroka Wisła oddaje swoje wody Słonemu Morzu. Poławiacze sortują złocisty jantar po sztormach, a żeglarze z dalekich zatok Estów opowiadają o rozbitych rzymskich okrętach.',
  },
  baltyk: {
    id: 'baltyk',
    kicker: 'PIERWSZE WEJŚCIE · SŁONE MORZE',
    title: 'Brzeg Jantaru',
    subtitle: 'Dzika plaża, wrak galery i gniew fal',
    quote: '„Morze daje bursztyn hojną ręką, ale chciwego nigdy na brzeg nie wypuści.”',
    story:
      'Złote wydmy smagane słonym wiatrem bez kresu. Na płyciźnie tkwi rozbity kadłub rzymskiej galery, a wśród białej piany stoi Kamień Przypływów i strażnik głębin — Morski Car.',
  },
  piwnica_karczmy: {
    id: 'piwnica_karczmy',
    kicker: 'PIERWSZE WEJŚCIE · PIWNICA',
    title: 'Piwnica Chaty „Pod Dębem”',
    subtitle: 'Wilgotny dół pod paleniskiem, beczki miodu i intruzi',
    quote: '„W starej piwnicy zawsze coś skrzypi — czasem to klepki beczek, a czasem czyjeś buty.”',
    story:
      'Chłodne klepisko pod dębową podłogą chaty Bolesławy. Rzędy beczek z syconym miodem giną w cieniu, lecz na podłodze widać świeże ślady błota i rozbitą obręcz.',
  },
  chata_ziemowita: {
    id: 'chata_ziemowita',
    kicker: 'PIERWSZE WEJŚCIE · WNĘTRZE',
    title: 'Chata Starszego Ziemowita',
    subtitle: 'Dębowy dwór, chorągwie rodu i rachunki spichlerza',
    quote: '„Kto dzierży pieczęć nad zbożem i solą, ten dźwiga zimę całego grodu.”',
    story:
      'Wnętrze najważniejszej chaty Wiszna pachnie dymem bukowym i woskiem do tabliczek. Skarbnik Bożydar liczy tu zapasy, podczas gdy chorągwie rodu wiszą nad paleniskiem.',
  },
  kuznia_wnetrze: {
    id: 'kuznia_wnetrze',
    kicker: 'PIERWSZE WEJŚCIE · PRACOWNIA',
    title: 'Kuźnia Bogumiła',
    subtitle: 'Żar, młoty i klapa do zasypanej komory',
    quote: '„W dobrej kuźni najpierw słyszysz młot, potem czujesz siarkę, a na końcu drżą deski pod nogami.”',
    story:
      'Gorąca izba kowalska pełna surowego żelaza darniowego, hartowniczych beczek i narzędzi. W kącie pod ścianą widać starą, ciężką klapę z kutego żelaza.',
  },
  piwnica_kuzni: {
    id: 'piwnica_kuzni',
    kicker: 'PIERWSZE WEJŚCIE · PIWNICA',
    title: 'Piwnica Pod Kuźnią',
    subtitle: 'Zapomniana komora hutnicza, popiół i skarby',
    quote: '„Gdy dawny piec runął pod ziemię, zasypał żar — ale nie wszystko w środku zgasło.”',
    story:
      'Ciasne podziemie pod klepiskiem kuźni. Między resztkami żużla i potłuczonych form odlewniczych połyskują stare żelazne skrzynie i oczy strażników popiołu.',
  },
  chata_jagny: {
    id: 'chata_jagny',
    kicker: 'PIERWSZE WEJŚCIE · WNĘTRZE',
    title: 'Chata Zielarki Jagny',
    subtitle: 'Pęki suszonej bylicy, moździerze i odwary',
    quote: '„Na każdą ranę w borze rośnie zioło — trzeba tylko zdążyć przed przymrozkiem.”',
    story:
      'Niska, ciepła izba zawieszona pękami krwawnika, dziurawca i bylicy. Uczennica Miłka uciera tu maści dla chorych i podróżnych wracających z traktu.',
  },
  karczma_szlak: {
    id: 'karczma_szlak',
    kicker: 'PIERWSZE WEJŚCIE · GOSPODA',
    title: 'Gospoda „Pod Złamanym Kołem”',
    subtitle: 'Przystanek kupców, najemników i cichych umów',
    quote: '„Na Szlaku Bursztynowym nikt nie pyta, skąd masz srebro — byleś zapłacił przed świtem.”',
    story:
      'Zadymiona przydrożna karczma na rozstaju ku Dunajowi. W kupieckich skrzyniach brzęczą rzymskie denary, a spod podłogi pachnie starym winem i wilgotnym kamieniem.',
  },
  piwnica_szlaku: {
    id: 'piwnica_szlaku',
    kicker: 'PIERWSZE WEJŚCIE · PIWNICA',
    title: 'Piwnica Przemytników',
    subtitle: 'Ukryte amfory, sidła i zbrojna straż',
    quote: '„Jeśli w karczmie stoi świeca w oknie, pod podłogą właśnie dzielą łup.”',
    story:
      'Tajny schowek wykuty pod gospodą „Pod Złamanym Kołem”. Między rzymskimi amforami czekają pułapki i bandyci pilnujący nielegalnego transportu ze Szlaku.',
  },
  karczma_ujscie: {
    id: 'karczma_ujscie',
    kicker: 'PIERWSZE WEJŚCIE · GOSPODA',
    title: 'Gospoda „Pod Słoną Falą”',
    subtitle: 'Nadmorski azyl bursztynników i żeglarzy Estów',
    quote: '„Po sztormie na Bałtyku nie ma lepszego miejsca niż ława przy piecu z kubkiem gorącego miodu.”',
    story:
      'Niska drewniana karczma przy ujściu Wisły, chroniąca przed wiatrem znad Słonego Morza. Tu słucha się opowieści nurków o rozbitym wraku rzymskiej galery.',
  },
};

const GLOBAL_ZONES_KEY = 'wrota_nawii_seen_zones_v1';

export function loadGlobalSeenZoneIntros(): ZoneId[] {
  try {
    const raw = localStorage.getItem(GLOBAL_ZONES_KEY);
    return raw ? (JSON.parse(raw) as ZoneId[]) : [];
  } catch {
    return [];
  }
}

export function saveGlobalSeenZoneIntros(list: ZoneId[]): void {
  try {
    localStorage.setItem(GLOBAL_ZONES_KEY, JSON.stringify(Array.from(new Set(list))));
  } catch {
    // ignoruj brak storage
  }
}
