import { createInitialClubManagement, getStadiumCapacity, getStadiumTierLabel } from './clubOps';
import { getClubsForLeague, getLeagueDef } from './data';
import { getTeamLineRatings } from './formations';
import { getClubHarmony } from './harmony';
import { getManagerFullName } from './managerEngine';
import { computeStandings } from './season';
import type {
  CareerState,
  Club,
  FormationId,
  HallOfFameEntry,
  Mentality,
  Player,
  Position,
  StandingsRow,
} from './types';

export interface ClubHistoricalMeta {
  founded: number;
  city: string;
  manager: string;
  leagueTitles: number;
  domesticCups: number;
  continentalTitles: number;
  historySummary: string;
  achievements: string[];
}

const CLUB_META: Record<string, ClubHistoricalMeta> = {
  // Premier League
  mci: {
    founded: 1880,
    city: 'Manchester, England',
    manager: 'Pep Guardiola',
    leagueTitles: 10,
    domesticCups: 15,
    continentalTitles: 3,
    historySummary:
      'Evolved into England’s dominant modern powerhouse, highlighted by the historic 2022–23 continental Treble and four consecutive top-flight crowns.',
    achievements: ['2023 Continental Treble', '100-Point Centurions (2017–18)', '4 Straight Premier League Titles'],
  },
  ars: {
    founded: 1886,
    city: 'London, England',
    manager: 'Mikel Arteta',
    leagueTitles: 13,
    domesticCups: 16,
    continentalTitles: 1,
    historySummary:
      'North London’s storied institution famed for stylish attacking football, 14 FA Cups, and the unbeaten 2003–04 Invincibles league campaign.',
    achievements: ['2003–04 Invincibles Season', 'Record 14 FA Cups', '13 English League Titles'],
  },
  liv: {
    founded: 1892,
    city: 'Liverpool, England',
    manager: 'Arne Slot',
    leagueTitles: 19,
    domesticCups: 18,
    continentalTitles: 10,
    historySummary:
      'England’s most decorated club in European competition, propelled by the iconic Kop at Anfield and six European Cup / Champions League triumphs.',
    achievements: ['6x European Cup / Champions League', '19 English Top-Flight Titles', '2005 Miracle of Istanbul'],
  },
  che: {
    founded: 1905,
    city: 'London, England',
    manager: 'Enzo Maresca',
    leagueTitles: 6,
    domesticCups: 13,
    continentalTitles: 6,
    historySummary:
      'West London’s two-time Champions League winners who have lifted every major UEFA club competition across a trophy-laden modern era.',
    achievements: ['2x UEFA Champions League (2012, 2021)', '2x UEFA Europa League', '6 English Titles'],
  },
  mun: {
    founded: 1878,
    city: 'Manchester, England',
    manager: 'Ruben Amorim',
    leagueTitles: 20,
    domesticCups: 19,
    continentalTitles: 5,
    historySummary:
      'Record 20-time English champions forged by Matt Busby and Sir Alex Ferguson, including England’s legendary 1999 Treble at Camp Nou.',
    achievements: ['Record 20 League Titles', '1999 Continental Treble', '3x European Champions'],
  },
  tot: {
    founded: 1882,
    city: 'London, England',
    manager: 'Ange Postecoglou',
    leagueTitles: 2,
    domesticCups: 12,
    continentalTitles: 3,
    historySummary:
      'Famous for becoming the first British club to lift a major European trophy in 1963 and completing the iconic 1960–61 League and FA Cup Double.',
    achievements: ['1960–61 Double Winners', '2x UEFA Cup Champions', '1963 Cup Winners’ Cup'],
  },
  new: {
    founded: 1892,
    city: 'Newcastle upon Tyne, England',
    manager: 'Eddie Howe',
    leagueTitles: 4,
    domesticCups: 6,
    continentalTitles: 1,
    historySummary:
      'Backed by one of Britain’s most passionate fanbases at St James’ Park, combining four historic league crowns with six FA Cup triumphs.',
    achievements: ['6x FA Cup Champions', '4 English League Titles', '1969 Inter-Cities Fairs Cup'],
  },
  avl: {
    founded: 1874,
    city: 'Birmingham, England',
    manager: 'Unai Emery',
    leagueTitles: 7,
    domesticCups: 12,
    continentalTitles: 2,
    historySummary:
      'Founding members of the English Football League with seven championships and an unforgettable 1982 European Cup victory in Rotterdam.',
    achievements: ['1982 European Cup Winners', '7x English Champions', '7x FA Cup Winners'],
  },
  bha: {
    founded: 1901,
    city: 'Brighton, England',
    manager: 'Fabian Hürzeler',
    leagueTitles: 0,
    domesticCups: 0,
    continentalTitles: 0,
    historySummary:
      'Celebrated for data-led recruitment and progressive possession football, rising from near-relegation out of the Football League to UEFA Europa League football.',
    achievements: ['2023–24 Europa League Knockout Run', '1983 FA Cup Finalists'],
  },
  nfo: {
    founded: 1865,
    city: 'Nottingham, England',
    manager: 'Nuno Espírito Santo',
    leagueTitles: 1,
    domesticCups: 6,
    continentalTitles: 3,
    historySummary:
      'One of football’s most legendary clubs: back-to-back European Cup champions under Brian Clough in 1979 and 1980 at the City Ground.',
    achievements: ['2x European Cup Winners (1979, 1980)', '1978 English Champions', '4x League Cup'],
  },
  whu: {
    founded: 1895,
    city: 'London, England',
    manager: 'Graham Potter',
    leagueTitles: 0,
    domesticCups: 3,
    continentalTitles: 2,
    historySummary:
      'The Academy of Football in East London, proud home to England’s 1966 World Cup spine, three FA Cups, and the unbeaten 2023 Conference League run.',
    achievements: ['2023 UEFA Conference League', '1965 European Cup Winners’ Cup', '3x FA Cup Winners'],
  },

  // La Liga
  rma: {
    founded: 1902,
    city: 'Madrid, Spain',
    manager: 'Carlo Ancelotti',
    leagueTitles: 36,
    domesticCups: 20,
    continentalTitles: 21,
    historySummary:
      'European football’s undisputed royalty, boasting a record 15 UEFA Champions League crowns and 36 Spanish league championships.',
    achievements: ['Record 15 European Cups / UCL', '36x La Liga Champions', 'FIFA Club of the 20th Century'],
  },
  fcb: {
    founded: 1899,
    city: 'Barcelona, Spain',
    manager: 'Hansi Flick',
    leagueTitles: 27,
    domesticCups: 31,
    continentalTitles: 10,
    historySummary:
      'Catalan giants renowned for La Masia and total possession play, completing historic European trebles in both 2009 and 2015.',
    achievements: ['2x Continental Treble (2009, 2015)', '5x Champions League', 'Record 31 Copa del Rey'],
  },
  atm: {
    founded: 1903,
    city: 'Madrid, Spain',
    manager: 'Diego Simeone',
    leagueTitles: 11,
    domesticCups: 10,
    continentalTitles: 6,
    historySummary:
      'Relentless competitors built on iron defensive discipline and fierce counter-attacking spirit under Diego Simeone’s long-standing tenure.',
    achievements: ['11x La Liga Champions', '3x UEFA Europa League', '10x Copa del Rey'],
  },
  ath: {
    founded: 1898,
    city: 'Bilbao, Spain',
    manager: 'Ernesto Valverde',
    leagueTitles: 8,
    domesticCups: 24,
    continentalTitles: 0,
    historySummary:
      'Never relegated from La Liga and celebrated worldwide for fielding exclusively Basque-heritage footballers at roaring San Mamés.',
    achievements: ['8x La Liga Champions', '24x Copa del Rey Winners', 'Ever-Present in La Liga'],
  },
  rso: {
    founded: 1909,
    city: 'San Sebastián, Spain',
    manager: 'Imanol Alguacil',
    leagueTitles: 2,
    domesticCups: 3,
    continentalTitles: 0,
    historySummary:
      'Zubieta’s youth-driven Basque pride that claimed back-to-back La Liga championships in 1981 and 1982 alongside modern Champions League runs.',
    achievements: ['2x La Liga Champions (1981, 1982)', '2020 Copa del Rey Winners'],
  },
  vil: {
    founded: 1923,
    city: 'Villarreal, Spain',
    manager: 'Marcelino',
    leagueTitles: 0,
    domesticCups: 0,
    continentalTitles: 1,
    historySummary:
      'The Yellow Submarine famously overcame giant odds to lift the 2021 UEFA Europa League and reach two UEFA Champions League semifinals.',
    achievements: ['2021 UEFA Europa League Champions', '2x UCL Semifinalists'],
  },
  bet: {
    founded: 1907,
    city: 'Seville, Spain',
    manager: 'Manuel Pellegrini',
    leagueTitles: 1,
    domesticCups: 3,
    continentalTitles: 0,
    historySummary:
      'Beloved across Andalusia for exuberant supporters at Benito Villamarín, a famous 1935 title, and three Copa del Rey trophies.',
    achievements: ['1935 La Liga Champions', '3x Copa del Rey Winners'],
  },
  cel: {
    founded: 1923,
    city: 'Vigo, Spain',
    manager: 'Claudio Giráldez',
    leagueTitles: 0,
    domesticCups: 0,
    continentalTitles: 1,
    historySummary:
      'Galicia’s sky-blue pride at Balaídos, renowned for technical attacking football, homegrown talent, and memorable European runs.',
    achievements: ['2000 UEFA Intertoto Cup', '2016–17 Europa League Semifinalists', '3x Copa del Rey Finalists'],
  },
  gir: {
    founded: 1930,
    city: 'Girona, Spain',
    manager: 'Míchel',
    leagueTitles: 0,
    domesticCups: 0,
    continentalTitles: 0,
    historySummary:
      'One of Spain’s finest modern fairy tales, soaring from the lower divisions to a blistering third-place La Liga finish and Champions League debut.',
    achievements: ['2023–24 Historic 3rd Place in La Liga', 'UEFA Champions League Debut'],
  },
  sev: {
    founded: 1890,
    city: 'Seville, Spain',
    manager: 'García Pimienta',
    leagueTitles: 1,
    domesticCups: 5,
    continentalTitles: 8,
    historySummary:
      'Andalusia’s kings of knockout Europe with an unmatched seven UEFA Cup / Europa League titles won across the 21st century.',
    achievements: ['Record 7x UEFA Europa League', '5x Copa del Rey', '1946 La Liga Champions'],
  },
  val: {
    founded: 1919,
    city: 'Valencia, Spain',
    manager: 'Carlos Corberán',
    leagueTitles: 6,
    domesticCups: 8,
    continentalTitles: 4,
    historySummary:
      'Historic Mestalla giants with six Spanish league championships, eight Copas del Rey, and back-to-back Champions League finals in 2000 and 2001.',
    achievements: ['6x La Liga Champions', '2004 La Liga & UEFA Cup Double', '8x Copa del Rey'],
  },

  // Bundesliga
  fcbm: {
    founded: 1900,
    city: 'Munich, Germany',
    manager: 'Vincent Kompany',
    leagueTitles: 33,
    domesticCups: 20,
    continentalTitles: 8,
    historySummary:
      'Germany’s record-breaking powerhouse with 33 national titles, six European Cups, and two historic continental trebles.',
    achievements: ['6x European Cup / UCL', '33x German Champions', '2x Continental Treble (2013, 2020)'],
  },
  b04: {
    founded: 1904,
    city: 'Leverkusen, Germany',
    manager: 'Xabi Alonso',
    leagueTitles: 1,
    domesticCups: 2,
    continentalTitles: 1,
    historySummary:
      'Shattered records in 2023–24 by completing the Bundesliga’s first-ever unbeaten championship season alongside the DFB-Pokal.',
    achievements: ['2023–24 Invincible Bundesliga & Pokal Double', '1988 UEFA Cup Champions'],
  },
  bvb: {
    founded: 1909,
    city: 'Dortmund, Germany',
    manager: 'Niko Kovač',
    leagueTitles: 8,
    domesticCups: 5,
    continentalTitles: 2,
    historySummary:
      'Driven by the towering Yellow Wall of Signal Iduna Park, famously conquering Juventus in Munich to lift the 1997 UEFA Champions League.',
    achievements: ['1997 UEFA Champions League', '8x German Champions', '5x DFB-Pokal'],
  },
  rbl: {
    founded: 2009,
    city: 'Leipzig, Germany',
    manager: 'Marco Rose',
    leagueTitles: 0,
    domesticCups: 2,
    continentalTitles: 0,
    historySummary:
      'Known for high-tempo vertical pressing and elite talent development, quickly establishing themselves as regular Champions League contenders.',
    achievements: ['2x DFB-Pokal Winners (2022, 2023)', '2020 UCL Semifinalists'],
  },
  vfb: {
    founded: 1893,
    city: 'Stuttgart, Germany',
    manager: 'Sebastian Hoeneß',
    leagueTitles: 5,
    domesticCups: 3,
    continentalTitles: 0,
    historySummary:
      'Swabian heavyweights steeped in championship tradition, blending youth academy icons with exhilarating modern attacking football.',
    achievements: ['5x German Champions', '3x DFB-Pokal Winners'],
  },
  sge: {
    founded: 1899,
    city: 'Frankfurt, Germany',
    manager: 'Dino Toppmöller',
    leagueTitles: 1,
    domesticCups: 5,
    continentalTitles: 2,
    historySummary:
      'Cup specialists across Germany and Europe, famously uniting a travelling army to win both the 1980 UEFA Cup and 2022 Europa League.',
    achievements: ['2x UEFA Cup / Europa League (1980, 2022)', '5x DFB-Pokal Winners'],
  },
  scf: {
    founded: 1904,
    city: 'Freiburg, Germany',
    manager: 'Julian Schuster',
    leagueTitles: 0,
    domesticCups: 0,
    continentalTitles: 0,
    historySummary:
      'Model of long-term coaching stability and youth scouting in the Black Forest, consistently overachieving in the Bundesliga and Europe.',
    achievements: ['2022 DFB-Pokal Finalists', 'Repeated Europa League Knockout Runs'],
  },
  wob: {
    founded: 1945,
    city: 'Wolfsburg, Germany',
    manager: 'Ralph Hasenhüttl',
    leagueTitles: 1,
    domesticCups: 1,
    continentalTitles: 0,
    historySummary:
      'Etched into German folklore through their unforgettable 2008–09 Bundesliga championship surge and 2015 DFB-Pokal triumph.',
    achievements: ['2008–09 Bundesliga Champions', '2015 DFB-Pokal Winners'],
  },
  bmg: {
    founded: 1900,
    city: 'Mönchengladbach, Germany',
    manager: 'Gerardo Seoane',
    leagueTitles: 5,
    domesticCups: 3,
    continentalTitles: 2,
    historySummary:
      'Die Fohlen thrilled Europe during the 1970s, sweeping five Bundesliga crowns and two UEFA Cups with fearless attacking flair.',
    achievements: ['5x Bundesliga Champions', '2x UEFA Cup Champions (1975, 1979)'],
  },
  tsg: {
    founded: 1899,
    city: 'Sinsheim, Germany',
    manager: 'Christian Ilzer',
    leagueTitles: 0,
    domesticCups: 0,
    continentalTitles: 0,
    historySummary:
      'Modern Kraichgau innovators known for bold attacking football, progressive youth development, and UEFA Champions League qualification.',
    achievements: ['2017–18 3rd Place in Bundesliga', 'UEFA Champions League Group Stage'],
  },
  m05: {
    founded: 1905,
    city: 'Mainz, Germany',
    manager: 'Bo Henriksen',
    leagueTitles: 0,
    domesticCups: 0,
    continentalTitles: 0,
    historySummary:
      'High-intensity carnival club of the MEWA Arena, famous for nurturing elite managers like Jürgen Klopp and Thomas Tuchel and fearless pressing.',
    achievements: ['5th Place Bundesliga Finish (2010–11)', 'UEFA Europa League Campaigns'],
  },
  svw: {
    founded: 1899,
    city: 'Bremen, Germany',
    manager: 'Ole Werner',
    leagueTitles: 4,
    domesticCups: 6,
    continentalTitles: 1,
    historySummary:
      'Northern German aristocrats of the Weserstadion with four Bundesliga titles, six Pokal crowns, and the 1992 European Cup Winners’ Cup.',
    achievements: ['4x German Champions', '6x DFB-Pokal', '2004 Bundesliga & Pokal Double'],
  },

  // Ligue 1
  psg: {
    founded: 1970,
    city: 'Paris, France',
    manager: 'Luis Enrique',
    leagueTitles: 12,
    domesticCups: 24,
    continentalTitles: 1,
    historySummary:
      'France’s most successful club in domestic titles, dominating Ligue 1 in the Parc des Princes with dazzling star power.',
    achievements: ['Record 12 Ligue 1 Titles', '15x Coupe de France', '1996 Cup Winners’ Cup'],
  },
  asm: {
    founded: 1924,
    city: 'Fontvieille, Monaco',
    manager: 'Adi Hütter',
    leagueTitles: 8,
    domesticCups: 6,
    continentalTitles: 0,
    historySummary:
      'Principality powerhouse famous for launching global superstars and capturing eight French championships alongside the 2004 UCL final.',
    achievements: ['8x Ligue 1 Champions', '2004 & 2017 UCL Deep Runs', '5x Coupe de France'],
  },
  om: {
    founded: 1899,
    city: 'Marseille, France',
    manager: 'Roberto De Zerbi',
    leagueTitles: 9,
    domesticCups: 13,
    continentalTitles: 1,
    historySummary:
      'Fiery Stade Vélodrome titans and the only French club to ever hoist the UEFA Champions League trophy after triumphing in Munich 1993.',
    achievements: ['1993 UEFA Champions League Winners', '9x Ligue 1 Champions', '10x Coupe de France'],
  },
  losc: {
    founded: 1944,
    city: 'Lille, France',
    manager: 'Bruno Génésio',
    leagueTitles: 4,
    domesticCups: 6,
    continentalTitles: 0,
    historySummary:
      'Northern French tacticians who famously stunned Europe with domestic championships in 2011 and 2021.',
    achievements: ['4x Ligue 1 Champions (incl. 2011, 2021)', '6x Coupe de France'],
  },
  ol: {
    founded: 1950,
    city: 'Lyon, France',
    manager: 'Paulo Fonseca',
    leagueTitles: 7,
    domesticCups: 6,
    continentalTitles: 0,
    historySummary:
      'Reigned supreme over French football throughout the 2000s with an unprecedented streak of seven consecutive Ligue 1 titles.',
    achievements: ['7 Consecutive Ligue 1 Titles (2002–2008)', '5x Coupe de France'],
  },
  ogcn: {
    founded: 1904,
    city: 'Nice, France',
    manager: 'Franck Haise',
    leagueTitles: 4,
    domesticCups: 3,
    continentalTitles: 0,
    historySummary:
      'French Riviera stalwarts who captured four league titles during the golden 1950s and continue to challenge atop Ligue 1.',
    achievements: ['4x French Champions', '3x Coupe de France Winners'],
  },
  rcl: {
    founded: 1906,
    city: 'Lens, France',
    manager: 'Will Still',
    leagueTitles: 1,
    domesticCups: 1,
    continentalTitles: 0,
    historySummary:
      'Mining-region icons backed by the singing faithful of Bollaert-Delelis, crowned French champions in 1998.',
    achievements: ['1998 Ligue 1 Champions', '1999 Coupe de la Ligue', '2000 UEFA Cup Semifinal'],
  },
  srfc: {
    founded: 1901,
    city: 'Rennes, France',
    manager: 'Habib Beye',
    leagueTitles: 0,
    domesticCups: 3,
    continentalTitles: 0,
    historySummary:
      'Brittany’s premier academy producer, renowned for developing elite French internationals and lifting the 2019 Coupe de France.',
    achievements: ['3x Coupe de France (1965, 1971, 2019)', 'Elite French Youth Academy'],
  },
  sb29: {
    founded: 1950,
    city: 'Brest, France',
    manager: 'Éric Roy',
    leagueTitles: 0,
    domesticCups: 0,
    continentalTitles: 0,
    historySummary:
      'Finistère’s overachieving Pirates who stunned Ligue 1 with a third-place finish in 2024 to qualify for the UEFA Champions League.',
    achievements: ['2023–24 Historic 3rd Place in Ligue 1', 'UEFA Champions League Campaign'],
  },
  rcs: {
    founded: 1906,
    city: 'Strasbourg, France',
    manager: 'Liam Rosenior',
    leagueTitles: 1,
    domesticCups: 6,
    continentalTitles: 0,
    historySummary:
      'Alsace’s flagship club with a proud 1979 French championship and multiple national cup triumphs at Meinau.',
    achievements: ['1979 French Champions', '3x Coupe de France', '3x Coupe de la Ligue'],
  },

  // Liga Portugal
  scp: {
    founded: 1906,
    city: 'Lisbon, Portugal',
    manager: 'Rui Borges',
    leagueTitles: 20,
    domesticCups: 21,
    continentalTitles: 1,
    historySummary:
      'Lisbon’s Leões, celebrated for Portugal’s most prolific football academy at Alcochete, 20 league titles, and the 1964 Cup Winners’ Cup.',
    achievements: ['20x Primeira Liga Champions', '1964 Cup Winners’ Cup', 'Alcochete Academy Heritage'],
  },
  slb: {
    founded: 1904,
    city: 'Lisbon, Portugal',
    manager: 'Bruno Lage',
    leagueTitles: 38,
    domesticCups: 33,
    continentalTitles: 2,
    historySummary:
      'Portugal’s most decorated domestic force with 38 championships and consecutive European Cup victories inspired by Eusébio.',
    achievements: ['Record 38 Primeira Liga Titles', '2x European Cup (1961, 1962)', '26x Taça de Portugal'],
  },
  fcp: {
    founded: 1893,
    city: 'Porto, Portugal',
    manager: 'Martín Anselmi',
    leagueTitles: 30,
    domesticCups: 24,
    continentalTitles: 4,
    historySummary:
      'Northern giants and Portugal’s fiercest European conquerors, winning Champions League crowns in 1987 and 2004 plus two UEFA Cups.',
    achievements: ['2x European Cup / UCL (1987, 2004)', '30x Primeira Liga', '2x UEFA Cup / UEL'],
  },
  scb: {
    founded: 1921,
    city: 'Braga, Portugal',
    manager: 'Carlos Carvalhal',
    leagueTitles: 0,
    domesticCups: 6,
    continentalTitles: 0,
    historySummary:
      'The Archbishops of Minho have firmly joined Portugal’s top tier, collecting domestic cups and reaching the 2011 Europa League final.',
    achievements: ['3x Taça de Portugal', '3x Taça da Liga', '2011 Europa League Finalists'],
  },
  vsc: {
    founded: 1922,
    city: 'Guimarães, Portugal',
    manager: 'Luís Freire',
    leagueTitles: 0,
    domesticCups: 2,
    continentalTitles: 0,
    historySummary:
      'Backed by one of Portugal’s loudest home supports at D. Afonso Henriques, famously capturing the 2013 Taça de Portugal.',
    achievements: ['2013 Taça de Portugal Winners', '1988 Supertaça Winners'],
  },
  fam: {
    founded: 1931,
    city: 'Vila Nova de Famalicão, Portugal',
    manager: 'Hugo Oliveira',
    leagueTitles: 0,
    domesticCups: 0,
    continentalTitles: 0,
    historySummary:
      'Ambitious Minho outfit recognized across Europe for spotting and launching high-upside young talent in the Primeira Liga.',
    achievements: ['Consistent Primeira Liga Top-Half Challenger'],
  },
  mor: {
    founded: 1938,
    city: 'Moreira de Cónegos, Portugal',
    manager: 'Cristiano Bacci',
    leagueTitles: 0,
    domesticCups: 1,
    continentalTitles: 0,
    historySummary:
      'Tightly organized northern side remembered for defeating Braga and Benfica to capture the 2017 Taça da Liga.',
    achievements: ['2017 Taça da Liga Champions'],
  },
  estp: {
    founded: 1939,
    city: 'Estoril, Portugal',
    manager: 'Ian Cathro',
    leagueTitles: 0,
    domesticCups: 0,
    continentalTitles: 0,
    historySummary:
      'Coastal Lisbon-area Canarinhos boasting a vibrant academy, two Europa League group campaigns, and attacking Primeira Liga flair.',
    achievements: ['2x UEFA Europa League Group Stage', '2024 Taça da Liga Finalists'],
  },
  cas: {
    founded: 1920,
    city: 'Lisbon, Portugal',
    manager: 'João Pereira',
    leagueTitles: 0,
    domesticCups: 0,
    continentalTitles: 0,
    historySummary:
      'Historic Lisbon institution that returned to the Portuguese top flight after an 83-year wait with disciplined tactical poise.',
    achievements: ['Historic 2022 Top-Flight Return'],
  },
  rio: {
    founded: 1939,
    city: 'Vila do Conde, Portugal',
    manager: 'Petit',
    leagueTitles: 0,
    domesticCups: 0,
    continentalTitles: 0,
    historySummary:
      'Coastal footballing nursery with multiple European qualifying campaigns and two Taça de Portugal final appearances.',
    achievements: ['2x Taça de Portugal Finalists', 'UEFA Europa League Campaigns'],
  },
  gil: {
    founded: 1924,
    city: 'Barcelos, Portugal',
    manager: 'Bruno Pinheiro',
    leagueTitles: 0,
    domesticCups: 0,
    continentalTitles: 0,
    historySummary:
      'Proud Barcelos side known as Os Galos, earning their maiden European qualification with spirited attacking displays.',
    achievements: ['2022–23 European Conference League Debut'],
  },

  // Süper Lig
  gs: {
    founded: 1905,
    city: 'Istanbul, Turkey',
    manager: 'Okan Buruk',
    leagueTitles: 24,
    domesticCups: 18,
    continentalTitles: 2,
    historySummary:
      'Turkey’s most decorated club with 24 Süper Lig titles and the landmark 2000 UEFA Cup & UEFA Super Cup double.',
    achievements: ['Record 24 Süper Lig Titles', '2000 UEFA Cup & Super Cup Champions', '18x Turkish Cup'],
  },
  fb: {
    founded: 1907,
    city: 'Istanbul, Turkey',
    manager: 'José Mourinho',
    leagueTitles: 19,
    domesticCups: 7,
    continentalTitles: 0,
    historySummary:
      'Kadıköy’s Yellow Canaries, celebrated across Turkey for fierce championship pursuits and the roaring Chobani/Şükrü Saracoğlu atmosphere.',
    achievements: ['19 Süper Lig Championships', '7x Turkish Cup Winners', '2013 UEL Semifinalists'],
  },
  bjk: {
    founded: 1903,
    city: 'Istanbul, Turkey',
    manager: 'Ole Gunnar Solskjær',
    leagueTitles: 16,
    domesticCups: 11,
    continentalTitles: 0,
    historySummary:
      'Turkey’s oldest sporting club, famous for the deafening acoustics along the Bosphorus and an unbeaten 1991–92 league season.',
    achievements: ['16 Süper Lig Titles', '1991–92 Invincible League Season', '11x Turkish Cup'],
  },
  ts: {
    founded: 1967,
    city: 'Trabzon, Turkey',
    manager: 'Şenol Güneş',
    leagueTitles: 7,
    domesticCups: 9,
    continentalTitles: 0,
    historySummary:
      'The Black Sea Storm famously broke Istanbul’s monopoly in 1976 and roared back to capture the 2021–22 Süper Lig championship.',
    achievements: ['7 Süper Lig Championships', '9x Turkish Cup Winners'],
  },
  ibfk: {
    founded: 1990,
    city: 'Istanbul, Turkey',
    manager: 'Çağdaş Atan',
    leagueTitles: 1,
    domesticCups: 0,
    continentalTitles: 0,
    historySummary:
      'Became only the sixth club in Turkish history to lift the Süper Lig crown when they triumphed in 2019–20.',
    achievements: ['2019–20 Süper Lig Champions'],
  },
  sam: {
    founded: 1965,
    city: 'Samsun, Turkey',
    manager: 'Thomas Reis',
    leagueTitles: 0,
    domesticCups: 0,
    continentalTitles: 0,
    historySummary:
      'Proud Black Sea club with deep top-flight roots and an exciting modern resurgence in the Süper Lig upper half.',
    achievements: ['2023 TFF First League Champions', '2x Balkans Cup'],
  },
  goz: {
    founded: 1925,
    city: 'İzmir, Turkey',
    manager: 'Stanimir Stoilov',
    leagueTitles: 0,
    domesticCups: 2,
    continentalTitles: 0,
    historySummary:
      'İzmir’s historic giant with two Turkish Cups and an iconic run to the 1969 Inter-Cities Fairs Cup semifinals.',
    achievements: ['2x Turkish Cup Winners (1969, 1970)', '1969 Fairs Cup Semifinalists'],
  },
  kon: {
    founded: 1922,
    city: 'Konya, Turkey',
    manager: 'Recep Uçar',
    leagueTitles: 0,
    domesticCups: 2,
    continentalTitles: 0,
    historySummary:
      'Anatolian Eagles backed by a roaring green-and-white fortress, lifting the 2017 Turkish Cup and Super Cup with resilient organization.',
    achievements: ['2017 Turkish Cup Winners', '2017 Turkish Super Cup', 'UEFA Europa League Campaigns'],
  },
  ala: {
    founded: 1948,
    city: 'Alanya, Turkey',
    manager: 'Sami Uğurlu',
    leagueTitles: 0,
    domesticCups: 0,
    continentalTitles: 0,
    historySummary:
      'Mediterranean coast challengers celebrated for fearless passing football, a 2020 Turkish Cup final run, and European qualification.',
    achievements: ['2020 Turkish Cup Finalists', '2020–21 UEFA Europa League Qualifiers'],
  },
  eyp: {
    founded: 1919,
    city: 'Istanbul, Turkey',
    manager: 'Arda Turan',
    leagueTitles: 0,
    domesticCups: 0,
    continentalTitles: 0,
    historySummary:
      'Centenary Istanbul club that surged into the Süper Lig for the first time in 2024 with progressive possession football.',
    achievements: ['2024 TFF First League Champions', 'Maiden Süper Lig Top-Flight Era'],
  },
  kas: {
    founded: 1921,
    city: 'Istanbul, Turkey',
    manager: 'Burak Yılmaz',
    leagueTitles: 0,
    domesticCups: 0,
    continentalTitles: 0,
    historySummary:
      'Golden Horn club known for technical wingers, attacking ambition, and regular upsets against Istanbul’s Big Three.',
    achievements: ['Sustained Süper Lig Top-Flight Mainstay'],
  },
  riz: {
    founded: 1953,
    city: 'Rize, Turkey',
    manager: 'İlhan Palut',
    leagueTitles: 0,
    domesticCups: 0,
    continentalTitles: 0,
    historySummary:
      'Black Sea tea-country competitors tough to beat in front of lively home crowds along the eastern coast.',
    achievements: ['Established Top-Flight Black Sea Challenger'],
  },
  // Persian Gulf Pro League
  prs: {
    founded: 1963,
    city: 'Tehran, Iran',
    manager: 'Ismail Kartal',
    leagueTitles: 16,
    domesticCups: 7,
    continentalTitles: 1,
    historySummary:
      'Iran’s most decorated domestic powerhouse, boasting record Pro League championships and passionate Azadi support.',
    achievements: ['Record 16 Iranian League Titles', '7x Hazfi Cup Winners', '1991 Asian Cup Winners’ Cup'],
  },
  tra: {
    founded: 1970,
    city: 'Tabriz, Iran',
    manager: 'Dragan Skočić',
    leagueTitles: 1,
    domesticCups: 2,
    continentalTitles: 0,
    historySummary:
      'Backed by towering crowds in Tabriz, combining fierce regional pride with elite Iranian national stars.',
    achievements: ['2x Hazfi Cup Champions', 'PGPL Contenders', 'Historic Yadegar-e Emam Crowds'],
  },
  sep: {
    founded: 1953,
    city: 'Isfahan, Iran',
    manager: 'Patrice Carteron',
    leagueTitles: 5,
    domesticCups: 5,
    continentalTitles: 0,
    historySummary:
      'Isfahan’s golden standard of consistency with five Pro League crowns and an AFC Champions League final run.',
    achievements: ['5x Persian Gulf Pro League', '5x Hazfi Cup', '2007 AFC Champions League Finalist'],
  },
  est: {
    founded: 1945,
    city: 'Tehran, Iran',
    manager: 'Javad Nekounam',
    leagueTitles: 9,
    domesticCups: 7,
    continentalTitles: 2,
    historySummary:
      'Two-time Asian champions (1970, 1991) and one of Asia’s most storied clubs at Tehran’s iconic Azadi Stadium.',
    achievements: ['2x Asian Club Champions', '9x Iranian Top-Flight Titles', '7x Hazfi Cup'],
  },
  fol: {
    founded: 1971,
    city: 'Ahvaz, Iran',
    manager: 'Yahya Golmohammadi',
    leagueTitles: 2,
    domesticCups: 1,
    continentalTitles: 0,
    historySummary:
      'Khuzestan’s two-time Iranian champions renowned for discipline, youth development, and strong continental runs.',
    achievements: ['2x PGPL Champions', 'Hazfi Cup Winners', 'Super Cup Champions'],
  },
  gol: {
    founded: 1988,
    city: 'Sirjan, Iran',
    manager: 'Mehdi Tartar',
    leagueTitles: 0,
    domesticCups: 0,
    continentalTitles: 0,
    historySummary:
      'Disciplined Kerman Province club established in the upper half of Iranian top-flight football.',
    achievements: ['Consistent PGPL Top-Half Contender'],
  },
  mal: {
    founded: 1969,
    city: 'Bandar-e Anzali, Iran',
    manager: 'Maziar Zare',
    leagueTitles: 0,
    domesticCups: 3,
    continentalTitles: 0,
    historySummary:
      'Caspian coastal institution famous for three Hazfi Cup triumphs and fierce loyalty at Takhti Anzali.',
    achievements: ['3x Hazfi Cup Champions', 'Historic Caspian Coastal Club'],
  },
  zob: {
    founded: 1969,
    city: 'Fooladshahr, Iran',
    manager: 'Mohammad Rabiei',
    leagueTitles: 0,
    domesticCups: 4,
    continentalTitles: 0,
    historySummary:
      'Four-time Hazfi Cup winners and 2010 AFC Champions League finalists known for sharp organization.',
    achievements: ['4x Hazfi Cup Champions', '2010 AFC Champions League Finalist'],
  },
  alu: {
    founded: 2001,
    city: 'Arak, Iran',
    manager: 'Mojtaba Hosseini',
    leagueTitles: 0,
    domesticCups: 0,
    continentalTitles: 0,
    historySummary:
      'Well-drilled Markazi Province side that reached the Hazfi Cup final and regularly frustrates title favorites.',
    achievements: ['Hazfi Cup Finalist', 'Organized Defensive Unit'],
  },
  nas: {
    founded: 1959,
    city: 'Qaem Shahr, Iran',
    manager: 'Savo Milošević',
    leagueTitles: 0,
    domesticCups: 1,
    continentalTitles: 0,
    historySummary:
      'Northern Iran’s beloved red-shirted club lifted the 2022 Hazfi Cup in front of devoted Mazandaran supporters.',
    achievements: ['2022 Hazfi Cup Champions', 'Historic Northern Football Club'],
  },
  // Major League Soccer
  mia: {
    founded: 2018,
    city: 'Fort Lauderdale, USA',
    manager: 'Javier Mascherano',
    leagueTitles: 0,
    domesticCups: 1,
    continentalTitles: 1,
    historySummary:
      'Global soccer spectacle captained by Lionel Messi, winners of the Leagues Cup and record-setting Supporters’ Shield.',
    achievements: ['2024 Supporters’ Shield Record', '2023 Leagues Cup Champions'],
  },
  clb: {
    founded: 1994,
    city: 'Columbus, USA',
    manager: 'Wilfried Nancy',
    leagueTitles: 3,
    domesticCups: 1,
    continentalTitles: 1,
    historySummary:
      'MLS original club celebrated for progressive possession football and three MLS Cup titles.',
    achievements: ['3x MLS Cup Champions', '3x Supporters’ Shield', '2024 Leagues Cup'],
  },
  cin: {
    founded: 2015,
    city: 'Cincinnati, USA',
    manager: 'Pat Noonan',
    leagueTitles: 0,
    domesticCups: 0,
    continentalTitles: 0,
    historySummary:
      'Supporters’ Shield winners backed by one of North America’s loudest matchday atmospheres at TQL Stadium.',
    achievements: ['2023 Supporters’ Shield', 'Eastern Conference Power'],
  },
  nycfc: {
    founded: 2013,
    city: 'New York City, USA',
    manager: 'Pascal Jansen',
    leagueTitles: 1,
    domesticCups: 0,
    continentalTitles: 0,
    historySummary:
      '2021 MLS Cup champions combining technical youth and international flair in the heart of New York.',
    achievements: ['2021 MLS Cup Champions', 'Campeones Cup Winners'],
  },
  atl: {
    founded: 2014,
    city: 'Atlanta, USA',
    manager: 'Ronny Deila',
    leagueTitles: 1,
    domesticCups: 1,
    continentalTitles: 0,
    historySummary:
      '2018 MLS Cup champions drawing massive 45,000+ crowds inside Mercedes-Benz Stadium.',
    achievements: ['2018 MLS Cup Champions', '2019 U.S. Open Cup Winners'],
  },
  lafc: {
    founded: 2014,
    city: 'Los Angeles, USA',
    manager: 'Steve Cherundolo',
    leagueTitles: 1,
    domesticCups: 1,
    continentalTitles: 0,
    historySummary:
      'Explosive West Coast powerhouse with two Supporters’ Shields, the 2022 MLS Cup, and 2024 U.S. Open Cup.',
    achievements: ['2022 MLS Cup Champions', '2x Supporters’ Shield', '2024 U.S. Open Cup'],
  },
  lag: {
    founded: 1994,
    city: 'Los Angeles, USA',
    manager: 'Greg Vanney',
    leagueTitles: 6,
    domesticCups: 2,
    continentalTitles: 1,
    historySummary:
      'MLS’s all-time most decorated franchise with six MLS Cups and a tradition of marquee superstars.',
    achievements: ['Record 6x MLS Cup Champions', '4x Supporters’ Shield', '2000 CONCACAF Champions'],
  },
  sea: {
    founded: 1974,
    city: 'Seattle, USA',
    manager: 'Brian Schmetzer',
    leagueTitles: 2,
    domesticCups: 4,
    continentalTitles: 1,
    historySummary:
      'First MLS team in the modern era to win the CONCACAF Champions League alongside two MLS Cups.',
    achievements: ['2022 CONCACAF Champions League', '2x MLS Cup', '4x U.S. Open Cup'],
  },
  rsl: {
    founded: 2004,
    city: 'Sandy, Utah, USA',
    manager: 'Pablo Mastroeni',
    leagueTitles: 1,
    domesticCups: 0,
    continentalTitles: 0,
    historySummary:
      '2009 MLS Cup winners thriving at altitude with dynamic homegrown and South American attackers.',
    achievements: ['2009 MLS Cup Champions', '2011 CONCACAF Finalists'],
  },
  por: {
    founded: 1975,
    city: 'Portland, USA',
    manager: 'Phil Neville',
    leagueTitles: 1,
    domesticCups: 0,
    continentalTitles: 0,
    historySummary:
      '2015 MLS Cup winners fueled by the iconic Timbers Army inside historic Providence Park.',
    achievements: ['2015 MLS Cup Champions', 'MLS is Back Winners'],
  },
};

export interface ClubRecentMatch {
  matchday: number;
  opponentId: string;
  opponentName: string;
  opponentShortName: string;
  venue: 'H' | 'A';
  goalsFor: number;
  goalsAgainst: number;
  outcome: 'W' | 'D' | 'L';
}

export interface TeamProfileSummary {
  club: Club;
  isUserClub: boolean;
  leagueName: string;
  leagueCountry: string;
  standingsRow: StandingsRow;
  lineRatings: {
    attack: number;
    midfield: number;
    defense: number;
    overall: number;
  };
  harmony: ReturnType<typeof getClubHarmony>;
  stadiumCapacity: number;
  stadiumTierLabel: string;
  reputation: {
    label: string;
    stars: number; // 1..5
  };
  financialStatus: {
    label: 'Very Wealthy' | 'Strong' | 'Healthy' | 'Modest';
    budget: number;
    weeklyWages: number;
    squadValue: number;
  };
  bestPlayers: {
    highestRated: Player[];
    bestAttacker: Player | null;
    bestMidfielder: Player | null;
    bestDefender: Player | null;
    bestGoalkeeper: Player | null;
    topScorers: Player[];
    topAssists: Player[];
    bestPerformers: Player[];
  };
  squadStats: {
    averageRating: number;
    averageAge: number;
    depthByPosition: Record<Position, number>;
    starters: Player[];
    bench: Player[];
    preferredFormation: FormationId;
    mentality: Mentality;
    tacticalStyleLabel: string;
  };
  matchStats: {
    played: number;
    cleanSheets: number;
    avgPossession: number | null;
    avgShotsPerGame: number | null;
    goalsPerGame: number | null;
    concededPerGame: number | null;
    recentMatches: ClubRecentMatch[];
  };
  clubInfo: {
    founded: number;
    city: string;
    manager: string;
    historySummary: string;
    achievements: string[];
    trophies: {
      leagueTitles: number;
      domesticCups: number;
      continentalTitles: number;
      careerTrophies: number;
      totalMajor: number;
    };
    hallOfFame: HallOfFameEntry[];
    retiredNumbers: number[];
  };
}

function getReputationForOvr(ovr: number): { label: string; stars: number } {
  if (ovr >= 85) return { label: 'Global Giant', stars: 5 };
  if (ovr >= 81) return { label: 'Continental Power', stars: 4 };
  if (ovr >= 77) return { label: 'European Contender', stars: 4 };
  if (ovr >= 73) return { label: 'Established Top-Flight', stars: 3 };
  return { label: 'Rising Challenger', stars: 2 };
}

function getFinancialStatusLabel(budget: number): 'Very Wealthy' | 'Strong' | 'Healthy' | 'Modest' {
  if (budget >= 90_000_000) return 'Very Wealthy';
  if (budget >= 40_000_000) return 'Strong';
  if (budget >= 15_000_000) return 'Healthy';
  return 'Modest';
}

function getTacticalStyleLabel(formation: FormationId, mentality: Mentality): string {
  if (mentality === 'attacking') {
    return formation === '4-3-3' || formation === '3-4-3'
      ? 'Gegenpress & Wing Overloads'
      : 'High-Tempo Front-Foot Attack';
  }
  if (mentality === 'defensive') {
    return formation === '5-4-1' || formation === '4-5-1'
      ? 'Low-Block Counter Structure'
      : 'Compact Mid-Block & Transition';
  }
  if (formation === '3-5-2' || formation === '3-4-2-1' || formation === '3-4-1-2') {
    return 'Wingback Control & Half-Space Overload';
  }
  if (formation === '4-2-3-1') {
    return 'Double-Pivot Control & No.10 Playmaking';
  }
  return 'Balanced Possession & Pressing';
}

function pickBestByPosition(squad: Player[], pos: Position): Player | null {
  const candidates = squad.filter((p) => p.position === pos);
  if (candidates.length === 0) return null;
  return [...candidates].sort((a, b) => {
    if (b.rating !== a.rating) return b.rating - a.rating;
    return b.goals + b.assists - (a.goals + a.assists);
  })[0];
}

export function getClubHistoricalMeta(club: Club): ClubHistoricalMeta {
  return (
    CLUB_META[club.id] ?? {
      founded: 1920,
      city: getLeagueDef(club.leagueId).country,
      manager: 'First-Team Coach',
      leagueTitles: 0,
      domesticCups: 0,
      continentalTitles: 0,
      historySummary: `${club.name} competes in ${getLeagueDef(club.leagueId).name} at ${club.stadium}.`,
      achievements: [`${getLeagueDef(club.leagueId).name} Member`],
    }
  );
}

export function buildTeamProfileSummary(
  career: CareerState,
  clubId: string
): TeamProfileSummary | null {
  const club = career.clubs[clubId];
  if (!club) return null;

  const isUserClub = club.id === career.userClubId;
  const leagueDef = getLeagueDef(club.leagueId);
  const leagueClubs = getClubsForLeague(career.clubs, club.leagueId);
  const standings = computeStandings(leagueClubs, career.fixtures);
  const standingsRow = standings.find((r) => r.clubId === club.id) ?? {
    rank: 1,
    clubId: club.id,
    clubName: club.name,
    shortName: club.shortName,
    primaryColor: club.primaryColor,
    secondaryColor: club.secondaryColor,
    played: 0,
    won: 0,
    drawn: 0,
    lost: 0,
    gf: 0,
    ga: 0,
    gd: 0,
    points: 0,
    form: [],
  };

  const lineRatings = getTeamLineRatings(club);
  const harmony = getClubHarmony(club);

  const mgmt = isUserClub && career.clubManagement
    ? career.clubManagement
    : createInitialClubManagement(club);
  const stadiumCapacity = getStadiumCapacity(mgmt);
  const stadiumTierLabel = getStadiumTierLabel(mgmt.stadiumLevel);

  const weeklyWages = club.squad.reduce((sum, p) => sum + p.wage, 0);
  const squadValue = club.squad.reduce((sum, p) => sum + p.value, 0);

  const sortedByRating = [...club.squad].sort((a, b) => {
    if (b.rating !== a.rating) return b.rating - a.rating;
    return b.goals + b.assists - (a.goals + a.assists);
  });

  const sortedByGoals = [...club.squad].sort((a, b) => {
    if (b.goals !== a.goals) return b.goals - a.goals;
    if (b.assists !== a.assists) return b.assists - a.assists;
    return b.rating - a.rating;
  });

  const sortedByAssists = [...club.squad].sort((a, b) => {
    if (b.assists !== a.assists) return b.assists - a.assists;
    if (b.goals !== a.goals) return b.goals - a.goals;
    return b.rating - a.rating;
  });

  const sortedByPerformance = [...club.squad].sort((a, b) => {
    const scoreA = a.goals * 2.2 + a.assists * 1.5 + a.appearances * 0.35 + a.rating * 0.08;
    const scoreB = b.goals * 2.2 + b.assists * 1.5 + b.appearances * 0.35 + b.rating * 0.08;
    return scoreB - scoreA;
  });

  const avgRating =
    club.squad.length > 0
      ? Number(
          (club.squad.reduce((sum, p) => sum + p.rating, 0) / club.squad.length).toFixed(1)
        )
      : club.baseOvr;

  const avgAge =
    club.squad.length > 0
      ? Number(
          (club.squad.reduce((sum, p) => sum + p.age, 0) / club.squad.length).toFixed(1)
        )
      : 25;

  const depthByPosition: Record<Position, number> = {
    GK: club.squad.filter((p) => p.position === 'GK').length,
    DEF: club.squad.filter((p) => p.position === 'DEF').length,
    MID: club.squad.filter((p) => p.position === 'MID').length,
    FWD: club.squad.filter((p) => p.position === 'FWD').length,
  };

  // Match-derived statistics from played fixtures
  const playedClubFixtures = career.fixtures
    .filter((f) => f.played && (f.homeClubId === club.id || f.awayClubId === club.id))
    .sort((a, b) => b.matchday - a.matchday);

  let cleanSheets = 0;
  let possSum = 0;
  let shotsSum = 0;
  let gfSum = 0;
  let gaSum = 0;

  const recentMatches: ClubRecentMatch[] = [];
  for (const fx of playedClubFixtures) {
    const isHome = fx.homeClubId === club.id;
    const oppId = isHome ? fx.awayClubId : fx.homeClubId;
    const opp = career.clubs[oppId];
    const gf = isHome ? fx.homeGoals : fx.awayGoals;
    const ga = isHome ? fx.awayGoals : fx.homeGoals;
    const poss = isHome ? fx.homePossession : 100 - fx.homePossession;
    const shots = isHome ? fx.homeShots : fx.awayShots;

    if (ga === 0) cleanSheets++;
    possSum += poss;
    shotsSum += shots;
    gfSum += gf;
    gaSum += ga;

    if (recentMatches.length < 5) {
      recentMatches.push({
        matchday: fx.matchday,
        opponentId: oppId,
        opponentName: opp?.name ?? oppId,
        opponentShortName: opp?.shortName ?? oppId.toUpperCase(),
        venue: isHome ? 'H' : 'A',
        goalsFor: gf,
        goalsAgainst: ga,
        outcome: gf > ga ? 'W' : gf < ga ? 'L' : 'D',
      });
    }
  }

  const played = playedClubFixtures.length;
  const meta = getClubHistoricalMeta(club);
  const careerTrophies = isUserClub ? career.trophiesWon ?? 0 : 0;

  return {
    club,
    isUserClub,
    leagueName: leagueDef.name,
    leagueCountry: leagueDef.country,
    standingsRow,
    lineRatings,
    harmony,
    stadiumCapacity,
    stadiumTierLabel,
    reputation: getReputationForOvr(Math.max(club.baseOvr, lineRatings.overall)),
    financialStatus: {
      label: getFinancialStatusLabel(club.budget),
      budget: club.budget,
      weeklyWages,
      squadValue,
    },
    bestPlayers: {
      highestRated: sortedByRating.slice(0, 5),
      bestAttacker: pickBestByPosition(club.squad, 'FWD'),
      bestMidfielder: pickBestByPosition(club.squad, 'MID'),
      bestDefender: pickBestByPosition(club.squad, 'DEF'),
      bestGoalkeeper: pickBestByPosition(club.squad, 'GK'),
      topScorers: sortedByGoals.slice(0, 3),
      topAssists: sortedByAssists.slice(0, 3),
      bestPerformers: sortedByPerformance.slice(0, 3),
    },
    squadStats: {
      averageRating: avgRating,
      averageAge: avgAge,
      depthByPosition,
      starters: club.squad.slice(0, 11),
      bench: club.squad.slice(11),
      preferredFormation: club.formation,
      mentality: club.mentality,
      tacticalStyleLabel: getTacticalStyleLabel(club.formation, club.mentality),
    },
    matchStats: {
      played,
      cleanSheets,
      avgPossession: played > 0 ? Math.round(possSum / played) : null,
      avgShotsPerGame: played > 0 ? Number((shotsSum / played).toFixed(1)) : null,
      goalsPerGame: played > 0 ? Number((gfSum / played).toFixed(2)) : null,
      concededPerGame: played > 0 ? Number((gaSum / played).toFixed(2)) : null,
      recentMatches,
    },
    clubInfo: {
      founded: meta.founded,
      city: meta.city,
      manager: isUserClub
        ? career.manager
          ? getManagerFullName(career.manager)
          : 'You (Head Coach)'
        : meta.manager,
      historySummary: meta.historySummary,
      achievements: meta.achievements,
      trophies: {
        leagueTitles: meta.leagueTitles,
        domesticCups: meta.domesticCups,
        continentalTitles: meta.continentalTitles,
        careerTrophies,
        totalMajor:
          meta.leagueTitles + meta.domesticCups + meta.continentalTitles + careerTrophies,
      },
      hallOfFame: career.hallOfFame?.[club.id] ?? [],
      retiredNumbers: career.retiredNumbers?.[club.id] ?? [],
    },
  };
}
