import type { RoadEncounter } from '../types/game';

export const ROAD_ENCOUNTERS: RoadEncounter[] = [
  {
    id: 'enc_roman_cart',
    title: 'Ugrzęźnięty wóz kupiecki',
    icon: '🛞',
    description:
      'Na rozmokłym trakcie spotykacie przewrócony wóz handlarza z Noricum. Koło tkwi po oś w błocie, a wokół zaczynają krążyć głodne wrony.',
    choices: [
      {
        text: '[Siła 13+] Podnieście oś i wyciągnijcie wóz z koleiny.',
        tag: '[Siła 13+]',
        condition: { statCheck: { stat: 'str', min: 13 } },
        outcomeText: 'Kupiec aż zawołał na Jowisza! Wdzięczny wręcza wam srebrne denary i amforkę rzymskiego wina.',
        effects: { giveDenars: 12, giveItem: { id: 'wino_rzymskie' }, changeReputation: 6, giveXp: 45, sound: 'amber' },
      },
      {
        text: 'Pomóżcie przeładować towar i naprawić obręcz.',
        outcomeText: 'Praca trwa godzinę, ale kupiec oddaje wam w podzięce garść bursztynów.',
        effects: { giveAmber: 14, changeReputation: 4, giveXp: 25, sound: 'amber' },
      },
      {
        text: 'Wykorzystajcie zamieszanie i zabierzcie porzuconą sakiewkę.',
        tag: '[Nieuczciwy]',
        outcomeText: 'Odchodzicie szybko z cudzym srebrem, choć sumienie i cześć rodu cierpią.',
        effects: { giveDenars: 10, giveAmber: 10, changeReputation: -8 },
      },
    ],
  },
  {
    id: 'enc_wolf_pack',
    title: 'Cienie między sosnami',
    icon: '🐺',
    description:
      'Z gęstwiny wyłaniają się trzy wychudzone wilki. Ich oczy lśnią żółto w zmierzchu, lecz nie wyglądają na opętane — są po prostu głodne.',
    choices: [
      {
        text: 'Rzućcie im podpłomyk żytni i odejdźcie powoli.',
        condition: { hasItem: { id: 'chleb_zytni' } },
        tag: '[Podpłomyk]',
        outcomeText: 'Wilki rzucają się na jadło i bezgłośnie znikają w borze. Dobra wróżba.',
        effects: { takeItem: { id: 'chleb_zytni' }, giveXp: 40, changeReputation: 3, sound: 'spirit' },
      },
      {
        text: '[Cześć 12+] Stójcie twardo i odstraszcie stado okrzykiem oraz ogniem.',
        tag: '[Cześć 12+]',
        condition: { statCheck: { stat: 'cha', min: 12 } },
        outcomeText: 'Płomień pochodni i pewny głos zmuszają basiora do odwrotu.',
        effects: { giveXp: 35, sound: 'horn' },
      },
      {
        text: 'Przebijcie się siłą z bronią w dłoni!',
        outcomeText: 'Odnosicie drobne zadrapania, ale zdobywacie piękną wilczą skórę.',
        effects: { giveItem: { id: 'skora_wilka' }, giveXp: 45, damageParty: 8, sound: 'slash' as 'horn' },
      },
    ],
  },
  {
    id: 'enc_old_seer',
    title: 'Stara wróżka przy rozstaju',
    icon: '🔮',
    description:
      'Pod rzeźbionym słupem granicznym z kołem słońca siedzi przygarbiona kobieta w chustce z czerwonym haftem. W dłoni obraca kości i bursztynowy kamień.',
    choices: [
      {
        text: 'Zapłaćcie 10 bursztynów za wróżbę i radę.',
        condition: { hasAmber: 10 },
        tag: '[10 bursztynów]',
        outcomeText: 'Wróżka sypie popiół na dłonie: „Słońce, Grom, Nawia — taka jest kolejność w głębi wielkiego kopca!”',
        effects: { takeAmber: 10, giveXp: 55, unlockCodex: 'lore_kurhany', sound: 'spirit' },
      },
      {
        text: 'Poproście o błogosławieństwo dla drużyny.',
        outcomeText: 'Staruszka kreśli znak na waszych czołach i daje wiązkę świeżej bylicy.',
        effects: { giveItem: { id: 'zioła_bylica' }, healParty: true, sound: 'heal' },
      },
    ],
  },
  {
    id: 'enc_bog_iron',
    title: 'Odsłonięta żyła rudy darniowej',
    icon: '⛏️',
    description:
      'Ulewa wymyła brzeg strumienia i odsłoniła brunatne bryły bogatej rudy darniowej — prawdziwy skarb dla hutników i kowali.',
    choices: [
      {
        text: 'Zatrzymajcie się i zbierzcie rudę.',
        outcomeText: 'Po krótkiej pracy ładujecie do worków solidne kawałki rudy darniowej.',
        effects: { giveItem: { id: 'ruda_darniowa', qty: 2 }, giveXp: 30, unlockCodex: 'craft_dymarki', sound: 'amber' },
      },
      {
        text: 'Szkoda czasu — ruszajcie dalej.',
        outcomeText: 'Ruszacie szybkim krokiem dalej przed zapadnięciem zmroku.',
      },
    ],
  },
  {
    id: 'enc_lost_pilgrims',
    title: 'Wędrowcy zmierzający na Dziady',
    icon: '🕯️',
    description:
      'Rodzina ze spalonej wsi zmierza do grodu z glinianymi miseczkami kaszy i miodu. Są wyczerpani, a dzieci drżą z chłodu.',
    choices: [
      {
        text: 'Podzielcie się odwarem z krwawnika i pocieszcie wędrowców.',
        condition: { hasItem: { id: 'odwar_krwawnik' } },
        tag: '[Odwar]',
        outcomeText: 'Ludzie błogosławią wasz ród i wręczają rodzinną zapinkę z bursztynu.',
        effects: { takeItem: { id: 'odwar_krwawnik' }, giveAmber: 18, changeReputation: 10, giveXp: 50, sound: 'heal' },
      },
      {
        text: 'Wskażcie im bezpieczną drogę do Wiszna.',
        outcomeText: 'Wdzięczni dają wam ciepły podpłomyk i biegną dalej.',
        effects: { giveItem: { id: 'chleb_zytni' }, changeReputation: 5, giveXp: 25 },
      },
    ],
  },
  {
    id: 'enc_abandoned_shrine',
    title: 'Zapomniana kapliczka przydrożna',
    icon: '⚡',
    description:
      'W gęstwinie przy drodze stoi pochylony słup dębowy opleciony bluszczem. W misie ofiarnej leży zeschły wianek.',
    choices: [
      {
        text: 'Oczyśćcie posąg i zostawcie odrobinę miodu lub modlitwę.',
        outcomeText: 'Ciepły powiew wiatru gładzi wasze twarze — drużyna czuje nową krzepę!',
        effects: { healParty: true, giveXp: 40, sound: 'spirit' },
      },
      {
        text: '[Rozum 11+] Zbadajcie stare ryty na podstawie.',
        tag: '[Rozum 11+]',
        condition: { statCheck: { stat: 'int', min: 11 } },
        outcomeText: 'Odnajdujecie ukrytą w korzeniach skrytkę ze starym bursztynem.',
        effects: { giveAmber: 22, giveXp: 45, sound: 'amber' },
      },
    ],
  },
  {
    id: 'enc_lug_scout',
    title: 'Zwiadowca na koniu',
    icon: '🐎',
    description:
      'Przez trakt przemyka jeździec w płaszczu Lugiów. Zwalnia przy was i mierzy wzrokiem waszą broń.',
    choices: [
      {
        text: 'Pozdrówcie go słowem pokoju i wymieńcie wieści.',
        outcomeText: 'Jeździec docenia brak wrogości i ostrzega przed pułapkami w Kurhanach.',
        effects: { giveXp: 35, giveDenars: 6, unlockCodex: 'lore_lugiowie' },
      },
      {
        text: 'Zapłaćcie 8 bursztynów za rzymski lek z jego sakwy.',
        condition: { hasAmber: 8 },
        tag: '[8 bursztynów]',
        outcomeText: 'Otrzymujecie świeży balsam z żywokostu.',
        effects: { takeAmber: 8, giveItem: { id: 'odwar_zywokost' }, sound: 'amber' },
      },
    ],
  },
  {
    id: 'enc_amber_find',
    title: 'Błysk w korycie strumienia',
    icon: '🟡',
    description:
      'Słońce odbija się od złocistej bryłki uwięzionej między kamieniami przy brodzie!',
    choices: [
      {
        text: 'Wyłówcie bursztyn i zioła z brzegu.',
        outcomeText: 'Znakomite znalezisko — kawałek czystego jantaru i wiązka bylicy!',
        effects: { giveAmber: 16, giveItem: { id: 'zioła_bylica' }, giveXp: 25, sound: 'amber' },
      },
    ],
  },
];
