import type { AmbientBark, AmbientConversation, CompanionBanter } from '../types/game';

// ==========================================================
// Wieloturowe rozmowy przechodniów (odgrywane nad głowami NPC)
// ==========================================================
export const AMBIENT_CONVERSATIONS: AmbientConversation[] = [
  {
    id: 'osada_znicz_1',
    zones: ['osada'],
    lines: [
      { speakerRole: 'przechodzien_gniewka', text: 'Widziałaś rano Znicz? Płomień blady jak śmietana po kocie.', delay: 0 },
      { speakerRole: 'przechodzien_zoja', text: 'Babka prawiła, że to zły znak na zimę — jak przed rokiem, gdy nam rzepa wymarzła.', delay: 3.4 },
      { speakerRole: 'przechodzien_gniewka', text: 'Cicho bądź, bo dzieci usłyszą i do świtu spać nie dadzą.', delay: 3.2 },
    ],
  },
  {
    id: 'osada_szlak_1',
    zones: ['osada'],
    lines: [
      { speakerRole: 'straznik_lech', text: 'Znowu żaden wóz z południa przed zmierzchem nie dojechał.', delay: 0 },
      { speakerRole: 'przechodzien_bolek', text: 'Banda Gniewka siedzi pod kapliczką Welesa. Nawet psy tamtędy nie chcą biegać.', delay: 3.6 },
      { speakerRole: 'straznik_lech', text: 'Ziemowit winien pięciu z włóczniami posłać, to by w mig zmykali jak zające.', delay: 3.5 },
    ],
  },
  {
    id: 'osada_amber_trade',
    zones: ['osada'],
    lines: [
      { speakerRole: 'przechodzien_przemko', text: 'Ładne paciorki, z samego ujścia Wisły! Za dwa denary oddam!', delay: 0 },
      { speakerRole: 'przechodzien_gniewka', text: 'Za dwa denary? Toż pół krowy i jeszcze prosiaka za tyle kupię!', delay: 3.4 },
      { speakerRole: 'przechodzien_przemko', text: 'A gdzież ty prosiaka na szyi nosić będziesz, mądra głowo?', delay: 3.2 },
    ],
  },
  {
    id: 'osada_well_quarrel',
    zones: ['osada'],
    forbidFlag: 'well_blessed',
    lines: [
      { speakerRole: 'radomila', text: 'Znowu wiadro do połowy w mule! Niedługo koniom damy rosę z trawy zlizywać.', delay: 0 },
      { speakerRole: 'przechodzien_zoja', text: 'Trza białego płótna Mokoszy zanieść, a nie na sąsiada gęby drzeć.', delay: 3.5 },
    ],
  },
  {
    id: 'osada_well_happy',
    zones: ['osada'],
    requireFlag: 'well_blessed',
    lines: [
      { speakerRole: 'radomila', text: 'Słyszysz, jaka czysta woda znów bije w studni?', delay: 0 },
      { speakerRole: 'przechodzien_zoja', text: 'Wędrowiec ocalił nas przed suszą — oby mu nigdy miodu w dzbanie nie zbrakło!', delay: 3.5 },
    ],
  },
  {
    id: 'osada_gesle_rumor',
    zones: ['osada'],
    forbidFlag: 'gesle_returned',
    lines: [
      { speakerRole: 'przechodzien_bolek', text: 'Smętnie wieczorami bez gęśli Milorada...', delay: 0 },
      { speakerRole: 'straznik_lech', text: 'Prawda. W takiej ciszy nawet krowa smutniej muczy.', delay: 3.5 },
    ],
  },
  {
    id: 'osada_gesle_back',
    zones: ['osada'],
    requireFlag: 'gesle_returned',
    lines: [
      { speakerRole: 'przechodzien_zoja', text: 'Słuchajcie! Gęśle Milorada znowu niosą się nad palisadą!', delay: 0 },
      { speakerRole: 'przechodzien_gniewka', text: 'Od razu lżej na duszy — i nawet chleb lepiej wyrasta.', delay: 3.4 },
    ],
  },
  {
    id: 'osada_night_watch',
    zones: ['osada'],
    timeOfDay: ['dusk', 'night'],
    lines: [
      { speakerRole: 'straznik_witek', text: 'Żywicy do pochodni trza dolać. Mgła idzie od północy jak mokre koce.', delay: 0 },
      { speakerRole: 'przechodzien_bolek', text: 'Widziałem tam sine ogniki. Nie świetliki to były — mój pies aż ogon podkulił.', delay: 3.5 },
    ],
  },
  {
    id: 'osada_smithy_talk',
    zones: ['osada'],
    lines: [
      { speakerRole: 'bogumil', text: 'Znowu grot pękł! Bez czystego żelaza od Mścisława mogę sobie drewniane widły strugać.', delay: 0 },
      { speakerRole: 'przechodzien_przemko', text: 'Prawią, że na Polanie Dymarek ktoś im popiół zatruł.', delay: 3.5 },
    ],
  },
  {
    id: 'osada_victory_cheer',
    zones: ['osada'],
    requireFlag: 'zlowieslaw_peace',
    lines: [
      { speakerRole: 'straznik_lech', text: 'Chwała śmiałkom! Znicz bucha tak wysoko, że aż zza Wisły oczy mrużą!', delay: 0 },
      { speakerRole: 'przechodzien_zoja', text: 'Wytaczajcie beczki z miodem! Dziś śpimy dopiero na trzecią noc!', delay: 3.4 },
    ],
  },
  {
    id: 'gaj_woodcutters',
    zones: ['gaj'],
    lines: [
      { speakerRole: 'jarogniew', text: 'Nie rąb tego dębu z dziuplą, głupi! Tam stary duch siedzi!', delay: 0 },
      { speakerRole: 'drwal_maciej', text: 'Ale palisada przy bramie próchnieje, Jarogniewie. Z czego ją łatać?', delay: 3.5 },
      { speakerRole: 'jarogniew', text: 'Poczekajmy na zwiadowcę z Wiszna. Siekierą z Leszym nie wygadasz.', delay: 3.3 },
    ],
  },
  {
    id: 'brod_fishers',
    zones: ['brod'],
    lines: [
      { speakerRole: 'slawek', text: 'Ciągnij sieć bliżej kładki, nie w głębinę!', delay: 0 },
      { speakerRole: 'rybak_tomko', text: 'Znowu coś od spodu szarpnęło. Jakem Tomko, sum takich zębów nie ma!', delay: 3.5 },
      { speakerRole: 'slawek', text: 'Nie patrz po zmierzchu w wierzby, bo wrócisz bez portek i bez sieci.', delay: 3.4 },
    ],
  },
  {
    id: 'szlak_trade',
    zones: ['szlak'],
    lines: [
      { speakerRole: 'lucjusz', text: 'Na Jowisza, jakież błoto na tym waszym trakcie!', delay: 0 },
      { speakerRole: 'kupiec_drogowy', text: 'To nie kamienna droga do Rzymu, panie! Tu jak nie grzęzawisko, to zbój za leszczyną!', delay: 3.6 },
    ],
  },
  {
    id: 'dymarki_work',
    zones: ['dymarki'],
    lines: [
      { speakerRole: 'mscislaw', text: 'Dorzuć węgla do środkowej dymarki, Stachu!', delay: 0 },
      { speakerRole: 'hutnik_stach', text: 'Sypię, mistrzu, ale ogień zielony bucha jak u wiedźmy w kotle!', delay: 3.4 },
      { speakerRole: 'weglarz_kuba', text: 'To… to pewnie mokre drewno z lasu! Nie patrzcież tak na mnie!', delay: 3.4 },
    ],
  },
  {
    id: 'osada_morning_bread',
    zones: ['osada'],
    timeOfDay: ['morning'],
    lines: [
      { speakerRole: 'przechodzien_gniewka', text: 'Pachnie świeżym żytem z żaren! Zostaw mi jeden podpłomyk, nim chłop mój wszystko zeżre.', delay: 0 },
      { speakerRole: 'przechodzien_zoja', text: 'Mam już sól i mak. Oby nam Swarożyc jasny dzień darzył!', delay: 3.3 },
    ],
  },
  {
    id: 'osada_roman_gossip',
    zones: ['osada'],
    lines: [
      { speakerRole: 'przechodzien_bolek', text: 'Rzymianie piją wino kwaśne jak zeszłoroczny żur i chodzą bez kożucha!', delay: 0 },
      { speakerRole: 'przechodzien_przemko', text: 'Ano, głupcy — ale ich srebrne denary wszędzie równo brzęczą!', delay: 3.4 },
    ],
  },
  {
    id: 'karczma_mead_1',
    zones: ['karczma'],
    lines: [
      { speakerRole: 'boleslawa', text: 'Nalać jeszcze po kubku lipowego, mili goście?', delay: 0 },
      { speakerRole: 'biesiadnik_marek', text: 'Lej, Bolesławo! Niech zima za progiem w zęby dzwoni, nie my!', delay: 3.3 },
    ],
  },
  {
    id: 'karczma_kurhan_1',
    zones: ['karczma'],
    lines: [
      { speakerRole: 'szymon_gawedziarz', text: 'Pod Wielkim Kurhanem leży miecz, co rdzy nie zna od pięciu pokoleń...', delay: 0 },
      { speakerRole: 'biesiadnik_marek', text: 'Lepiej nie budzić tych, co pod ziemią chrapią — jeszcze rachunek za sen wystawią.', delay: 3.6 },
    ],
  },
  {
    id: 'ujscie_amber_1',
    zones: ['ujscie'],
    lines: [
      { speakerRole: 'sambor', text: 'Po nocnym wietrze z północy cały piach złoci się od jantaru!', delay: 0 },
      { speakerRole: 'polawiaczka_mila', text: 'Nie śpiesz się tak do wraku, Samborze. Morski Car nie lubi łakomych rąk.', delay: 3.6 },
    ],
  },
  {
    id: 'ujscie_trade_2',
    zones: ['ujscie'],
    lines: [
      { speakerRole: 'algird', text: 'Rzymskie galery rzadko tu dobijają, ale wino mają jak ciekły ogień!', delay: 0 },
      { speakerRole: 'sambor', text: 'Za dobry jantar to i własne sandały z Rzymu oddaliby bez mrugnięcia.', delay: 3.4 },
    ],
  },
  {
    id: 'karczma_feast_after',
    zones: ['karczma'],
    requireFlag: 'boleslawa_feast_done',
    lines: [
      { speakerRole: 'boleslawa', text: 'Od tamtej biesiady miód sam gęstnieje w beczkach! Całe Wiszno o toaście gada.', delay: 0 },
      { speakerRole: 'biesiadnik_marek', text: 'Zdrowie tego śmiałka! Za taką gościnę nawet dach mniej cieknie!', delay: 3.4 },
    ],
  },
  {
    id: 'karczma_prince_sword',
    zones: ['karczma'],
    requireFlag: 'skarbiec_wenedow_done',
    lines: [
      { speakerRole: 'szymon_gawedziarz', text: 'Pięć pokoleń czekało, aż ktoś zejdzie pod Wielki Kurhan i wróci z żywą pieśnią.', delay: 0 },
      { speakerRole: 'boleslawa', text: 'Lejcie mu najlepszego miodu, Szymonie! Zasłużył na każdą zwrotkę i jeszcze na podpłomyk.', delay: 3.5 },
    ],
  },
  {
    id: 'dymarki_leze_before',
    zones: ['dymarki'],
    forbidFlag: 'leze_strzyga_dead',
    lines: [
      { speakerRole: 'hutnik_stach', text: 'Mistrzu, znów spod północnego wzgórza coś wyje po zmierzchu!', delay: 0 },
      { speakerRole: 'mscislaw', text: 'Miejcie żelazo w garści i nie łaźcie pod Pieczarę Strzygi bez ognia.', delay: 3.5 },
    ],
  },
  {
    id: 'dymarki_leze_after',
    zones: ['dymarki'],
    requireFlag: 'leze_strzyga_dead',
    lines: [
      { speakerRole: 'mscislaw', text: 'Słyszysz tę ciszę nad wzgórzem, Stachu? Nawet dym idzie prosto w niebo!', delay: 0 },
      { speakerRole: 'hutnik_stach', text: 'Matka Strzyg padła! Teraz dwa razy więcej rudy nakopiemy przed pierwszym śniegiem!', delay: 3.4 },
    ],
  },
  {
    id: 'ujscie_pact_after',
    zones: ['ujscie'],
    requireFlag: 'estowie_pact_done',
    lines: [
      { speakerRole: 'algird', text: 'Nasze łodzie z Estlandii już smolą dno! Przymierze przyniesie spokój obu brzegom.', delay: 0 },
      { speakerRole: 'sambor', text: 'Niech bursztyn płynie na południe, a żelazo wraca na północ!', delay: 3.4 },
    ],
  },
  {
    id: 'ujscie_sea_storm',
    zones: ['ujscie'],
    forbidFlag: 'jantar_returned',
    lines: [
      { speakerRole: 'polawiaczka_mila', text: 'Fale od wschodu wyrzucają połamane rzymskie wiosła, Algirdzie.', delay: 0 },
      { speakerRole: 'algird', text: 'Wrak na Brzegu Jantaru kusi śmiałków, lecz Morski Car zazdrośnie swego pilnuje.', delay: 3.5 },
    ],
  },
  {
    id: 'osada_feast_gossip',
    zones: ['osada'],
    requireFlag: 'boleslawa_feast_done',
    lines: [
      { speakerRole: 'przechodzien_gniewka', text: 'Bolesława „Pod Dębem” dała wędrowcom nocleg za darmo! Świat się chyba przewraca!', delay: 0 },
      { speakerRole: 'przechodzien_bolek', text: 'Kto się winem na Dziady dzieli, ma ławę przy każdym palenisku.', delay: 3.4 },
    ],
  },
  {
    id: 'gaj_peace_after',
    zones: ['gaj'],
    requireFlag: 'leszy_peace',
    lines: [
      { speakerRole: 'jarogniew', text: 'Zbierajcie ino suche wiatrołomy — Leszy dotrzymał słowa, to i my nie złamiem.', delay: 0 },
      { speakerRole: 'drwal_maciej', text: 'Aż milej siekierą machać, kiedy wilk za karkiem nie chucha!', delay: 3.4 },
    ],
  },
];

// ==========================================================
// Kwestie pojedyncze przechodniów (Barks)
// ==========================================================
export const AMBIENT_BARKS: AmbientBark[] = [
  { id: 'b_g1', group: 'guard', text: 'Cisza na trakcie… aż za cicho, jakby burza szła.' },
  { id: 'b_g2', group: 'guard', text: 'Nie śpijcie przy bramie, noce już zęby pokazują.' },
  { id: 'b_g3', group: 'guard', text: 'Oby Znicz nie zgasł przed jesienną słotą.', forbidFlag: 'zlowieslaw_peace' },
  { id: 'b_g4', group: 'guard', text: 'Spokój wrócił do grodu — można wreszcie chrapać na warcie!', requireFlag: 'zlowieslaw_peace' },
  { id: 'b_v1', group: 'villager', text: 'Trza jeszcze ziarno na żarnach zemleć, bo chłop głodny chodzi.' },
  { id: 'b_v2', group: 'villager', text: 'Niech Mokosz da deszczu w porę i spokoju po wieczór.' },
  { id: 'b_v3', group: 'villager', text: 'Po zmierzchu nie wyłaźcie za palisadę — nie ma po co.', timeOfDay: ['dusk', 'night'] },
  { id: 'b_v4', group: 'villager', text: 'Patrzcie, to ci dzielni, co z drogi wrócili!', requireFlag: 'idol_returned' },
  { id: 'b_m1', group: 'merchant', text: 'Bursztyn, miód i dobre płótno — targ uczciwy!' },
  { id: 'b_m2', group: 'merchant', text: 'Kto srebrnego denara ma, temu i gospodyni szerzej się uśmiecha.' },
  { id: 'b_m3', group: 'roman', text: 'Bona fortuna, przyjacielu!' },
  { id: 'b_t1', group: 'traveler', text: 'Znowu obręcz przy wozie trzasła… psia mać.' },
  { id: 'b_t2', group: 'traveler', text: 'Miej oko na wilki w Świętym Gaju — głodne jak diabeł.' },
  { id: 'b_w1', group: 'woodcutter', text: 'Niech cię dęby bezpiecznie niosą.' },
  { id: 'b_f1', group: 'fisher', text: 'Wisła dziś niespokojna jak stara teściowa…' },
  { id: 'b_s1', group: 'smelter', text: 'Żar, dym i pot — tak się żelazo rodzi!' },
  { id: 'b_pr1', group: 'wszebor', text: 'Strzeżcie ognia przodków.' },
  { id: 'b_ld1', group: 'ziemowit', text: 'Los grodu w twardych rękach.' },
  { id: 'b_sm1', group: 'bogumil', text: 'Kowadło nie kłamie — słabe żelazo zawsze pęknie.' },
  { id: 'b_hl1', group: 'jagna', text: 'Krwawnik i bylica czekają na obolałych.' },
  { id: 'b_bd1', group: 'milorad', text: 'Niech pieśń przodków trwa dłużej niż nasze kości...' },
  { id: 'b_feast1', group: 'merchant', text: 'Chata „Pod Dębem” pachnie miodem na pół grodu!', requireFlag: 'boleslawa_feast_done' },
  { id: 'b_feast2', group: 'villager', text: 'Taki toast na Noc Dziadów to i złą zimę przestraszy.', requireFlag: 'boleslawa_feast_done' },
  { id: 'b_leze1', group: 'smelter', text: 'Pieczara Strzygi cicha jak grób — nareszcie!', requireFlag: 'leze_strzyga_dead' },
  { id: 'b_vault1', group: 'traveler', text: 'Słyszeliście? Ktoś otworzył skarbiec pod Wielkim Kurhanem!', requireFlag: 'skarbiec_wenedow_done' },
  { id: 'b_pact1', group: 'fisher', text: 'Łodzie Estów znów witają nas w Ujściu Wisły!', requireFlag: 'estowie_pact_done' },
  { id: 'b_jantar1', group: 'merchant', text: 'Jantar Królewski świeci nad Słonym Morzem!', requireFlag: 'jantar_returned' },
  { id: 'b_bar1', group: 'guard', text: 'Brama Kurhanów otwarta — niech Perun prowadzi!', requireFlag: 'barrows_unlocked', forbidFlag: 'zlowieslaw_peace' },
  { id: 'b_bar2', group: 'villager', text: 'Kowale w Dymarkach wykuli święte żelazo dla naszych obrońców.', requireFlag: 'barrows_unlocked' },
];

// ==========================================================
// Pogawędki towarzyszy w drużynie (Banter)
// ==========================================================
export const COMPANION_BANTER: CompanionBanter[] = [
  {
    id: 'banter_boruta_dobro_1',
    companions: ['boruta', 'dobroslawa'],
    lines: [
      { speakerId: 'boruta', text: 'Zawsze wierzysz, że słowo wystarczy, Dobrosławo. Czasem najlepiej gada topór.', delay: 0 },
      { speakerId: 'dobroslawa', text: 'A czasem topór budzi tylko więcej cieni, Boruto. Dobrze wiedzieć, kiedy go schować za pas.', delay: 3.8 },
    ],
  },
  {
    id: 'banter_radosz_boruta_1',
    companions: ['radosz', 'boruta'],
    lines: [
      { speakerId: 'radosz', text: 'Tupiesz jak tur w kapuście — nawet głuchy dzik cię z pół boru usłyszy!', delay: 0 },
      { speakerId: 'boruta', text: 'Niech słyszy! Nie będę się skradał przed własnym obiadem.', delay: 3.5 },
    ],
  },
  {
    id: 'banter_radosz_dobro_1',
    companions: ['radosz', 'dobroslawa'],
    lines: [
      { speakerId: 'radosz', text: 'Jak już zamkniemy te całe Wrota Nawii, siądziesz ze mną przy rzymskim winie?', delay: 0 },
      { speakerId: 'dobroslawa', text: 'Jeśli po drodze nie upuścisz strzały na moją stopę, Radoszu — naleję ci miodu.', delay: 3.6 },
    ],
  },
  {
    id: 'banter_gaj_dobro',
    zones: ['gaj'],
    companions: ['dobroslawa'],
    lines: [
      { speakerId: 'dobroslawa', text: 'Czujesz zapach dębowego mchu? Stara ziemia pamięta każde wypowiedziane tu słowo.', delay: 0 },
    ],
  },
  {
    id: 'banter_kurhany_boruta',
    zones: ['kurhany'],
    companions: ['boruta'],
    lines: [
      { speakerId: 'boruta', text: 'Ręce mi drżą nie ze strachu, jeno ze złości. Oczy dokoła głowy przy każdym kopcu.', delay: 0 },
    ],
  },
  {
    id: 'banter_dymarki_radosz',
    zones: ['dymarki'],
    companions: ['radosz'],
    lines: [
      { speakerId: 'radosz', text: 'Ciepło tu jak w piecu u gospodyni — ino tym czarnym dymem oddychać nie idzie.', delay: 0 },
    ],
  },
  {
    id: 'banter_brod_dobro',
    zones: ['brod'],
    companions: ['dobroslawa'],
    lines: [
      { speakerId: 'dobroslawa', text: 'Wisła szepcze dziś niespokojnie. Nie drażnijmy wodnych duchów.', delay: 0 },
    ],
  },
  {
    id: 'banter_karczma_all',
    zones: ['karczma'],
    companions: ['boruta', 'radosz'],
    lines: [
      { speakerId: 'radosz', text: 'Nareszcie dach bez dziur i miód bez deszczówki! Mógłbym tu przeczekać ze trzy zimy.', delay: 0 },
      { speakerId: 'boruta', text: 'Najpierw zamkniem Wrota Nawii, Radoszu. Potem śpij pod stołem choćby i do wiosny.', delay: 3.6 },
    ],
  },
  {
    id: 'banter_leze_boruta',
    zones: ['leze'],
    companions: ['boruta'],
    lines: [
      { speakerId: 'boruta', text: 'Kości pod ścianą i smród mokrego popiołu. Pochodnię wyżej — nie cierpię cieni za karkiem.', delay: 0 },
    ],
  },
  {
    id: 'banter_podziemia_dobro',
    zones: ['podziemia'],
    companions: ['dobroslawa'],
    lines: [
      { speakerId: 'dobroslawa', text: 'Trzy kamienie wciąż drżą dawną pieśnią… Słońce, Grom, Nawia — zapamiętaj ten porządek.', delay: 0 },
    ],
  },
  {
    id: 'banter_podziemia_radosz',
    zones: ['podziemia'],
    companions: ['radosz'],
    lines: [
      { speakerId: 'radosz', text: 'Patrzcie pod nogi, bo te kamienne sidła nie mają litości ani dla butów, ani dla żeber.', delay: 0 },
    ],
  },
  {
    id: 'banter_ujscie_radosz',
    zones: ['ujscie'],
    companions: ['radosz'],
    lines: [
      { speakerId: 'radosz', text: 'Tyle bursztynu na jednej plaży! Rzymianin by tu z miejsca na serce padł!', delay: 0 },
    ],
  },
  {
    id: 'banter_baltyk_dobro_boruta',
    zones: ['baltyk'],
    companions: ['dobroslawa', 'boruta'],
    lines: [
      { speakerId: 'dobroslawa', text: 'Słone Morze jest jak wielkie lustro nieba. Szanujcie falę i pamięć rozbitków.', delay: 0 },
      { speakerId: 'boruta', text: 'Dopóki fala nie próbuje mi tarczy pożreć, żyjemy w zgodzie.', delay: 3.5 },
    ],
  },
  {
    id: 'banter_szlak_radosz',
    zones: ['szlak'],
    companions: ['radosz'],
    lines: [
      { speakerId: 'radosz', text: 'Znam tu każdą leszczynę i koleinę. Jak zbóje wyskoczą z boku, pierwsza strzała jest moja.', delay: 0 },
    ],
  },
  {
    id: 'banter_osada_triad',
    zones: ['osada'],
    companions: ['boruta', 'dobroslawa', 'radosz'],
    lines: [
      { speakerId: 'boruta', text: 'Dobraliśmy się jak trzy gwoździe jednej tarczy — topór, zioła i łuk.', delay: 0 },
      { speakerId: 'dobroslawa', text: 'I święty płomień Znicza przed nami.', delay: 3.2 },
      { speakerId: 'radosz', text: 'A ja pilnuję, żeby nikt nam po drodze mieszków nie obciął!', delay: 3.2 },
    ],
  },
];
