# ⚔️ WROTA NAWII: Pieśń Popiołu i Bursztynu

![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Canvas 2.5D](https://img.shields.io/badge/HTML5-Canvas%202.5D-E34F26?style=flat-square&logo=html5&logoColor=white)
![Offline](https://img.shields.io/badge/Offline-100%25%20Single--File-2E7D32?style=flat-square)
![Strefy](https://img.shields.io/badge/Strefy-19%20(8%20krain%20%2B%2011%20wn%C4%99trz)-8D6E63?style=flat-square)
![Zadania](https://img.shields.io/badge/Zadania-24%20wieloetapowe-C9963A?style=flat-square)
![Blender 3D](https://img.shields.io/badge/Blender-4.4%20Cycles%20Sprites-F5792A?style=flat-square&logo=blender&logoColor=white)
![Dubbing](https://img.shields.io/badge/Polski%20Dubbing-Neuronowy%20Offline-5E35B1?style=flat-square)
![Licencja](https://img.shields.io/badge/Licencja-All%20Rights%20Reserved-B71C1C?style=flat-square)

**100% offline izometryczna gra cRPG w stylu *Baldur's Gate***, ściśle osadzona w realiach Słowian sprzed dwóch tysięcy lat (**I wiek n.e., kultura przeworska / Wenedowie, dorzecze Wisły i Szlak Bursztynowy**).

Cała gra — **19 ręcznie zaprojektowanych stref**, grafika 2.5D ze **sprite'ami 3D z Blendera**, malarskie portrety, **12 studyjnie wyrenderowanych utworów MP3** (z syntetycznymi gęślami, burdonem i bębnem obręczowym), wielowarstwowy ambient i foley, **ponad 420 polskich klipów głosowych drużyny**, **33 udźwiękowione sceny dialogowe NPC i bossów**, głos Narratora, **24 zadania**, rzemiosło, kucie runiczne oraz zapis stanu gry — działa bez internetu i bez serwera w jednym samodzielnym pliku **`dist/index.html`**.

---

## 🎮 Jak zagrać (100% offline)

### Najszybciej — gotowe wydanie (1 kliknięcie)
1. Przejdź do sekcji **[Releases (`v1.0.0`)](https://github.com/hubizo/Wrota-Nawii/releases/tag/v1.0.0)**.
2. Pobierz **`WrotaNawii-v1.0-offline.zip`** (9,4 MB) lub pojedynczy plik **`index.html`** (13 MB).
3. Otwórz plik **`index.html`** w nowoczesnej przeglądarce (Chrome, Safari, Firefox, Edge) — albo na macOS kliknij dwukrotnie **`graj.command`**.

### Uruchomienie ze źródeł, testy i budowa
```bash
npm install
npm run dev        # lokalny serwer developerski (Vite)
npm run typecheck  # kontrola typów TypeScript (strict)
npm test           # 23/23 testy integralności stref, questów, dialogów, A*, walki i przechodniości
npm run build      # budowa pojedynczego pliku dist/index.html
npm run release    # pełny check + testy + build wydaniowy
```

Eksport na **Windows, Linux, macOS, Android oraz Steam Sklep** opisano krok po kroku w **[EXPORT_GUIDE.md](EXPORT_GUIDE.md)**.

---

## 🗺️ Świat Gry — 19 ręcznie zaprojektowanych stref

Każda kraina posiada mgłę wojny, dynamiczny cykl dnia i nocy, pogodę (*Pogodnie, Mgła, Deszcz, Burza Peruna*), cienie, dym z chat i dymarek, faunę oraz własną warstwę dźwiękową i muzykę.

### 8 krain zewnętrznych
1. **Gród Wiszno** — serce dorzecza Wisły: palisada, półziemianki z ciepłym światłem po zmierzchu, święty Znicz, kuźnia, kram bursztynowy, studnia i przystań.
2. **Święty Gaj Peruna** — prastare dęby, bałwan Gromowładnego, obóz drwali i duch boru *Leszy*.
3. **Bród na Wiśle** — rzeka z kładką, rybacy, wierzby *Rusałki Marzanny* i mokradła Utopców.
4. **Szlak Bursztynowy** — rzymski kupiec *Lucjusz Waleriusz* z Noricum, kapliczka Welesa i barykada bandy *Gniewka*.
5. **Polana Dymarek** — piece hutnicze do wytopu żelaza z rudy darniowej, mielerze węglarzy i tajemnica sabotażu.
6. **Kurhany Przodków** — mglista nekropolia z kamiennym kręgiem i finałową konfrontacją ze **Złowiesławem**.
7. **Ujście Wisły** — osada bursztynników nad Bałtykiem (Sambor, żeglarz Estów *Algird*, rozmowy poławiaczy).
8. **Brzeg Jantaru** — dzika plaża Słonego Morza, **wrak rzymskiej galery**, pułapki i boss **Morski Car**.

### 11 wnętrz i podziemi (styl *Baldur's Gate* — `🚪` drzwi i `⬇` klapy)
- **3 Karczmy i Gospody:**
  - **Chata Biesiadna „Pod Dębem”** *(Gród Wiszno)* — gospodyni *Bolesława*, gawędziarz *Szymon* i biesiadnicy.
  - **Gospoda „Pod Złamanym Kołem”** *(Szlak Bursztynowy)* — przydrożny szynk kupców ze Szlaku.
  - **Gospoda „Pod Słoną Falą”** *(Ujście Wisły)* — nadmorski azyl bursztynników i żeglarzy.
- **3 Piwnice ze skarbami i wrogami:**
  - **Piwnica Chaty „Pod Dębem”** — wilgotny dół, beczki miodu i intruzi.
  - **Piwnica Pod Kuźnią** — dawna komora hutnicza i strażnicy popiołu.
  - **Piwnica Przemytników** *(pod gospodą na Szlaku)* — tajny skład i skarby.
- **5 pozostałych wnętrz i lochów:**
  - **Chata Starszego Ziemowita** — dwór starszyzny i rachunki grodu.
  - **Kuźnia Bogumiła** — żar, młoty i klapa do podziemi.
  - **Chata Zielarki Jagny** — zioła, maści i kojący dym jałowca.
  - **Pieczara Strzygi** — wilki jaskiniowe, pułapki i boss *Matka Strzyg*.
  - **Podziemia Wielkiego Kurhanu** — grobowiec Księcia Wenedów z **zagadką 3 kamieni runicznych** (*Słońce → Grom → Nawia*).

---

## 📜 Fabuła, 24 Zadania i System „Anti-AI-Slop”

- **Fabuła „Kronika Popiołu i Bursztynu” ([storyChapters.ts](src/data/storyChapters.ts)):**
  - Preloader fabularny z opowieścią przed uruchomieniem gry i przy pierwszym wejściu do każdej lokacji (dostępny ponownie w *Galerii Opowieści* w menu).
  - **Prolog + 4 ilustrowane Akty** personalizowane imieniem i bóstwem bohatera.
  - **Tajemnica Sławomira** łącząca spaloną strażnicę sprzed dwunastu zim, brata Boruty, spisek na Szlaku Bursztynowym i wyznanie żercy Wszebora.
  - **4 zakończenia gry**: *Ogień Popiołu i Żelaza*, *Pieśń Pojednania*, *Cichy Władca Bramy Nawii* oraz ukryte *Świt Przebaczenia — Powrót Sławomira*.
- **24 wieloetapowe zadania ([quests.ts](src/data/quests.ts), [QuestSystem.ts](src/engine/QuestSystem.ts)):**
  - 1 główny wątek 4-aktowy (*Pieśń Popiołu i Bursztynu*), 17 zadań pobocznych oraz 3 wątki towarzyszy — w tym:
    - **3 powiązane questy „Anti-AI-Slop”** (*Krzywa waga*, *Myto w błocie*, *Sól bez smaku*) z lokalnymi motywacjami, dylematami i wieloma ścieżkami rozwiązania.
    - **3 zadania dla nowych wnętrz i piwnic** (*Szczury i złodziej w piwnicy*, *Rachunki spichlerza*, *Składzik pod Złamanym Kołem*).
    - **4 zadania lochowe i nadmorskie** (*Skarbiec Księcia Wenedów*, *Cień nad Pieczarą*, *Miód na Noc Dziadów*, *Przymierze Żeglarzy Estów*).
  - 3-stanowe znaczniki NPC (`!` nowe, złoty `✓?` do oddania, srebrny `?` w toku), śledzik HUD, podgląd celów na Mapie Świata, automatyczna progresja etapów.
- **Narzędzia narracyjne w repozytorium:**
  - [`world_lore.md`](world_lore.md) — spójny szkielet świata (frakcje, waluta, lokalne konflikty).
  - [`quests_database.json`](quests_database.json) — ustrukturyzowana baza questów z rozgałęzieniami i kwestiami pod TTS.
  - [`validate_quests.py`](validate_quests.py) — automatyczna pętla krytyki (**Anti-AI-Slop**): blokuje klisze fantasy i za długie kwestie (> 180 znaków), sprawdza spójność ID i eksportuje dialogi bezpośrednio do `dialogues.json`.

---

## 🎨 Grafika i Animacje 3D z Blendera

- **Pre-renderowane sprite'y 3D (Blender 4.4 Cycles + Shadow Catcher)** spakowane do 3 kompaktowych atlasów WebP (**931 KB łącznie, 241 klatek**):
  - `blender_props.webp` (**210 KB**) — **37 budynków i obiektów terenu** (chaty ze schodkową strzechą i śparogami, półziemianka, brama, palisada, wieża, kramy, kurhan, wrak rzymskiej galery, Znicz, dymarka, studnia, drzewa, totemy bóstw, krzewy, barykady, pochodnie, sztandary, skrzynie).
  - `blender_chars.webp` (**412 KB**) — **16 rigów postaci/NPC**, w tym **widoki od pleców** (`idle_back`/`walk_back`) dla wszystkich 7 grywalnych/towarzyszących postaci.
  - `blender_enemies.webp` (**309 KB**) — **wszystkie 14 typów wrogów i bossów** z animacjami.
- **HD Atlas Tekstur Terenu (`TileAtlas.ts`)** — 12 terenów × 4 warianty + malarska panorama tytułowa z efektem *Ken Burns* i bezszwowa faktura pergaminu.
- **Efekty i czytelność UI:**
  - Dynamiczna lightmapa 2.5D (pochodnia w nocy i lochach, ogniska, Znicz, dymarki, okna chat, runy), prześwitywanie wysokich obiektów, żywa woda, wiatr, rozgałęzione błyskawice, ślady stóp i smugi cięcia broni (`SlashArc`).
  - Czytelne karty pergaminowe o wysokim kontraście (`.parchment-card` z ciepłym jasnym pergaminem i ciemnym atramentem — odseparowane od ciemnej karty tytułowej) na wszystkich ekranach opisów, przejść, kroniki, kodeksu, epilogu i galerii opowieści.
  - Wyraźne rozróżnienie ról pierścieniami i ikonami: Kupcy (`⚖`), NPC, Towarzysze (`★`), Drużyna, Wrogowie i Bossowie (`☠`).

---

## 🎵 Muzyka i Polski Dubbing Neuronowy (100% Offline)

- **12 utworów muzycznych MP3 (`src/assets/audio/music_*.mp3`, 4,3 MB łącznie)** wyrenderowanych w Pythonie (`tools/audio/generate_music.py`):
  - FluidSynth + *GeneralUser GS* + syntetyczne warstwy słowiańskich **gęśli Karplus-Strong, burdonu lirowego i bębna obręczowego**.
  - Mastering: 3-pasmowe EQ, stereo imaging Mid/Side, wczesne odbicia i konwolucyjny pogłos stereo, bezszwowa pętla 80 kbps.
  - *7 relaksujących* (Title, Wiszno, Gaj, Bród, Szlak, Karczmy, Bałtyk), *3 niepokojące* (Dymarki, Kurhany, Podziemia/Piwnice/Pieczara), *2 bojowe* (Bój Drużyny, Walka z Bossem).
- **Equal-power crossfade**, audio ducking przy mowie, przytłumienie w pauzie taktycznej, **wielowarstwowy ambient dla wszystkich 19 stref** oraz pełne foley dla 8 powierzchni kroków, typów przedmiotów, NPC, wrogów i interfejsu.
- **Naturalny polski dubbing neuronowy (zero robotycznego Web Speech):**
  - **424 klipy głosowe** bohatera i towarzyszy (`pl-PL-MarekNeural` / `pl-PL-ZofiaNeural` z masteringiem postaci w `ffmpeg`).
  - **9 nagrań Narratora** (Prolog, Akty I–IV, wszystkie 4 Epilogi).
  - **33 udźwiękowione sceny dialogowe NPC i bossów** spakowane w `src/assets/voice/voice_quest_dlgs.mp3` (**1,4 MB**) z auto-odtwarzaniem i przyciskiem `🔊 Odsłuchaj`.
- **Automatyczny potok TTS na macOS (Apple Silicon):**
  - `generate_voices.py` + `voices_config.json` (11 profili postaci) + `dialogues.json` + `main_story_dialogues.json`.
  - Obsługa `mlx-audio` (`Kokoro-82M-bf16`), `edge-tts` i `piper-tts`, **cache hashy MD5** (pomijanie niezmienionych kwestii), normalizacja głośności EBU R128 i przycinanie ciszy przez `ffmpeg`.

```bash
# Ponowne wygenerowanie wszystkich głosów TTS (po edycji JSON-ów)
.venv_tts/bin/python generate_voices.py
```

---

## ⚔️ Mechanika, Rzemiosło, Zestawy i Systemy

- **Walka w czasie rzeczywistym z aktywną pauzą (`Spacja`)**: redukcja obrażeń z pancerza (`DR`), podatności i odporności żywiołowe, bonus za **flankowanie**, **rzuty obronne** (`BUD/ZRĘ/MĄD`), **Faza 2 bossów**, taktyczne AI towarzyszy, *pack aggro*, *leashing* i ocucanie nieprzytomnych.
- **Podgląd zasięgu/AoE i kombinacje żywiołów**: *PORAŻENIE!*, *WYBUCH JADU!*, *WYSSANIE NAWII!*.
- **4 frakcje** (Wiszno, Duchy, Szlak, Lugiowie), **8 talentów**, **16 dokonań** (*Chwała Rodu*), **Bestiariusz Taktyczny** dla 14 klas wrogów.
- **Rzemiosło, Kucie Runiczne i Zestawy (`V`)**: 12 receptur, 3 święte runy (*Peruna*, *Swarożyca*, *Welesa*) oraz 3 zestawy tematyczne (*Dymarkowy*, *Bursztynowy*, *Przodków Wenedów*).
- **Pułapki z testem DC**, 8 ilustrowanych zdarzeń losowych na Szlaku, 28 wieloturowych rozmów przechodniów i dobowy rytm osady.
- **Pełne bindowanie klawiszy** w Ustawieniach oraz **5 slotów zapisu + Autozapis + Szybki zapis (`F5`) + eksport/import `.json`**.

---

## 🗂️ Struktura repozytorium

```text
├── src/                        # Kod źródłowy TypeScript, UI, silnik Canvas 2.5D i zasoby gry
│   ├── assets/audio/           # 12 zmasterowanych utworów MP3 (4,3 MB)
│   ├── assets/gfx/             # Atlasy WebP z Blendera 3D + tekstury terenu (1,2 MB)
│   ├── assets/voice/           # Spakowane arkusze dubbingu NPC, drużyny i Narratora (5,1 MB)
│   ├── data/                   # 19 stref, 24 zadania, dialogi, przedmioty, rozdziały fabuły
│   ├── engine/                 # Walka, AI, A*, AudioEngine, BlenderAtlas, QuestSystem, VoiceSystem
│   ├── tests/                  # 23 testy Vitest (w tym pełny audyt przechodniości A*/BFS 19 stref)
│   └── ui/                     # Ekrany, HUD, Preloader, Galeria Opowieści, Modale, Bindowanie klawiszy
├── tools/gfx/                  # Skrypty Blendera 4.4 (propsy, postacie, wrogowie) + pakowanie atlasów
├── tools/audio/                # Generator muzyki Python/FluidSynth/SciPy + pakowanie głosów
├── world_lore.md               # Szkielet świata dla generatora questów
├── quests_database.json        # Baza 3 powiązanych questów Anti-AI-Slop
├── validate_quests.py          # Automatyczna walidacja jakości questów + eksport do dialogues.json
├── voices_config.json          # Konfiguracja 11 profili głosowych TTS
├── dialogues.json              # Kwestie questowe do generowania dubbingu
├── main_story_dialogues.json   # Kwestie fabuły głównej, towarzyszy i bossów
├── generate_voices.py          # Automatyczny potok TTS (Apple Silicon + ffmpeg + MD5 cache)
├── EXPORT_GUIDE.md             # Poradnik eksportu na Windows, Linux, macOS, Android i Steam
└── graj.command                # Szybkie uruchomienie offline na macOS
```

---

## ⌨️ Sterowanie (domyślne — konfigurowalne w Ustawieniach)

- **LPM (klik / przeciągnij)** — zaznaczenie postaci, rozmowa z NPC, wejście przez drzwi/klapę (`🚪`/`⬇`), otwarcie skrzyni, modlitwa przy ołtarzu, rozbrojenie pułapki, atak.
- **PPM** — ruch w szyku; **menu kontekstowe** na kupcach, NPC, wrogach, skrzyniach i kuźni.
- **WASD / Strzałki / ŚPM** — przesuwanie kamery · **Scroll** — przybliżenie.
- **Spacja** — pauza taktyczna · **Tab** — podświetlenie obiektów, przejść i NPC.
- **E** — szybka interakcja · **Q** — szybkie leczenie · **X** — szybka maść/miód/kadzidło · **A** — atak drużyny · **H** — wstrzymaj drużynę.
- **1–4 / 0** — wybór postaci lub całej drużyny.
- **I** Ekwipunek · **V** Rzemiosło i Runy · **C** Postać i Talenty · **J** Kronika zadań · **K** Księga wiedzy · **M** Mapa świata · **R** Obozowisko · **F** Centruj kamerę · **F5 / F9** Szybki zapis / Menu.

---

## ⚖️ Prawa autorskie i Regulamin (Licencja)

**Copyright © 2026 hubizo. Wszelkie prawa zastrzeżone (*All Rights Reserved*).**

Projekt **„WROTA NAWII: Pieśń Popiołu i Bursztynu”** (kod źródłowy, pliki wynikowe, grafika 2D/3D, animacje, muzyka, dźwięki, dubbing, fabuła, zadania, dialogi i dokumentacja) jest chroniony na mocy **Ustawy z dnia 4 lutego 1994 r. o prawie autorskim i prawach pokrewnych**, Kodeksu cywilnego oraz konwencji międzynarodowych (w tym Konwencji berneńskiej).

- **Dozwolone bez zgody:** pobieranie i granie do własnego użytku osobistego (niekomercyjnego), poglądowe przeglądanie kodu na GitHubie oraz publikowanie zrzutów ekranu, recenzji, nagrań wideo z rozgrywki i krótkich cytatów **wyłącznie z podaniem autora**:
  `WROTA NAWII: Pieśń Popiołu i Bursztynu — Autor: hubizo (https://github.com/hubizo/Wrota-Nawii)`
- **Zabronione bez uprzedniej pisemnej zgody Autora:** sprzedaż i użycie komercyjne, kopiowanie, powielanie, ponowne publikowanie (reupload/mirror), rozpowszechnianie modyfikacji/utworów zależnych, usuwanie informacji o autorstwie oraz wykorzystywanie zasobów do trenowania modeli AI/ML (*TDM opt-out*).
- **Narzędzia i biblioteki zewnętrzne** użyte przy budowie projektu podlegają odrębnym licencjom swoich twórców.

Pełna treść regulaminu (PL + streszczenie EN) znajduje się w pliku **[LICENSE](LICENSE)**. Zapytania o zgodę na użycie komercyjne lub dystrybucję proszę kierować do autora przez repozytorium GitHub.
