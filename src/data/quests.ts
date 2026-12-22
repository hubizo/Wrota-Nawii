import type { Quest } from '../types/game';

export const QUESTS: Record<string, Quest> = {
  // ==========================================================
  // GŁÓWNY WĄTEK 4-AKTOWY: „Pieśń Popiołu i Bursztynu”
  // ==========================================================
  main_znicz: {
    id: 'main_znicz',
    title: 'Pieśń Popiołu i Bursztynu',
    type: 'main',
    giver: 'Wszebor (Żerca Grodu Wiszno)',
    zone: 'osada',
    summary:
      'Święty Znicz w Grodzie Wiszno słabnie mimo suchego drewna dębowego. Cienie Nawii zaczynają wychodzić z kurhanów, a plemię szuka przyczyny klątwy.',
    stages: [
      {
        id: 'akt1_start',
        text: 'Porozmawiaj z żercą Wszeborem przy świętym Zniczu w centrum Grodu Wiszno oraz ze starszym grodu Ziemowitem.',
        objectiveHint: 'Porozmawiaj z Wszeborem przy Zniczu w Grodzie Wiszno.',
        targetZone: 'osada',
      },
      {
        id: 'akt1_clues',
        text: 'Znicz gaśnie, ponieważ naruszono równowagę w świętych miejscach. Zbadaj Święty Gaj Peruna (wyrocznia i ślady grabieży) oraz Bród na Wiśle (wieści od rybaków).',
        objectiveHint: 'Zbadaj Święty Gaj Peruna (Leszy) oraz Bród na Wiśle (Marzanna).',
        targetZone: 'gaj',
      },
      {
        id: 'akt2_trail',
        text: 'Ślady prowadzą na Szlak Bursztynowy. Odszukaj skradziony Idol Peruna lub dowody spisku w obozie rozbójników i u rzymskiego kupca Lucjusza.',
        objectiveHint: 'Odszukaj Idol Peruna i dowody spisku na Szlaku Bursztynowym.',
        targetZone: 'szlak',
      },
      {
        id: 'akt3_iron',
        text: 'Aby zamknąć wyłom w Kurhanach, potrzebujesz broni lub znaku wykutego ze świętego żelaza. Udaj się na Polanę Dymarek i pomóż hutnikowi Mścisławowi wykuć Świętą Włócznię Popielną oraz zdobyć Kamień Zniczowy.',
        objectiveHint: 'Pomóż Mścisławowi na Polanie Dymarek zdobyć Kamień Zniczowy.',
        targetZone: 'dymarki',
      },
      {
        id: 'akt4_barrows',
        text: 'Z Kamieniem Zniczowym udaj się do Kurhanów Przodków na północy. Stań twarzą w twarz z renegatem Złowiesławem i zdecyduj o losie bramy Nawii.',
        objectiveHint: 'Wejdź do Kurhanów Przodków i stań przed Złowiesławem.',
        targetZone: 'kurhany',
      },
    ],
    xpReward: 600,
    amberReward: 120,
    denarReward: 40,
  },

  // ==========================================================
  // ZADANIA POBOCZNE (14) I TOWARZYSKIE (3) — RAZEM 18 ZADAŃ
  // ==========================================================
  lzy_rusalki: {
    id: 'lzy_rusalki',
    title: 'Łzy Rusałki',
    type: 'side',
    giver: 'Rybak Sławek',
    zone: 'brod',
    summary:
      'Przy brodzie na Wiśle od tygodni giną sieci i toną łodzie. Rybacy boją się Rusałki Marzanny, która opłakuje skradziony bursztynowy naszyjnik.',
    stages: [
      {
        id: 's0',
        text: 'Rybak Sławek prosi, by dowiedzieć się, czemu wierzby przy brodzie nawiedza Rusałka.',
        objectiveHint: 'Przeszukaj skrzynię przemytników nad Brodem lub odwiedź Marzannę.',
        targetZone: 'brod',
      },
      {
        id: 's1',
        text: 'Odnajdź naszyjnik „Łzy Marzanny” w skrzyni przemytników nad brzegiem lub porozmawiaj z samą Rusałką pod wierzbami.',
        objectiveHint: 'Porozmawiaj z Rusałką Marzanną pod wierzbami nad Brodem.',
        targetZone: 'brod',
      },
      {
        id: 's2',
        text: 'Oddaj naszyjnik Marzannie, zatrzymaj go lub pokonaj zjawę, a potem wróć do Sławka.',
        objectiveHint: 'Wróć do rybaka Sławka nad Brodem na Wiśle.',
        targetZone: 'brod',
      },
    ],
    xpReward: 220,
    amberReward: 45,
  },

  kwasne_zelazo: {
    id: 'kwasne_zelazo',
    title: 'Kwaśne Żelazo',
    type: 'side',
    giver: 'Hutnik Mścisław',
    zone: 'dymarki',
    summary:
      'W piecach dymarkowych łupka pęka i kruszy się jak lód. Hutnicy winią klątwę, lecz Mścisław podejrzewa ludzką rękę lub gniew Domowika.',
    stages: [
      {
        id: 's0',
        text: 'Zbadaj piece dymarkowe na Polanie Dymarek i porozmawiaj z hutnikami oraz węglarzem.',
        objectiveHint: 'Zbadaj mielerz i beczki na Polanie Dymarek.',
        targetZone: 'dymarki',
      },
      {
        id: 's1',
        text: 'Znajdź worek z wilczą solą ukryty w beczce przy mielerzu i skonfrontuj się z podejrzanym.',
        objectiveHint: 'Znajdź worek z wilczą solą lub użyj kadzidła jałowcowego.',
        targetZone: 'dymarki',
      },
      {
        id: 's2',
        text: 'Zdaj sprawę Mścisławowi — możesz ukarać winowajcę lub przebłagać Domowika ofiarą kadzidła.',
        objectiveHint: 'Wróć do Mścisława na Polanie Dymarek.',
        targetZone: 'dymarki',
      },
    ],
    xpReward: 260,
    amberReward: 55,
    itemReward: 'topor_swaroga',
  },

  kupiec_z_poludnia: {
    id: 'kupiec_z_poludnia',
    title: 'Kupiec z Południa',
    type: 'side',
    giver: 'Lucjusz Waleriusz',
    zone: 'szlak',
    summary:
      'Rzymski kupiec z Noricum utknął na Szlaku Bursztynowym. Jego wóz blokują rozbójnicy Gniewka — jednak Lucjusz sam może skrywać nieczysty handel.',
    stages: [
      {
        id: 's0',
        text: 'Porozmawiaj z Lucjuszem Waleriuszem przy kupieckim namiocie na Szlaku Bursztynowym.',
        objectiveHint: 'Porozmawiaj z Lucjuszem na Szlaku Bursztynowym.',
        targetZone: 'szlak',
      },
      {
        id: 's1',
        text: 'Rozstrzygnij sprawę z bandą Gniewka (walką, okupem lub pertraktacjami) i sprawdź tabliczki w obozie Lucjusza.',
        objectiveHint: 'Rozstrzygnij sprawę z Gniewkiem i sprawdź kufer Lucjusza.',
        targetZone: 'szlak',
      },
      {
        id: 's2',
        text: 'Wróć do Lucjusza lub zamelduj o przemycie starszemu grodu Ziemowitowi w Wisznie.',
        objectiveHint: 'Wróć do Lucjusza (Szlak) lub zamelduj Ziemowitowi (Wiszno).',
        targetZone: 'osada',
      },
    ],
    xpReward: 250,
    amberReward: 50,
    denarReward: 35,
  },

  glos_debu: {
    id: 'glos_debu',
    title: 'Głos Prastarego Dębu',
    type: 'side',
    giver: 'Drwal Jarogniew',
    zone: 'gaj',
    summary:
      'Drwale z grodu potrzebują drewna na naprawę palisady, lecz w Świętym Gaju Peruna pojawił się rozeźlony Leszy, strzegący starych dębów.',
    stages: [
      {
        id: 's0',
        text: 'Porozmawiaj z drwalem Jarogniewem na skraju Świętego Gaju Peruna.',
        objectiveHint: 'Wejdź w głąb Świętego Gaju Peruna.',
        targetZone: 'gaj',
      },
      {
        id: 's1',
        text: 'Odszukaj polanę Leszego w głębi boru. Zdecyduj, czy zawrzeć pakt z duchem puszczy, czy ściąć go siłą.',
        objectiveHint: 'Odszukaj Leszego w zachodniej części Świętego Gaju.',
        targetZone: 'gaj',
      },
      {
        id: 's2',
        text: 'Przekaż wieści drwalowi Jarogniewowi.',
        objectiveHint: 'Wróć do drwala Jarogniewa w Świętym Gaju.',
        targetZone: 'gaj',
      },
    ],
    xpReward: 240,
    amberReward: 40,
    itemReward: 'luk_puszczy',
  },

  syn_kowala: {
    id: 'syn_kowala',
    title: 'Zaginiony Syn Kowala',
    type: 'side',
    giver: 'Kowal Bogumił',
    zone: 'osada',
    summary:
      'Młody czeladnik Tadek, syn grodowego kowala Bogumiła, nie wrócił z wyprawy po rudę darniową nad Wisłą. Mówią, że zwabiły go błędne ogniki.',
    stages: [
      {
        id: 's0',
        text: 'Wyszukaj ślady czeladnika Tadka w okolicach Brodu na Wiśle.',
        objectiveHint: 'Udaj się nad Bród na Wiśle i przepraw przez kładkę.',
        targetZone: 'brod',
      },
      {
        id: 's1',
        text: 'Odnajdź Tadka za bagnami i uwolnij go od otaczających Utopców.',
        objectiveHint: 'Odszukaj Tadka wśród trzcin na wschodnim brzegu Brodu.',
        targetZone: 'brod',
      },
      {
        id: 's2',
        text: 'Wróć do kowala Bogumiła w Grodzie Wiszno.',
        objectiveHint: 'Wróć do kowala Bogumiła w Grodzie Wiszno.',
        targetZone: 'osada',
      },
    ],
    xpReward: 200,
    amberReward: 45,
  },

  dlug_krwi: {
    id: 'dlug_krwi',
    title: 'Dług Krwi',
    type: 'side',
    giver: 'Włóczęga Welesław (Lug)',
    zone: 'brod',
    summary:
      'W trzcinach przy brodzie ukrywa się ranny zwiadowca sąsiedniego plemienia Lugiów. Wydasz go straży grodu, wyleczysz ziołami czy zawrzesz tajny rozejm?',
    stages: [
      {
        id: 's0',
        text: 'Porozmawiaj z rannym zwiadowcą w zachodniej części Brodu na Wiśle.',
        objectiveHint: 'Zdobądź Odwar z krwawnika lub udaj się do Ziemowita.',
        targetZone: 'brod',
      },
      {
        id: 's1',
        text: 'Zdecyduj o jego losie: podaj odwar z krwawnika Welesławowi lub zgłoś go starszemu Ziemowitowi w Wisznie.',
        objectiveHint: 'Wylecz Welesława (Bród) lub zamelduj Ziemowitowi (Wiszno).',
        targetZone: 'osada',
      },
    ],
    xpReward: 190,
    amberReward: 35,
    denarReward: 15,
  },

  kwiat_nocy: {
    id: 'kwiat_nocy',
    title: 'Zielarka i Kwiat Nocy',
    type: 'side',
    giver: 'Zielarka Jagna',
    zone: 'osada',
    summary:
      'Aby uwarzyć ochronny napar przed Nocą Dziadów, zielarka Jagna potrzebuje Kwiatu Nocy, który rośnie na nawiedzonym wzgórzu przy Polanie Dymarek.',
    stages: [
      {
        id: 's0',
        text: 'Zdobądź Kwiat Nocy rosnący na wzgórzu Strzygi na Polanie Dymarek.',
        objectiveHint: 'Zerwij Kwiat Nocy na północno-zachodnim wzgórzu Polany Dymarek.',
        targetZone: 'dymarki',
      },
      {
        id: 's1',
        text: 'Przynieś kwiat zielarce Jagnie w Grodzie Wiszno.',
        objectiveHint: 'Oddaj Kwiat Nocy zielarce Jagnie w Grodzie Wiszno.',
        targetZone: 'osada',
      },
    ],
    xpReward: 210,
    amberReward: 42,
    itemReward: 'odwar_zywokost',
  },

  piesn_geslarza: {
    id: 'piesn_geslarza',
    title: 'Pieśń Starego Gęślarza',
    type: 'side',
    giver: 'Milorad (Gęślarz)',
    zone: 'osada',
    summary:
      'Ślepemu pieśniarzowi Miloradowi skradziono rzeźbione lipowe gęśle. Bez nich nie może zaśpiewać pieśni wyciszającej duchy przodków.',
    stages: [
      {
        id: 's0',
        text: 'Odszukaj gęśle Milorada u rabusiów na Szlaku Bursztynowym.',
        objectiveHint: 'Odzyskaj gęśle z obozu bandy Gniewka na Szlaku Bursztynowym.',
        targetZone: 'szlak',
      },
      {
        id: 's1',
        text: 'Oddaj gęśle Miloradowi przy Zniczu w Grodzie Wiszno.',
        objectiveHint: 'Oddaj gęśle Miloradowi przy Zniczu w Grodzie Wiszno.',
        targetZone: 'osada',
      },
    ],
    xpReward: 185,
    amberReward: 35,
    itemReward: 'pierscien_welesa',
  },

  ofiara_mokoszy: {
    id: 'ofiara_mokoszy',
    title: 'Ofiara dla Mokoszy',
    type: 'side',
    giver: 'Gosposia Radomiła',
    zone: 'osada',
    summary:
      'Grodowa studnia wysycha, a dwa rody spierają się o winę. Potrzeba czystej wody ze źródła przy brodzie, by złożyć godną ofiarę Matce Ziemi.',
    stages: [
      {
        id: 's0',
        text: 'Zdobądź Dzban źródlany Mokoszy nad Brodem na Wiśle.',
        objectiveHint: 'Zabierz Dzban źródlany Mokoszy przy świętym źródle nad Brodem.',
        targetZone: 'brod',
      },
      {
        id: 's1',
        text: 'Wróć do Radomiły przy studni w Wisznie i odpraw pojednawczy obrzęd.',
        objectiveHint: 'Oddaj dzban Radomile przy studni w Grodzie Wiszno.',
        targetZone: 'osada',
      },
    ],
    xpReward: 180,
    amberReward: 40,
  },

  proba_druzyny: {
    id: 'proba_druzyny',
    title: 'Próba Drużyny',
    type: 'companion',
    giver: 'Boruta',
    zone: 'szlak',
    summary:
      'Każdy z twoich towarzyszy niesie własny ciężar. Pomóż Borucie odnaleźć puklerz brata na Szlaku Bursztynowym lub w Kurhanach.',
    stages: [
      {
        id: 's0',
        text: 'Odszukaj puklerz brata Boruty w skrzyni na Szlaku Bursztynowym lub w Kurhanach.',
        objectiveHint: 'Znajdź Puklerz brata Boruty na Szlaku Bursztynowym.',
        targetZone: 'szlak',
      },
      {
        id: 's1',
        text: 'Wróć z pamiątką do Boruty (przycisk 💬 na jego karcie) i dopełnijcie przysięgi krwi.',
        objectiveHint: 'Porozmawiaj z Borutą (💬 na karcie drużyny).',
        targetZone: 'osada',
      },
    ],
    xpReward: 260,
    amberReward: 50,
    itemReward: 'zbroja_bursztynowa',
  },

  serce_jantaru: {
    id: 'serce_jantaru',
    title: 'Skarb Słonego Morza',
    type: 'side',
    giver: 'Sambor (Bursztynnik)',
    zone: 'ujscie',
    summary:
      'U wybrzeży Bałtyku rozbiła się rzymska galera przewożąca bezcenny Jantar Królewski. Odszukaj wrak na Brzegu Jantaru i zmierz się z Morskim Carem lub przekup go ofiarą.',
    stages: [
      {
        id: 's0',
        text: 'Ruszaj z Ujścia Wisły na wschodni Brzeg Jantaru.',
        objectiveHint: 'Udaj się na Brzeg Jantaru (na wschód od Ujścia Wisły).',
        targetZone: 'baltyk',
      },
      {
        id: 's1',
        text: 'Odszukaj wrak galery i zdobądź Jantar Królewski od Morskiego Cara lub z kufra kapitana.',
        objectiveHint: 'Zdobądź Jantar Królewski przy wraku galery na Brzegu Jantaru.',
        targetZone: 'baltyk',
      },
      {
        id: 's2',
        text: 'Wróć do Sambora w Ujściu Wisły po nagrodę i chwałę.',
        objectiveHint: 'Oddaj Jantar Królewski Samborowi w Ujściu Wisły.',
        targetZone: 'ujscie',
      },
    ],
    xpReward: 320,
    amberReward: 70,
    denarReward: 30,
    itemReward: 'trojzab_baltyku',
  },

  tajemnica_znicza: {
    id: 'tajemnica_znicza',
    title: 'Tajemnica Świętego Płomienia',
    type: 'companion',
    giver: 'Dobrosława',
    zone: 'osada',
    summary:
      'Dobrosława chce zgłębić starą przysięgę łączącą Znicz ze Świętym Gajem i źródłem Mokoszy. Gdy zawrzesz pokój z Leszym lub oczyścisz studnię, porozmawiaj z nią, by przebudziła mistrzowski obrzęd.',
    stages: [
      {
        id: 's0',
        text: 'Oczyść studnię Mokoszy w Wisznie lub zawrzyj pokój z Leszym w Świętym Gaju.',
        objectiveHint: 'Zawrzyj pokój z Leszym (Gaj) lub oczyść studnię Mokoszy (Wiszno).',
        targetZone: 'gaj',
      },
      {
        id: 's1',
        text: 'Porozmawiaj z Dobrosławą (przycisk 💬 na jej karcie), aby przebudzić „Blask Świętego Znicza”.',
        objectiveHint: 'Porozmawiaj z Dobrosławą (💬 na karcie drużyny).',
        targetZone: 'osada',
      },
    ],
    xpReward: 240,
    amberReward: 40,
  },

  dlug_radosza: {
    id: 'dlug_radosza',
    title: 'Dawny Dług Radosza',
    type: 'companion',
    giver: 'Radosz',
    zone: 'szlak',
    summary:
      'Radosz obiecał oczyścić swoje imię z oskarżeń przemytników ze Szlaku Bursztynowego. Załatw sprawę Lucjusza lub odzyskaj Jantar Królewski znad Bałtyku, aby odblokował swoją mistrzowską technikę.',
    stages: [
      {
        id: 's0',
        text: 'Rozstrzygnij sprawę przemytu Lucjusza na Szlaku lub oddaj Jantar Królewski nad Bałtykiem.',
        objectiveHint: 'Zamelduj o Lucjuszu (Szlak/Wiszno) lub oddaj Jantar Samborowi.',
        targetZone: 'szlak',
      },
      {
        id: 's1',
        text: 'Porozmawiaj z Radoszem (przycisk 💬 na jego karcie), aby odblokować „Grad Cisowych Strzał”.',
        objectiveHint: 'Porozmawiaj z Radoszem (💬 na karcie drużyny).',
        targetZone: 'osada',
      },
    ],
    xpReward: 240,
    amberReward: 40,
  },

  // ==========================================================
  // 4 NOWE ZADANIA (wnętrza, podziemia i Bałtyk)
  // ==========================================================
  skarbiec_wenedow: {
    id: 'skarbiec_wenedow',
    title: 'Skarbiec Księcia Wenedów',
    type: 'side',
    giver: 'Szymon (Gawędziarz)',
    zone: 'karczma',
    summary:
      'Gawędziarz Szymon w Chacie „Pod Dębem” zna legendę o podziemnym skarbcu pod Wielkim Kurhanem. Trzy kamienie runiczne (Słońce → Grom → Nawia) strzegą tam Miecza Księcia Wenedów.',
    stages: [
      {
        id: 's0',
        text: 'Szymon w Chacie Biesiadnej „Pod Dębem” zdradził klucz do Podziemi Wielkiego Kurhanu: Słońce → Grom → Nawia. Odszukaj wejście przy Kurhanach Przodków.',
        objectiveHint: 'Wejdź do Podziemi Wielkiego Kurhanu i rozwiąż zagadkę 3 run.',
        targetZone: 'podziemia',
      },
      {
        id: 's1',
        text: 'Pieczęć trzech run ustąpiła! Otwórz królewską skrzynię w skarbcu i wydobądź Miecz Księcia Wenedów.',
        objectiveHint: 'Otwórz królewską skrzynię w Podziemiach Kurhanu.',
        targetZone: 'podziemia',
      },
      {
        id: 's2',
        text: 'Znalazłeś legendarny Miecz Księcia Wenedów! Wróć do Szymona w Chacie „Pod Dębem”, aby zamknąć pieśń o dawnym księciu.',
        objectiveHint: 'Wróć do Szymona w Chacie „Pod Dębem” (Gród Wiszno).',
        targetZone: 'karczma',
      },
    ],
    xpReward: 290,
    amberReward: 55,
    denarReward: 20,
  },

  cien_pieczary: {
    id: 'cien_pieczary',
    title: 'Cień nad Pieczarą',
    type: 'side',
    giver: 'Hutnik Mścisław',
    zone: 'dymarki',
    summary:
      'Pod wzgórzem na Polanie Dymarek otworzyła się mroczna Pieczara Strzygi. Mścisław obawia się, że Matka Strzyg zdziesiątkuje hutników i węglarzy.',
    stages: [
      {
        id: 's0',
        text: 'Pod wzgórzem na Polanie Dymarek otworzyła się mroczna Pieczara Strzygi. Mścisław prosi o zgładzenie Matki Strzyg, zanim zdziesiątkuje hutników.',
        objectiveHint: 'Wejdź do Pieczary Strzygi w północno-zachodniej części Polany Dymarek.',
        targetZone: 'leze',
      },
      {
        id: 's1',
        text: 'W głębi wilgotnej pieczary czyhają sidła i Matka Strzyg. Zachowaj ostrożność i pokonaj potwora.',
        objectiveHint: 'Pokonaj Matkę Strzyg w Pieczarze Strzygi.',
        targetZone: 'leze',
      },
      {
        id: 's2',
        text: 'Matka Strzyg padła! Wróć do mistrza Mścisława na Polanie Dymarek z wieścią o oczyszczeniu pieczary.',
        objectiveHint: 'Wróć do Mścisława na Polanie Dymarek.',
        targetZone: 'dymarki',
      },
    ],
    xpReward: 280,
    amberReward: 65,
    denarReward: 20,
    itemReward: 'wlocznia_dymarkowa',
  },

  miod_dziadow: {
    id: 'miod_dziadow',
    title: 'Miód na Noc Dziadów',
    type: 'side',
    giver: 'Bolesława (Gospodyni)',
    zone: 'karczma',
    summary:
      'Bolesława w Chacie Biesiadnej „Pod Dębem” szykuje biesiadę ku czci przodków, lecz zabrakło jej bylicy i rzymskiego wina na pierwszy toast.',
    stages: [
      {
        id: 's0',
        text: 'Bolesława w Chacie „Pod Dębem” szykuje ucztę ku czci przodków, lecz zabrakło jej ziół i szlachetnego trunku. Przynieś 2 wiązki bylicy lub amforkę rzymskiego wina.',
        objectiveHint: 'Zdobądź 2× Wiązka bylicy (Gaj/Jagna) lub Amforkę rzymskiego wina.',
        targetZone: 'gaj',
      },
      {
        id: 's1',
        text: 'Masz już składniki na obrzędowy napitek. Wróć do Bolesławy w Chacie „Pod Dębem” i zdecyduj, komu poświęcić pierwszy toast.',
        objectiveHint: 'Wróć do Bolesławy w Chacie „Pod Dębem”.',
        targetZone: 'karczma',
      },
    ],
    xpReward: 195,
    amberReward: 38,
    itemReward: 'miod_sycony',
  },

  przymierze_estow: {
    id: 'przymierze_estow',
    title: 'Przymierze Żeglarzy Estów',
    type: 'side',
    giver: 'Algird (Żeglarz Estów)',
    zone: 'ujscie',
    summary:
      'Żeglarz Algird ze wschodnich zatok pragnie odnowić morskie przymierze handlowe między Estami a dorzeczem Wisły, jeśli tylko zbadacie losy szlaku na Brzegu Jantaru.',
    stages: [
      {
        id: 's0',
        text: 'Żeglarz Algird ze wschodniego wybrzeża chce odnowić morskie przymierze handlowe. Zbadaj Kamień Przypływów na Brzegu Jantaru lub wydobądź srebrną fibulę kupiecką z wraku galery.',
        objectiveHint: 'Zbadaj Kamień Przypływów lub wrak na Brzegu Jantaru.',
        targetZone: 'baltyk',
      },
      {
        id: 's1',
        text: 'Znasz już losy starego szlaku na Brzegu Jantaru. Wróć do Algirda w Ujściu Wisły i pomóż zawrzeć nowe przymierze żeglarzy.',
        objectiveHint: 'Wróć do Algirda w Ujściu Wisły.',
        targetZone: 'ujscie',
      },
    ],
    xpReward: 270,
    amberReward: 55,
    denarReward: 25,
    itemReward: 'amulet_burzy',
  },

  q_krzywa_waga: {
    id: 'q_krzywa_waga',
    title: 'Krzywa waga',
    type: 'side',
    giver: 'Mściwój (Płatnerz)',
    zone: 'osada',
    summary:
      'Płatnerz Mściwój kupił wór suchego dębowego węgla, a dostał mokrą olchę ze żwirem. Ślad prowadzi jednocześnie do chłopaka na posyłki i przewierconego odważnika na kramie.',
    stages: [
      {
        id: 's0',
        text: 'Sprawdź kupca Bogumiła ze Szlaku na targu oraz wypytaj małego Witka przy przystani o podmieniony węgiel.',
        objectiveHint: 'Porozmawiaj z Bogumiłem ze Szlaku i Witkiem w Grodzie Wiszno.',
        targetZone: 'osada',
      },
      {
        id: 's1',
        text: 'Znalazłeś przewiercony odważnik lub poznałeś prawdę o długu Witka. Rozstrzygnij sprawę u kupca lub u Mściwoja.',
        objectiveHint: 'Zdecyduj: ujawnij wagę, wymuś ugodę albo spłać dług Witka u Radomira.',
        targetZone: 'osada',
      },
      {
        id: 's2',
        text: 'Przekaż wynik sprawy płatnerzowi Mściwojowi przy kuźni.',
        objectiveHint: 'Wróć do Mściwoja w Grodzie Wiszno.',
        targetZone: 'osada',
      },
    ],
    xpReward: 185,
    amberReward: 32,
    itemReward: 'klucz_skladzik_woda',
  },

  q_myto_w_blocie: {
    id: 'q_myto_w_blocie',
    title: 'Myto w błocie',
    type: 'side',
    giver: 'Strażnik Radomir',
    zone: 'osada',
    summary:
      'Strażnik przy południowej bramie od trzech dni czeka na żołd w soli. Zarekwirował „na boku” skrzynkę ze znakiem żercy — w środku zamiast kadzidła pobrzękuje rzymskie srebro.',
    stages: [
      {
        id: 's0',
        text: 'Sprawdź zapieczętowaną skrzynkę od Radomira i zdecyduj, czy rozmawiać z młodym żercą Dobromirem przy świętym kręgu.',
        objectiveHint: 'Zbadaj sprawę skrzynki i długu Witka przy bramie południowej.',
        targetZone: 'osada',
      },
      {
        id: 's1',
        text: 'Wróć do strażnika Radomira (lub pokaż rachunek Dobromirowi), aby zamknąć sprawę skrzynki i długu chłopaka.',
        objectiveHint: 'Oddaj skrzynkę, ujawnij ją Dobromirowi lub zatrzymaj srebro.',
        targetZone: 'osada',
      },
    ],
    xpReward: 195,
    amberReward: 30,
    denarReward: 18,
    itemReward: 'plaszcz_straznika_grobli',
  },

  q_sol_bez_smaku: {
    id: 'q_sol_bez_smaku',
    title: 'Sól bez smaku',
    type: 'side',
    giver: 'Bolesława (Gospodyni)',
    zone: 'karczma',
    summary:
      'Dwa garnce soli w chacie „Pod Dębem” okazały się w połowie mieloną kredą. Trop prowadzi do młodego żercy Dobromira, który potrzebuje czystej soli na maści dla chorych dzieci.',
    stages: [
      {
        id: 's0',
        text: 'Porozmawiaj z młodym żercą Dobromirem przy posągu Peruna w Grodzie Wiszno i dowiedz się, po co mu czysta sól.',
        objectiveHint: 'Znajdź Dobromira przy świętym kręgu w Grodzie Wiszno.',
        targetZone: 'osada',
      },
      {
        id: 's1',
        text: 'Wróć do Bolesławy w chacie „Pod Dębem” z kompromisem, odebraną solą albo dzbankiem od Radomira.',
        objectiveHint: 'Rozstrzygnij sprawę soli u Bolesławy w chacie „Pod Dębem”.',
        targetZone: 'karczma',
      },
    ],
    xpReward: 205,
    amberReward: 36,
    itemReward: 'ziolowa_solanka',
  },

  q_piwnica_miodu: {
    id: 'q_piwnica_miodu',
    title: 'Szczury i złodziej w piwnicy',
    type: 'side',
    giver: 'Bolesława (Gospodyni)',
    zone: 'karczma',
    summary:
      'Z piwnicy pod chatą „Pod Dębem” dochodzi nocą stukot i brzęk obręczy. Ktoś podbiera stary miód — a może do lochu wlazło coś gorszego niż wilk.',
    stages: [
      {
        id: 's0',
        text: 'Zejdź klapą w kącie chaty „Pod Dębem” do piwnicy, rozpraw się z intruzami i odzyskaj beczułkę przedniego miodu.',
        objectiveHint: 'Zejdź do piwnicy pod karczmą i odzyskaj beczułkę miodu.',
        targetZone: 'piwnica_karczmy',
      },
      {
        id: 's1',
        text: 'Masz beczułkę przedniego miodu. Wróć na górę do Bolesławy.',
        objectiveHint: 'Oddaj beczułkę Bolesławie w chacie „Pod Dębem”.',
        targetZone: 'karczma',
      },
    ],
    xpReward: 215,
    amberReward: 42,
    itemReward: 'miod_sycony',
  },

  q_ksiega_dlugow: {
    id: 'q_ksiega_dlugow',
    title: 'Rachunki spichlerza',
    type: 'side',
    giver: 'Skarbnik Bożydar',
    zone: 'chata_ziemowita',
    summary:
      'Z izby Starszego Ziemowita zniknęła woskowa tabliczka danin. Ślad prowadzi przez kuźnię Bogumiła prosto do zasypanej piwnicy pod paleniskiem.',
    stages: [
      {
        id: 's0',
        text: 'Wejdź do kuźni Bogumiła w Grodzie Wiszno, zejdź klapą do piwnicy pod kuźnią i odzyskaj tabliczkę danin.',
        objectiveHint: 'Zejdź do piwnicy pod kuźnią i odzyskaj tabliczkę danin.',
        targetZone: 'piwnica_kuzni',
      },
      {
        id: 's1',
        text: 'Odzyskałeś tabliczkę danin spichlerza. Oddaj ją skarbnikowi Bożydarowi w chacie Ziemowita.',
        objectiveHint: 'Wróć do Bożydara w chacie Starszego Ziemowita.',
        targetZone: 'chata_ziemowita',
      },
    ],
    xpReward: 260,
    amberReward: 50,
    denarReward: 20,
    itemReward: 'mlot_kuzni_wiszna',
  },

  q_sklad_przemytnikow: {
    id: 'q_sklad_przemytnikow',
    title: 'Składzik pod Złamanym Kołem',
    type: 'side',
    giver: 'Wilkomir (Najemnik)',
    zone: 'karczma_szlak',
    summary:
      'Pod gospodą na Szlaku Bursztynowym ukryto rzymskie wino i ciężki klucz do karawanowych skrzyń. Najemnik Wilkomir płaci za wyczyszczenie piwnicy i dostarczenie dowodu.',
    stages: [
      {
        id: 's0',
        text: 'Zejdź klapą w gospodzie „Pod Złamanym Kołem” do piwnicy przemytników, pokonaj straż i zabierz klucz przemytników.',
        objectiveHint: 'Zejdź do piwnicy przemytników pod gospodą na Szlaku.',
        targetZone: 'piwnica_szlaku',
      },
      {
        id: 's1',
        text: 'Masz klucz przemytników ze Szlaku. Wróć na górę do Wilkomira.',
        objectiveHint: 'Oddaj klucz Wilkomirowi w gospodzie „Pod Złamanym Kołem”.',
        targetZone: 'karczma_szlak',
      },
    ],
    xpReward: 245,
    amberReward: 44,
    denarReward: 24,
  },
};
