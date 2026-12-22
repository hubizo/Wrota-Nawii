import type { ArchetypeId, DeityId, TimeOfDayPhase, WeatherType, ZoneId } from '../types/game';

export type HeroVoiceEvent =
  | 'select'
  | 'select_rare'
  | 'move'
  | 'move_night'
  | 'move_rain'
  | 'attack'
  | 'crit'
  | 'cast'
  | 'hurt'
  | 'low_hp'
  | 'victory'
  | 'victory_boss'
  | 'loot'
  | 'trap_found'
  | 'trap_disarm'
  | 'craft'
  | 'camp'
  | 'levelup'
  | 'shop'
  | 'idle';

export const HERO_LINES: Record<HeroVoiceEvent, string[]> = {
  select: [
    'Nuże, gadaj, czegóż trzeba?',
    'Słucham cię, kamracie.',
    'Ścieżka się sama nie udepcze.',
    'Stoję gotów, jak dąb przy drodze.',
    'Kędy wiatr gna, tam i my.',
    'Mów krótko, bo dzień umyka.',
    'Wskaż palcem, a ruszę.',
    'Czuwam, jakby wilki wyły za płotem.',
    'Po cóż mnie wołasz?',
    'Niech nam Swarożyc przyświeca.',
  ],
  select_rare: [
    'Cóżeś się uczepił jak rzep psiego ogona?',
    'Dźgaj jeszcze, a weźmiesz wór z rudą na plecy!',
    'Nie jestem ci ja żarna, żeby mnie tak obracać!',
    'Rzymianie by już pół puszczy wycięli, nim ty się namyślisz!',
    'Czy ja wyglądam jak beczka miodu na weselu? Idźmyż wreszcie!',
    'Przodkowie w kurhanach się przewracają od tego pukania...',
  ],
  move: [
    'W drogę, póki słońce świeci!',
    'Naprzód, druhowie!',
    'Dobry trakt, ino kamienie w buty lezą.',
    'Śmiało, nie ma co się ociągać.',
    'Za mną, kto nie boi się pokrzyw!',
    'Ruszajmy żwawo.',
    'Tą ścieżką, choćby przez ciernie.',
    'Krok w krok, jak gęsi do wody.',
    'Obaczym, co się za wzgórzem kryje.',
    'Pójdziemy, to i dojdziemy.',
  ],
  move_night: [
    'Cicho stąpajcie — noc ma długie uszy.',
    'Trzymajcie się ognia, kto w mrok łazi, ten guza szuka.',
    'W ciemności każdy krzak wygląda jak bies z widłami.',
    'Pochodnię wyżej, bo znów w dół wpadniem.',
    'Sowa huczy… nie na wesele nam ta droga.',
  ],
  move_rain: [
    'Leje jak z cebra — buty już żabami gadają!',
    'Błoto po kostki, jakby Mokosz całą Wisłę na trakt wylała.',
    'Chłodny deszcz zmywa ślady i resztki cierpliwości.',
    'Żwawiej, bo zardzewiejem jak stary sierp!',
  ],
  attack: [
    'Za ród i święty Znicz!',
    'Do broni, bracia!',
    'A masz, psia jucho!',
    'Stawać w szyku, nie drżeć!',
    'Kto na nas z żelazem, ten na żelazie skona!',
    'Niech poznają siłę Wenedów!',
    'Za naszą ziemię i popiół przodków!',
    'Żaden cień nie zdmuchnie nam ognia!',
    'Niech stal powie swoje słowo!',
    'Odwagi — kto pierwszy uderzy, ten dwa razy bije!',
  ],
  crit: [
    'A masz, aż ci w pięty poszło!',
    'Łup! Jak siekierą w suchą sosnę!',
    'Tego już żadna zielarka nie poskłada!',
    'Ha! Nawet oka nie zdążył zmrużyć!',
    'Prosto w słabiznę — po naszemu!',
    'Tak się rąbie nad Wisłą!',
  ],
  cast: [
    'Słuchajcież mnie, starzy bogowie!',
    'Mocą przodków i ognia!',
    'Z głębi popiołu i żywicy — przybywaj!',
    'Dawne słowo wciąż ma zęby!',
    'Niech się niebo i ziemia odezwą!',
    'Swarożycu, dodaj żaru!',
  ],
  hurt: [
    'Psiakrew! To jak cepem przez grzbiet!',
    'Ech, jeszcze się na nogach trzymam!',
    'Nie tak prędko mnie położysz!',
    'Tylko skórę zadrapał… no, może trochę głębiej.',
    'A niech go piorun! Mocno macha!',
    'Krew leci, ale duch jeszcze warczy!',
  ],
  low_hp: [
    'Odwaru dajcie, bo już mnie Weles za rękaw ciągnie!',
    'W oczach ciemno jak w studni o północy!',
    'Osłońcie mnie, ledwo dech łapię!',
    'Krwawnika, prędko, nim w popiół się rozsypię!',
  ],
  victory: [
    'Chwała drużynie — żywiśmy!',
    'Padli jak zboże pod sierpem!',
    'Droga wolna, można gacie wytrzepać z kurzu.',
    'Twarda była potyczka, a myśmy jeszcze twardsi!',
    'Oby dziady w kurhanach przyklasnęły.',
    'Wytrzeć ostrza i przetrząsnąć sakwy!',
  ],
  victory_boss: [
    'Gęślarze będą o tym śpiewać, nim woda w Wiśle wyschnie!',
    'Padł mroczny potwór — niech niebo nam sprzyja!',
    'Chwała bogom i wszystkim, co stali ramię w ramię!',
    'Takiego łupu i takiej chwały grody dawno nie widziały!',
  ],
  loot: [
    'O, przyda się na złą godzinę!',
    'Kto nie schyla karku, ten bursztynu nie znajdzie!',
    'Dobry fant — do worka z nim!',
    'Stare skarby lubią nowych właścicieli.',
    'Niech się w sakwie nie nudzi.',
    'Za to u kupca niejedną rzecz wytarguję!',
  ],
  trap_found: [
    'Stójcie! Żelazne sidła pod mchem leżą!',
    'Kto pod nogi nie patrzy, ten na brodzie orze — uwaga!',
    'Ostrożnie, ktoś tu zły prezent zostawił.',
    'Nos mnie nie zawiódł — krok dalej i byśmy kwiczeli!',
  ],
  trap_disarm: [
    'Już po strachu — sprężyna puściła.',
    'Czysta robota, sam kowal by lepiej nie rozbroił.',
    'Ktoś się natrudził, a ja mu w jedną chwilę popsułem.',
    'Ścieżka wolna, można deptać śmiało.',
  ],
  craft: [
    'Dobry fach sam się chwali!',
    'Ręce czarne od sadzy, ale robota na lata!',
    'Pachnie żywicą, dymem i dobrą stalą.',
    'W boju się okaże, ile to warte — pewnie niemało!',
  ],
  camp: [
    'Dobrze kości wygrzać przy ogniu, nim mróz chwyci.',
    'Ciepłe palenisko lepiej leczy niż gadanie starszyzny.',
    'Oby wilki dziś śpiewały w innej dolinie.',
    'Chwila wytchnienia dla odartych pięt.',
  ],
  levelup: [
    'Czuję, jak mi krzepa w barkach rośnie!',
    'Nie na darmo tyle kurzu z traktu połknąłem.',
    'Przodkowie widzą nasz trud i siły dokładają!',
    'Silniejszy jestem niźli wczoraj o świcie.',
  ],
  shop: [
    'Bursztyn w dłoni, towar w worku — uczciwy targ nie gryzie.',
    'Rzymskie srebro brzmi ładnie, choć wódki za nie nie nawarzysz.',
    'Kto dobrze targuje, ten dłużej w całości chodzi.',
    'Oby ta rzecz wytrzymała dłużej niż obietnice kupca.',
  ],
  idle: [
    'Aż w brzuchu burczy, jakby tam dwa wilki się żarły o kość.',
    'Powietrze pachnie dymem, mchem i pieczonym żytem.',
    'Ciekawe, czy kiedyś ktoś o nas przy gęślach zaśpiewa…',
    'Nawet wiatr nad Wisłą coś dziś pod nosem mamrocze.',
    'Kto zapomina o przodkach, ten ślepo w ciemną noc idzie.',
    'Dobry kubek lipowego miodu postawiłby teraz i umarłego.',
  ],
};

export const CLASS_LINES: Record<ArchetypeId, Partial<Record<HeroVoiceEvent, string[]>>> = {
  druzynnik: {
    select: ['Tarcza na ramieniu — gadaj.', 'Stańcie za mną, żelazo mnie lubi.', 'Ostrze nie rdzewieje, ino się niecierpliwi.'],
    attack: ['Łamać tarcze!', 'A masz między żebra!', 'Ogień i żelazo!'],
    cast: ['Zbić szyk, bracia!', 'Głowy wysoko, tarcze w mur!'],
    victory: ['Każdy cios wart był swego potu.'],
    idle: ['Zawsze warto rzemień przy tarczy obejrzeć, nim pęknie w boju.'],
  },
  zerca: {
    select: ['Duchy mamrocą pod ziemią.', 'Płomień wskazuje nam drogę.', 'Słucham, czego wola bogów żąda.'],
    attack: ['Niech święty ogień was wypali!', 'Gniew nieba spada na wasze głowy!'],
    cast: ['Dziady, użyczcie nam swej siły!', 'Święty popiół niech się uniesie!'],
    victory: ['Ziemia znów oddycha spokojnie.'],
    idle: ['Każdy stary dąb pamięta więcej niźli cały nasz gród.'],
  },
  tropiciel: {
    select: ['Ciszej… ślad jeszcze ciepły.', 'Wiatr niesie zapach zwierzyny i obcych.', 'Oko bystre, cięciwa sucha.'],
    attack: ['Prosto w ślipia!', 'Nie umkniesz mi przez chaszcze!', 'Cięciwa gra!'],
    cast: ['Żadne sidła ich nie puszczą!'],
    victory: ['Krótkie łowy — czysta strzała.'],
    idle: ['Złamana gałązka mówi więcej niż gawędziarz przy miodzie.'],
  },
  wiedzma: {
    select: ['Zioła szepcą, że pora w drogę.', 'Czuję chłód Nawii na karku.', 'Rana piecze czy lęk kąsa?'],
    attack: ['Poczujcie gorycz bylicy i cienia!', 'Nawia się o was upomina!'],
    cast: ['Matko Ziemio, obmyj nasze rany!', 'Z mroku wyciągam starą moc!'],
    victory: ['Niespokojne dusze mogą teraz zasnąć.'],
    idle: ['Krwawnik najlepiej rwać przed rosą, póki słońce go nie zmęczy.'],
  },
};

export const DEITY_LINES: Record<DeityId, Partial<Record<HeroVoiceEvent, string[]>>> = {
  perun: {
    attack: ['Perunie, prowadź mój cios!', 'Niech grom ich roztrzaska!'],
    cast: ['Gromowładny, rzuć błyskawicę!'],
    victory: ['Niech echo grzmotu niesie naszą chwałę!'],
    camp: ['Nawet pod dębem Peruna trzeba czasem nogi wyciągnąć.'],
  },
  weles: {
    attack: ['Welesie, przyjmij ich w swój cień!', 'Szept Nawii ich zmrozi!'],
    cast: ['Panie Zaświatów, wysłuchaj mej pieśni!'],
    victory: ['Każdy prędzej czy później spłaca dług Welesowi.'],
    camp: ['W nocy duchy zawsze przysiadają bliżej żaru.'],
  },
  mokosz: {
    attack: ['Mokosz strzeże naszego progu!'],
    cast: ['Matko Ziemio, otul nas rosą i siłą!'],
    victory: ['Żywe ziarno zawsze przemoże zimny popiół.'],
    camp: ['Miękki mech to lepsze posłanie niż rzymskie łoże.'],
  },
  swarozyc: {
    attack: ['Żar Swarożyca was pochłonie!'],
    cast: ['Święty ogniu, rozpal krzepę w ramionach!'],
    victory: ['Płomień Znicza nie zgaśnie, póki my stoimy!'],
    camp: ['Dopóki ognisko trzaska, zima trzyma się za lasem.'],
  },
};

export const ZONE_ENTER_LINES: Record<ZoneId, string[]> = {
  osada: [
    'Gród Wiszno — pachnie dymem, żytem i starym drewnem. Jak w domu.',
    'Święty Znicz wciąż się tli pośrodku placu.',
    'Początek drogi i bezpieczny dach nad głową.',
  ],
  gaj: [
    'W Świętym Gaju nawet wiatr zdejmuje czapkę.',
    'Stare dęby patrzą na nas z góry — nie rąbać na oślep.',
    'W liściach szepcze coś starszego niż nasi dziadowie.',
  ],
  brod: [
    'Wisła szumi szeroko i ciężko — niejedną łódź już pochłonęła.',
    'Na brodzie łatwo zmoczyć portki, a jeszcze łatwiej spotkać rusałkę.',
    'Chłodna mgła wisi nad wierzbami jak mokre płótno.',
  ],
  szlak: [
    'Szlak Bursztynowy — tędy ciągnie złoto północy aż nad Dunaj.',
    'Wozowe koleiny, kurz i ptasie trele — dobry trakt dla czujnych.',
    'Tam gdzie denary brzęczą, tam i zbój za krzakiem siedzi.',
  ],
  dymarki: [
    'Żar, dym i pot… ale ten zielonkawy ogień nie wygląda zdrowo.',
    'Z pieców leci smród jak z gnijącej siarki. Ktoś tu mieszał.',
    'Ciężkie powietrze — miejcie oczy dokoła głowy.',
  ],
  kurhany: [
    'Mróz bije od kopców, jakby zima spod ziemi wyłaziła.',
    'Niech przodkowie nas strzegą — Wrota Nawii są na wyciągnięcie ręki.',
    'Słyszycie ten szept? To na pewno nie wiatr w trawie.',
  ],
  karczma: [
    'Ciepło paleniska i miód gęsty, że łyżka staje! Od razu lżej.',
    'W chacie biesiadnej prędzej poznasz plotkę niż w całej osadzie.',
    'Miły gwar — aż się nie chce na deszcz wychodzić.',
  ],
  leze: [
    'Ciemno, mokro i śmierdzi kośćmi — urocze miejsce na nocleg.',
    'Coś drapie w kamień w głębi jamy. Ostrza w dłoń!',
    'Echo niesie każdy nasz krok jak bęben na wojnie.',
  ],
  podziemia: [
    'Kamienne ściany dyszą chłodem sprzed setek lat.',
    'Cicho jak w popielnicy… ino krople kapią prosto za kołnierz.',
    'Stawajcie ostrożnie — dawni książęta nie lubili nieproszonych gości.',
  ],
  ujscie: [
    'Słony wiatr od morza! Tutaj Wisła kończy swój bieg.',
    'Mewy wrzeszczą, jakby się o ostatnią rybę biły.',
    'Po sztormie cały piach świeci się od bursztynu.',
  ],
  baltyk: [
    'Słone Morze ryczy bez końca — człowiek przy nim jak źdźbło trawy.',
    'Rozbita rzymska galera… nawet orzeł nie poradził sobie z tą falą.',
    'Piękne wydmy, ino woda pachnie grobem i solą.',
  ],
  piwnica_karczmy: [
    'Pachnie starym miodem… i czyimś mokrym błotem.',
    'Cicho tam między beczkami — miejcie ostrza pod ręką!',
  ],
  chata_ziemowita: [
    'Solidne dębowe bale. Widać, kto tu pilnuje zapasów na zimę.',
    'Ciszej — tu się waży los całego grodu.',
  ],
  kuznia_wnetrze: [
    'Ale żar bije od pieca! A pod deskami coś cicho stuka…',
    'Dobra stal i suchy węgiel — aż miło popatrzeć.',
  ],
  piwnica_kuzni: [
    'Stara komora pod kuźnią… powietrze ciężkie jak popiół.',
    'Patrzcie pod nogi, bo tu niejedna pułapka została.',
  ],
  chata_jagny: [
    'Pachnie bylicą i krwawnikiem — lżej w piersi od samego progu.',
    'Gdyby tak zawsze mieć pod ręką tyle maści.',
  ],
  karczma_szlak: [
    'Dym, rzymskie wino i krzywe spojrzenia — prawdziwy Szlak Bursztynowy.',
    'Trzymajcie rękę na sakwie. Tu się szybko gubi bursztyny.',
  ],
  piwnica_szlaku: [
    'Amfory, skrzynie i ślady butów — oto cała tajemnica karczmy.',
    'Uwaga na sidła przy ścianach!',
  ],
  karczma_ujscie: [
    'Ciepło pieca po słonym wietrze — aż się żyć chce!',
    'Ciekawym, co tutejsi nurkowie opowiadają o wraku.',
  ],
};

export const WEATHER_LINES: Record<WeatherType, string[]> = {
  clear: [
    'Chmury uciekają — słońce znów grzeje kark.',
    'Jasne niebo, aż chce się iść dalej.',
  ],
  fog: [
    'Mgła gęsta, że można ją nożem kroić — wymarzona pora dla zasadzek.',
    'Własnej dłoni nie widać, a co dopiero wilka w krzakach.',
  ],
  rain: [
    'Leje bez litości. Owińcie cięciwy, bo nam mokro zagrają.',
    'Chłodny deszcz zmywa kurz, ale buty ważą jak kamienie.',
  ],
  storm: [
    'Perun gromy ciska! Nie stawajcie pod najwyższym dębem!',
    'Ależ burza — niebo pęka jakby się cały świat miał zawalić!',
  ],
};

export const COMPANION_LINES: Record<'boruta' | 'dobroslawa' | 'radosz', Partial<Record<HeroVoiceEvent, string[]>>> = {
  boruta: {
    select: ['Dębołom czeka.', 'Gdzież ten wróg się chowa?', 'Słucham, wodzu.', 'Ramię aż świerzbi do roboty.'],
    select_rare: ['Szturchaj dalej, a pożyczę ci Dębołoma — ostrzem naprzód!', 'Nie jestem ci ja beczką, żeby mnie tak pukać!'],
    move: ['Idę przodem, kryjcie plecy.', 'Już tam idę.', 'Równym krokiem, jak na wojnę.', 'Byle prosto, nie przez bagna.'],
    attack: ['Za mego brata!', 'Łamać tarcze!', 'Dębołom idzie na spacer!', 'Poczuj, ile waży nasze żelazo!'],
    crit: ['Ha! Rozłupałem go jak suchy pniak na podpałkę!', 'Z tego już tylko na rosół dla kruków!'],
    cast: ['Zbić szyk, żelazo w górę!', 'Za ród i honor!'],
    hurt: ['Tyle co komar ugryzł!', 'Mocno biją — przynajmniej nie usnę!'],
    low_hp: ['Lejcie jaki odwar, bo mi kolana miękną!'],
    victory: ['Ot i po zabawie — kto następny?', 'Ładna rąbanina, bracia!'],
    victory_boss: ['Na Peruna! Z tego będzie pieśń na całą zimę!'],
    loot: ['Kawałek dobrego łupu!', 'Nada się na nową tarczę albo dzban miodu.'],
    camp: ['Ogień, mięso na patyku i cisza — niczego więcej nie trzeba!'],
    levelup: ['Krzepa w barkach jakby po trzech miskach kaszy!'],
  },
  dobroslawa: {
    select: ['Idę u twego boku.', 'Duchy szepcą — słuchaj uważnie.', 'Co cię trapi, wodzu?', 'Płomień Znicza nad nami czuwa.'],
    select_rare: ['Nie szturchajże wiedźmy, jeszcze ci pokrzywa w bucie wyrośnie!', 'Ostrożnie — to nie Boruta, mnie nie trzeba budzić pięścią.'],
    move: ['Idę za wami.', 'Cicho, niech las nie słyszy.', 'Dobrze, ruszajmy.', 'Znam tę ścieżkę.'],
    attack: ['Niech grom cię dosięgnie!', 'Preciż, maro z Nawii!', 'Zgiń w świętym blasku!'],
    crit: ['Przodkowie sami poprowadzili moją rękę!'],
    cast: ['Mokoszy, okryj nas rosą!', 'Święty Zniczu, wróć im dech!', 'Dziady, usłyszcie wołanie!'],
    hurt: ['Ach! Nie puszczajcie ich do mnie!', 'Szybko, tarczę przed wiedźmę!'],
    low_hp: ['Ogień gaśnie mi przed oczami… pomóżcie!'],
    victory: ['Cisza wróciła nad ziemię.', 'Umarli mogą spocząć.'],
    victory_boss: ['Nareszcie złamaliśmy ten zły urok!'],
    loot: ['Ciepło od tego bije — złe oko się tego nie ima.'],
    camp: ['Święty ogień odpędza nawet najgorsze sny.'],
    levelup: ['Głębsza mądrość otwiera się przed moimi oczami.'],
  },
  radosz: {
    select: ['Ciszej, bo całą puszczę spłoszysz!', 'Mów prędko.', 'Cięciwa napięta, ino cel pokaż.', 'No, cóż tam znów?'],
    select_rare: ['Palec precz, bo cię za dzika wezmę!', 'Nie możesz tak raz bez hałasu jak normalny człowiek?'],
    move: ['Bezszelestnie, jak lis po mchu.', 'Ścieżka czysta.', 'Jużem tam.', 'Tylko nie wdepnij w bagno.'],
    attack: ['Prosto w ślipia — ani mrugnie!', 'Nie chybię nawet o włos!', 'Łap strzałę!', 'Ładny wiatr do strzału!'],
    crit: ['Ot! W samo serce jak na jarmarku!', 'Nawet wiewiórka by nie zdążyła mrugnąć!'],
    cast: ['W sidła z nim, niech nie bryka!', 'Nie ruszą się z miejsca!'],
    hurt: ['Ejże! Bić po plecach nie przystoi — no, chyba że ja biję!', 'O, teraz to mnie rozzłościł!'],
    low_hp: ['Prędko, coś na krew, bo mi kurtka puchnie!'],
    victory: ['Prostsze niż polowanie na ślepego zająca!', 'Kolejny łotrzyk poszedł liczyć mrówki.'],
    victory_boss: ['Ho, ho! Większej bestii nawet nad Dunajem nie widziałem!'],
    loot: ['Oko tropiciela nigdy się przy srebrze nie myli!'],
    camp: ['Upiekę coś tłustego, byle ktoś na wilki uważał.'],
    levelup: ['Jeszcze szybszy, jeszcze celniejszy — strach się bać!'],
  },
};

export const NPC_VOICE_GREETINGS: Record<string, string[]> = {
  wszebor: ['Niech święty ogień cię oświeca.', 'Przodkowie prowadzą cię do mego progu.'],
  ziemowit: ['Zdrów bądź w Grodzie Wiszno.', 'Mów śmiało, co niesiesz z traktu.'],
  bogumil: ['Kowadło nie kłamie — krzywe żelazo zawsze pęknie.', 'Czego ci trzeba? Tarczy czy grotu?'],
  jagna: ['Zioła czekają na rannych i głupich.', 'Zdrowyś, czy znów cię coś ukąsiło?'],
  milorad: ['Siądź i posłuchaj pieśni dawnych lat.', 'Lipowe gęśle pamiętają każdego.'],
  radomila: ['Czystej wody szukasz przy suchej studni?', 'Witaj, wędrowcze.'],
  lucjusz: ['Salve, podróżniku! Srebro nie rdzewieje!', 'Rzymskie wino i stal prosto z Noricum!'],
  gniewko: ['Stój! Gadaj krótko, czegóż chcesz.', 'Nie stercz tu jak kołek w płocie.'],
  mscislaw: ['Dymarki nie mogą zgasnąć!', 'Gorąco jak w piekle, co cię sprowadza?'],
  boleslawa: ['Siadaj przy ogniu, nim ci broda szronem zajdzie!', 'Witaj pod dębowym dachem! Miód gęsty, że łyżka staje!'],
  szymon_gawedziarz: ['Usiądź, znam podanie starsze niż te dęby.', 'Lubisz zagadki i stare skarby?'],
  sambor: ['Słony wiatr dobry jantar na brzeg wyrzuca!', 'Witaj nad ujściem Wisły.'],
  algird: ['Mamy bursztyn, płótno i dobre wino.', 'Targujesz się czy ino gapisz?'],
  leszy_spirit: ['Kto depcze korzenie mego boru…'],
  rusalka_npc: ['Czego szukasz przy chłodnym nurcie…'],
};

export const NPC_ROLE_GREETINGS: Record<string, string[]> = {
  merchant: ['Bursztyn, miód i dobre płótno — podejdź!', 'Uczciwy targ, nie jak u zbójów na trakcie!'],
  guard: ['Miej oczy szeroko, wędrowcze.', 'Słucham cię.'],
  villager: ['Zdrów bądź, gościu.', 'Niech Mokosz ma cię w swojej opiece.'],
  fisher: ['Ryba dziś kapryśna jak panna przed weselem…', 'Witaj nad wodą.'],
  smelter: ['Żar, dym i sadza za uszami — taka dola!', 'Czego ci trzeba?'],
  woodcutter: ['Uważaj na suche gałęzie nad głową.', 'Dobre dęby tu rosną.'],
  traveler: ['Daleko jeszcze do Wiszna?', 'Oby nam trakt spokojny był.'],
  spirit: ['Czuję ciepły dech żywych…'],
};

export function pickZoneEnterLine(zoneId: ZoneId): string {
  const pool = ZONE_ENTER_LINES[zoneId] ?? ZONE_ENTER_LINES.osada;
  return pool[Math.floor(Math.random() * pool.length)];
}

export function pickWeatherLine(weather: WeatherType): string {
  const pool = WEATHER_LINES[weather] ?? WEATHER_LINES.clear;
  return pool[Math.floor(Math.random() * pool.length)];
}

export function getHeroContextTags(archetype?: ArchetypeId, deity?: DeityId, timePhase?: TimeOfDayPhase, weather?: WeatherType): string {
  return `${archetype ?? ''}|${deity ?? ''}|${timePhase ?? ''}|${weather ?? ''}`;
}
