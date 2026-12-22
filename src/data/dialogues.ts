import type { DialogueTree } from '../types/game';

export const DIALOGUES: Record<string, DialogueTree> = {
  // ==========================================================
  // GŁÓWNE POSTACIE W GRODZIE WISZNO
  // ==========================================================
  wszebor: {
    id: 'wszebor',
    startNode: 'intro',
    entryRules: [
      { condition: { flag: 'zlowieslaw_defeated' }, node: 'after_victory' },
      { condition: { flag: 'zlowieslaw_peace' }, node: 'after_victory' },
      { condition: { flag: 'barrows_unlocked' }, node: 'ready_barrows' },
      { condition: { questStatus: { id: 'main_znicz', status: 'active' } }, node: 'hub_active' },
    ],
    nodes: {
      intro: {
        id: 'intro',
        speaker: 'Wszebor',
        portraitId: 'npc_wszebor',
        voiceClipId: 'main_wszebor_intro',
        text: 'Podejdź bliżej do Znicza, wędrowcze. Czy czujesz? Dąb suchy jak kość, a płomień słabnie i błękitnieje, jakby go ktoś oddechem z Nawii owiewał.\n\nOd trzech nowiów widuję nad Wisłą błędne ogniki, a w noce bez wiatru z północnych kurhanów niesie się szept dawno spalonych rodów.',
        interjection: {
          companionId: 'dobroslawa',
          text: 'Mistrzu, rano w popiele znalazłam chłód lodu. To nie zwykły deszcz dusi ogień.',
        },
        choices: [
          {
            text: 'Co dokładnie dzieje się z naszym Zniczem? Powiedz wszystko, co wiesz.',
            next: 'explain_znicz',
            tag: '[Wątek główny]',
            effects: { startQuest: 'main_znicz', setFlag: 'talked_wszebor' },
          },
          {
            text: 'Jestem sługą Swarożyca i Peruna — przysięgam chronić ogień.',
            next: 'explain_znicz',
            condition: { deity: 'swarozyc' },
            tag: '[Wyznawca Swarożyca]',
            effects: { startQuest: 'main_znicz', setFlag: 'talked_wszebor', changeReputation: 8, giveAmber: 12 },
          },
          {
            text: 'Zajrzę najpierw do starszego Ziemowita i po osadzie.',
            next: null,
          },
        ],
      },
      explain_znicz: {
        id: 'explain_znicz',
        speaker: 'Wszebor',
        portraitId: 'npc_wszebor',
        text: 'Ktoś złamał równowagę trzech miejsc: w Świętym Gaju Peruna na zachodzie zgasła cisza, nad Brodem na Wiśle na wschodzie płacze Rusałka, a ze Szlaku Bursztynowego na południu zniknął rzeźbiony Idol Gromowładnego.\n\nZiemowit — nasz starszy — wie o kupcach i bandzie ze szlaku. Udaj się też na Polanę Dymarek na północy: tylko święte żelazo od Mścisława zdoła przełamać pieczęć Kurhanów.',
        choices: [
          {
            text: 'Czym jest Nawia i dlaczego ten człowiek czy duch jej pragnie?',
            next: 'lore_nawia',
            effects: { unlockCodex: 'lore_kurhany' },
          },
          {
            text: 'Czy wiesz, kto w grodzie może mi towarzyszyć w drodze?',
            next: 'companions_hint',
          },
          {
            text: 'Wyruszam niezwłocznie. Nie pozwolę, by Znicz zgasł.',
            next: null,
            effects: { advanceQuest: { id: 'main_znicz', stageIndex: 1, log: 'Wszebor wskazał Święty Gaj, Bród na Wiśle, Szlak Bursztynowy i Polanę Dymarek.' }, sound: 'quest' },
          },
        ],
      },
      lore_nawia: {
        id: 'lore_nawia',
        speaker: 'Wszebor',
        portraitId: 'npc_wszebor',
        text: 'Nawia to kraina popiołów i wód za rzeką zapomnienia, gdzie Weles strzeże dusz przodków. Gdy żywi składają im godną pamięć, dziady śpią spokojnie.\n\nLecz jeśli szaleniec złamie pieczęć i wedrze się między groby z cudzą krwią na rękach, chłód zaświatów zaleje nasze chaty i zasievy.',
        choices: [
          {
            text: 'Pora zająć się sprawą. Wrócę z wieściami.',
            next: null,
            effects: { advanceQuest: { id: 'main_znicz', stageIndex: 1 } },
          },
        ],
      },
      companions_hint: {
        id: 'companions_hint',
        speaker: 'Wszebor',
        portraitId: 'npc_wszebor',
        text: 'Przy bramie kręci się Boruta — ponury woj, ale ramię ma ze stali. Tutaj przy Zniczu modli się moja uczennica Dobrosława; przyda ci się jej dłoń i wiedza o ziołach. A na Szlaku Bursztynowym spotkasz Radosza, zwiadowcę bystrolistnego.',
        choices: [
          { text: 'Dobrze wiedzieć. Dziękuję, żerco.', next: null, effects: { advanceQuest: { id: 'main_znicz', stageIndex: 1 } } },
        ],
      },
      hub_active: {
        id: 'hub_active',
        speaker: 'Wszebor',
        portraitId: 'npc_wszebor',
        text: 'Znicz wciąż drży na wietrze. Co przynosisz z drogi?',
        choices: [
          {
            text: 'Odzyskałem dębowy Idol Peruna ze Szlaku Bursztynowego!',
            next: 'return_idol',
            condition: { hasItem: { id: 'figurka_peruna' }, notFlag: 'idol_returned' },
            tag: '[Oddaj Idol]',
            effects: {
              takeItem: { id: 'figurka_peruna' },
              setFlag: 'idol_returned',
              giveXp: 150,
              giveAmber: 35,
              changeReputation: 15,
              healParty: true,
              sound: 'quest',
            },
          },
          {
            text: 'Kto naprawdę stoi za klątwą, Wszeborze? Ślady ze szlaku i z Dymarek mówią o Złowiesławie — znasz go!',
            next: 'confess_past',
            condition: { anyFlags: ['idol_returned', 'kuba_spared', 'sabotage_solved', 'barrows_unlocked'], notFlag: 'wszebor_confessed_zlowieslaw' },
            tag: '[Tajemnica]',
          },
          {
            text: 'Opowiedz mi jeszcze raz, dokąd powinienem się udać.',
            next: 'explain_znicz',
          },
          {
            text: 'Proszę o błogosławieństwo przed wyprawą.',
            next: 'bless',
            effects: { healParty: true, sound: 'heal' },
          },
          { text: 'Muszę już ruszać.', next: null },
        ],
      },
      return_idol: {
        id: 'return_idol',
        speaker: 'Wszebor',
        portraitId: 'npc_wszebor',
        text: 'Bogowie łaskawi! Patrz, jak płomień wystrzelił, gdy tylko poczuł dąb Peruna!\n\nTo jednak dopiero połowa dzieła. Prawdziwe zło gnieździ się na północy — na Polanie Dymarek wytop święte żelazo u Mścisława i otwórz drogę do Kurhanów Przodków.',
        choices: [
          {
            text: 'Ruszam na Polanę Dymarek po Kamień Zniczowy.',
            next: null,
            effects: { advanceQuest: { id: 'main_znicz', stageIndex: 3, log: 'Idol Peruna wrócił na swoje miejsce. Kolejny cel: Polana Dymarek.' } },
          },
        ],
      },
      bless: {
        id: 'bless',
        speaker: 'Wszebor',
        portraitId: 'npc_wszebor',
        text: 'Niech popiół Znicza obmyje wasze rany, a Perun i Mokosz prowadzą was bezpiecznie przez mrok.',
        choices: [{ text: 'Dziękujemy, żerco.', next: null }],
      },
      ready_barrows: {
        id: 'ready_barrows',
        speaker: 'Wszebor',
        portraitId: 'npc_wszebor',
        text: 'Masz Kamień Zniczowy i żelazo wykute w ogniu Swarożyca. Bramy Nawii na północy stoją już otworem — ruszaj do Kurhanów Przodków i zakończ to, co zaczął Złowiesław!',
        choices: [
          {
            text: 'Zanim wyruszę: kim naprawdę jest Złowiesław? Wyjaw prawdę, Wszeborze!',
            next: 'confess_past',
            condition: { notFlag: 'wszebor_confessed_zlowieslaw' },
            tag: '[Tajemnica]',
          },
          { text: 'Pobłogosław naszą drużynę przed finałową bitwą.', next: 'bless', effects: { healParty: true, sound: 'heal' } },
          { text: 'Już ruszamy.', next: null },
        ],
      },
      confess_past: {
        id: 'confess_past',
        speaker: 'Wszebor',
        portraitId: 'npc_wszebor',
        voiceClipId: 'main_wszebor_confess',
        text: 'Nie chciałem nigdy wypowiadać tego imienia przy Zniczu...\n\nZłowiesław nazywał się kiedyś **Sławomir**. Był moim najzdolniejszym uczniem. Dwanaście zim temu południowi łupieżcy spalili graniczną strażnicę nad Wisłą — zginęli jego bliscy i starszy brat Boruty. Starszyzna nie posłała pomocy ze strachu o cały gród. Sławomir poprzysiągł, że sięgnie po moc Nawii, by już nikt nie podpalił naszych chat. Wygnałem go w noc Dziadów.',
        interjection: {
          companionId: 'dobroslawa',
          text: 'Mistrzu... więc to dlatego nigdy nie wymawiałeś imienia swojego pierwszego ucznia przy Zniczu.',
        },
        choices: [
          {
            text: 'Dziękuję za prawdę. Gdy stanę w Kurhanach, wezwę go imieniem Sławomira.',
            next: null,
            effects: {
              setFlag: 'wszebor_confessed_zlowieslaw',
              unlockCodex: 'lore_zlowieslaw',
              giveXp: 90,
              changeTrust: { companionId: 'dobroslawa', delta: 10 },
              sound: 'spirit',
            },
          },
          {
            text: 'Współczuję mu, ale nic nie usprawiedliwia klątwy i śmierci niewinnych.',
            next: null,
            effects: {
              setFlag: 'wszebor_confessed_zlowieslaw',
              unlockCodex: 'lore_zlowieslaw',
              giveXp: 90,
              changeTrust: { companionId: 'boruta', delta: 10 },
              sound: 'spirit',
            },
          },
        ],
      },
      after_victory: {
        id: 'after_victory',
        speaker: 'Wszebor',
        portraitId: 'npc_wszebor',
        text: 'Znicz płonie wysokim, złocistym płomieniem! Całe Wiszno będzie śpiewać pieśń o twoim rodzie przez pokolenia.',
        choices: [{ text: 'Chwała przodkom.', next: null }],
      },
    },
  },

  ziemowit: {
    id: 'ziemowit',
    startNode: 'intro',
    nodes: {
      intro: {
        id: 'intro',
        speaker: 'Ziemowit',
        portraitId: 'npc_ziemowit',
        voiceClipId: 'main_ziemowit_intro',
        text: 'Witaj pod dębowym dachem Wiszna. Jako starszy grodu muszę myśleć o palisadzie, żniwach i o tym, żeby rzymskie denary nie przyciągnęły na nas nieszczęścia.\n\nOd kiedy banda Gniewka rozbiła obóz na Szlaku Bursztynowym, nikt nie przejeżdża bezpiecznie.',
        choices: [
          {
            text: 'Przynoszę dowody, że rzymski kupiec Lucjusz przemycał nasze święte idole!',
            next: 'smuggling_report',
            condition: { hasItem: { id: 'list_lucjusza' }, notFlag: 'lucjusz_reported' },
            tag: '[Oddaj dowód]',
            effects: {
              takeItem: { id: 'list_lucjusza' },
              setFlag: 'lucjusz_reported',
              changeReputation: 15,
              giveAmber: 45,
              giveDenars: 20,
              completeQuest: { id: 'kupiec_z_poludnia', outcome: 'Ujawniłeś przemyt Lucjusza przed starszym grodu Ziemowitem.', xp: 260, amber: 40 },
              sound: 'quest',
            },
          },
          {
            text: 'W trzcinach nad Brodem ukrywa się ranny zwiadowca Lugiów.',
            next: 'lug_report',
            condition: { questStatus: { id: 'dlug_krwi', status: 'active' }, notFlag: 'lug_gone' },
            tag: '[Wydaj Luga]',
            effects: {
              setFlag: ['lug_gone', 'lug_betrayed'],
              changeReputation: 5,
              giveAmber: 30,
              giveDenars: 15,
              completeQuest: { id: 'dlug_krwi', outcome: 'Wydałeś rannego Luga straży Wiszna.', xp: 180, amber: 30 },
            },
          },
          {
            text: 'Wszebor wyznał mi prawdę o Sławomirze i spalonej strażnicy sprzed dwunastu zim. Dlaczego gród nie posłał pomocy?',
            next: 'explain_raid',
            condition: { flag: 'wszebor_confessed_zlowieslaw', notFlag: 'ziemowit_explained_raid' },
            tag: '[Tajemnica]',
          },
          {
            text: 'Co wiesz o kupcu Lucjuszu i Szlaku Bursztynowym?',
            next: 'about_road',
            effects: { unlockCodex: 'lore_szlak' },
          },
          {
            text: 'Gdzie znajdę kowala i zielarkę?',
            next: 'village_guide',
          },
          { text: 'Bywaj, starszy.', next: null },
        ],
      },
      smuggling_report: {
        id: 'smuggling_report',
        speaker: 'Ziemowit',
        portraitId: 'npc_ziemowit',
        text: 'A więc ten gładkomówny Rzymianin kłamał nam prosto w twarz! Natychmiast wyślę straż, by zabezpieczyła jego wóz i odebrała święte dobra. Przyjmij tę zapłatę w imieniu całego rodu.',
        choices: [{ text: 'Uczciwość przede wszystkim.', next: null, effects: { unlockCodex: 'lore_spisek_szlaku' } }],
      },
      explain_raid: {
        id: 'explain_raid',
        speaker: 'Ziemowit',
        portraitId: 'npc_ziemowit',
        voiceClipId: 'main_ziemowit_raid',
        text: 'Ten ciężar noszę na barkach każdej zimy... W tamtą mroźną noc mieliśmy dwudziestu wojów i pełne chaty dzieci. Gdybym wyszedł w pole za graniczną strażnicę, łupieżcy spaliliby całe Wiszno.\n\nOcaliłem gród — ale straciliśmy Sławomira. I nigdy nie przestało mnie to boleć.',
        choices: [
          {
            text: 'Rozumiem twój wybór, starszy. Przywódca musi ważyć los wszystkich.',
            next: null,
            effects: { setFlag: 'ziemowit_explained_raid', changeFaction: { faction: 'wiszno', delta: 10 }, giveXp: 60 },
          },
          {
            text: 'Za wasze milczenie zapłacił dziś cały lud. Czas zakończyć tę winę.',
            next: null,
            effects: { setFlag: 'ziemowit_explained_raid', changeFaction: { faction: 'duchy', delta: 10 }, giveXp: 60 },
          },
        ],
      },
      lug_report: {
        id: 'lug_report',
        speaker: 'Ziemowit',
        portraitId: 'npc_ziemowit',
        text: 'Mądrze postąpiłeś. Związek Lugiów nie jest dziś naszym wrogiem, ale żaden obcy zwiadowca nie powinien kręcić się bez wiedzy grodu. Wyślę po niego drużynników.',
        choices: [{ text: 'Zrobiłem, co należało.', next: null }],
      },
      about_road: {
        id: 'about_road',
        speaker: 'Ziemowit',
        portraitId: 'npc_ziemowit',
        text: 'Lucjusz Waleriusz przywozi wino, brązowe naczynia i rzymskie miecze z Noricum. Handlujemy z nim od trzech lat, płaci srebrnymi denarami i lubi nasz żółty bursztyn znad morza.\n\nJeśli chcesz pomóc, zbadaj Szlak na południe od bramy — i miej oczy szeroko otwarte.',
        choices: [{ text: 'Zajmę się tym.', next: null }],
      },
      village_guide: {
        id: 'village_guide',
        speaker: 'Ziemowit',
        portraitId: 'npc_ziemowit',
        text: 'Kuźnia Bogumiła dymi na północny wschód od Znicza. Zielarka Jagna mieszka przy południowej palisadzie, gdzie suszy zioła. A jeśli brak ci towarzysza, porozmawiaj z Borutą i Dobrosławą na placu.',
        choices: [{ text: 'Dziękuję, starszy.', next: null }],
      },
    },
  },

  bogumil: {
    id: 'bogumil',
    startNode: 'intro',
    entryRules: [
      { condition: { flag: 'tadek_rescued', notFlag: 'bogumil_rewarded' }, node: 'tadek_saved' },
    ],
    nodes: {
      intro: {
        id: 'intro',
        speaker: 'Bogumił',
        portraitId: 'npc_bogumil',
        text: 'Kowadło stygnie, bracie, bo nie mam serca kuć. Mój syn Tadek poszedł po rudę darniową za Bród na Wiśle... i nie wrócił. Rybacy mówią, że wieczorem widzieli na mokradłach błędne ogniki.',
        choices: [
          {
            text: 'Pokaż mi swoją broń i pancerze.',
            next: null,
            tag: '[Handel]',
            effects: { openShop: 'bogumil' },
          },
          {
            text: 'Odnajdę Tadka na wschodnich mokradłach przy brodzie.',
            next: 'accept_son',
            condition: { questStatus: { id: 'syn_kowala', status: 'inactive' } },
            tag: '[Przyjmij zadanie]',
            effects: { startQuest: 'syn_kowala', sound: 'quest' },
          },
          {
            text: 'Skąd bierzecie żelazo do tych mieczy i grotów?',
            next: 'iron_lore',
            effects: { unlockCodex: 'craft_dymarki' },
          },
          { text: 'Trzymaj się, kowalu.', next: null },
        ],
      },
      accept_son: {
        id: 'accept_son',
        speaker: 'Bogumił',
        portraitId: 'npc_bogumil',
        text: 'Niech ci Perun dopomoże! Przepraw się przez drewnianą kładkę na Wiśle i poszukaj go wśród trzcin na południowym wschodzie. Jeśli Utopce go otoczyły, nie miej litości.',
        choices: [{ text: 'Przyprowadzę go całego.', next: null }],
      },
      tadek_saved: {
        id: 'tadek_saved',
        speaker: 'Bogumił',
        portraitId: 'npc_bogumil',
        text: 'Tadek już cały i zdrowy w chacie! Łzy mi same lecą na sadzę... Nie mam dość bursztynu, by ci zapłacić, ale weź te miecze, tarcze i dobrą fibulę z mojej najlepszej półki!',
        choices: [
          {
            text: 'Niech służy w zdrowiu, Bogumile. Pokaż, co jeszcze masz w kuźni.',
            next: null,
            effects: {
              setFlag: 'bogumil_rewarded',
              completeQuest: { id: 'syn_kowala', outcome: 'Ocaliłeś Tadka z bagien nad Wisłą i oddałeś go ojcu.', xp: 210, amber: 45, item: 'miecz_przeworski' },
              changeReputation: 12,
              openShop: 'bogumil',
              sound: 'quest',
            },
          },
        ],
      },
      iron_lore: {
        id: 'iron_lore',
        speaker: 'Bogumił',
        portraitId: 'npc_bogumil',
        text: 'Wszystko idzie z Polany Dymarek na północy. Mistrz Mścisław kopie rudę z łąk i topi ją w glinianych piecach z węglem drzewnym. Tylko coś ostatnio zaczęło się tam psuć — łupka pęka w rękach jak szkło.',
        choices: [{ text: 'Sprawdzę to, kiedy ruszę na północ.', next: null }],
      },
    },
  },

  jagna: {
    id: 'jagna',
    startNode: 'intro',
    nodes: {
      intro: {
        id: 'intro',
        speaker: 'Jagna',
        portraitId: 'npc_jagna',
        text: 'Pachnie u mnie bylicą, krwawnikiem i suszoną miętką. Czego szukasz — leku na ranę, czy odpowiedzi, której boją się starzy?',
        choices: [
          {
            text: 'Przyniosłem Kwiat Nocy ze wzgórza przy Dymarkach!',
            next: 'give_flower',
            condition: { hasItem: { id: 'kwiat_nocy' }, notFlag: 'kwiat_delivered' },
            tag: '[Oddaj Kwiat]',
            effects: {
              takeItem: { id: 'kwiat_nocy' },
              setFlag: 'kwiat_delivered',
              completeQuest: { id: 'kwiat_nocy', outcome: 'Dostarczyłeś Jagnie Kwiat Nocy z nawiedzonego wzgórza.', xp: 220, amber: 42, item: 'odwar_zywokost' },
              changeReputation: 10,
              sound: 'quest',
            },
          },
          {
            text: 'Pokaż mi swoje odwary, zioła i amulety.',
            next: null,
            tag: '[Handel]',
            effects: { openShop: 'jagna' },
          },
          {
            text: 'Czy potrzebujesz rzadkich ziół na nadchodzącą Noc Dziadów?',
            next: 'offer_flower',
            condition: { questStatus: { id: 'kwiat_nocy', status: 'inactive' } },
            tag: '[Przyjmij zadanie]',
            effects: { startQuest: 'kwiat_nocy', sound: 'quest' },
          },
          {
            text: 'Podreperujesz rany mojej drużyny?',
            next: 'heal_team',
            condition: { hasAmber: 10 },
            tag: '[10 bursztynów]',
            effects: { takeAmber: 10, healParty: true, sound: 'heal' },
          },
          { text: 'Bądź zdrowa, zielarko.', next: null },
        ],
      },
      offer_flower: {
        id: 'offer_flower',
        speaker: 'Jagna',
        portraitId: 'npc_jagna',
        text: 'Oj tak! Na zalesionym wzgórzu na północny zachód od Polany Dymarek rośnie Kwiat Nocy. Strzeże go jednak dwuduszna Strzyga. Weź kadzidło jałowcowe i nie daj się zaskoczyć.',
        choices: [{ text: 'Przyniosę ten kwiat.', next: null, effects: { unlockCodex: 'beast_strzyga' } }],
      },
      give_flower: {
        id: 'give_flower',
        speaker: 'Jagna',
        portraitId: 'npc_jagna',
        text: 'Błękitne płatki jeszcze lśnią! Zrobię z tego maść, która ochroni dzieci grodu przed złym wiatrem. A dla ciebie mam swój najlepszy balsam z żywokostu i mieszek bursztynu.',
        choices: [{ text: 'Na zdrowie grodu.', next: null }],
      },
      heal_team: {
        id: 'heal_team',
        speaker: 'Jagna',
        portraitId: 'npc_jagna',
        text: 'Usiądźcie przy piecyku. Ten napar szybko wyciągnie gorączkę i zamknie rozcięcia.',
        choices: [{ text: 'Dziękujemy.', next: null }],
      },
    },
  },

  milorad: {
    id: 'milorad',
    startNode: 'intro',
    nodes: {
      intro: {
        id: 'intro',
        speaker: 'Milorad',
        portraitId: 'npc_milorad',
        text: 'Palce pamiętają każdą strunę, choć oczy od zimy spowija mgła... Lecz rabusie ze Szlaku Bursztynowego zabrali moje lipowe gęśle z głową sokoła. Jakże mam wyśpiewać pieśń dla dziadów bez głosu drewna?',
        choices: [
          {
            text: 'Znalazłem twoje gęśle w obozie bandy Gniewka. Oto one.',
            next: 'return_gesle',
            condition: { hasItem: { id: 'gesle_milorada' }, notFlag: 'gesle_returned' },
            tag: '[Oddaj gęśle]',
            effects: {
              takeItem: { id: 'gesle_milorada' },
              setFlag: 'gesle_returned',
              completeQuest: { id: 'piesn_geslarza', outcome: 'Odzyskałeś święte gęśle ślepego pieśniarza Milorada.', xp: 200, amber: 35, item: 'pierscien_welesa' },
              changeReputation: 12,
              unlockCodex: 'craft_gesle',
              sound: 'spirit',
            },
          },
          {
            text: 'Odszukam twoje gęśle na Szlaku Bursztynowym.',
            next: 'accept_gesle',
            condition: { questStatus: { id: 'piesn_geslarza', status: 'inactive' } },
            tag: '[Przyjmij zadanie]',
            effects: { startQuest: 'piesn_geslarza', sound: 'quest' },
          },
          {
            text: 'Opowiedz mi o dawnych pieśniach Wenedów.',
            next: 'lore_songs',
            effects: { unlockCodex: 'craft_gesle' },
          },
          { text: 'Bywaj w zdrowiu, pieśniarzu.', next: null },
        ],
      },
      accept_gesle: {
        id: 'accept_gesle',
        speaker: 'Milorad',
        portraitId: 'npc_milorad',
        text: 'Weles cię wynagrodzi, wnuku. Kto szanuje pieśń, ten nie ginie w pamięci rodu nawet po śmierci.',
        choices: [{ text: 'Wrócę z nimi.', next: null }],
      },
      return_gesle: {
        id: 'return_gesle',
        speaker: 'Milorad',
        portraitId: 'npc_milorad',
        text: 'Słyszysz ten dźwięk? Lipa nie zapomniała mojej dłoni! Weź ten miedziany pierścień — wyciszysz nim trwogę Nawii, gdy zejdziesz pod kurhany.',
        choices: [{ text: 'Zagraj pieśń dla Znicza, Miloradzie.', next: null }],
      },
      lore_songs: {
        id: 'lore_songs',
        speaker: 'Milorad',
        portraitId: 'npc_milorad',
        text: 'Śpiewamy o pierwszym dębie, co niebo podparł, o braciach, co szli wzdłuż Wisły aż po słone morze, i o ogniu, który nigdy nie miał zgasnąć. Pamięć to jedyna tarcza, której rdza nie zje.',
        choices: [{ text: 'Piękne słowa.', next: null }],
      },
    },
  },

  radomila: {
    id: 'radomila',
    startNode: 'intro',
    nodes: {
      intro: {
        id: 'intro',
        speaker: 'Radomiła',
        portraitId: 'npc_radomila',
        text: 'O Mokoszy, Matko Ziemio... wody w studni ubywa każdego dnia! Sąsiedzi kłócą się, że to urok rzucony przez zły ród, zamiast wspólnie złożyć czystą ofiarę.',
        choices: [
          {
            text: 'Mam czystą wodę źródlaną i zioła z siedmiu łąk. Odprawmy obrzęd.',
            next: 'complete_well',
            condition: { hasItem: { id: 'dzban_swiety' }, notFlag: 'well_blessed' },
            tag: '[Złóż ofiarę]',
            effects: {
              takeItem: { id: 'dzban_swiety' },
              setFlag: 'well_blessed',
              changeFaction: { faction: 'wiszno', delta: 20 },
              changeTrust: { companionId: 'dobroslawa', delta: 12 },
              completeQuest: { id: 'ofiara_mokoszy', outcome: 'Oczyściłeś studnię w Wisznie ofiarą dla Matki Ziemi Mokoszy.', xp: 190, amber: 40 },
              changeReputation: 14,
              healParty: true,
              sound: 'heal',
            },
          },
          {
            text: 'Pomogę ci. Gdzie szukać wody dla Mokoszy?',
            next: 'accept_well',
            condition: { questStatus: { id: 'ofiara_mokoszy', status: 'inactive' } },
            tag: '[Przyjmij zadanie]',
            effects: { startQuest: 'ofiara_mokoszy', sound: 'quest' },
          },
          {
            text: 'Niech żyjący pamiętają o pokoju — pomodlę się z tobą.',
            next: null,
            condition: { deity: 'mokosz' },
            showIfLocked: true,
            tag: '[Wyznawca Mokoszy]',
            effects: { changeReputation: 5, sound: 'water' as 'heal' },
          },
          { text: 'Oby wróciła woda, gospodyni.', next: null },
        ],
      },
      accept_well: {
        id: 'accept_well',
        speaker: 'Radomiła',
        portraitId: 'npc_radomila',
        text: 'Przy kapliczce nad Brodem na Wiśle stoi święte źródło — weź stamtąd gliniany dzban czystej wody. Zioła rosną też w Świętym Gaju, choć już sama woda uratuje studnię.',
        choices: [{ text: 'Przyniosę ją.', next: null }],
      },
      complete_well: {
        id: 'complete_well',
        speaker: 'Radomiła',
        portraitId: 'npc_radomila',
        text: 'Patrzcie, ludzie! Woda zaszumiała w głębi studni! Dwie skłócone rodziny już niosą białe płótno w podzięce. Dziękuję ci z całego serca, wędrowcze.',
        choices: [{ text: 'Niech Mokosz sprzyja Wisznu.', next: null }],
      },
    },
  },

  // ==========================================================
  // TOWARZYSZE DO ZREKRUTOWANIA
  // ==========================================================
  recruit_boruta: {
    id: 'recruit_boruta',
    startNode: 'intro',
    nodes: {
      intro: {
        id: 'intro',
        speaker: 'Boruta',
        portraitId: 'comp_boruta',
        voiceClipId: 'main_boruta_recruit',
        text: 'Spoglądasz, jakbym ci był coś winien. Nazywam się Boruta. Gdy ogień zabrał strażnicę mego brata nad Wisłą, wszyscy ruszyli szukać winnych wśród duchów. Ja wiem, że za klątwą stoi człowiek.\n\nPotrzebujesz tarczy przy swoim boku?',
        choices: [
          {
            text: 'Tak, Boruto. Dołącz do mnie — staniemy razem przeciw mrokowi.',
            next: 'joined',
            effects: { recruitCompanion: 'boruta', startQuest: 'proba_druzyny', sound: 'horn' },
          },
          {
            text: 'Opowiedz o swoim bracie.',
            next: 'brother',
          },
          { text: 'Może później.', next: null },
        ],
      },
      brother: {
        id: 'brother',
        speaker: 'Boruta',
        portraitId: 'comp_boruta',
        text: 'Strzegł transportu bursztynu. Mówią, że rabusie ze Szlaku albo ludzie Złowiesława zabrali jego żelazny puklerz. Jeśli go kiedyś znajdziemy, oddam mu cześć jak należy.',
        choices: [
          {
            text: 'Odnajdziemy go razem. Chodź ze mną.',
            next: 'joined',
            effects: { recruitCompanion: 'boruta', startQuest: 'proba_druzyny', sound: 'horn' },
          },
          { text: 'Będę pamiętał.', next: null },
        ],
      },
      joined: {
        id: 'joined',
        speaker: 'Boruta',
        portraitId: 'comp_boruta',
        text: 'Zatem ruszamy! Mój topór „Dębołom” już dawno nie zaznał uczciwej roboty.',
        choices: [{ text: 'Witaj w drużynie.', next: null }],
      },
    },
  },

  recruit_dobroslawa: {
    id: 'recruit_dobroslawa',
    startNode: 'intro',
    nodes: {
      intro: {
        id: 'intro',
        speaker: 'Dobrosława',
        portraitId: 'comp_dobroslawa',
        voiceClipId: 'main_dobroslawa_recruit',
        text: 'Wszebor powiedział mi, że ruszasz badać gaśnięcie Znicza. Nie możesz iść bez kogoś, kto rozumie mowę popiołów i potrafi opatrzyć rany od nawiańskiego żelaza. Zabierzesz mnie ze sobą?',
        choices: [
          {
            text: 'Twoja mądrość i obrzędy będą bezcenne. Chodź ze mną.',
            next: 'joined',
            effects: { recruitCompanion: 'dobroslawa', sound: 'spirit' },
          },
          { text: 'Na razie pójdę sam.', next: null },
        ],
      },
      joined: {
        id: 'joined',
        speaker: 'Dobrosława',
        portraitId: 'comp_dobroslawa',
        text: 'Niech Mokosz otuli nasze kroki rosą. Jestem gotowa.',
        choices: [{ text: 'W drogę.', next: null }],
      },
    },
  },

  recruit_radosz: {
    id: 'recruit_radosz',
    startNode: 'intro',
    nodes: {
      intro: {
        id: 'intro',
        speaker: 'Radosz',
        portraitId: 'comp_radosz',
        voiceClipId: 'main_radosz_recruit',
        text: 'Psst! Schowaj się za krzakiem, jeśli nie chcesz, żeby łucznicy Gniewka cię wypatrzyli. Jestem Radosz — znam każdą ścieżkę między Wisłą a Dunajem.\n\nJeśli idziesz rozgonić tę hałastrę na szlaku i pod kurhanami, weź łucznika.',
        choices: [
          {
            text: 'Dobre oko zawsze się przyda. Dołącz do drużyny.',
            next: 'joined',
            effects: { recruitCompanion: 'radosz', sound: 'quest' },
          },
          { text: 'Poradzę sobie sam.', next: null },
        ],
      },
      joined: {
        id: 'joined',
        speaker: 'Radosz',
        portraitId: 'comp_radosz',
        text: 'Rozsądny wybór! Tylko pamiętaj — złoto i rzymskie wino dzielimy uczciwie.',
        choices: [{ text: 'Umowa stoi.', next: null }],
      },
    },
  },

  // ==========================================================
  // ŚWIĘTY GAJ PERUNA
  // ==========================================================
  jarogniew: {
    id: 'jarogniew',
    startNode: 'intro',
    entryRules: [
      { condition: { flag: 'leszy_peace', notFlag: 'gaj_rewarded' }, node: 'done_peace' },
      { condition: { flag: 'leszy_dead', notFlag: 'gaj_rewarded' }, node: 'done_kill' },
    ],
    nodes: {
      intro: {
        id: 'intro',
        speaker: 'Jarogniew',
        portraitId: 'npc_woodcutter',
        text: 'Stój! Nie idź dalej bez topora. W Świętym Gaju przebudził się Leszy — połamał nam wozy i przepędził ludzi. A palisada grodu potrzebuje belek przed zimą!',
        choices: [
          {
            text: 'Porozmawiam z Leszym albo go przepędzę.',
            next: 'accepted',
            condition: { questStatus: { id: 'glos_debu', status: 'inactive' } },
            tag: '[Przyjmij zadanie]',
            effects: { startQuest: 'glos_debu', unlockCodex: 'beast_leszy', sound: 'quest' },
          },
          {
            text: 'Dlaczego duch boru właśnie teraz się rozgniewał?',
            next: 'why_angry',
          },
          { text: 'Dziękuję za przestrogę.', next: null },
        ],
      },
      why_angry: {
        id: 'why_angry',
        speaker: 'Jarogniew',
        portraitId: 'npc_woodcutter',
        text: 'Kilka nocy temu kręcili się tu obcy ludzie w płaszczach ze szlaku. Zrąbali stary święty dąb i ukradli dębową figurkę Peruna. Może Leszy myśli, że to my...',
        choices: [
          {
            text: 'Zaraz to wyjaśnię. Wrócę z wieściami.',
            next: null,
            effects: { startQuest: 'glos_debu', sound: 'quest' },
          },
        ],
      },
      accepted: {
        id: 'accepted',
        speaker: 'Jarogniew',
        portraitId: 'npc_woodcutter',
        text: 'Polana z posągiem Peruna leży na zachodzie. Uważaj na wilki — od kilku dni wyją jak w środku zimy.',
        choices: [{ text: 'Ruszam.', next: null }],
      },
      done_peace: {
        id: 'done_peace',
        speaker: 'Jarogniew',
        portraitId: 'npc_woodcutter',
        text: 'A więc Leszy zgodził się oddać nam wiatrołomy i uschnięte sosny, jeśli zostawimy żywe dęby! To najmądrzejszy układ, jaki pamiętam. Weź ten łuk z cisowej gałęzi!',
        choices: [
          {
            text: 'Puszcza i gród znów żyją w zgodzie.',
            next: null,
            effects: {
              setFlag: 'gaj_rewarded',
              completeQuest: { id: 'glos_debu', outcome: 'Zawarłeś pokój między drwalami Wiszna a Leszym.', xp: 250, amber: 40, item: 'luk_puszczy' },
              changeReputation: 15,
              sound: 'quest',
            },
          },
        ],
      },
      done_kill: {
        id: 'done_kill',
        speaker: 'Jarogniew',
        portraitId: 'npc_woodcutter',
        text: 'Zabiłeś ducha boru... Las ucichł tak dziwnie, aż ciarki przechodzą. Ale ludzie mogą rąbać drewno. Oto obiecana zapłata.',
        choices: [
          {
            text: 'Zrobiłem, co trzeba dla bezpieczeństwa palisady.',
            next: null,
            effects: {
              setFlag: 'gaj_rewarded',
              completeQuest: { id: 'glos_debu', outcome: 'Pokonałeś Leszego siłą, oddając gaj drwalom.', xp: 240, amber: 45, item: 'luk_puszczy' },
              changeReputation: -5,
            },
          },
        ],
      },
    },
  },

  leszy: {
    id: 'leszy',
    startNode: 'intro',
    entryRules: [
      { condition: { flag: 'leszy_peace' }, node: 'peace_after' },
    ],
    nodes: {
      intro: {
        id: 'intro',
        speaker: 'Leszy',
        portraitId: 'npc_leszy',
        voiceClipId: 'main_leszy_intro',
        text: 'Krew dębów kapie na mech, śmiertelniku! Przyszliście po więcej drewna, czy przyszliście zapytać, kto wyrwał serce tego kręgu — figurkę Gromowładnego?',
        interjection: {
          companionId: 'dobroslawa',
          text: 'Wstrzymaj dłoń, zanim sięgniesz po broń. Ten duch broni zranionego gaju — spróbujmy go wysłuchać.',
        },
        choices: [
          {
            text: '[Mądrość 12+] Nie my skradliśmy idola. Przekażę drwalom, by brali tylko suche pnie.',
            next: 'peace',
            condition: { statCheck: { stat: 'wis', min: 12 } },
            showIfLocked: true,
            tag: '[Mądrość 12+]',
            effects: { setFlag: 'leszy_peace', changeFaction: { faction: 'duchy', delta: 25 }, changeTrust: { companionId: 'dobroslawa', delta: 15 }, giveItem: { id: 'znak_leszego' }, changeReputation: 10, giveXp: 140, sound: 'spirit' },
          },
          {
            text: '[Wyznawca Peruna / Welesa] Przysięgam na święte przymierze, że zwrócę idola i ochronię gaje.',
            next: 'peace',
            condition: { anyFlags: ['talked_wszebor'] },
            tag: '[Przysięga]',
            effects: { setFlag: 'leszy_peace', giveItem: { id: 'znak_leszego' }, giveXp: 110, sound: 'spirit' },
          },
          {
            text: 'Ofiaruję ci dzban syconego miodu w imieniu rodu.',
            next: 'peace',
            condition: { hasItem: { id: 'miod_sycony' } },
            tag: '[Ofiara: Miód]',
            effects: { takeItem: { id: 'miod_sycony' }, setFlag: 'leszy_peace', giveItem: { id: 'znak_leszego' }, giveXp: 130, sound: 'spirit' },
          },
          {
            text: 'Zejdź nam z drogi, leśny upiorze! (Walka)',
            next: null,
            tag: '[Atak]',
            effects: { makeEnemiesHostile: ['gj_leszy_enemy'] },
          },
        ],
      },
      peace: {
        id: 'peace',
        speaker: 'Leszy',
        portraitId: 'npc_leszy',
        text: 'Twój głos pachnie prawdą, nie żywicą kłamstwa. Zabierz tę gałąź na znak rozejmu — i idź na południe, na Szlak Bursztynowy. Tam czarni kupcy i rabusie kryją skradziony dąb Peruna.',
        choices: [{ text: 'Dziękuję, panie puszczy.', next: null, effects: { advanceQuest: { id: 'main_znicz', stageIndex: 2, log: 'Leszy potwierdził, że skradziony idol Peruna znajduje się na Szlaku Bursztynowym.' } } }],
      },
      peace_after: {
        id: 'peace_after',
        speaker: 'Leszy',
        portraitId: 'npc_leszy',
        text: 'Wilki znają twój zapach i nie tkną cię. Strzeż się jednak mgły na północy.',
        choices: [{ text: 'Bywaj w pokoju.', next: null }],
      },
    },
  },

  // ==========================================================
  // BRÓD NA WIŚLE
  // ==========================================================
  slawek: {
    id: 'slawek',
    startNode: 'intro',
    entryRules: [
      { condition: { flag: 'rusalka_peace', notFlag: 'slawek_rewarded' }, node: 'done' },
      { condition: { flag: 'rusalka_gone', notFlag: 'slawek_rewarded' }, node: 'done' },
    ],
    nodes: {
      intro: {
        id: 'intro',
        speaker: 'Sławek',
        portraitId: 'npc_fisher',
        text: 'Woda niby spokojna, a już trzecią łódź wciągnęła pod wiry! Pod wierzbami na wschodnim brzegu płacze Rusałka Marzanna. Mówi, że nie da spokoju rybakom, dopóki nie odzyska bursztynowych łez — swojego naszyjnika.',
        choices: [
          {
            text: 'Poszukam jej naszyjnika i uspokoję rzekę.',
            next: 'accepted',
            condition: { questStatus: { id: 'lzy_rusalki', status: 'inactive' } },
            tag: '[Przyjmij zadanie]',
            effects: { startQuest: 'lzy_rusalki', unlockCodex: 'beast_rusalka', sound: 'quest' },
          },
          {
            text: 'Czy widziałeś młodego Tadka, syna kowala?',
            next: 'about_tadek',
          },
          { text: 'Oby woda się uspokoiła.', next: null },
        ],
      },
      accepted: {
        id: 'accepted',
        speaker: 'Sławek',
        portraitId: 'npc_fisher',
        text: 'W zeszłym tygodniu jakiś obcy przemytnik kręcił się przy wschodniej łodzi i zostawił okutą skrzynię. Zajrzyj tam, albo porozmawiaj z samą Marzanną pod wierzbą!',
        choices: [{ text: 'Zaraz się tym zajmę.', next: null }],
      },
      about_tadek: {
        id: 'about_tadek',
        speaker: 'Sławek',
        portraitId: 'npc_fisher',
        text: 'Przeszedł przez kładkę szukać rudy darniowej w południowo-wschodnich trzcinach. Nie wrócił — jeśli chcesz mu pomóc, weź włócznię na Utopce.',
        choices: [{ text: 'Dziękuję za trop.', next: null }],
      },
      done: {
        id: 'done',
        speaker: 'Sławek',
        portraitId: 'npc_fisher',
        text: 'Wisła znowu cicha jak sen! Ryby same skaczą do sieci. Weź garść bursztynów od naszej osady rybackiej!',
        choices: [
          {
            text: 'Dziękuję, Sławku. Bezpiecznego połowu.',
            next: null,
            effects: {
              setFlag: 'slawek_rewarded',
              completeQuest: { id: 'lzy_rusalki', outcome: 'Uspokoiłeś wody Brodu na Wiśle.', xp: 220, amber: 45 },
              changeReputation: 12,
              sound: 'quest',
            },
          },
        ],
      },
    },
  },

  rusalka: {
    id: 'rusalka',
    startNode: 'intro',
    entryRules: [
      { condition: { flag: 'rusalka_peace' }, node: 'peace_after' },
    ],
    nodes: {
      intro: {
        id: 'intro',
        speaker: 'Marzanna',
        portraitId: 'npc_rusalka',
        voiceClipId: 'main_rusalka_intro',
        text: 'Zimna woda obmywa moją żałobę... Ten łotrzyk ze Szlaku zabrał moje bursztynowe łzy. Przynosisz mi je, śmiertelniku, czy przyszliście dręczyć zmarłą pannę?',
        interjection: {
          companionId: 'dobroslawa',
          text: 'Słychać żal, nie złość. Zwróćmy jej spokój albo przemówmy do jej pamięci.',
        },
        choices: [
          {
            text: 'Odzyskałem twój naszyjnik ze skrytki przemytników. Oddaję go tobie.',
            next: 'peace',
            condition: { hasItem: { id: 'naszyjnik_rusalki' } },
            tag: '[Oddaj naszyjnik]',
            effects: { takeItem: { id: 'naszyjnik_rusalki' }, setFlag: 'rusalka_peace', changeFaction: { faction: 'duchy', delta: 20 }, giveXp: 150, changeReputation: 12, sound: 'spirit' },
          },
          {
            text: '[Cześć 12+] Twoja klątwa rani niewinnych rybaków. Daj im spokój, a odnajdziemy winnego.',
            next: 'peace',
            condition: { statCheck: { stat: 'cha', min: 12 } },
            showIfLocked: true,
            tag: '[Cześć 12+]',
            effects: { setFlag: 'rusalka_peace', giveXp: 120, sound: 'spirit' },
          },
          {
            text: 'Koniec tego płaczu — znikaj z rzeki! (Walka)',
            next: null,
            tag: '[Atak]',
            effects: { makeEnemiesHostile: ['br_rusalka_enemy'] },
          },
          { text: 'Wrócę, gdy znajdę twój naszyjnik.', next: null },
        ],
      },
      peace: {
        id: 'peace',
        speaker: 'Marzanna',
        portraitId: 'npc_rusalka',
        text: 'Ciepło... jak w dzień mego wesela. Niechaj rybacy spokojnie ciągną łodzie. Pamiętaj też: złowrogi żerca z północy nie spocznie, póki święte żelazo z Dymarek nie przetnie jego uroku.',
        choices: [{ text: 'Spoczywaj w ciszy, Marzanno.', next: null }],
      },
      peace_after: {
        id: 'peace_after',
        speaker: 'Marzanna',
        portraitId: 'npc_rusalka',
        text: 'Woda sprzyja tym, którzy szanują pamięć.',
        choices: [{ text: 'Bywaj.', next: null }],
      },
    },
  },

  weleslaw_lug: {
    id: 'weleslaw_lug',
    startNode: 'intro',
    nodes: {
      intro: {
        id: 'intro',
        speaker: 'Welesław',
        portraitId: 'npc_lug',
        text: 'Nie krzycz... krwawię z ramienia. Jestem zwiadowcą Lugiów, ale nie idę z wojną przeciw Wisznu. Widzieliśmy obcy oddział, który ciągnął od południa w stronę Kurhanów.',
        choices: [
          {
            text: 'Dam ci odwar z krwawnika i opatrzymy ranę. Zawrzemy rozejm.',
            next: 'healed',
            condition: { hasItem: { id: 'odwar_krwawnik' } },
            tag: '[Daj odwar]',
            effects: {
              takeItem: { id: 'odwar_krwawnik' },
              setFlag: ['lug_gone', 'lug_helped'],
              changeFaction: { faction: 'lugiowie', delta: 30 },
              completeQuest: { id: 'dlug_krwi', outcome: 'Wyleczyłeś zwiadowcę Lugiów i zyskałeś sojusznika.', xp: 210, amber: 30, denars: 20 },
              changeReputation: 10,
              unlockCodex: 'lore_lugiowie',
              sound: 'heal',
            },
          },
          {
            text: 'Zostaniesz tu, aż doniosę o tobie starszemu Ziemowitowi.',
            next: null,
            effects: { startQuest: 'dlug_krwi', unlockCodex: 'lore_lugiowie' },
          },
          { text: 'Oby bogowie cię ochronili.', next: null, effects: { startQuest: 'dlug_krwi' } },
        ],
      },
      healed: {
        id: 'healed',
        speaker: 'Welesław',
        portraitId: 'npc_lug',
        text: 'Lugiowie pamiętają dług krwi i dług łaski. Przyjmij srebrne denary — i strzeż się Złowiesława. To on przekupił ludzi ze Szlaku Bursztynowego.',
        choices: [{ text: 'Bezpiecznej drogi do swoich.', next: null }],
      },
    },
  },

  tadek: {
    id: 'tadek',
    startNode: 'intro',
    nodes: {
      intro: {
        id: 'intro',
        speaker: 'Tadek',
        portraitId: 'npc_tadek',
        text: 'Dzięki bogom! Myślałem, że Utopce mnie już wciągną w bagno! Znalazłem tylko trochę rudy darniowej, ale droga z powrotem była odcięta.',
        choices: [
          {
            text: 'Uciekaj kładką do Grodu Wiszno — ojciec już odchodzi od zmysłów!',
            next: null,
            effects: {
              setFlag: 'tadek_rescued',
              advanceQuest: { id: 'syn_kowala', stageIndex: 2, log: 'Ocaliłeś Tadka na bagnach. Wróć do kowala Bogumiła w Wisznie.' },
              giveXp: 90,
              sound: 'quest',
            },
          },
        ],
      },
    },
  },

  // ==========================================================
  // SZLAK BURSZTYNOWY
  // ==========================================================
  lucjusz: {
    id: 'lucjusz',
    startNode: 'intro',
    nodes: {
      intro: {
        id: 'intro',
        speaker: 'Lucjusz Waleriusz',
        portraitId: 'npc_roman',
        voiceClipId: 'main_lucjusz_intro',
        text: 'Salve, podróżniku! Droga z Noricum przez Panonię długa i pełna błota, a tu jeszcze banda Gniewka zagradza trakt na południe. Chcesz handlować, czy pomóc mi otworzyć szlak?',
        choices: [
          {
            text: 'Pokaż mi towary z Imperium.',
            next: null,
            tag: '[Handel]',
            effects: { openShop: 'lucjusz' },
          },
          {
            text: 'Zajmę się bandą Gniewka. Czego potrzebujesz?',
            next: 'offer_bandits',
            condition: { questStatus: { id: 'kupiec_z_poludnia', status: 'inactive' } },
            tag: '[Przyjmij zadanie]',
            effects: { startQuest: 'kupiec_z_poludnia', sound: 'quest' },
          },
          {
            text: 'Znalazłem twoją woskowaną tabliczkę! Przemycałeś nasze święte idole!',
            next: 'confront',
            condition: { hasItem: { id: 'list_lucjusza' } },
            tag: '[Konfrontacja]',
            effects: { changeReputation: 8 },
          },
          {
            text: 'Rozprawiłem się z bandą Gniewka — szlak jest wolny.',
            next: 'bandits_done',
            condition: { anyFlags: ['bandits_dead', 'bandits_peace'], notFlag: 'lucjusz_paid' },
            effects: {
              setFlag: 'lucjusz_paid',
              changeFaction: { faction: 'szlak', delta: 25 },
              completeQuest: { id: 'kupiec_z_poludnia', outcome: 'Otworzyłeś Szlak Bursztynowy dla karawany Lucjusza.', xp: 240, amber: 40, denars: 35 },
              sound: 'amber',
            },
          },
          { text: 'Vale, kupcze.', next: null },
        ],
      },
      offer_bandits: {
        id: 'offer_bandits',
        speaker: 'Lucjusz Waleriusz',
        portraitId: 'npc_roman',
        text: 'Odsuń Gniewka ze szlaku — mieczem albo srebrnym denarem, wszystko mi jedno. Zapłacę uczciwie w rzymskim srebrze i bursztynie.',
        choices: [{ text: 'Zaraz z nim porozmawiam.', next: null }],
      },
      confront: {
        id: 'confront',
        speaker: 'Lucjusz Waleriusz',
        portraitId: 'npc_roman',
        text: 'Ciszej, na Jowisza! Taki już kupiecki los — w Akwilei płacą garścią srebra za osobliwości z północy! Jeśli zachowasz to dla siebie, dam ci 50 bursztynów i 25 denarów!',
        choices: [
          {
            text: 'Biorę zapłatę i milczę.',
            next: null,
            effects: {
              takeItem: { id: 'list_lucjusza' },
              setFlag: ['lucjusz_bribed', 'lucjusz_paid'],
              giveAmber: 50,
              giveDenars: 25,
              changeReputation: -15,
              completeQuest: { id: 'kupiec_z_poludnia', outcome: 'Przyjąłeś łapówkę Lucjusza za milczenie o przemycie.', xp: 210, amber: 25 },
              sound: 'amber',
            },
          },
          {
            text: 'Zaniesię ten dowód prosto do starszego Ziemowita w Wisznie!',
            next: null,
          },
        ],
      },
      bandits_done: {
        id: 'bandits_done',
        speaker: 'Lucjusz Waleriusz',
        portraitId: 'npc_roman',
        text: 'Doskonała robota! Trakt wolny. Przyjmij sakiewkę denarów i bursztynu — i zajrzyj do moich towarów, mam świetną spathę z Noricum.',
        choices: [{ text: 'Bywaj, Lucjuszu.', next: null }],
      },
    },
  },

  gniewko: {
    id: 'gniewko',
    startNode: 'intro',
    entryRules: [
      { condition: { flag: 'bandits_peace' }, node: 'peace_after' },
    ],
    nodes: {
      intro: {
        id: 'intro',
        speaker: 'Gniewko',
        portraitId: 'npc_bandit',
        voiceClipId: 'main_gniewko_intro',
        text: 'Stój! Przejście przez nasz trakt kosztuje. Rzymski kupiec płaci albo czeka, aż mu wozy zgniją. A ty — masz srebro, czy chcesz powąchać żelazo?',
        choices: [
          {
            text: '[Cześć 13+] Przepuść kupca i oddaj skradzione relikwie, a nie przelejemy krwi.',
            next: 'peace',
            condition: { statCheck: { stat: 'cha', min: 13 } },
            tag: '[Cześć 13+]',
            effects: {
              setFlag: 'bandits_peace',
              giveItem: { id: 'figurka_peruna' },
              giveXp: 150,
              sound: 'quest',
            },
          },
          {
            text: 'Zapłacę 30 bursztynów za spokojne przejście i zwrot gęśli.',
            next: 'peace',
            condition: { hasAmber: 30 },
            tag: '[30 bursztynów]',
            effects: {
              takeAmber: 30,
              setFlag: 'bandits_peace',
              giveItem: { id: 'gesle_milorada' },
              giveXp: 100,
              sound: 'amber',
            },
          },
          {
            text: 'Twoje żarty właśnie się skończyły! (Walka)',
            next: null,
            tag: '[Atak]',
            effects: { makeEnemiesHostile: ['sz_bandit_3', 'sz_bandit_1', 'sz_bandit_2', 'sz_archer_1'] },
          },
        ],
      },
      peace: {
        id: 'peace',
        speaker: 'Gniewko',
        portraitId: 'npc_bandit',
        text: 'Niech będzie — nie warto kłaść głowy dla starego drewna i paru denarów. Ten blady człowiek w czarnym płaszczu z północy zapłacił nam za kradzież Idola Peruna, ale ja nie piszę się na jego upiory. Szlak wolny.',
        choices: [{ text: 'Mądra decyzja.', next: null, effects: { unlockCodex: 'lore_spisek_szlaku' } }],
      },
      peace_after: {
        id: 'peace_after',
        speaker: 'Gniewko',
        portraitId: 'npc_bandit',
        text: 'Szlak jest otwarty. Ruszajcie dalej.',
        choices: [{ text: 'Bywaj.', next: null }],
      },
    },
  },

  // ==========================================================
  // POLANA DYMAREK
  // ==========================================================
  mscislaw: {
    id: 'mscislaw',
    startNode: 'intro',
    entryRules: [
      { condition: { flag: 'barrows_unlocked' }, node: 'after_forge' },
    ],
    nodes: {
      intro: {
        id: 'intro',
        speaker: 'Mścisław',
        portraitId: 'npc_mscislaw',
        text: 'A niech to dunder świśnie! Kolejna dymarka pękła, a łupka żelaza sypie się jak popiół! Ludzie gadają, że rozeźliliśmy Domowika, ale ja czuję w tym ludzką złość.\n\nZresztą... tyś od Wszebora? Po święte żelazo przeciw Złowiesławowi?',
        interjection: {
          companionId: 'boruta',
          text: 'Dobre żelazo to połowa zwycięstwa. Przyjrzyjmy się beczkom przy mielerzu — mój nos rzadko się myli.',
        },
        choices: [
          {
            text: 'Tak! Zbadam piece dymarkowe i pomogę ci wykuć broń na Kurhany.',
            next: 'accept_iron',
            condition: { questStatus: { id: 'kwasne_zelazo', status: 'inactive' } },
            tag: '[Przyjmij zadanie]',
            effects: { startQuest: 'kwasne_zelazo', unlockCodex: 'beast_domowik', sound: 'quest' },
          },
          {
            text: 'Słyszałem o Pieczarze Strzygi pod wzgórzem — zająć się nią?',
            next: 'accept_leze',
            condition: { questStatus: { id: 'cien_pieczary', status: 'inactive' }, notFlag: 'leze_strzyga_dead' },
            tag: '[Przyjmij zadanie]',
            effects: { startQuest: 'cien_pieczary', unlockCodex: 'beast_strzyga', sound: 'quest' },
          },
          {
            text: 'Matka Strzyg w Pieczarze padła! Hutnicy mogą pracować spokojnie.',
            next: 'leze_done',
            condition: { flag: 'leze_strzyga_dead', notFlag: 'leze_rewarded' },
            tag: '[Oddaj zadanie]',
            effects: {
              setFlag: 'leze_rewarded',
              changeFaction: { faction: 'wiszno', delta: 15 },
              changeTrust: { companionId: 'boruta', delta: 12 },
              completeQuest: {
                id: 'cien_pieczary',
                outcome: 'Zgładziłeś Matkę Strzyg w Pieczarze pod Polaną Dymarek.',
                xp: 280,
                amber: 65,
                denars: 20,
                item: 'wlocznia_dymarkowa',
              },
              sound: 'horn',
            },
          },
          {
            text: 'Pokaż mi wyroby z dymarki.',
            next: null,
            tag: '[Handel]',
            effects: { openShop: 'mscislaw' },
          },
          {
            text: 'Znalazłem worek z wilczą solą przy mielerzu! Kuba sypał ją do pieców!',
            next: 'solved',
            condition: { hasItem: { id: 'dowod_sabotazu' } },
            tag: '[Oddaj dowód]',
            effects: {
              takeItem: { id: 'dowod_sabotazu' },
              setFlag: ['sabotage_solved', 'barrows_unlocked'],
              giveItem: { id: 'klucz_kurhanu' },
              unlockZone: 'kurhany',
              advanceQuest: { id: 'main_znicz', stageIndex: 4, log: 'Otrzymałeś Kamień Zniczowy i Świętą Włócznię Popielną. Droga do Kurhanów Przodków stoi otworem!' },
              completeQuest: { id: 'kwasne_zelazo', outcome: 'Wykryłeś sabotaż przy mielerzu i ocaliłeś wytop świętego żelaza.', xp: 280, amber: 55, item: 'wlocznia_swaroga' },
              sound: 'horn',
            },
          },
          {
            text: 'Znam obrzęd Swarożyca — poświęcę piec chlebem i kadzidłem.',
            next: 'solved',
            condition: { hasItem: { id: 'kadzidlo_jalowiec' } },
            tag: '[Obrzęd ognia]',
            effects: {
              takeItem: { id: 'kadzidlo_jalowiec' },
              setFlag: ['domowik_appeased', 'barrows_unlocked'],
              giveItem: { id: 'klucz_kurhanu' },
              unlockZone: 'kurhany',
              advanceQuest: { id: 'main_znicz', stageIndex: 4, log: 'Domowik przebłagany, a święte żelazo wykute! Droga do Kurhanów otwarta.' },
              completeQuest: { id: 'kwasne_zelazo', outcome: 'Przebłagałeś Domowika kadzidłem i oczyściłeś dymarkę.', xp: 270, amber: 50, item: 'wlocznia_swaroga' },
              sound: 'horn',
            },
          },
          { text: 'Wrócę niedługo.', next: null },
        ],
      },
      accept_iron: {
        id: 'accept_iron',
        speaker: 'Mścisław',
        portraitId: 'npc_mscislaw',
        text: 'Zajrzyj do beczek przy mielerzu węglarza Kuby i pogadaj ze starymi hutnikami. Albo — jeśli masz kadzidło jałowcowe — odpraw obrzęd przebłagalny dla Domowika. Jak tylko dymarka zapłonie czystym żarem, wykuję ci Świętą Włócznię Popielną i oddam Kamień Zniczowy do Kurhanów!',
        choices: [{ text: 'Zaraz to sprawdzę.', next: null }],
      },
      solved: {
        id: 'solved',
        speaker: 'Mścisław',
        portraitId: 'npc_mscislaw',
        text: 'Patrz na ten ogień! Czyste, jasne złoto jak za dni Swarożyca!\n\nBierz Świętą Włócznię Popielną oraz Kamień Zniczowy. Brama do Kurhanów Przodków na północy otworzy się przed tobą. Niech ci bogowie sprzyjają w walce ze Złowiesławem!',
        choices: [{ text: 'Dziękuję, mistrzu. Nie zawiodę grodu.', next: null }],
      },
      after_forge: {
        id: 'after_forge',
        speaker: 'Mścisław',
        portraitId: 'npc_mscislaw',
        text: 'Dymarki znów śpiewają jak dawniej. Droga na północ do Kurhanów jest otwarta — czas zakończyć tę klątwę!',
        choices: [
          {
            text: 'Słyszałem o Pieczarze Strzygi pod wzgórzem — zająć się nią?',
            next: 'accept_leze',
            condition: { questStatus: { id: 'cien_pieczary', status: 'inactive' }, notFlag: 'leze_strzyga_dead' },
            tag: '[Przyjmij zadanie]',
            effects: { startQuest: 'cien_pieczary', unlockCodex: 'beast_strzyga', sound: 'quest' },
          },
          {
            text: 'Matka Strzyg w Pieczarze padła! Hutnicy mogą pracować spokojnie.',
            next: 'leze_done',
            condition: { flag: 'leze_strzyga_dead', notFlag: 'leze_rewarded' },
            tag: '[Oddaj zadanie]',
            effects: {
              setFlag: 'leze_rewarded',
              changeFaction: { faction: 'wiszno', delta: 15 },
              changeTrust: { companionId: 'boruta', delta: 12 },
              completeQuest: {
                id: 'cien_pieczary',
                outcome: 'Zgładziłeś Matkę Strzyg w Pieczarze pod Polaną Dymarek.',
                xp: 280,
                amber: 65,
                denars: 20,
                item: 'wlocznia_dymarkowa',
              },
              sound: 'horn',
            },
          },
          { text: 'Pokaż towary z kuźni.', next: null, tag: '[Handel]', effects: { openShop: 'mscislaw' } },
          { text: 'Do zobaczenia po zwycięstwie.', next: null },
        ],
      },
      accept_leze: {
        id: 'accept_leze',
        speaker: 'Mścisław',
        portraitId: 'npc_mscislaw',
        text: 'Pod północno-zachodnim wzgórzem zionie Pieczara Strzygi. Moi węglarze nie chcą tamtędy chodzić po zmroku. Zgładź Matkę Strzyg, a oddam ci najlepszą włócznię dymarkową i mieszek bursztynów!',
        choices: [{ text: 'Oczyszczę tę pieczarę.', next: null }],
      },
      leze_done: {
        id: 'leze_done',
        speaker: 'Mścisław',
        portraitId: 'npc_mscislaw',
        text: 'Niech ci Perun błogosławi! Wreszcie żaden potwór nie wyje nad naszymi mielerzami. Weź tę włócznię dymarkową i dobrze zasłużoną zapłatę!',
        choices: [{ text: 'Niech dymarki płoną jasno.', next: null }],
      },
    },
  },

  kuba_weglarz: {
    id: 'kuba_weglarz',
    startNode: 'intro',
    nodes: {
      intro: {
        id: 'intro',
        speaker: 'Kuba',
        portraitId: 'npc_woodcutter',
        text: 'Węgiel drzewny się dymi, ręce czarne od sadzy... Czego chcesz od prostego węglarza?',
        choices: [
          {
            text: 'Wiem o worku z wilczą solą przy twoim mielerzu. Gadaj, kto ci zapłacił!',
            next: 'confess',
            condition: { hasItem: { id: 'dowod_sabotazu' } },
            tag: '[Przesłuchanie]',
          },
          { text: 'Czy widziałeś coś dziwnego przy piecach?', next: 'hint' },
          { text: 'Spokojnej pracy.', next: null },
        ],
      },
      hint: {
        id: 'hint',
        speaker: 'Kuba',
        portraitId: 'npc_woodcutter',
        text: 'Nic nie wiem! Po zachodzie słońca tylko jakiś obcy w czarnym płaszczu kręcił się koło beczek. Nic więcej nie mówię, bo mi gardło poderżną...',
        choices: [{ text: 'Zajrzę do tych beczek.', next: null }],
      },
      confess: {
        id: 'confess',
        speaker: 'Kuba',
        portraitId: 'npc_woodcutter',
        text: 'Nie bij! To człowiek z północy, Złowiesław! Kazał psuć wytop, żeby Wiszno nie miało świętego żelaza przeciw jego upiorom! Mówił, że jak nie pomogę, spali moją chatę...',
        choices: [
          { text: 'Zostawiam cię pod okiem Mścisława. Więcej nie grzesz przeciw rodowi.', next: null, effects: { setFlag: 'kuba_spared', changeReputation: 8, unlockCodex: 'lore_zlowieslaw' } },
        ],
      },
    },
  },

  // ==========================================================
  // KURHANY PRZODKÓW — FINAŁ Z ZŁOWIESŁAWEM (SŁAWOMIREM)
  // ==========================================================
  zlowieslaw: {
    id: 'zlowieslaw',
    startNode: 'intro',
    nodes: {
      intro: {
        id: 'intro',
        speaker: 'Złowiesław',
        portraitId: 'npc_zlowieslaw',
        voiceClipId: 'main_zlowieslaw_intro',
        text: 'Tak więc pieski Wszebora doszły aż tutaj... ze świętym żelazem w dłoniach!\n\nNie pojmujecie niczego! Nasze plemiona słabną, a z południa ciągną rzymskie orły. Pragnę jedynie przebudzić duchy naszych przodków z Nawii, by już nikt nie odważył się spalić naszych grodów!',
        interjection: {
          companionId: 'boruta',
          text: 'Kłamiesz! Moja strażnica spłonęła przez twoje klątwy i twoje upiory!',
        },
        choices: [
          {
            text: '[Imię: Sławomir] Przestań się kryć za popiołem, Sławomirze! Wiem o spalonej strażnicy i przysiędze sprzed dwunastu zim.',
            next: 'confront_slawomir',
            condition: { flag: 'wszebor_confessed_zlowieslaw' },
            tag: '[Prawda o przeszłości]',
          },
          {
            text: 'Dlaczego zatrułeś dymarki i ukradłeś Idola Peruna, skoro twierdzisz, że bronisz plemion?',
            next: 'ask_truth',
          },
          {
            text: '[Mądrość 14+ / Wyznawca Welesa] Szaleńcze! Przodkowie niosą pokój, nie gniew! Zamknijmy Bramę razem.',
            next: 'peace_ending',
            condition: { statCheck: { stat: 'wis', min: 14 } },
            showIfLocked: true,
            tag: '[Mądrość 14+]',
            effects: { setFlag: 'zlowieslaw_peace', changeReputation: 25 },
          },
          {
            text: '[Cześć 14+] Żywy lud obroni się bez martwej armii. Złóż Kamień Zniczowy i odpokutuj.',
            next: 'peace_ending',
            condition: { statCheck: { stat: 'cha', min: 14 } },
            showIfLocked: true,
            tag: '[Cześć 14+]',
            effects: { setFlag: 'zlowieslaw_peace', changeReputation: 20 },
          },
          {
            text: 'Przyniosłeś tylko śmierć i chłód! Czas zakończyć twoją pieśń, Złowiesławie! (Walka)',
            next: null,
            tag: '[Walka Finałowa]',
            effects: { makeEnemiesHostile: ['kr_zlowieslaw_boss', 'kr_bies_1', 'kr_shaman_1'] },
          },
          {
            text: 'Złożę ci przysięgę — przekaż mi władzę nad Zniczem i Bramą Nawii.',
            next: 'dark_ending',
            tag: '[Mroczny Wybór]',
            effects: { setFlag: ['zlowieslaw_peace', 'ending_dark_pact'], changeReputation: -40 },
          },
        ],
      },
      ask_truth: {
        id: 'ask_truth',
        speaker: 'Złowiesław',
        portraitId: 'npc_zlowieslaw',
        text: 'Bo miękkie żelazo i ślepe modlitwy nie zatrzymają legionu! Gdy dwanaście zim temu ogień trawił strażnicę, wszyscy patrzyli w drugą stronę. Jeśli mam uratować ten lud, muszę najpierw zmusić go do przebudzenia!',
        choices: [
          {
            text: '[Imię: Sławomir] Sławomirze... Wszebor opowiedział mi o tamtej nocy. Nie musisz iść w mrok sam.',
            next: 'confront_slawomir',
            condition: { flag: 'wszebor_confessed_zlowieslaw' },
            tag: '[Prawda o przeszłości]',
          },
          {
            text: 'Strach uczynił cię wrogiem własnych braci. (Walka Finałowa)',
            next: null,
            tag: '[Walka Finałowa]',
            effects: { makeEnemiesHostile: ['kr_zlowieslaw_boss', 'kr_bies_1', 'kr_shaman_1'] },
          },
          {
            text: 'Przekonam cię, byśmy zamknęli Bramę w pokoju.',
            next: 'intro',
          },
        ],
      },
      confront_slawomir: {
        id: 'confront_slawomir',
        speaker: 'Sławomir (Złowiesław)',
        portraitId: 'npc_zlowieslaw',
        voiceClipId: 'main_zlowieslaw_slawomir',
        text: 'Nie... od dwunastu zim nikt nie nazwał mnie tym imieniem.\n\nDłoń mu drży, a turkusowa mgła wokół kręgu na moment cichnie. Przez maskę popiołu widać zmęczonego człowieka, który stracił wszystko i zapomniał, jak wrócić do domu.',
        interjection: {
          companionId: 'dobroslawa',
          text: 'Ogień Znicza jeszcze go pamięta! Wezwij go do powrotu — to ostatnia chwila!',
        },
        choices: [
          {
            text: '[Odkupienie Sławomira] Złam pieczęć popiołu i wróć z nami do Wiszna. Przodkowie wybaczają tym, którzy wracają do światła.',
            next: 'redemption_ending',
            condition: { anyFlags: ['dobro_heard_truth', 'boruta_heard_truth', 'leszy_peace', 'rusalka_peace', 'lug_helped'] },
            tag: '[Sojusz / Prawda]',
            effects: { setFlag: ['zlowieslaw_peace', 'slawomir_redeemed'], changeReputation: 35, unlockCodex: 'lore_przymierze_wenedow' },
          },
          {
            text: '[Mądrość 11+] Wróć jako żywy, Sławomirze — nie jako cień Nawii.',
            next: 'redemption_ending',
            condition: { statCheck: { stat: 'wis', min: 11 } },
            showIfLocked: true,
            tag: '[Mądrość 11+]',
            effects: { setFlag: ['zlowieslaw_peace', 'slawomir_redeemed'], changeReputation: 35, unlockCodex: 'lore_przymierze_wenedow' },
          },
          {
            text: '[Cześć 11+] Wiszno potrzebuje twego serca, nie martwej armii.',
            next: 'redemption_ending',
            condition: { statCheck: { stat: 'cha', min: 11 } },
            showIfLocked: true,
            tag: '[Cześć 11+]',
            effects: { setFlag: ['zlowieslaw_peace', 'slawomir_redeemed'], changeReputation: 35, unlockCodex: 'lore_przymierze_wenedow' },
          },
          {
            text: 'Za późno na przebaczenie — odpowiesz za krew i klątwę! (Walka)',
            next: null,
            tag: '[Walka Finałowa]',
            effects: { makeEnemiesHostile: ['kr_zlowieslaw_boss', 'kr_bies_1', 'kr_shaman_1'] },
          },
        ],
      },
      redemption_ending: {
        id: 'redemption_ending',
        speaker: 'Sławomir',
        portraitId: 'npc_zlowieslaw',
        voiceClipId: 'main_zlowieslaw_redemption',
        text: 'Dym i popiół opadają... Słyszę szum lipy na placu w Wisznie.\n\nZłamie swą laskę popiołu o kamień i podaje ci **Serce Bursztynowe**: „Zabierz ten żar, przyjacielu. Pójdę za tobą do Wszebora... choćby miał mnie osądzić cały ród.”',
        choices: [
          {
            text: 'Wróćmy razem do płonącego Znicza. (Zakończenie: Świt Przebaczenia)',
            next: null,
            effects: {
              completeQuest: { id: 'main_znicz', outcome: 'Ocaliłeś Sławomira (Złowiesława) i przywróciłeś światło Znicza przez przebaczenie.', xp: 750, amber: 150 },
              triggerEpilogue: 'redemption',
              sound: 'spirit',
            },
          },
        ],
      },
      peace_ending: {
        id: 'peace_ending',
        speaker: 'Złowiesław',
        portraitId: 'npc_zlowieslaw',
        text: 'Ciszej... słyszę ich. Mój brat... moja matka... mówią, że nie chcą wracać do świata popiołu jako potwory.\n\nWeź Serce Bursztynowe i odnów płomień Znicza. A mnie pozwól zostać tutaj — jako strażnikowi ciszy między Jawią a Nawią.',
        choices: [
          {
            text: 'Niech zapadnie pokój między żywymi a zmarłymi. (Zakończ grę)',
            next: null,
            effects: {
              completeQuest: { id: 'main_znicz', outcome: 'Przekonałeś Złowiesława i pojednałeś Jawię z Nawią.', xp: 600, amber: 120 },
              unlockCodex: 'lore_przymierze_wenedow',
              triggerEpilogue: 'harmony',
              sound: 'spirit',
            },
          },
        ],
      },
      dark_ending: {
        id: 'dark_ending',
        speaker: 'Złowiesław',
        portraitId: 'npc_zlowieslaw',
        text: 'A zatem jesteś godnym następcą... Poczuj chłód bursztynowego cienia. Nikt nie przekroczy granic naszych borów bez naszej zgody!',
        choices: [
          {
            text: 'Przejmij władzę nad Bramą Nawii. (Mroczne zakończenie)',
            next: null,
            effects: {
              completeQuest: { id: 'main_znicz', outcome: 'Przejąłeś pieczęć Nawii i zostałeś cichym władcą kurhanów.', xp: 600, amber: 150 },
              triggerEpilogue: 'shadow',
              sound: 'spirit',
            },
          },
        ],
      },
    },
  },

  // ==========================================================
  // DIALOGI PRZECHODNIÓW I MIESZKAŃCÓW (żywy świat)
  // ==========================================================
  passerby_guard: {
    id: 'passerby_guard',
    startNode: 'intro',
    nodes: {
      intro: {
        id: 'intro',
        speaker: 'Strażnik grodu',
        portraitId: 'npc_guard',
        text: 'Stój pewnie na nogach, wędrowcze. W dzień spokojnie, ale po zmroku z lasu słychać dziwne wycie — nie wilcze, tylko jakby ludzkie.',
        choices: [
          { text: 'Jakieś wieści ze szlaku albo znad Wisły?', next: 'rumor' },
          { text: 'Trzymajcie wartę. Bywaj.', next: null },
        ],
      },
      rumor: {
        id: 'rumor',
        speaker: 'Strażnik grodu',
        portraitId: 'npc_guard',
        text: 'Bolek mówił, że banda Gniewka rozstawiła zasieki na Szlaku Bursztynowym. A od strony Brodu rybacy klną na Rusałkę. Mnie tam nie ciągnie ani w jedną, ani w drugą stronę.',
        choices: [{ text: 'Chwała ci za przestrogę.', next: null }],
      },
    },
  },

  passerby_villager: {
    id: 'passerby_villager',
    startNode: 'intro',
    entryRules: [
      { condition: { flag: 'well_blessed' }, node: 'after_well' },
    ],
    nodes: {
      intro: {
        id: 'intro',
        speaker: 'Mieszkanka Wiszna',
        portraitId: 'npc_woman',
        text: 'Niech ci bogowie sprzyjają. Zboże już w ziarnach, ale ludzie się boją — mówią, że jak Znicz zgaśnie, zima nie odejdzie przez trzy lata.',
        choices: [
          { text: 'Plotki w osadzie? Co mówią sąsiedzi?', next: 'gossip' },
          { text: 'Bądźcie dobrej myśli.', next: null },
        ],
      },
      gossip: {
        id: 'gossip',
        speaker: 'Mieszkanka Wiszna',
        portraitId: 'npc_woman',
        text: 'Podobno ten rzymski kupiec płaci srebrem nie tylko za bursztyn. A stary Milorad wciąż siedzi przy ogniu i płacze po swoich gęślach.',
        choices: [{ text: 'Złote słowo, zapamiętam.', next: null }],
      },
      after_well: {
        id: 'after_well',
        speaker: 'Mieszkanka Wiszna',
        portraitId: 'npc_woman',
        text: 'Słyszałeś? Studnia znowu pełna! Ludzie gadają o tobie przy każdym piecu.',
        choices: [{ text: 'Niech Mokosz wam błogosławi.', next: null }],
      },
    },
  },

  passerby_merchant: {
    id: 'passerby_merchant',
    startNode: 'intro',
    nodes: {
      intro: {
        id: 'intro',
        speaker: 'Przemko',
        portraitId: 'npc_merchant',
        text: 'Piękny bursztyn znad zimnego morza! Miód, chleb, łuki i lekkie kubraki! Zapłacisz jantarem albo rzymskim denarem!',
        choices: [
          { text: 'Pokaż, co masz na straganie.', next: null, tag: '[Handel]', effects: { openShop: 'przechodzien_przemko' } },
          { text: 'Jak idzie handel na Szlaku?', next: 'trade_lore' },
          { text: 'Może następnym razem.', next: null },
        ],
      },
      trade_lore: {
        id: 'trade_lore',
        speaker: 'Przemko',
        portraitId: 'npc_merchant',
        text: 'Płynie od nas bursztyn, futra i miód, wracają wino, szklane paciorki i dobre miecze z Noricum. Tylko odkąd rozbójnicy siedzą na trakcie, każdy wóz to jak rzut kośćmi przed Welesem.',
        choices: [{ text: 'Popatrzę na towary.', next: null, effects: { openShop: 'przechodzien_przemko' } }, { text: 'Bywaj.', next: null }],
      },
    },
  },

  passerby_traveler: {
    id: 'passerby_traveler',
    startNode: 'intro',
    nodes: {
      intro: {
        id: 'intro',
        speaker: 'Wędrowny woźnica',
        portraitId: 'npc_traveler',
        text: 'Buty mam już przetarte od Wisły po Wartę. Dziwne rzeczy się dzieją — ptaki odleciały o księżyc za wcześnie, a nad kurhanami nocą tańczą sine ogniki.',
        choices: [
          { text: 'Masz jakąś radę dla podróżnika?', next: 'tip' },
          { text: 'Szczęśliwej drogi.', next: null },
        ],
      },
      tip: {
        id: 'tip',
        speaker: 'Wędrowny woźnica',
        portraitId: 'npc_traveler',
        text: 'Rozpalaj ognisko tylko w pewnych miejscach i zawsze miej przy sobie krwawnik albo żywokost. A gdy walczysz z kilkoma wrogami, zatrzymaj chwilę myśli (Spacja) i uderz pierw w łuczników.',
        choices: [{ text: 'Mądrze prawisz — bywaj zdrów!', next: null }],
      },
    },
  },

  passerby_woodcutter: {
    id: 'passerby_woodcutter',
    startNode: 'intro',
    nodes: {
      intro: {
        id: 'intro',
        speaker: 'Maciej',
        portraitId: 'npc_traveler',
        text: 'Cios siekiery w zdrowy dąb brzmi inaczej od trzech dni — jakby drzewo jęczało. Powiedz Jarogniewowi, jak się dogadasz z Leszym.',
        choices: [{ text: 'Zrobię to.', next: null }],
      },
    },
  },

  passerby_fisher: {
    id: 'passerby_fisher',
    startNode: 'intro',
    nodes: {
      intro: {
        id: 'intro',
        speaker: 'Tomko',
        portraitId: 'npc_traveler',
        text: 'Kładka trzeszczy, ale trzyma. Tylko po drugiej stronie rzeki nie podchodź do głębokich trzcin bez tarczy i włóczni.',
        choices: [{ text: 'Zapamiętam.', next: null }],
      },
    },
  },

  passerby_smelter: {
    id: 'passerby_smelter',
    startNode: 'intro',
    nodes: {
      intro: {
        id: 'intro',
        speaker: 'Stach',
        portraitId: 'npc_guard',
        text: 'Ciężki fach ten wytop! Całą noc dmiesz w dysze, aż ci w oczach czerwono, a rano łupka pęka. Mówię ci, coś siedzi przy mielerzu.',
        choices: [{ text: 'Zbadam mielerz.', next: null }],
      },
    },
  },

  // ==========================================================
  // ROZMOWY Z ZREKRUTOWANYMI TOWARZYSZAMI
  // ==========================================================
  talk_boruta: {
    id: 'talk_boruta',
    startNode: 'intro',
    nodes: {
      intro: {
        id: 'intro',
        speaker: 'Boruta',
        portraitId: 'comp_boruta',
        text: 'Mój topór „Dębołom” zawsze gotowy. Chcesz omówić szyk, albo masz wieści o strażnicy mego brata?',
        choices: [
          {
            text: 'Znalazłem puklerz twego brata! Oddaję ci go, Boruto.',
            next: 'shield_given',
            condition: { hasItem: { id: 'medal_boruty' }, notFlag: 'boruta_quest_done' },
            tag: '[Wątek towarzysza]',
            effects: {
              takeItem: { id: 'medal_boruty' },
              setFlag: 'boruta_quest_done',
              completeQuest: {
                id: 'proba_druzyny',
                outcome: 'Oddałeś Borucie puklerz poległego brata i dopełniliście przysięgi krwi.',
                xp: 280,
                amber: 55,
                item: 'zbroja_bursztynowa',
              },
              changeReputation: 12,
              healParty: true,
              sound: 'horn',
            },
          },
          {
            text: 'Boruto — Złowiesław to Sławomir. Tej nocy stracił bliskich przy tej samej strażnicy, co twój brat.',
            next: 'truth_slawomir',
            condition: { flag: 'wszebor_confessed_zlowieslaw', notFlag: 'boruta_heard_truth' },
            tag: '[Tajemnica]',
          },
          {
            text: 'Co sądzisz o naszych obecnych przeciwnikach?',
            next: 'tactics',
          },
          {
            text: 'Ruszamy dalej, bracie.',
            next: null,
          },
        ],
      },
      shield_given: {
        id: 'shield_given',
        speaker: 'Boruta',
        portraitId: 'comp_boruta',
        text: 'Niech mnie piorun... to znak naszego rodu, cały w sadzy i rdzy. Dzięki ci, przyjacielu. Teraz mój brat może wreszcie zasnąć spokojnie w Nawii.\n\nWeź tę bursztynową skórnię ze starego skarbca mego rodu. Nikt bardziej na nią nie zasłużył.',
        choices: [{ text: 'Chwała przodkom. Idziemy dalej.', next: null }],
      },
      tactics: {
        id: 'tactics',
        speaker: 'Boruta',
        portraitId: 'comp_boruta',
        text: 'Uderzaj z klinem albo tarczą z przodu. Ja biorę na siebie cięższe ciosy, a łucznicy i obrzędy niech wykańczają szeptuchów i łuczników z tyłu. Pamiętaj o Spacji — lepiej pomyśleć niż krwawić!',
        choices: [{ text: 'Dobrze gadasz.', next: null }],
      },
      truth_slawomir: {
        id: 'truth_slawomir',
        speaker: 'Boruta',
        portraitId: 'comp_boruta',
        text: 'Czekaj... Sławomir? Pamiętam młodego żercę, który niósł wodę rannym, zanim wybuchł pożar... Szlag by to. Gniew i żal potrafią złamać nawet najlepszego człowieka.\n\nJeśli w Kurhanach zechcesz spróbować go uratować — nie podniosę topora, dopóki pierwszy nie uderzy.',
        choices: [
          {
            text: 'Dzięki ci, Boruto. Potrzeba wielkiej siły, żeby wybrać sprawiedliwość ponad zemstę.',
            next: null,
            effects: { setFlag: 'boruta_heard_truth', changeTrust: { companionId: 'boruta', delta: 15 }, giveXp: 70, sound: 'horn' },
          },
        ],
      },
    },
  },

  talk_dobroslawa: {
    id: 'talk_dobroslawa',
    startNode: 'intro',
    nodes: {
      intro: {
        id: 'intro',
        speaker: 'Dobrosława',
        portraitId: 'comp_dobroslawa',
        text: 'Słyszysz, jak ziemia oddycha pod stopami? W każdej z krain duchy mówią innym głosem — trzeba tylko umieć słuchać.',
        choices: [
          {
            text: 'Opowiedz mi o dawnych obrzędach i bóstwach.',
            next: 'lore',
          },
          {
            text: 'Dotrzymaliśmy przysięgi wobec Świętego Gaju i Mokoszy — przebudź moc Znicza!',
            next: 'master_rite',
            condition: { anyFlags: ['leszy_peace', 'well_blessed'], notFlag: 'dobro_master_unlocked' },
            tag: '[Zadanie towarzyszki]',
            effects: {
              setFlag: 'dobro_master_unlocked',
              grantAbility: { companionId: 'dobroslawa', abilityId: 'blask_znicza' },
              changeTrust: { companionId: 'dobroslawa', delta: 25 },
              completeQuest: { id: 'tajemnica_znicza', outcome: 'Dobrosława przebudziła mistrzowski obrzęd „Blask Świętego Znicza”.', xp: 240, amber: 40 },
              sound: 'spirit',
            },
          },
          {
            text: 'Dobrosławo, Wszebor wyznał mi prawdę o Sławomirze. Jak go dosięgnąć w Kurhanach?',
            next: 'truth_slawomir',
            condition: { flag: 'wszebor_confessed_zlowieslaw', notFlag: 'dobro_heard_truth' },
            tag: '[Tajemnica]',
          },
          {
            text: 'Rzuć okiem na nasze rany, Dobrosławo.',
            next: 'heal',
            condition: { notFlag: 'dobro_heal_cooldown' },
            effects: { healParty: true, sound: 'heal' },
          },
          { text: 'Bądź czujna w drodze.', next: null },
        ],
      },
      lore: {
        id: 'lore',
        speaker: 'Dobrosława',
        portraitId: 'comp_dobroslawa',
        text: 'Gdy zbliżasz się do świętego posągu Peruna, Welesa czy Mokoszy — albo do samego Znicza — możesz złożyć drobną ofiarę lub pomodlić się, naciskając prawy przycisk myszy lub klawisz E. Bogowie nie pozostawiają czci bez odpowiedzi.',
        choices: [{ text: 'Zapamiętam to.', next: null }],
      },
      heal: {
        id: 'heal',
        speaker: 'Dobrosława',
        portraitId: 'comp_dobroslawa',
        text: 'Niech rosa Mokoszy obmyje kurz i ból z waszych ramion. Jesteście gotowi na dalszą drogę.',
        choices: [{ text: 'Dziękujemy, Dobrosławo.', next: null }],
      },
      master_rite: {
        id: 'master_rite',
        speaker: 'Dobrosława',
        portraitId: 'comp_dobroslawa',
        text: 'Słyszysz? Ogień w mojej dłoni nie boi się już mroku! Od teraz mogę wezwać **Blask Świętego Znicza** — uzdrowi całą drużynę i odeprze klątwy.',
        choices: [{ text: 'Jesteś naszą ostoją, Dobrosławo.', next: null }],
      },
      truth_slawomir: {
        id: 'truth_slawomir',
        speaker: 'Dobrosława',
        portraitId: 'comp_dobroslawa',
        text: 'Sławomir wciąż nosi w pamięci pierwszą pieśń Znicza, której uczył go Wszebor. Kiedy staniemy przed nim, nie krzycz jak na wroga — wypowiedz jego dawne imię i przypomnij, że ma jeszcze dokąd wrócić.',
        choices: [
          {
            text: 'Zapamiętam to. Niech światło prowadzi nas oboje.',
            next: null,
            effects: { setFlag: 'dobro_heard_truth', changeTrust: { companionId: 'dobroslawa', delta: 15 }, giveXp: 70, sound: 'spirit' },
          },
        ],
      },
    },
  },

  talk_radosz: {
    id: 'talk_radosz',
    startNode: 'intro',
    nodes: {
      intro: {
        id: 'intro',
        speaker: 'Radosz',
        portraitId: 'comp_radosz',
        text: 'Pst! Mam cięciwę napiętą i oczy naokoło głowy. Czego dusza zapragnie — tropu, żartu czy rady o kupcach?',
        choices: [
          {
            text: 'Oczyściłem twoje imię na Szlaku i zdobyłem dowód! Czas na twój najlepszy strzał.',
            next: 'master_shot',
            condition: { anyFlags: ['lucjusz_reported', 'lucjusz_paid', 'jantar_returned'], notFlag: 'radosz_master_unlocked' },
            tag: '[Zadanie towarzysza]',
            effects: {
              setFlag: 'radosz_master_unlocked',
              grantAbility: { companionId: 'radosz', abilityId: 'grad_strzal' },
              changeTrust: { companionId: 'radosz', delta: 25 },
              completeQuest: { id: 'dlug_radosza', outcome: 'Radosz odzyskał honor i nauczył się „Gradu Cisowych Strzał”.', xp: 240, amber: 40 },
              sound: 'horn',
            },
          },
          {
            text: 'Radoszu, czy rzymskie srebro Lucjusza i banda Gniewka łączą się ze Złowiesławem?',
            next: 'conspiracy_talk',
            condition: { anyFlags: ['lucjusz_reported', 'idol_returned', 'bandits_peace'], notFlag: 'radosz_conspiracy_talk' },
            tag: '[Śledztwo]',
          },
          {
            text: 'Jak najlepiej rozpoznać kupców i wrogów w zamieszaniu?',
            next: 'tips',
          },
          {
            text: 'Trzymaj dystans i pilnuj naszych pleców.',
            next: null,
          },
        ],
      },
      master_shot: {
        id: 'master_shot',
        speaker: 'Radosz',
        portraitId: 'comp_radosz',
        text: 'Dzięki ci, przyjacielu! Nareszcie mogę patrzeć ludziom w oczy na każdym trakcie. Od dziś masz u mnie **Grad Cisowych Strzał** — żaden upiór nie zdąży nawet mrugnąć!',
        choices: [{ text: 'Dobrześ się spisał, Radoszu!', next: null }],
      },
      tips: {
        id: 'tips',
        speaker: 'Radosz',
        portraitId: 'comp_radosz',
        text: 'Kupcy świecą złotą wagą pod nogami i ponad głową — kliknij ich prawym przyciskiem, a od razu otworzysz handel. Zwykli mieszkańcy noszą błękitny znak, towarzysze turkusowy, a na wrogów miej oko przy czerwonym ząbkowanym kręgu!',
        choices: [{ text: 'Złote oko masz, Radoszu.', next: null }],
      },
      conspiracy_talk: {
        id: 'conspiracy_talk',
        speaker: 'Radosz',
        portraitId: 'comp_radosz',
        text: 'Połączyłem wszystkie ślady! Lucjusz szukał rzadkich idoli dla bogatych domów w Akwilei, a Gniewko brał srebro od Złowiesława za sianie strachu na trakcie. Obaj — choć jeden dla złota, a drugi z żalu — podcięli korzenie Wiszna.',
        choices: [
          {
            text: 'Dobry zmysł tropiciela, Radoszu. Zapiszę to w kronice.',
            next: null,
            effects: { setFlag: 'radosz_conspiracy_talk', unlockCodex: 'lore_spisek_szlaku', changeTrust: { companionId: 'radosz', delta: 12 }, giveXp: 65 },
          },
        ],
      },
    },
  },

  // ==========================================================
  // CHATA BIESIADNA „POD DĘBEM”
  // ==========================================================
  boleslawa: {
    id: 'boleslawa',
    startNode: 'intro',
    nodes: {
      intro: {
        id: 'intro',
        speaker: 'Bolesława',
        portraitId: 'npc_woman',
        text: 'Siadaj przy ogniu, nim ci zęby z zimna dzwonić zaczną! W chacie „Pod Dębem” miód gęsty, że łyżka staje, a podpłomyk jeszcze z żaru paruje. Po nocy w puszczy dobrze kości wygrzać!',
        interjection: {
          companionId: 'boruta',
          text: 'Nareszcie pachnie chlebem i żywicą, a nie bagnem! Zasłużyliśmy na kubek miodu.',
        },
        choices: [
          {
            text: 'Przyniosłem 2 wiązki bylicy na ucztę Nocy Dziadów!',
            next: 'toast_choice',
            condition: { hasItem: { id: 'zioła_bylica', qty: 2 }, notFlag: 'boleslawa_feast_done' },
            tag: '[Oddaj 2× bylicę]',
            effects: { takeItem: { id: 'zioła_bylica', qty: 2 } },
          },
          {
            text: 'Mam amforkę rzymskiego wina — w sam raz na święty toast!',
            next: 'toast_choice',
            condition: { hasItem: { id: 'wino_rzymskie' }, notFlag: 'boleslawa_feast_done' },
            tag: '[Oddaj wino]',
            effects: { takeItem: { id: 'wino_rzymskie' } },
          },
          {
            text: 'Czy potrzebujesz pomocy w przygotowaniach do Nocy Dziadów?',
            next: 'accept_feast',
            condition: { questStatus: { id: 'miod_dziadow', status: 'inactive' }, notFlag: 'boleslawa_feast_done' },
            tag: '[Przyjmij zadanie]',
            effects: { startQuest: 'miod_dziadow', sound: 'quest' },
          },
          {
            text: 'Czemu drwale wylewają polewkę przed progiem?',
            next: 'salt_intro',
            condition: { questStatus: { id: 'q_sol_bez_smaku', status: 'inactive' }, notFlag: 'q_sol_done' },
            tag: '[Nowe zadanie]',
            effects: { startQuest: 'q_sol_bez_smaku', sound: 'quest' },
          },
          {
            text: 'Co tak stuka nocami pod podłogą twojej izby?',
            next: 'cellar_accept',
            condition: { questStatus: { id: 'q_piwnica_miodu', status: 'inactive' }, notFlag: 'piwnica_miodu_done' },
            tag: '[Piwnica — zadanie]',
            effects: { startQuest: 'q_piwnica_miodu', sound: 'quest' },
          },
          {
            text: 'Przyniosłem beczułkę przedniego miodu z piwnicy!',
            next: 'cellar_done',
            condition: { questStatus: { id: 'q_piwnica_miodu', status: 'active' }, hasItem: { id: 'beczulka_przedniego_miodu' } },
            tag: '[Oddaj beczułkę]',
            effects: {
              takeItem: { id: 'beczulka_przedniego_miodu' },
              setFlag: ['piwnica_miodu_done', 'boleslawa_free_rest'],
              changeFaction: { faction: 'wiszno', delta: 12 },
              completeQuest: {
                id: 'q_piwnica_miodu',
                outcome: 'Oczyściłeś piwnicę chaty „Pod Dębem” i odzyskałeś beczułkę przedniego miodu.',
                xp: 215,
                amber: 42,
                item: 'miod_sycony',
              },
              sound: 'quest',
            },
          },
          {
            text: 'Mam dzbanek czystej soli od bramy — wystarczy i dla karczmy, i na maści!',
            next: 'salt_gate_done',
            condition: { questStatus: { id: 'q_sol_bez_smaku', status: 'active' }, hasItem: { id: 'dzbanek_czystej_soli' } },
            tag: '[Oddaj sól z bramy]',
            effects: {
              takeItem: { id: 'dzbanek_czystej_soli' },
              setFlag: ['q_sol_done', 'boleslawa_free_rest'],
              changeFaction: { faction: 'wiszno', delta: 15 },
              completeQuest: {
                id: 'q_sol_bez_smaku',
                outcome: 'Czysta sól z transportu przy bramie uratowała ucztę Bolesławy i maści Dobromira.',
                xp: 225,
                amber: 36,
                item: 'ziolowa_solanka',
              },
              sound: 'quest',
            },
          },
          {
            text: 'Rozmawiałem z Dobromirem — to on dosypał kredy, bo sól ratuje chore dzieci.',
            next: 'salt_compromise',
            condition: { questStatus: { id: 'q_sol_bez_smaku', status: 'active' }, flag: 'dobromir_salt_confessed' },
            tag: '[Kompromis: ziołowa solanka]',
            effects: {
              setFlag: ['q_sol_done', 'boleslawa_free_rest'],
              changeFaction: { faction: 'wiszno', delta: 10 },
              completeQuest: {
                id: 'q_sol_bez_smaku',
                outcome: 'Dogadałeś Bolesławę z Dobromirem: podzielili sól i uwarzyli ziołową solankę.',
                xp: 205,
                amber: 30,
                item: 'ziolowa_solanka',
              },
              sound: 'quest',
            },
          },
          {
            text: 'Odebrałem resztę soli od żercy. Masz całą dla chaty.',
            next: 'salt_force_done',
            condition: { questStatus: { id: 'q_sol_bez_smaku', status: 'active' }, flag: 'dobromir_salt_taken' },
            tag: '[Oddaj całą sól]',
            effects: {
              setFlag: ['q_sol_done', 'boleslawa_free_rest'],
              changeFaction: { faction: 'wiszno', delta: -5 },
              completeQuest: {
                id: 'q_sol_bez_smaku',
                outcome: 'Odebrałeś sól Dobromirowi siłą — karczma ocalała, ale dzieci dłużej gorączkują.',
                xp: 185,
                amber: 48,
                item: 'noz_rzeznicki',
              },
              sound: 'quest',
            },
          },
          {
            text: 'Pokaż mi jadło, miód i wino.',
            next: null,
            tag: '[Handel]',
            effects: { openShop: 'boleslawa' },
          },
          {
            text: 'Odpoczniemy przy ogniu [Darmowy odpoczynek — Przyjaciel Chaty].',
            next: 'rested',
            condition: { flag: 'boleslawa_free_rest' },
            tag: '[Darmowy nocleg]',
            effects: { healParty: true, sound: 'heal' },
          },
          {
            text: 'Wynajmę ławy przy ogniu dla całej drużyny (8 bursztynów).',
            next: 'rested',
            condition: { hasAmber: 8, notFlag: 'boleslawa_free_rest' },
            tag: '[Odpoczynek]',
            effects: { takeAmber: 8, healParty: true, sound: 'heal' },
          },
          {
            text: 'Jakie plotki krążą po izbie?',
            next: 'rumors',
          },
          { text: 'Dzięki, gospodyni.', next: null },
        ],
      },
      accept_feast: {
        id: 'accept_feast',
        speaker: 'Bolesława',
        portraitId: 'npc_woman',
        text: 'Oj, dobra duszo! Na Noc Dziadów chcę nastawić wielką kadź syconego miodu z ziołami. Przynieś mi **2 wiązki bylicy** (znajdziesz u Jagny lub w Gaju) albo **amforkę rzymskiego wina**. Odwdzięczę się darmowym noclegiem i dobrym napitkiem!',
        choices: [{ text: 'Przyniosę składniki na ucztę.', next: null }],
      },
      salt_intro: {
        id: 'salt_intro',
        speaker: 'Bolesława',
        portraitId: 'npc_woman',
        voiceClipId: 'ss_boleslawa_01',
        text: 'Skosztuj tego — sama kreda i biały pył! Drwale zaraz mi ławy połamią, a ja dałam za to dobre łzy.',
        choices: [{ text: 'Co chcesz, żebym z tym zrobił?', next: 'salt_stakes' }],
      },
      salt_stakes: {
        id: 'salt_stakes',
        speaker: 'Bolesława',
        portraitId: 'npc_woman',
        voiceClipId: 'ss_boleslawa_02',
        text: 'Do nocy muszę zasolić pół dzika. Znajdź tego, kto mi zamienił garnce, zanim całe podgrodzie spluje się na mój próg.',
        choices: [{ text: 'Przeszukam ślad białego pyłu w stronę świętego kręgu.', next: null }],
      },
      salt_compromise: {
        id: 'salt_compromise',
        speaker: 'Bolesława',
        portraitId: 'npc_woman',
        voiceClipId: 'ss_boleslawa_03',
        text: 'Pysk ma niewyparzony, ale głowę nie od parady. Dzielmy po połowie i niech chłop nie waży się sypać wapna do mojej zupy.',
        choices: [{ text: 'Spisane. Zdrówko, gospodyni.', next: null }],
      },
      salt_gate_done: {
        id: 'salt_gate_done',
        speaker: 'Bolesława',
        portraitId: 'npc_woman',
        voiceClipId: 'ss_boleslawa_04',
        text: 'No, ta sól od bramy trzyma jak trzeba! Siadaj przy ogniu, miska gorącej polewki dziś na mój koszt.',
        choices: [{ text: 'Chętnie, Bolesławo.', next: null }],
      },
      salt_force_done: {
        id: 'salt_force_done',
        speaker: 'Bolesława',
        portraitId: 'npc_woman',
        text: 'Cały worek wrócił... Trochę mi głupio przed kowalową, ale dzik nie zgnije. Masz tu mój najlepszy nóż rzeźnicki.',
        choices: [{ text: 'Bywaj.', next: null }],
      },
      cellar_accept: {
        id: 'cellar_accept',
        speaker: 'Bolesława',
        portraitId: 'npc_woman',
        text: 'Dobre pytanie! W kącie izby masz klapę do piwnicy. Zejdź tam z pochodnią, przepędź, co się zakradło, i przynieś moją beczułkę przedniego miodu — nocleg w chacie będziesz mieć za darmo!',
        choices: [{ text: 'Zaraz zejdę na dół.', next: null }],
      },
      cellar_done: {
        id: 'cellar_done',
        speaker: 'Bolesława',
        portraitId: 'npc_woman',
        text: 'Mój najstarszy miód! Jeszcze pieczęć cała! Od dziś masz u mnie ciepłą ławę za darmo — i butelkę miodu na szlak.',
        choices: [{ text: 'Dziękuję, Bolesławo.', next: null }],
      },
      toast_choice: {
        id: 'toast_choice',
        speaker: 'Bolesława',
        portraitId: 'npc_woman',
        text: 'Wspaniale! W samą porę przed zmierzchem! Kadź już paruje. Komu poświęcimy pierwszy toast tej nocy?',
        choices: [
          {
            text: 'Mokoszy i przodkom Grodu Wiszno — za bezpieczny dom!',
            next: 'toast_done',
            tag: '[Sojusz: Wiszno]',
            effects: {
              setFlag: ['boleslawa_feast_done', 'boleslawa_free_rest'],
              changeFaction: { faction: 'wiszno', delta: 15 },
              changeReputation: 10,
              completeQuest: {
                id: 'miod_dziadow',
                outcome: 'Pomogłeś Bolesławie uwarzyć obrzędowy miód na Noc Dziadów dla rodu Wiszna.',
                xp: 195,
                amber: 38,
                item: 'miod_sycony',
              },
              sound: 'quest',
            },
          },
          {
            text: 'Wolnemu szlakowi i wędrowcom — za pomyślny handel!',
            next: 'toast_done',
            tag: '[Sojusz: Szlak]',
            effects: {
              setFlag: ['boleslawa_feast_done', 'boleslawa_free_rest'],
              changeFaction: { faction: 'szlak', delta: 15 },
              completeQuest: {
                id: 'miod_dziadow',
                outcome: 'Uczta „Pod Dębem” zjednała wędrowców i kupców ze Szlaku Bursztynowego.',
                xp: 195,
                amber: 30,
                denars: 20,
                item: 'wywar_burzy',
              },
              sound: 'quest',
            },
          },
        ],
      },
      toast_done: {
        id: 'toast_done',
        speaker: 'Bolesława',
        portraitId: 'npc_woman',
        text: 'Niech głos tego toastu niesie się aż nad Wisłę! Od dziś w chacie „Pod Dębem” zawsze macie darmowe ławy przy ogniu. Przyjmijcie ten podarunek!',
        choices: [{ text: 'Na zdrowie wszystkich w izbie!', next: null }],
      },
      rested: {
        id: 'rested',
        speaker: 'Bolesława',
        portraitId: 'npc_woman',
        text: 'Śpijcie spokojnie! Rany już opatrzone, a obrzędy znów pełne mocy.',
        choices: [{ text: 'Bywaj w zdrowiu.', next: null }],
      },
      rumors: {
        id: 'rumors',
        speaker: 'Bolesława',
        portraitId: 'npc_woman',
        text: 'Szymon w kącie zna legendę o Podziemiach Wielkiego Kurhanu. A pod wzgórzem na Polanie Dymarek podobno otwarto wejście do Pieczary Strzygi — uważajcie na pułapki w środku!',
        choices: [{ text: 'Chwała ci za te wieści, gospodyni.', next: null }],
      },
    },
  },

  szymon_gawedziarz: {
    id: 'szymon_gawedziarz',
    startNode: 'intro',
    entryRules: [
      { condition: { flag: 'skarbiec_wenedow_done' }, node: 'done' },
    ],
    nodes: {
      intro: {
        id: 'intro',
        speaker: 'Szymon',
        portraitId: 'npc_milorad',
        text: 'Siadaj, wędrowcze... widzę w twoich oczach żar Znicza. Chcesz usłyszeć o skarbie dawnego księcia Wenedów ukrytym pod Wielkim Kurhanem?',
        interjection: {
          companionId: 'radosz',
          text: 'Skarb księcia? Zawsze mówię, że w każdej legendzie siedzi choćby garść srebrnych denarów!',
        },
        choices: [
          {
            text: 'Znalazłem w skarbcu Miecz Księcia Wenedów! Spójrz, gawędziarzu.',
            next: 'sword_shown',
            condition: { hasItem: { id: 'miecz_ksiecia' }, notFlag: 'skarbiec_wenedow_done' },
            tag: '[Pokaż relikt]',
          },
          {
            text: 'Opowiedz! Jak otworzyć skarbiec w Podziemiach Kurhanu?',
            next: 'riddle',
            effects: { unlockCodex: 'lore_kurhany' },
          },
          { text: 'Innym razem, gawędziarzu.', next: null },
        ],
      },
      riddle: {
        id: 'riddle',
        speaker: 'Szymon',
        portraitId: 'npc_milorad',
        text: 'W kamiennej komnacie stoją trzy menhiry. Nie dotykaj ich na oślep! Zapal najpierw **Kamień Słońca**, potem **Kamień Gromu**, a na końcu **Kamień Nawii**.\n\nWówczas otworzy się skrzynia z Mieczem Księcia Wenedów!',
        choices: [
          {
            text: 'Słońce → Grom → Nawia. Odnajdę ten skarbiec i wrócę z pieśnią!',
            next: null,
            condition: { questStatus: { id: 'skarbiec_wenedow', status: 'inactive' } },
            tag: '[Przyjmij zadanie]',
            effects: { startQuest: 'skarbiec_wenedow', unlockCodex: 'lore_kurhany', sound: 'quest' },
          },
          {
            text: 'Słońce → Grom → Nawia. Zapamiętam!',
            next: null,
            condition: { questStatus: { id: 'skarbiec_wenedow', status: 'active' } },
          },
        ],
      },
      sword_shown: {
        id: 'sword_shown',
        speaker: 'Szymon',
        portraitId: 'npc_milorad',
        text: 'Na Swarożyca... blask dawnych przysiąg! Naprawdę odważyłeś się zejść pod Wielki Kurhan i obudzić trzy runy!\n\nPowiedz mi, wędrowcze: czy mam rozsławić imię księcia w pieśni dla całego grodu, czy uszanować ciszę przodków?',
        choices: [
          {
            text: '[Pieśń Chwały] Śpiewaj o księciu, aby Wiszno pamiętało swoją dawną moc!',
            next: 'done',
            tag: '[Sojusz: Wiszno]',
            effects: {
              setFlag: ['skarbiec_wenedow_done', 'skarbiec_glory'],
              changeFaction: { faction: 'wiszno', delta: 15 },
              changeReputation: 12,
              completeQuest: {
                id: 'skarbiec_wenedow',
                outcome: 'Otworzyłeś skarbiec pod Wielkim Kurhanem i rozsławiłeś pieśń o Księciu Wenedów.',
                xp: 290,
                amber: 55,
                denars: 20,
              },
              sound: 'horn',
            },
          },
          {
            text: '[Mądrość 12+] Zostaw imię księcia w ciszy dla duchów — nie zakłócaj snu kurhanu.',
            next: 'done',
            condition: { statCheck: { stat: 'wis', min: 12 } },
            showIfLocked: true,
            tag: '[Mądrość 12+ / Duchy]',
            effects: {
              setFlag: ['skarbiec_wenedow_done', 'skarbiec_silence'],
              changeFaction: { faction: 'duchy', delta: 22 },
              changeReputation: 10,
              completeQuest: {
                id: 'skarbiec_wenedow',
                outcome: 'Uszanowałeś ciszę Kurhanu — duchy Wenedów pobłogosławiły twój oręż.',
                xp: 300,
                amber: 45,
                item: 'pierscien_ognia',
              },
              sound: 'spirit',
            },
          },
        ],
      },
      done: {
        id: 'done',
        speaker: 'Szymon',
        portraitId: 'npc_milorad',
        text: 'Niech ci Miecz Księcia Wenedów służy wiernie. Twoja wyprawa pod kurhany już stała się częścią naszych sag!',
        choices: [{ text: 'Chwała dawnym rodom.', next: null }],
      },
    },
  },

  // ==========================================================
  // SŁONE MORZE — UJŚCIE WISŁY I BRZEG JANTARU
  // ==========================================================
  sambor: {
    id: 'sambor',
    startNode: 'intro',
    entryRules: [
      { condition: { flag: 'jantar_returned' }, node: 'done' },
    ],
    nodes: {
      intro: {
        id: 'intro',
        speaker: 'Sambor',
        portraitId: 'npc_merchant',
        text: 'Witaj w Ujściu Wisły, gdzie słodka woda miesza się ze Słonym Morzem! Ostatni sztorm rozbił rzymską galerę na wschodnim Brzegu Jantaru. Mówią, że na pokładzie był **Jantar Królewski** — lecz wraku pilnuje sam Morski Car.',
        interjection: {
          companionId: 'radosz',
          text: 'Rzymska galera? Przy wrakach zawsze leżą amfory z winem i zapinki warte małą fortunę.',
        },
        choices: [
          {
            text: 'Pokaż mi towary bursztynników i żeglarzy.',
            next: null,
            tag: '[Handel]',
            effects: { openShop: 'sambor' },
          },
          {
            text: 'Przynoszę Jantar Królewski z wraku na Brzegu Jantaru!',
            next: 'deliver',
            condition: { hasItem: { id: 'jantar_krolewski' }, notFlag: 'jantar_returned' },
            tag: '[Oddaj Jantar]',
            effects: {
              takeItem: { id: 'jantar_krolewski' },
              setFlag: 'jantar_returned',
              changeFaction: { faction: 'szlak', delta: 25 },
              completeQuest: {
                id: 'serce_jantaru',
                outcome: 'Odzyskałeś Jantar Królewski ze Słonego Morza dla osady bursztynników.',
                xp: 340,
                amber: 75,
                denars: 35,
                item: 'trojzab_baltyku',
              },
              sound: 'quest',
            },
          },
          {
            text: 'Ruszam na Brzeg Jantaru odnaleźć wrak i skarb.',
            next: null,
            condition: { questStatus: { id: 'serce_jantaru', status: 'inactive' } },
            tag: '[Przyjmij zadanie]',
            effects: { startQuest: 'serce_jantaru', unlockCodex: 'lore_baltyk', sound: 'quest' },
          },
          { text: 'Pomyślnych fal, Samborze.', next: null },
        ],
      },
      deliver: {
        id: 'deliver',
        speaker: 'Sambor',
        portraitId: 'npc_merchant',
        text: 'Patrzcie na ten blask! Jakby samo letnie słońce zastygło w złocie! Weź nasz **Trójząb Bursztynowej Fali** i garść rzymskich denarów. Cały szlak będzie o tobie śpiewał!',
        choices: [{ text: 'Chwała Słonego Morza.', next: null }],
      },
      done: {
        id: 'done',
        speaker: 'Sambor',
        portraitId: 'npc_merchant',
        text: 'Wiatry znów sprzyjają łodziom! Chcesz obejrzeć nasze zapasy?',
        choices: [
          { text: 'Pokaż towary.', next: null, tag: '[Handel]', effects: { openShop: 'sambor' } },
          { text: 'Bywaj.', next: null },
        ],
      },
    },
  },

  algird: {
    id: 'algird',
    startNode: 'intro',
    entryRules: [
      { condition: { flag: 'estowie_pact_done' }, node: 'done' },
    ],
    nodes: {
      intro: {
        id: 'intro',
        speaker: 'Algird',
        portraitId: 'npc_fisher',
        text: 'Przybyłem tu od wschodnich zatok Estów. Nasze ludy handlują bursztynem od pokoleń, lecz ostatnie sztormy i rozbity rzymski okręt przerwały stare umowy.\n\nJeśli zbadasz Kamień Przypływów na Brzegu Jantaru lub przyniesiesz srebrną fibulę z wraku, odnowimy przymierze żeglarzy!',
        interjection: {
          companionId: 'radosz',
          text: 'Estowie to dobrzy żeglarze i uczciwi kupcy — takie przymierze przyda nam się bardziej niż rzymskie obietnice.',
        },
        choices: [
          {
            text: 'Zbadam Brzeg Jantaru i pomogę odnowić przymierze Estów.',
            next: 'accepted',
            condition: { questStatus: { id: 'przymierze_estow', status: 'inactive' } },
            tag: '[Przyjmij zadanie]',
            effects: { startQuest: 'przymierze_estow', unlockCodex: 'lore_baltyk', sound: 'quest' },
          },
          {
            text: 'Znam już losy szlaku na Brzegu Jantaru — czas zawrzeć przymierze!',
            next: 'pact_choice',
            condition: { anyFlags: ['tide_stone_inspected', 'morski_car_peace', 'morski_car_dead'], notFlag: 'estowie_pact_done' },
            tag: '[Zawrzyj przymierze]',
          },
          {
            text: 'Znalazłem srebrną fibulę kupiecką we wraku — oto dowód szlaku!',
            next: 'pact_choice',
            condition: { hasItem: { id: 'fibula_rzymska' }, notFlag: 'estowie_pact_done' },
            tag: '[Pokaż fibulę]',
          },
          { text: 'Mądrze gadasz — bywaj zdrów, żeglarzu!', next: null },
        ],
      },
      accepted: {
        id: 'accepted',
        speaker: 'Algird',
        portraitId: 'npc_fisher',
        text: 'Uważaj na przypływy i weź ze sobą odwar na jad — wodne upiory nie wybaczają błędu. Gdy sprawdzisz **Kamień Przypływów** albo wrak galery, wróć do mnie tutaj.',
        choices: [{ text: 'Wrócę z wieściami znad morza.', next: null }],
      },
      pact_choice: {
        id: 'pact_choice',
        speaker: 'Algird',
        portraitId: 'npc_fisher',
        text: 'Wiatry znów niosą pomyślny znak! Na jakich warunkach zwiążemy nasze łodzie i wozy?',
        choices: [
          {
            text: 'Przymierze Estów z Grodem Wiszno — za wspólną obronę wybrzeża.',
            next: 'done',
            tag: '[Sojusz: Wiszno]',
            effects: {
              setFlag: ['estowie_pact_done', 'estowie_wiszno'],
              changeFaction: { faction: 'wiszno', delta: 20 },
              changeReputation: 12,
              completeQuest: {
                id: 'przymierze_estow',
                outcome: 'Zawarłeś morskie przymierze handlowe między Estami a Grodem Wiszno.',
                xp: 270,
                amber: 55,
                denars: 20,
                item: 'plaszcz_zeglarza',
              },
              sound: 'horn',
            },
          },
          {
            text: '[Cześć 13+] Wielkie Trójprzymierze — Wiszno, Estowie i kupcy ze Szlaku!',
            next: 'done',
            condition: { statCheck: { stat: 'cha', min: 13 } },
            showIfLocked: true,
            tag: '[Cześć 13+ / Szlak]',
            effects: {
              setFlag: ['estowie_pact_done', 'estowie_tripartite'],
              changeFaction: { faction: 'szlak', delta: 25 },
              changeReputation: 18,
              completeQuest: {
                id: 'przymierze_estow',
                outcome: 'Wynegocjowałeś wielkie trójprzymierze kupieckie nad Słonym Morzem.',
                xp: 310,
                amber: 50,
                denars: 35,
                item: 'amulet_burzy',
              },
              sound: 'horn',
            },
          },
        ],
      },
      done: {
        id: 'done',
        speaker: 'Algird',
        portraitId: 'npc_fisher',
        text: 'Niech żagle Estów i łodzie z Wiszna zawsze znajdują spokojną przystań! Dziękuję ci, przyjacielu.',
        choices: [{ text: 'Pomyślnych wiatrów, Algirdzie.', next: null }],
      },
    },
  },

  morski_car: {
    id: 'morski_car',
    startNode: 'intro',
    entryRules: [
      { condition: { flag: 'morski_car_peace' }, node: 'peace_after' },
    ],
    nodes: {
      intro: {
        id: 'intro',
        speaker: 'Morski Car',
        portraitId: 'npc_leszy',
        voiceClipId: 'main_morski_car_intro',
        text: 'Sól i piana... Czemu depczesz moje wydmy, lądowy wędrowcze? Ten rzymski okręt przywiózł żelazo i chciwość, a ja zamknąłem ich złoto w falach!',
        interjection: {
          companionId: 'dobroslawa',
          text: 'Władca sztormu nie lubi hardych słów. Uspokójmy fale mądrym słowem lub darem — albo przygotujcie się na pioruny!',
        },
        choices: [
          {
            text: '[Cześć 13+] Nie przychodzimy z chciwością. Ten jantar ma uratować święty ogień nad Wisłą.',
            next: 'peace',
            condition: { statCheck: { stat: 'cha', min: 13 } },
            showIfLocked: true,
            tag: '[Cześć 13+]',
            effects: {
              setFlag: 'morski_car_peace',
              changeFaction: { faction: 'duchy', delta: 20 },
              giveItem: { id: 'jantar_krolewski' },
              giveXp: 180,
              sound: 'spirit',
            },
          },
          {
            text: 'Ofiaruję ci amforkę rzymskiego wina za spokojne przejście.',
            next: 'peace',
            condition: { hasItem: { id: 'wino_rzymskie' } },
            tag: '[Ofiara: Wino]',
            effects: {
              takeItem: { id: 'wino_rzymskie' },
              setFlag: 'morski_car_peace',
              giveItem: { id: 'jantar_krolewski' },
              giveXp: 160,
              sound: 'water' as 'spirit',
            },
          },
          {
            text: 'Stawaj do boju, morski upiorze! (Walka)',
            next: null,
            tag: '[Walka z Bossem]',
            effects: { makeEnemiesHostile: ['bt_morski_car', 'bt_utopiec_1', 'bt_utopiec_2'] },
          },
        ],
      },
      peace: {
        id: 'peace',
        speaker: 'Morski Car',
        portraitId: 'npc_leszy',
        text: 'Słyszysz? Fale cichną. Zabierz Jantar Królewski z mojej ręki i strzeż świętego ognia — bo gdy ognie zgasną na lądzie, burza pochłonie wszystko.',
        choices: [{ text: 'Dziękujemy, władco fal.', next: null }],
      },
      peace_after: {
        id: 'peace_after',
        speaker: 'Morski Car',
        portraitId: 'npc_leszy',
        text: 'Morze pamięta twój szacunek.',
        choices: [{ text: 'Bywaj.', next: null }],
      },
    },
  },

  // ==========================================================
  // 3 POWIĄZANE QUESTY POBOCZNE (GRÓD WISZNO — TARG I PRZYSTAŃ)
  // ==========================================================
  msciwoj_kowal: {
    id: 'msciwoj_kowal',
    startNode: 'intro',
    entryRules: [
      { condition: { flag: 'q_krzywa_done' }, node: 'done' },
      { condition: { questStatus: { id: 'q_krzywa_waga', status: 'active' } }, node: 'active' },
    ],
    nodes: {
      intro: {
        id: 'intro',
        speaker: 'Mściwój',
        portraitId: 'npc_bogumil',
        voiceClipId: 'kw_msciwoj_01',
        text: 'Patrz na to błoto. Zapłaciłem za suchy dąb, a w worze pływa mokra olcha i rzeczny żwir.',
        choices: [
          {
            text: 'Co ci przez to przepadło?',
            next: 'stakes',
            effects: { startQuest: 'q_krzywa_waga', sound: 'quest' },
          },
          { text: 'Nie mam teraz czasu na twoje worki.', next: null },
        ],
      },
      stakes: {
        id: 'stakes',
        speaker: 'Mściwój',
        portraitId: 'npc_bogumil',
        voiceClipId: 'kw_msciwoj_02',
        text: 'Piec zgasł przed południem. Do rana muszę oddać dwadzieścia grotów, inaczej żupan zabierze mi miech.',
        choices: [
          { text: 'Sprawdzę kupca Bogumiła na targu i przystań.', next: null },
        ],
      },
      active: {
        id: 'active',
        speaker: 'Mściwój',
        portraitId: 'npc_bogumil',
        text: 'Piec wciąż zimny. Wiesz już, kto włożył żwir do wora?',
        choices: [
          {
            text: 'Mam przewiercony odważnik z kramu Bogumiła — zgłoś go starszyźnie.',
            next: 'resolved',
            condition: { hasItem: { id: 'odwaznik_falszywy' } },
            tag: '[Ujawnij oszustwo]',
            effects: {
              takeItem: { id: 'odwaznik_falszywy' },
              setFlag: ['q_krzywa_done', 'odwaznik_exposed'],
              changeFaction: { faction: 'wiszno', delta: 15 },
              completeQuest: {
                id: 'q_krzywa_waga',
                outcome: 'Ujawniłeś przewiercony odważnik Bogumiła. Kowal odzyskał suchy węgiel.',
                xp: 185,
                amber: 32,
                item: 'klucz_skladzik_woda',
              },
              sound: 'quest',
            },
          },
          {
            text: 'Dług Witka u bramy jest już spłacony — to mały podmienił wór ze strachu, nie ze złości.',
            next: 'resolved',
            condition: { flag: 'witek_debt_cleared' },
            tag: '[Ugoda: weź Witka na naukę]',
            effects: {
              setFlag: 'q_krzywa_done',
              changeFaction: { faction: 'wiszno', delta: 15 },
              completeQuest: {
                id: 'q_krzywa_waga',
                outcome: 'Wyprostowałeś dług Witka u straży — chłopak trafił na naukę do kuźni Mściwoja.',
                xp: 205,
                amber: 35,
                item: 'klucz_skladzik_woda',
              },
              sound: 'quest',
            },
          },
          {
            text: 'Bogumił przysłał ci suchy węgiel z własnej woli — więcej nie zapytałeś.',
            next: 'resolved',
            condition: { flag: 'bogdan_blackmailed' },
            tag: '[Cicha ugoda]',
            effects: {
              setFlag: 'q_krzywa_done',
              completeQuest: {
                id: 'q_krzywa_waga',
                outcome: 'Wymusiłeś suchy węgiel na Bogumile w zamian za milczenie o jego wadze.',
                xp: 170,
                amber: 42,
                item: 'klucz_skladzik_woda',
              },
              sound: 'quest',
            },
          },
          { text: 'Jeszcze szukam śladu.', next: null },
        ],
      },
      resolved: {
        id: 'resolved',
        speaker: 'Mściwój',
        portraitId: 'npc_bogumil',
        text: 'Dobra robota. Piec już łapie ciąg — weź klucz do składziku nad wodą, bierz suche szczapy i kocioł jak trzeba.',
        choices: [{ text: 'Niech się żar trzyma, Mściwoju.', next: null }],
      },
      done: {
        id: 'done',
        speaker: 'Mściwój',
        portraitId: 'npc_bogumil',
        text: 'Młot znowu dzwoni jak należy. Dzięki za pomoc z tym mokrym węglem.',
        choices: [{ text: 'Bywaj.', next: null }],
      },
    },
  },

  kupiec_bogdan: {
    id: 'kupiec_bogdan',
    startNode: 'intro',
    entryRules: [
      { condition: { flag: 'bogdan_confronted' }, node: 'after' },
    ],
    nodes: {
      intro: {
        id: 'intro',
        speaker: 'Bogumił ze Szlaku',
        portraitId: 'npc_merchant',
        voiceClipId: 'kw_bogumil_01',
        text: 'Panie, waga nie kłamie, a jak kowal nie umie rozpalić, to wina paleniska. Rzuć dwa kruszony, sprawdzę drugi wór.',
        choices: [
          {
            text: 'Pokaż, co trzymasz pod lewą deską przy ladzie!',
            next: 'caught',
            condition: { flag: 'talked_chlopak_witek' },
            tag: '[Przeszukaj ladę]',
            effects: { giveItem: { id: 'odwaznik_falszywy', qty: 1 }, setFlag: 'bogdan_confronted' },
          },
          {
            text: 'Sprawdźmy te twoje odważniki — coś za lekko dociążają szalę.',
            next: 'caught',
            condition: { statCheck: { stat: 'wis', min: 11 } },
            showIfLocked: true,
            tag: '[MĄD 11]',
            effects: { giveItem: { id: 'odwaznik_falszywy', qty: 1 }, setFlag: 'bogdan_confronted' },
          },
          {
            text: 'Pokaż lepiej, co masz na sprzedaż.',
            next: null,
            tag: '[Handel]',
            effects: { openShop: 'kupiec_bogdan' },
          },
          { text: 'Na razie.', next: null },
        ],
      },
      caught: {
        id: 'caught',
        speaker: 'Bogumił ze Szlaku',
        portraitId: 'npc_merchant',
        voiceClipId: 'kw_bogumil_02',
        text: 'Cicho bądź z tym odważnikiem! Ołów sam się wytarł od wody, oddam kowalowi suchy węgiel i jeszcze ci coś dołożę.',
        choices: [
          {
            text: 'Biorę twoje srebro i suchy węgiel dla Mściwoja — ale następnym razem waga leci do Wisły.',
            next: null,
            tag: '[Szantaż: +18 denarów]',
            effects: {
              takeItem: { id: 'odwaznik_falszywy' },
              giveDenars: 18,
              setFlag: 'bogdan_blackmailed',
              changeFaction: { faction: 'szlak', delta: 10 },
            },
          },
          {
            text: 'Odważnik idzie ze mną. Porozmawiamy przy starszyźnie.',
            next: null,
            tag: '[Zachowaj dowód]',
          },
        ],
      },
      after: {
        id: 'after',
        speaker: 'Bogumił ze Szlaku',
        portraitId: 'npc_merchant',
        text: 'Handel idzie, jak idzie... Bierz co potrzebujesz i nie wspominaj głośno o ołowiu.',
        choices: [
          { text: 'Pokaż towary.', next: null, tag: '[Handel]', effects: { openShop: 'kupiec_bogdan' } },
          { text: 'Bywaj.', next: null },
        ],
      },
    },
  },

  chlopak_witek: {
    id: 'chlopak_witek',
    startNode: 'intro',
    entryRules: [
      { condition: { flag: 'witek_debt_cleared' }, node: 'freed' },
    ],
    nodes: {
      intro: {
        id: 'intro',
        speaker: 'Witek',
        portraitId: 'npc_villager',
        voiceClipId: 'kw_witek_01',
        text: 'Nie bij, nie chciałem! Upuściłem wczoraj amforę strażnika, a on powiedział, że oddam albo mnie zwiąże przy bramie.',
        choices: [
          {
            text: 'Spokojnie, nie przyszedłem cię bić. Powiedz, kto naprawdę kantuje na targu.',
            next: 'tip',
            effects: { setFlag: 'talked_chlopak_witek' },
          },
          {
            text: 'Po co kręcisz się przy wozie strażnika?',
            next: 'salt_tip',
          },
        ],
      },
      tip: {
        id: 'tip',
        speaker: 'Witek',
        portraitId: 'npc_villager',
        voiceClipId: 'kw_witek_02',
        text: 'Wiem, gdzie Bogumił chowa zapasowy odważnik. Pod lewą deską przy ladzie, owinięty w mokrą szmatę.',
        choices: [
          { text: 'A co z tym wozem przy bramie?', next: 'salt_tip' },
          { text: 'Dzięki, mały. Pogadam ze strażnikiem.', next: null },
        ],
      },
      salt_tip: {
        id: 'salt_tip',
        speaker: 'Witek',
        portraitId: 'npc_villager',
        voiceClipId: 'mb_witek_01',
        text: 'Na pace pod sianem stoi mały dzbanek białej soli. Tylko nie mów strażnikowi, bo znowu doliczy mi pół bryłki.',
        choices: [{ text: 'Zapamiętam.', next: null }],
      },
      freed: {
        id: 'freed',
        speaker: 'Witek',
        portraitId: 'npc_villager',
        text: 'Radomir machnął ręką na amforę! Mściwój mówi, że od jutra mogę dmuchać w miech zamiast biegać po błocie.',
        choices: [{ text: 'Trzymaj się, Witek.', next: null }],
      },
    },
  },

  straznik_radomir: {
    id: 'straznik_radomir',
    startNode: 'intro',
    entryRules: [
      { condition: { flag: 'q_myto_done' }, node: 'done' },
      { condition: { questStatus: { id: 'q_myto_w_blocie', status: 'active' } }, node: 'active' },
    ],
    nodes: {
      intro: {
        id: 'intro',
        speaker: 'Radomir',
        portraitId: 'npc_guard',
        voiceClipId: 'mb_radomir_01',
        text: 'Trzeci dzień w błocie i ani garści soli za służbę. Wziąłem od kupca jedną skrzynkę na myto, a tam pieczęć żercy.',
        choices: [
          {
            text: 'Co ci za to grozi?',
            next: 'stakes',
            effects: { startQuest: 'q_myto_w_blocie', giveItem: { id: 'skrzynka_z_pieczescia', qty: 1 }, sound: 'quest' },
          },
          { text: 'Twoja sprawa, strażniku.', next: null },
        ],
      },
      stakes: {
        id: 'stakes',
        speaker: 'Radomir',
        portraitId: 'npc_guard',
        voiceClipId: 'mb_radomir_02',
        text: 'Jak żupan zobaczy, że ją ruszałem, będę rąbał drwa do wiosny. Zanieś to po cichu, zanim zrobi się krzyk.',
        choices: [
          {
            text: 'Pokaż, co jest w środku — pieczęć już się sypie.',
            next: 'opened',
            effects: { setFlag: 'skrzynka_opened' },
          },
          { text: 'Zostawię pieczęć całą i załatwię to po cichu.', next: null },
        ],
      },
      opened: {
        id: 'opened',
        speaker: 'Radomir',
        portraitId: 'npc_guard',
        voiceClipId: 'mb_radomir_03',
        text: 'Chwila, to nie kadzidło! To list żupana do kupca z południa i całe srebro za przyszłoroczny transport soli.',
        choices: [
          {
            text: 'Umórz dług Witka i daj dzbanek soli z wozu, a skrzynka wraca do starszyzny.',
            next: 'resolved',
            tag: '[Ugoda: sól + dług Witka]',
            effects: {
              takeItem: { id: 'skrzynka_z_pieczescia' },
              giveItem: { id: 'dzbanek_czystej_soli', qty: 1 },
              setFlag: ['q_myto_done', 'witek_debt_cleared'],
              changeFaction: { faction: 'wiszno', delta: 15 },
              completeQuest: {
                id: 'q_myto_w_blocie',
                outcome: 'Skrzynka wróciła do starszyzny, dług Witka umorzono, a z wozu dostałeś dzbanek czystej soli.',
                xp: 205,
                amber: 30,
                item: 'plaszcz_straznika_grobli',
              },
              sound: 'quest',
            },
          },
          {
            text: 'Pokażę ten list młodemu żercy Dobromirowi. Niech wie, co się dzieje pod woskiem.',
            next: null,
            tag: '[Zachowaj skrzynkę dla żercy]',
          },
          {
            text: 'Zabiorę denary z wosku — pusta skrzynka zostaje u ciebie.',
            next: 'resolved_greedy',
            tag: '[Kradzież: +25 denarów]',
            effects: {
              takeItem: { id: 'skrzynka_z_pieczescia' },
              giveDenars: 25,
              setFlag: 'q_myto_done',
              changeFaction: { faction: 'wiszno', delta: -10 },
              completeQuest: {
                id: 'q_myto_w_blocie',
                outcome: 'Zabrałeś rzymskie denary ze skrzynki. Przy bramie zrobiło się nerwowo.',
                xp: 165,
                amber: 15,
              },
              sound: 'quest',
            },
          },
        ],
      },
      active: {
        id: 'active',
        speaker: 'Radomir',
        portraitId: 'npc_guard',
        text: 'I co z tą skrzynką? Zanim żupan wyjdzie przed chatę, lepiej mieć to z głowy.',
        choices: [
          {
            text: 'Oddaję zapieczętowaną skrzynkę. W zamian umórz dług Witka i daj dzbanek soli z paki.',
            next: 'resolved',
            condition: { hasItem: { id: 'skrzynka_z_pieczescia' } },
            tag: '[Ugoda: sól + dług Witka]',
            effects: {
              takeItem: { id: 'skrzynka_z_pieczescia' },
              giveItem: { id: 'dzbanek_czystej_soli', qty: 1 },
              setFlag: ['q_myto_done', 'witek_debt_cleared'],
              changeFaction: { faction: 'wiszno', delta: 15 },
              completeQuest: {
                id: 'q_myto_w_blocie',
                outcome: 'Skrzynka wróciła cała, dług Witka umorzono, a ty dostałeś dzbanek czystej soli.',
                xp: 205,
                amber: 30,
                item: 'plaszcz_straznika_grobli',
              },
              sound: 'quest',
            },
          },
          {
            text: 'Sprawdźmy jednak, co brzęczy pod pieczęcią.',
            next: 'opened',
            condition: { hasItem: { id: 'skrzynka_z_pieczescia' }, notFlag: 'skrzynka_opened' },
            effects: { setFlag: 'skrzynka_opened' },
          },
          { text: 'Wrócę za chwilę.', next: null },
        ],
      },
      resolved: {
        id: 'resolved',
        speaker: 'Radomir',
        portraitId: 'npc_guard',
        voiceClipId: 'mb_radomir_04',
        text: 'Dobra, dług małego idzie w niepamięć. Masz mój stary płaszcz i hasło na noc, tylko daj mi wreszcie dosuszyć buty.',
        choices: [{ text: 'Spokojnej warty.', next: null }],
      },
      resolved_greedy: {
        id: 'resolved_greedy',
        speaker: 'Radomir',
        portraitId: 'npc_guard',
        text: 'Puste pudło... Jak mnie złapią, zwalę wszystko na ciebie i małego. Lepiej schodź mi z oczu.',
        choices: [{ text: 'Do zobaczenia.', next: null }],
      },
      done: {
        id: 'done',
        speaker: 'Radomir',
        portraitId: 'npc_guard',
        text: 'Buty wciąż wilgotne, ale przynajmniej nikt nie pyta o wosk i pieczęć.',
        choices: [{ text: 'Bywaj.', next: null }],
      },
    },
  },

  zerca_dobromir: {
    id: 'zerca_dobromir',
    startNode: 'intro',
    nodes: {
      intro: {
        id: 'intro',
        speaker: 'Dobromir',
        portraitId: 'npc_wszebor',
        text: 'Czego szukasz przy Zniczu? Mam na głowie trzy garnki ziół i gorączkę u dzieci na podgrodziu.',
        choices: [
          {
            text: 'To ty dosypałeś kredy do garnca Bolesławy w karczmie?',
            next: 'salt_confess',
            condition: { questStatus: { id: 'q_sol_bez_smaku', status: 'active' }, notFlag: 'dobromir_salt_confessed' },
            effects: { setFlag: 'dobromir_salt_confessed' },
          },
          {
            text: 'Spójrz na skrzynkę z bramy — pod pieczęcią żercy siedzi list żupana i rzymskie denary.',
            next: 'box_reveal',
            condition: { questStatus: { id: 'q_myto_w_blocie', status: 'active' }, hasItem: { id: 'skrzynka_z_pieczescia' } },
            tag: '[Ujawnij list żercy]',
            effects: {
              takeItem: { id: 'skrzynka_z_pieczescia' },
              setFlag: ['q_myto_done', 'witek_debt_cleared'],
              changeFaction: { faction: 'wiszno', delta: -5 },
              completeQuest: {
                id: 'q_myto_w_blocie',
                outcome: 'Ujawnienie listu wywołało spór przy Zniczu, ale Dobromir uwolnił Witka i dał ci zioła.',
                xp: 195,
                amber: 25,
                item: 'odwar_zywokost',
              },
              sound: 'quest',
            },
          },
          { text: 'Nie przeszkadzam.', next: null },
        ],
      },
      box_reveal: {
        id: 'box_reveal',
        speaker: 'Dobromir',
        portraitId: 'npc_wszebor',
        voiceClipId: 'mb_dobromir_01',
        text: 'Żupan zakazał handlu za rzymskie srebro, a sam je chowa pod woskiem. Oddaj ten list, brama się za niego wytłumaczy.',
        choices: [{ text: 'Rób z tym, co uważasz za słuszne.', next: null }],
      },
      salt_confess: {
        id: 'salt_confess',
        speaker: 'Dobromir',
        portraitId: 'npc_wszebor',
        voiceClipId: 'ss_dobromir_01',
        text: 'Tak, to ja wysypałem kredę do jej garnca. Pomyślałem, że jedną noc karczma przeżyje, a dzieciakowi kowalowej spadał oddech.',
        choices: [
          {
            text: 'Nie oddasz mi tej soli po dobroci?',
            next: 'salt_defend',
          },
        ],
      },
      salt_defend: {
        id: 'salt_defend',
        speaker: 'Dobromir',
        portraitId: 'npc_wszebor',
        voiceClipId: 'ss_dobromir_02',
        text: 'Bez czystej soli zioła z bagna zgniją do rana. Możesz mi to zabrać, ale sam potem staniesz nad ich kołyską.',
        choices: [
          {
            text: 'Zostawiam sól na maści — namówię Bolesławę na podział i ziołową solankę.',
            next: null,
            tag: '[Kompromis]',
          },
          {
            text: 'Oddawaj worek. Karczma nie może stracić zapasu na zimę.',
            next: null,
            tag: '[Odbierz sól siłą]',
            effects: { setFlag: 'dobromir_salt_taken', sound: 'horn' },
          },
        ],
      },
    },
  },

  // ==========================================================
  // NOWE WNĘTRZA, GOSPODY I PIWNICE (BALDUR'S GATE STYLE)
  // ==========================================================
  bozydar_skarbnik: {
    id: 'bozydar_skarbnik',
    startNode: 'intro',
    entryRules: [
      { condition: { flag: 'q_ksiega_done' }, node: 'done' },
      { condition: { questStatus: { id: 'q_ksiega_dlugow', status: 'active' } }, node: 'active' },
    ],
    nodes: {
      intro: {
        id: 'intro',
        speaker: 'Bożydar',
        portraitId: 'npc_ziemowit',
        text: 'Nie gap się na kufry, tylko posłuchaj. Zniknęła woskowa tabliczka danin — bez niej nie wiem, kto oddał zboże, a kto miga się przed zimą.',
        choices: [
          {
            text: 'Gdzie jej szukać?',
            next: 'accept',
            effects: { startQuest: 'q_ksiega_dlugow', sound: 'quest' },
          },
          { text: 'Powodzenia z rachunkami.', next: null },
        ],
      },
      accept: {
        id: 'accept',
        speaker: 'Bożydar',
        portraitId: 'npc_ziemowit',
        text: 'Czeladnik z kuźni mówił, że ktoś kręcił się przy starej klapie pod paleniskiem. Wejdź do kuźni Bogumiła i zejdź do piwnicy pod nią.',
        choices: [{ text: 'Sprawdzę piwnicę pod kuźnią.', next: null }],
      },
      active: {
        id: 'active',
        speaker: 'Bożydar',
        portraitId: 'npc_ziemowit',
        text: 'Masz już tabliczkę spichlerza?',
        choices: [
          {
            text: 'Znalazłem ją w żelaznej skrzyni pod kuźnią.',
            next: 'done',
            condition: { hasItem: { id: 'tabliczka_danin' } },
            tag: '[Oddaj tabliczkę]',
            effects: {
              takeItem: { id: 'tabliczka_danin' },
              setFlag: 'q_ksiega_done',
              changeFaction: { faction: 'wiszno', delta: 15 },
              completeQuest: {
                id: 'q_ksiega_dlugow',
                outcome: 'Tabliczka danin wróciła do skarbnika Bożydara — dostałeś też Młot Kuźni Wiszna.',
                xp: 260,
                amber: 50,
                denars: 20,
                item: 'mlot_kuzni_wiszna',
              },
              sound: 'quest',
            },
          },
          { text: 'Jeszcze szukam.', next: null },
        ],
      },
      done: {
        id: 'done',
        speaker: 'Bożydar',
        portraitId: 'npc_ziemowit',
        text: 'Rachunki znów się zgadzają co do garści zboża. Dobre imię zostawiłeś w tej chacie.',
        choices: [{ text: 'Bywaj.', next: null }],
      },
    },
  },

  grzymislaw_czeladnik: {
    id: 'grzymislaw_czeladnik',
    startNode: 'intro',
    nodes: {
      intro: {
        id: 'intro',
        speaker: 'Grzymisław',
        portraitId: 'npc_bogumil',
        text: 'Ostrożnie przy piecu, iskry lecą! Jak chcesz zejść klapą w rogu, weź dobrą broń — od trzech nocy coś tam drapie w żelazne drzwi.',
        choices: [
          { text: 'Pokaż, co masz na handel.', next: null, tag: '[Handel]', effects: { openShop: 'grzymislaw_czeladnik' } },
          { text: 'Sprawdzę tę piwnicę.', next: null },
        ],
      },
    },
  },

  milka_zielarka: {
    id: 'milka_zielarka',
    startNode: 'intro',
    nodes: {
      intro: {
        id: 'intro',
        speaker: 'Miłka',
        portraitId: 'npc_jagna',
        text: 'Zdejmij mokry płaszcz przy drzwiach. Jagna jest na placu, ale odwary, maści i świeża bylica stoją pod ręką.',
        choices: [
          { text: 'Pokaż zioła i odwary.', next: null, tag: '[Handel]', effects: { openShop: 'milka_zielarka' } },
          {
            text: 'Opatrzysz nasze rany za 6 bursztynów?',
            next: null,
            condition: { hasAmber: 6 },
            tag: '[Leczenie drużyny]',
            effects: { takeAmber: 6, healParty: true, sound: 'heal' },
          },
          { text: 'Dziękuję, Miłko.', next: null },
        ],
      },
    },
  },

  sedziwoj_karczmarz: {
    id: 'sedziwoj_karczmarz',
    startNode: 'intro',
    nodes: {
      intro: {
        id: 'intro',
        speaker: 'Sędziwój',
        portraitId: 'npc_merchant',
        text: 'Siadaj pod Złamanym Kołem! Rzymskie wino jeszcze chłodne, a chleb ciepły. Tylko nie pchaj nosa pod klapę w kącie — to nie moja sprawa.',
        choices: [
          { text: 'Pokaż jadło i wino.', next: null, tag: '[Handel]', effects: { openShop: 'sedziwoj_karczmarz' } },
          {
            text: 'Odpoczniemy tu przy ogniu (8 bursztynów).',
            next: null,
            condition: { hasAmber: 8 },
            tag: '[Odpoczynek]',
            effects: { takeAmber: 8, healParty: true, sound: 'heal' },
          },
          { text: 'Na razie.', next: null },
        ],
      },
    },
  },

  wilkomir_najemnik: {
    id: 'wilkomir_najemnik',
    startNode: 'intro',
    entryRules: [
      { condition: { flag: 'q_sklad_done' }, node: 'done' },
      { condition: { questStatus: { id: 'q_sklad_przemytnikow', status: 'active' } }, node: 'active' },
    ],
    nodes: {
      intro: {
        id: 'intro',
        speaker: 'Wilkomir',
        portraitId: 'npc_guard',
        text: 'Pod tą podłogą siedzą ludzie z łukami i trzymają cudzy towar. Sam tam nie zejdę, bo mi zapłacili za mało. Chcesz zarobić?',
        choices: [
          {
            text: 'Wchodzę w to. Czego potrzebujesz z dołu?',
            next: 'accept',
            effects: { startQuest: 'q_sklad_przemytnikow', sound: 'quest' },
          },
          { text: 'Nie tym razem.', next: null },
        ],
      },
      accept: {
        id: 'accept',
        speaker: 'Wilkomir',
        portraitId: 'npc_guard',
        text: 'Przynieś ciężki klucz przemytników ze skrzyni pod amforami. Uważaj na sidła przy ścianach.',
        choices: [{ text: 'Zaraz wrócę z kluczem.', next: null }],
      },
      active: {
        id: 'active',
        speaker: 'Wilkomir',
        portraitId: 'npc_guard',
        text: 'Wciąż żyjesz. Masz ten klucz ze składu?',
        choices: [
          {
            text: 'Oto klucz przemytników. Straż na dole nie sprawi już kłopotu.',
            next: 'done',
            condition: { hasItem: { id: 'klucz_przemytnikow' } },
            tag: '[Oddaj klucz]',
            effects: {
              takeItem: { id: 'klucz_przemytnikow' },
              setFlag: 'q_sklad_done',
              changeFaction: { faction: 'szlak', delta: 15 },
              completeQuest: {
                id: 'q_sklad_przemytnikow',
                outcome: 'Rozbiłeś tajny skład pod gospodą „Pod Złamanym Kołem” i oddałeś klucz Wilkomirowi.',
                xp: 245,
                amber: 44,
                denars: 24,
              },
              sound: 'quest',
            },
          },
          { text: 'Jeszcze schodzę na dół.', next: null },
        ],
      },
      done: {
        id: 'done',
        speaker: 'Wilkomir',
        portraitId: 'npc_guard',
        text: 'Czysta robota. Karczmarz nawet nie mrugnął, jak wynosiliśmy ich rachunki.',
        choices: [{ text: 'Bywaj.', next: null }],
      },
    },
  },

  swietlana_gospodyni: {
    id: 'swietlana_gospodyni',
    startNode: 'intro',
    nodes: {
      intro: {
        id: 'intro',
        speaker: 'Swietłana',
        portraitId: 'npc_woman',
        text: 'Ogrzej ręce przy piecu! Po wietrze od Słonego Morza dobry kubek miodu potrafi postawić na nogi każdego poławiacza.',
        choices: [
          { text: 'Pokaż towary i jadło.', next: null, tag: '[Handel]', effects: { openShop: 'swietlana_gospodyni' } },
          {
            text: 'Odpoczniemy w cieple (8 bursztynów).',
            next: null,
            condition: { hasAmber: 8 },
            tag: '[Odpoczynek]',
            effects: { takeAmber: 8, healParty: true, sound: 'heal' },
          },
          { text: 'Dzięki, gospodyni.', next: null },
        ],
      },
    },
  },

  jurgis_nurek: {
    id: 'jurgis_nurek',
    startNode: 'intro',
    nodes: {
      intro: {
        id: 'intro',
        speaker: 'Jurgis',
        portraitId: 'npc_milorad',
        text: 'Nurkowałem pod wrakiem rzymskiej galery na Brzegu Jantaru. Fala tam bije ciężko, a w ładowni do dziś leży srebro — tyle że Morski Car pilnuje każdego gwoździa.',
        choices: [
          { text: 'Dzięki za przestrogę, Jurgisie.', next: null },
        ],
      },
    },
  },
};
