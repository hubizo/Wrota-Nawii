// ============================================================
// Fabuła 3.0 — „Kronika Popiołu i Bursztynu”
// Prolog i 4 ilustrowane rozdziały (Akty I–IV)
// ============================================================

export interface StoryChapter {
  id: 'prolog' | 'akt1' | 'akt2' | 'akt3' | 'akt4';
  kicker: string;
  title: string;
  subtitle: string;
  quote: string;
  body: string;
}

export const STORY_CHAPTERS: StoryChapter[] = [
  {
    id: 'prolog',
    kicker: 'PROLOG · OK. 78 ROKU N.E.',
    title: 'Popiół nad Wisłą',
    subtitle: 'Ziemie Wenedów, dorzecze środkowej Wisły',
    quote: '„Dopóki płonie święty ogień, żywi i umarli znają swoje miejsce.”',
    body:
      'Na południu, za górami i wielką rzeką Dunajem, rosną kamienne warownie Rzymu. Przez puszcze i brody ciągną wozy kupców ze srebrnymi denarami, szukając złota północy — bursztynu znad Słonego Morza.\n\n' +
      'W sercu tych ziem leży Gród Wiszno. Od trzech nowiów prastary Znicz Swarożyca na środku placu słabnie i błękitnieje, choć dębowe polana są suche jak kość. W noce bez wiatru z północnych kurhanów niesie się szept dawno spalonych rodów.\n\n' +
      'Ty, {name}, stoisz pod dębową palisadą pod opieką bóstwa {deity}. Podejdź do żercy Wszebora przy słabnącym Zniczu — bo ta zima może nie odejść przez trzy lata.',
  },
  {
    id: 'akt1',
    kicker: 'AKT I',
    title: 'Znak Pękniętego Dębu',
    subtitle: 'Trzy naruszone miejsca mocy',
    quote: '„Nie wiatr zgasił święty ogień, lecz czyjaś zimna dłoń.”',
    body:
      'Wszebor potwierdził twoje najgorsze przeczucia. Znicz w Grodzie Wiszno gaśnie, ponieważ w jednej porze roku naruszono równowagę trzech świętych miejsc nad Wisłą: w Gaju Peruna na zachodzie obudził się rozeźlony Leszy, nad Brodem na wschodzie płacze Rusałka Marzanna, a ze Szlaku Bursztynowego na południu zniknął dębowy Idol Gromowładnego.\n\n' +
      'Każdy z tych znaków prowadzi ku większej prawdzie. Rozejrzyj się po grodzie, zbierz towarzyszy i przywróć głos puszczy oraz rzece.',
  },
  {
    id: 'akt2',
    kicker: 'AKT II',
    title: 'Bursztyn i Zdrada',
    subtitle: 'Cienie na Szlaku Bursztynowym',
    quote: '„Srebrny denar błyszczy najjaśniej w dłoni tego, kto sprzedaje pamięć.”',
    body:
      'Nie była to ślepa złość duchów ani przypadek. Na Szlaku Bursztynowym ślady kradzieży, zuchwałej bandy Gniewka i tajemnego handlu rzymskiego kupca Lucjusza splatają się w jedną sieć.\n\n' +
      'Ktoś z północy — człowiek w czarnym płaszczu, którego boją się nawet rabusie — wykupuje i łamie pieczęcie starego świata, by osłabić święty ogień Wiszna. Czas zdobyć dowody i ruszyć po święte żelazo na Polanę Dymarek.',
  },
  {
    id: 'akt3',
    kicker: 'AKT III',
    title: 'Ogień Dymarek i Imię Popiołu',
    subtitle: 'Tajemnica sprzed dwunastu zim',
    quote: '„Najcięższe żelazo kuje się w milczeniu — najcięższa wina wraca po latach.”',
    body:
      'Piece dymarkowe Mścisława znów oddychają czystym, złocistym żarem Swarożyca, a w twoich dłoniach spoczywa Kamień Zniczowy. Brama do Kurhanów Przodków na północy stoi otworem.\n\n' +
      'Coraz wyraźniej widać jednak, że Złowiesław nie jest zwykłym szaleńcem. Dwanaście zim temu w pożarze granicznej strażnicy przelała się krew, o której starszyzna Wiszna wolała milczeć. Jeśli zdołasz poznać prawdę u Wszebora, zanim staniesz w kamiennym kręgu, los pieśni może odmienić się raz na zawsze.',
  },
  {
    id: 'akt4',
    kicker: 'AKT IV',
    title: 'Wrota Nawii',
    subtitle: 'Ostatnia pieśń między światami',
    quote: '„Stają naprzeciw siebie żywi, umarli i ci, którzy zapomnieli, po której są stronie.”',
    body:
      'Przekroczyłeś próg Kurhanów Przodków. Chłodna mgła unosi się nad kopcami, w których od pokoleń spoczywają popielnice Wenedów. Przed tobą stoi kamienny krąg — i człowiek, który postanowił rozewrzeć Bramę Nawii, by już nikt nigdy nie spalił naszych grodów.\n\n' +
      'Niezależnie od tego, czy sięgniesz po święte żelazo, mądrość przodków, imię z przeszłości czy mroczną pieczęć — tej nocy rozstrzygnie się przyszłość dorzecza Wisły.',
  },
];

export function getStoryChapter(id: string): StoryChapter | undefined {
  return STORY_CHAPTERS.find((c) => c.id === id);
}

export function formatChapterBody(chapter: StoryChapter, playerName: string, deityName: string): string {
  return chapter.body.replace(/\{name\}/g, playerName).replace(/\{deity\}/g, deityName);
}
