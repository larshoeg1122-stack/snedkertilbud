// Standardkatalog til et nyt værksted. Priser er eksempler – ret dem i Prislisten.

export const KATS = [
  { id: 'modul', navn: 'Moduler' },
  { id: 'front', navn: 'Fronter' },
  { id: 'tilsaetning', navn: 'Tilsætninger' },
  { id: 'gavl', navn: 'Gavle' },
  { id: 'sokkel', navn: 'Sokler' }
];

export const STATUSES = ['Henvendelse', 'Overslagstilbud', 'Opmåling', 'Tilbud sendt', 'Accepteret', 'I produktion'];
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
  { id: 'plan', navn: 'Plan', note: 'Glat låge uden profil', pris: '2800' },
  { id: 'frame', navn: 'Frame', note: 'Rammelåge med fyldning', pris: '3900' },
  { id: 'greb', navn: 'Greb i massiv', note: 'Grebsliste fræset i massiv kant', pris: '4600' }
];

export const DEFAULT_PRICES = [
  { id: 'k2', kat: 'modul', navn: 'Underskab 60 cm', enhed: 'stk', pris: '2200', h: '720', b: '600' },
  { id: 'k5', kat: 'modul', navn: 'Standard underskab, 2 skuffer', enhed: 'stk', pris: '2900', h: '800', b: '600', d: '580', skuffer: '2' },
  { id: 'k1', kat: 'modul', navn: 'Underskab 40 cm', enhed: 'stk', pris: '1850', h: '720', b: '400' },
  { id: 'k3', kat: 'modul', navn: 'Overskab 60 cm', enhed: 'stk', pris: '1650', h: '700', b: '600', d: '350' },
  { id: 'k4', kat: 'modul', navn: 'Højskab 60 × 200 cm', enhed: 'stk', pris: '4200', h: '2000', b: '600' },
  { id: 'm1', kat: 'modul', navn: 'Skuffemodul, 3 skuffer', enhed: 'stk', pris: '3400', h: '720', b: '600', skuffer: '3' },
  { id: 'm2', kat: 'modul', navn: 'Hjørnemodul m. karrusel', enhed: 'stk', pris: '4900', h: '720', b: '900' },
  { id: 'm3', kat: 'modul', navn: 'Vaskemodul', enhed: 'stk', pris: '2600', h: '720', b: '600' },
  { id: 'm4', kat: 'modul', navn: 'Åbent hyldemodul', enhed: 'stk', pris: '1400', h: '720', b: '600', d: '350' },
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
  fuge: '1.5',
  pladeL: '2400', pladeB: '1220', dybde: '580', savsnit: '4', fradrag: '0', cutRot: true,
  sideTyk: '19', skuffeLuft: '16',
  skuffeLgd: '25, 32, 35, 40, 42, 45, 50, 55, 60, 70',
  skHoejder: '8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 34, 36, 38, 40',
  skFradrag: '40', skMat: 'Egetræ',
  inboxAuto: true,
  firma: '[DIT FIRMANAVN] Snedkeri', firmaInfo: '[Adresse] · CVR [00000000]', firmaKontakt: '[telefon] · [e-mail]',
  bank: 'Reg. [0000] · Konto [0000000000]'
};

export const emptyCustomer = () => ({
  navn: '', email: '', tlf: '', adresse: '', projekt: 'Nyt projekt', henvendt: new Date().toISOString(), kilde: 'Telefon', beskrivelse: ''
});

export const uid = (p = 'x') => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
