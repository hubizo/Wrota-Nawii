import type { CodexEntry } from '../types/game';

export const CODEX_ENTRIES: CodexEntry[] = [
  // === Bóstwa ===
  {
    id: 'god_perun',
    category: 'bostwa',
    title: 'Perun — Gromowładny',
    subtitle: 'Władca burzy, przysiąg i wojny',
    content:
      'Czczony pod prastarymi dębami jako pan nieba, piorunów i sprawiedliwości. Wojownicy kultury przeworskiej składają mu ofiary z broni i miodu przed wyprawą, wierząc, że złamana przysięga przyciąga grom równie pewnie jak wysoki dąb na pustkowiu.',
    unlockedByDefault: true,
  },
  {
    id: 'god_weles',
    category: 'bostwa',
    title: 'Weles — Pan Nawii i Stad',
    subtitle: 'Stróż przodków, przysiąg i zaświatów',
    content:
      'Bóstwo podziemnego świata Nawii, gdzie odchodzą dusze przodków, a także opiekun stad, kupców i gęślarzy. Gęślarze zowią się „wnukami Welesa”, gdyż to on otwiera pamięć o dawnych rodach.',
    unlockedByDefault: true,
  },
  {
    id: 'god_mokosz',
    category: 'bostwa',
    title: 'Mokosz — Matka Ziemia',
    subtitle: 'Opiekunka wód, plonów i losu',
    content:
      'Daje wilgoć ziarnu, chroni kobiety przy porodzie i przędzie nić ludzkiego życia. W okresie suszy składa się jej przy studniach i źródłach białe płótno oraz podpłomyki z solą.',
    unlockedByDefault: true,
  },
  {
    id: 'god_swarozyc',
    category: 'bostwa',
    title: 'Swarożyc — Święty Ogień',
    subtitle: 'Żar Znicza i płomień dymarek',
    content:
      'Obecny zarówno w domowym palenisku, w wiecznym Zniczu pośrodku grodu, jak i w żarze hutniczych pieców. Zgaszenie świętego ognia zwiastuje nieurodzaj i gniew przodków.',
    unlockedByDefault: true,
  },

  // === Świat i historia I w. n.e. ===
  {
    id: 'lore_wiszno',
    category: 'swiat',
    title: 'Gród Wiszno i Wenedowie',
    subtitle: 'Osada dorzecza Wisły (I wiek n.e.)',
    content:
      'W czasach, gdy na południu cesarz rzymski strzeże granicy nad Dunajem, w dorzeczu Wisły żyją ludy rolnicze i rzemieślnicze kultury przeworskiej, nazywane przez rzymskich pisarzy Wenedami. Grody takie jak Wiszno otacza drewniana palisada, wewnątrz zaś stoją półziemianki z paleniskami, kuźnie i święty krąg ze Zniczem.',
    unlockedByDefault: true,
  },
  {
    id: 'lore_szlak',
    category: 'swiat',
    title: 'Szlak Bursztynowy',
    subtitle: 'Droga od Bałtyku ku Dunajowi',
    content:
      'Kupcy z Italii, Noricum i Panonii ciągną wzdłuż rzek po „złoto północy” — bursztyn znad zimnego morza. W zamian przynoszą srebrne denary, wino w amforach, szklane paciorki, brązowe naczynia i hartowane miecze.',
  },
  {
    id: 'lore_kurhany',
    category: 'swiat',
    title: 'Kurhany i Obrzęd Dziadów',
    subtitle: 'Pamięć przodków i Brama Nawii',
    content:
      'Zmarłych spalano na stosie wraz z bronią lub ozdobami, a popiół zamykano w glinianych popielnicach i przykrywano ziemnym kurhanem. Gdy w noce przełomu ogień Znicza słabnie, granica między światem żywych (Jawią) a zaświatami (Nawią) staje się cienka jak mgła.',
  },
  {
    id: 'lore_lugiowie',
    category: 'swiat',
    title: 'Związek Lugiów',
    subtitle: 'Sąsiednie plemiona nadodrzańskie i wiślane',
    content:
      'Lugiowie tworzą luźny związek plemion wojowniczych i zręcznych kowali. Często rywalizują o brody i daninę ze szlaku, lecz w obliczu wspólnego zagrożenia potrafią zawrzeć krwawy rozejm.',
  },

  // === Rzemiosło i obyczaje ===
  {
    id: 'craft_dymarki',
    category: 'rzemioslo',
    title: 'Dymarki i Ruda Darniowa',
    subtitle: 'Wytop żelaza sprzed dwóch tysięcy lat',
    content:
      'Hutnicy wydobywają brunatną rudę darniową z podmokłych łąk i przetapiają ją w jednorazowych glinianych piecach zwanych dymarkami. Z węglem drzewnym z mielerzy uzyskują gąbczastą łupkę żelaza, którą kowale przekuwają na groty włóczni, umba tarcz, sierpy i miecze.',
  },
  {
    id: 'craft_polziemianka',
    category: 'rzemioslo',
    title: 'Półziemianki i Chaty Zrębowe',
    subtitle: 'Domostwa Słowian z I wieku',
    content:
      'Zagłębione w ziemię chaty utrzymują ciepło podczas srogich zim, a ściany z dębowych i sosnowych bali uszczelnia się mchem i gliną. Wewnątrz stoi kamienne palenisko, żarna obrotowe, krosna i zapasy prosa oraz żyta.',
  },
  {
    id: 'craft_fibula',
    category: 'rzemioslo',
    title: 'Zapinki Przeworskie (Fibule)',
    subtitle: 'Brązowe i srebrne spinki do płaszczy',
    content:
      'Zanim znano guziki, płaszcze spinano metalowymi zapinkami zwanymi fibulami. Ich kształt zdradzał pochodzenie, zamożność i więzi handlowe właściciela.',
  },
  {
    id: 'craft_gesle',
    category: 'rzemioslo',
    title: 'Gęśle i Pieśni Obrzędowe',
    subtitle: 'Muzyka ludów nadwiślańskich',
    content:
      'Wycinane z jednego pnia lipowego lub klonowego gęśle niosą dumki o przodkach, porach roku i bohaterach. Przy wtórze fujary i bębnów obręczowych jednoczą ród podczas świąt plonów i Dziadów.',
  },

  // === Bestie i duchy ===
  {
    id: 'beast_utopiec',
    category: 'bestie',
    title: 'Utopiec',
    subtitle: 'Duch wód i trzęsawisk',
    content:
      'Oślizgły duch rzek i mokradeł, polujący na nieostrożnych rybaków przy brodach i zarośniętych trzciną zakolach. Zaciąga ofiary w głębinę i zatruwa rany mułem.',
  },
  {
    id: 'beast_rusalka',
    category: 'bestie',
    title: 'Rusałka',
    subtitle: 'Panna wierzbowa znad Wisły',
    content:
      'Dusza dziewczyny zmarłej przed zamążpójściem. Bywa groźna dla tych, którzy deptali święte brzegi lub kradli jej bursztynowe ozdoby, lecz okazana jej cześć potrafi zjednać pomoc.',
  },
  {
    id: 'beast_leszy',
    category: 'bestie',
    title: 'Leszy',
    subtitle: 'Władca puszczy i zwierzyny',
    content:
      'Prastary duch boru o oczach z żywicy i koronie z poroża. Chroni święte dęby przed siekierą drwali. Z Leszym można się zmierzyć, lecz mądry wędrowiec składa mu ofiarę i pyta o drogę.',
  },
  {
    id: 'beast_poludnica',
    category: 'bestie',
    title: 'Południca',
    subtitle: 'Upiorna zjawa skwarnego południa',
    content:
      'Biała mara krocząca po polach i polanach w największy upał. Jej dotyk odbiera dech i mąci zmysły. Słowianie przerywają pracę w południe i noszą chusty ochronne.',
  },
  {
    id: 'beast_strzyga',
    category: 'bestie',
    title: 'Strzyga',
    subtitle: 'Dwuduszny demon nocy',
    content:
      'Nocny drapieżca o dwóch duszach i szponach ostrych jak żelazny sierp. Żeruje przy zapomnianych kurhanach i opuszczonych chatach, lęka się jednak dymu jałowcowego i ognia.',
  },
  {
    id: 'beast_domowik',
    category: 'bestie',
    title: 'Domowik (Chowaniec)',
    subtitle: 'Opiekun ogniska i pieców',
    content:
      'Niewidzialny duch strzegący domostwa i rzemiosła. Gdy ludzie okazują mu szacunek — zostawiają okruch chleba i czyste palenisko — chroni przed pożarem i złym okiem. Zaniedbany staje się złośliwy.',
  },
  {
    id: 'beast_bies',
    category: 'bestie',
    title: 'Bies',
    subtitle: 'Ciężki demon mroku z Nawii',
    content:
      'Rogaty duch zrodzony z gniewu i przelanej bratniej krwi. Służy jedynie tym czarnoksiężnikom, którzy złamią granicę między żywymi a zmarłymi.',
  },
  {
    id: 'beast_draugr',
    category: 'bestie',
    title: 'Upiór Kurhanowy',
    subtitle: 'Niespokojny wojownik z zaświatów',
    content:
      'Dusza wojownika wyrwana ze spokoju kurhanu przez obcą klątwę. Nosi zardzewiały miecz i walczy nie znając strachu ani zmęczenia.',
  },
  {
    id: 'lore_baltyk',
    category: 'swiat',
    title: 'Słone Morze i Osady Bursztynników',
    subtitle: 'Północny kraniec Szlaku Bursztynowego',
    content:
      'Tam, gdzie szeroka Wisła wpada do Bałtyku, ludy Wenedów i Estów wyławiają po sztormach bursztyn zwany jantarem. Stąd właśnie rzymskie karawany zabierały złote bryłki aż nad Dunaj i do Akwilei.',
  },
  {
    id: 'beast_morski_duch',
    category: 'bestie',
    title: 'Morski Car (Topielec Królewski)',
    subtitle: 'Władca sztormów i zatopionych statków',
    content:
      'Dawna legenda znad ujścia Wisły głosi, że każdy wrak na brzegu budzi gniewnego ducha morza w koronie z wodorostów i bursztynu. Strzeże zatopionego złota przed niegodnymi rękami.',
  },
  // === Fabuła 3.0: Tajemnica Sławomira i Bramy Nawii ===
  {
    id: 'lore_zlowieslaw',
    category: 'swiat',
    title: 'Upadek Sławomira — Złamana Przysięga',
    subtitle: 'Tajemnica Grodu Wiszno sprzed dwunastu zim',
    content:
      'Człowiek zwany dziś Złowiesławem nazywał się niegdyś Sławomir i był najzdolniejszym uczniem żercy Wszebora. Gdy dwanaście zim temu obcy łupieżcy spalili graniczną strażnicę — tę samą, w której poległ brat Boruty — starszyzna Wiszna nie wysłała pomocy ze strachu o los całego grodu. Zrozpaczony Sławomir poprzysiągł przebudzić moc Nawii i został wygnany w noc Dziadów.',
  },
  {
    id: 'lore_spisek_szlaku',
    category: 'swiat',
    title: 'Cień nad Szlakiem Bursztynowym',
    subtitle: 'Jak złoto i srebro osłabiły święte miejsca',
    content:
      'Pożar w Gaju Peruna, skradziony Idol Gromowładnego, łzy Rusałki i sabotaż na Polanie Dymarek nie były przypadkiem. Nieznajomy w czarnym płaszczu posłużył się rzymskim srebrem z Noricum i bandą Gniewka, by jednocześnie osłabić ochronę Grodu Wiszno i odciąć go od świętego żelaza.',
  },
  {
    id: 'lore_wrota_nawii',
    category: 'swiat',
    title: 'Pieczęć Bramy Nawii',
    subtitle: 'Kamień Zniczowy i święte żelazo',
    content:
      'Stare pieśni głoszą, że wyłom między Jawią a Nawią można zamknąć na dwa sposoby: hartowanym w czystej dymarce świętym żelazem albo zgodą żywych i przodków pod osłoną Kamienia Zniczowego. Pęknięta pieczęć grozi wieloletnią zimą i zalewem upiorów nad całą Wisłą.',
  },
  {
    id: 'lore_przymierze_wenedow',
    category: 'swiat',
    title: 'Przymierze Żywych i Duchów',
    subtitle: 'Nowa pieśń dorzecza Wisły',
    content:
      'Gdy człowiek pamięta o dębach Peruna, wodach Mokoszy i spokoju przodków w kurhanach, żadna zima ani obcy najazd nie zdoła zgasić Znicza. Pieśń o odzyskanym imieniu i pojednaniu rozbrzmiewa od Słonego Morza aż po południowe brody.',
  },
];
