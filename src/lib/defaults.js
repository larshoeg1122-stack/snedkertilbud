// Standardkatalog til et nyt værksted. Priser er eksempler – ret dem i Prislisten.

export const KATS = [
  { id: 'modul', navn: 'Moduler' },
  { id: 'reol', navn: 'Bogreoler' },
  { id: 'front', navn: 'Fronter' },
  { id: 'tilsaetning', navn: 'Tilsætninger' },
  { id: 'gavl', navn: 'Gavle' },
  { id: 'sokkel', navn: 'Sokler' }
];

export const STATUSES = ['Henvendelse', 'Overslagstilbud', 'Opmåling', 'Tilbud sendt', 'Accepteret', 'I produktion', 'Leveret'];
export const ST = { ACCEPTERET: 4, PRODUKTION: 5, LEVERET: 6 };
export const KILDER = ['Telefon', 'Mundtlig', 'E-mail', 'Hjemmeside', 'Værkstedet', 'Anbefaling'];
export const DRAWER_MATERIALS = ['Egetræ', 'Røget eg', 'Valnød', 'Ahorn'];

export const DEFAULT_MATERIALS = [
  { id: 'eg', navn: 'Egetræ', faktor: '1.35', note: 'Massiv / finér, olieret', swatch: '#C49A64' },
  { id: 'valnod', navn: 'Valnød', faktor: '1.7', note: 'Amerikansk valnød, finér', swatch: '#6B4A33' },
  { id: 'rodeg', navn: 'Rødeg', faktor: '1.25', note: 'Finér, lakeret', swatch: '#B07A55' },
  { id: 'malet', navn: 'Malet', faktor: '1', note: 'MDF, sprøjtemalet NCS', swatch: '#E4E1D8' },
  { id: 'laminat', navn: 'Laminat', faktor: '0.85', note: 'Hvid, kantlimet', swatch: '#F7F7F5' },
  { id: 'linoleum', navn: 'Linoleum', faktor: '1.15', note: 'Furniture Linoleum på birk', swatch: '#7D8A72' }
];

export const DEFAULT_FRONT_MODELS = [
  { id: 'plan', navn: 'Plan', note: 'Glat låge uden profil', faktor: '1' },
  { id: 'frame', navn: 'Frame', note: 'Rammelåge med fyldning', faktor: '1.4' },
  { id: 'greb', navn: 'Greb i massiv', note: 'Grebsliste fræset i massiv kant', faktor: '1.65' }
];

// Modulgrupper i prislisten (rækkefølge = visningsrækkefølge).
export const MODUL_GRUPPER = ['Underskabe', 'Åbne underskabe', 'Højskabe', 'Åbne højskabe', 'Pocket Doors', 'Bademøbler'];// Til "+ ny"-knappen i prislisten: entalsnavn, standardhøjde og låger pr. gruppe.
export const GRUPPE_INFO = {
  'Underskabe': { ental: 'Underskab', h: '800', laager: '1' },
  'Åbne underskabe': { ental: 'Åbent underskab', h: '800', laager: '0' },
  'Højskabe': { ental: 'Højskab', h: '2000', laager: '1' },
  'Åbne højskabe': { ental: 'Åbent højskab', h: '2000', laager: '0' },
  'Pocket Doors': { ental: 'Pocket door-skab', h: '2000', laager: '2' },
  'Bademøbler': { ental: 'Bademøbel', h: '540', d: '540', laager: '0' }
};

// Mål i mm: b = bredde, h = højde, d = dybde. Priser er eksempler – ret dem i Prislisten.
const modul = (id, gruppe, navn, b, h, pris, skuffer, laager, d = '580') =>
  ({ id, kat: 'modul', gruppe, navn, enhed: 'stk', pris, b, h, d, skuffer, laager });

// Bademøbler: 3 designs × 5 bredder, alle 540 høje og 540 dybe.
const BAD_PRIS = { Plain: [4800, 5600, 6400, 7200, 9800], Frame: [5900, 6900, 7900, 8900, 12100], Prime: [6900, 8100, 9300, 10500, 14200] };
// Skuffer: 80 og 100 → 2, 120 → 4 (2 fag), 180 → 6 (3 fag). skFag = antal skuffer ved siden af hinanden.
const BAD_SKUFFER = { 600: ['0', '1'], 800: ['2', '1'], 1000: ['2', '1'], 1200: ['4', '2'], 1800: ['6', '3'] };
const BAD_MODULES = ['Plain', 'Frame', 'Prime'].flatMap((design) =>
  ['600', '800', '1000', '1200', '1800'].map((b, i) => ({
    ...modul('bad' + design.toLowerCase() + b / 10, 'Bademøbler', `Bademøbel ${design} ${b / 10}`, b, '540', String(BAD_PRIS[design][i]), BAD_SKUFFER[b][0], '0', '540'),
    skFag: BAD_SKUFFER[b][1]
  })));
export const BAD_SKUFFER_MAP = BAD_SKUFFER;

// Bogreoler: variabel længde, prissat pr. fag (standard 500 mm). 1000 mm væg = 2 fag.
export const DEFAULT_REOLER = [
  { id: 'r1', kat: 'reol', navn: 'Bogreol', enhed: 'fag', pris: '3200', fagB: '500' }
];
export const reolFag = (laengde, fagB) => {
  const L = parseFloat(String(laengde || '').replace(',', '.')) || 0, F = parseFloat(String(fagB || '').replace(',', '.')) || 500;
  return L > 0 ? Math.ceil(L / F - 1e-9) : 0;
};

export const DEFAULT_MODULES = [
  modul('u60l1', 'Underskabe', 'Underskab 60, 1 låge', '600', '800', '2200', '0', '1'),
  modul('u60s2', 'Underskabe', 'Underskab 60, 2 skuffer', '600', '800', '2900', '2', '0'),
  modul('u60s3', 'Underskabe', 'Underskab 60, 3 skuffer', '600', '800', '3400', '3', '0'),
  modul('u80s2', 'Underskabe', 'Underskab 80, 2 skuffer', '800', '800', '3300', '2', '0'),
  modul('u80l2', 'Underskabe', 'Underskab 80, 2 låger', '800', '800', '2600', '0', '2'),
  modul('u40s2', 'Underskabe', 'Underskab 40, 2 skuffer', '400', '800', '2500', '2', '0'),
  modul('u40s3', 'Underskabe', 'Underskab 40, 3 skuffer', '400', '800', '2900', '3', '0'),
  modul('u40l1', 'Underskabe', 'Underskab 40, 1 låge', '400', '800', '1850', '0', '1'),
  modul('ua40', 'Åbne underskabe', 'Åbent underskab 40', '400', '800', '1500', '0', '0'),
  modul('ua60', 'Åbne underskabe', 'Åbent underskab 60', '600', '800', '1800', '0', '0'),
  modul('ua120', 'Åbne underskabe', 'Åbent underskab 120', '1200', '800', '2800', '0', '0'),
  modul('h40', 'Højskabe', 'Højskab 40, 1 låge', '400', '2000', '3600', '0', '1'),
  modul('h60', 'Højskabe', 'Højskab 60, 1 låge', '600', '2000', '4200', '0', '1'),
  modul('h120', 'Højskabe', 'Højskab 120, 2 låger', '1200', '2000', '6900', '0', '2'),
  modul('ha40', 'Åbne højskabe', 'Åbent højskab 40', '400', '2000', '3000', '0', '0'),
  modul('ha60', 'Åbne højskabe', 'Åbent højskab 60', '600', '2000', '3500', '0', '0'),
  modul('ha120', 'Åbne højskabe', 'Åbent højskab 120', '1200', '2000', '5600', '0', '0'),
  modul('pd60', 'Pocket Doors', 'Pocket door-skab 60', '600', '2000', '7500', '0', '1'),
  modul('pd100', 'Pocket Doors', 'Pocket door-skab 100', '1000', '2000', '9800', '0', '2'),
  ...BAD_MODULES
];
export const CATALOG_VERSION = 6;

export const DEFAULT_PRICES = [
  ...DEFAULT_MODULES,
  ...DEFAULT_REOLER,
  { id: 'f1', kat: 'front', navn: 'Låge', enhed: 'stk', pris: '0', h: '720', b: '600' },
  { id: 'f2', kat: 'front', navn: 'Skuffefront', enhed: 'stk', pris: '0', h: '240', b: '600' },
  { id: 'f3', kat: 'front', navn: 'Højskabslåge', enhed: 'stk', pris: '0', h: '2000', b: '600' },
  { id: 't1', kat: 'tilsaetning', navn: 'Tilsætning mod væg', enhed: 'lbm', pris: '650' },
  { id: 't2', kat: 'tilsaetning', navn: 'Pasliste til loft', enhed: 'lbm', pris: '380' },
  { id: 'g1', kat: 'gavl', navn: 'Synlig gavl, underskab', enhed: 'stk', pris: '1400' },
  { id: 'g2', kat: 'gavl', navn: 'Synlig gavl, højskab', enhed: 'stk', pris: '3100' },
  { id: 's1', kat: 'sokkel', navn: 'Sokkel', enhed: 'lbm', pris: '450' },
  { id: 's2', kat: 'sokkel', navn: 'Tilbagetrukket sokkel', enhed: 'lbm', pris: '620' }
];

export const DEFAULT_SETTINGS = {
  timepris: '575', montageTimer: '18', levering: '1200', avance: '15', moms: '25',
  fuge: '1.5', frontM2: '2800',
  pladeL: '2400', pladeB: '1220', pladeTyk: '19', dybde: '580', savsnit: '4', fradrag: '0', cutRot: true,
  bagL: '2400', bagB: '1220', bagTyk: '6', bagFrB: '10', bagFrH: '20',
  sideTyk: '19', skuffeLuft: '16',
  skuffeLgd: '25, 32, 35, 40, 42, 45, 50, 55, 60, 70',
  skHoejder: '8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 34, 36, 38, 40',
  skFradrag: '40', skMat: 'Egetræ',
  inboxAuto: true,
  catalogVersion: 6,
  firma: '[DIT FIRMANAVN] Snedkeri', firmaInfo: '[Adresse] · CVR [00000000]', firmaKontakt: '[telefon] · [e-mail]',
  bank: 'Reg. [0000] · Konto [0000000000]',
  logo: null, forsideNavn: '', forsideUndertitel: 'Møbelsnedkeri', forsideTekstV: 'Et nærmere kig', forsideTekstH: 'Hvor struktur møder stille detalje',
  docOverskrift: 'Ærlige materialer, varig dybde',
  docTekst: 'Massivt træ får karakter med alderen og giver rummet varme og ro. Vi bygger til at holde – med omhu i hver samling og hver overflade.'
};

export const emptyCustomer = () => ({
  navn: '', email: '', tlf: '', adresse: '', projekt: 'Nyt projekt', henvendt: new Date().toISOString(), kilde: 'Telefon', beskrivelse: ''
});

export const uid = (p = 'x') => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
