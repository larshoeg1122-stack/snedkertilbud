// Fortolker en dikteret/skrevet sætning til forslag til projektlinjer.
// Fx "10 kabinetter i laminat og en højskabslåge 2 meter gange 60 cm i frame eg".
import { reolFag, uid } from './defaults.js';
import { hasFronts } from './calc.js';

const NUM = { en: 1, et: 1, 'én': 1, to: 2, tre: 3, fire: 4, fem: 5, seks: 6, syv: 7, otte: 8, ni: 9, ti: 10, elleve: 11, tolv: 12, tretten: 13, fjorten: 14, femten: 15, seksten: 16, sytten: 17, atten: 18, nitten: 19, tyve: 20, halvanden: 1.5, tredive: 30 };
const SYN = { kabinet: 'underskab', kabinetter: 'underskab', kabinettet: 'underskab', kabinetterne: 'underskab', skab: 'underskab', skabe: 'underskab', skabet: 'underskab', skabene: 'underskab', underskabe: 'underskab', højskabe: 'højskab', åbne: 'åbent', åben: 'åbent', åbnet: 'åbent', pocketdoor: 'pocket', pocketdoors: 'pocket', doors: 'door', bademøbler: 'bademøbel', bademøblet: 'bademøbel', badeværelsesmøbel: 'bademøbel', plane: 'plain', plan: 'plain', prima: 'prime', skuffe: 'skuffer', korpusser: 'modul', moduler: 'modul', sokler: 'sokkel', soklen: 'sokkel', dør: 'låge', døre: 'låge', låger: 'låge', lågen: 'låge', lågerne: 'låge', fronter: 'front', gavle: 'gavl', gavlen: 'gavl', tilsætninger: 'tilsætning', paslister: 'pasliste', meter: 'lbm', m: 'lbm', hjørneskab: 'hjørnemodul', vask: 'vaskemodul', vaskeskab: 'vaskemodul', reol: 'bogreol', reoler: 'bogreol', reolen: 'bogreol', bogreoler: 'bogreol', bogreolen: 'bogreol', bogreolerne: 'bogreol', bogkasse: 'bogreol' };
const LEN = /(\d+(?:\.\d+)?)\s*(meter|m|cm|centimeter|mm|millimeter)(?![a-zæøå])/;
const REQ = ['åbent', 'pocket', 'bademøbel'];
const STOP =new Set(['i', 'til', 'med', 'og', 'stk', 'styk', 'stykker', 'cm', 'x', 'af', 'på', 'en', 'et', 'samme', 'som', 'de', 'der', 'lbm', 'løbende', 'gerne', 'vi', 'skal', 'bruge', 'have', 'mere', 'ekstra', 'plus', 'så', 'lige', 'også', 'alle', 'dem', 'den', 'det', 'ca', 'cirka', 'omkring', 'jeg', 'vil', 'tilføj', 'tilføje', 'læg', 'ind']);
const KAT = { modul: ['modul', 'skab', 'korpus'], reol: ['bogreol'], front: ['låge', 'front'], tilsaetning: ['tilsætning', 'pasliste'], gavl: ['gavl'], sokkel: ['sokkel'] };
const UNIT = ['stk', 'styk', 'stykker', 'meter', 'm', 'lbm', 'løbende'];
const MAT_ALIAS = { eg: ['eg', 'egetræ', 'olieret eg', 'massiv eg'], valnod: ['valnød', 'valnødde', 'valnøddetræ'], rodeg: ['rødeg', 'rød eg'], malet: ['malet', 'mdf', 'sprøjtemalet', 'malede'], laminat: ['laminat', 'melamin', 'hvid laminat'], linoleum: ['linoleum', 'lino', 'møbellinoleum'] };
const MODEL_ALIAS = { plan: ['plan', 'plane', 'glat', 'glatte', 'planlåge', 'planlåger'], frame: ['frame', 'frames', 'ramme', 'rammer', 'rammelåge', 'rammelåger'], greb: ['greb', 'greb i massiv', 'grebslåge', 'grebslåger'] };
const DIM = /(\d+(?:\.\d+)?)\s*(mm|millimeter|cm|centimeter|meter|m)?\s*x\s*(\d+(?:\.\d+)?)\s*(mm|millimeter|cm|centimeter|meter|m)?(?![a-zæøå])/;

export const norm = (s) => String(s || '').toLowerCase()
  .replace(/×/g, ' x ').replace(/(\d)\s*x\s*(\d)/g, '$1 x $2').replace(/(\d),(\d)/g, '$1.$2')
  .replace(/[^a-z0-9æøåé.\s]/g, ' ').replace(/\.(?!\d)/g, ' ').replace(/\s+/g, ' ').trim();
const hasWord = (text, phrase) => !!phrase && (' ' + text + ' ').includes(' ' + phrase + ' ');
const tokMatch = (a, b) => {
  if (/^\d/.test(a) || /^\d/.test(b)) return a === b;
  return a === b || (Math.min(a.length, b.length) >= 4 && (a.includes(b) || b.includes(a)));
};
const toMm = (v, u) => {
  if (u === 'm' || u === 'meter') return v * 1000;
  if (u === 'cm' || u === 'centimeter') return v * 10;
  if (u === 'mm' || u === 'millimeter') return v;
  return v <= 3 ? v * 1000 : v <= 300 ? v * 10 : v;
};
const findBest = (text, list, aliases) => {
  let best = null, len = 0;
  for (const x of list) {
    for (const a of (aliases[x.id] || []).concat([norm(x.navn)])) {
      if (a && hasWord(text, a) && a.length > len) { best = x.id; len = a.length; }
    }
  }
  return best;
};

export function interpret(input, ws, draft) {
  const isNum = (t) => /^\d+(\.\d+)?$/.test(t) || NUM[t] != null;
  const val = (t) => (NUM[t] != null ? NUM[t] : parseFloat(t));
  const sugg = [], unknown = [];
  let prevMat = null, prevModel = null;

  for (const raw0 of String(input || '').split(/(?<!\d),|,(?!\d)|;|\n|\.\s|\bog\b|\bsamt\b|\bplus\b/i)) {
    const raw = raw0.trim().replace(/\.$/, '');
    let text = norm(raw).replace(/\bgange\b/g, ' x ').replace(/\s+/g, ' ').trim();
    let dims = null;
    const dm = text.match(DIM);
    if (dm) {
      dims = { h: String(Math.round(toMm(parseFloat(dm[1]), dm[2]))), b: String(Math.round(toMm(parseFloat(dm[3]), dm[4]))) };
      text = (text.slice(0, dm.index) + ' ' + text.slice(dm.index + dm[0].length)).replace(/\s+/g, ' ').trim();
    }
    if (!text) continue;
    const toks = text.split(' ');
    let antal = null, idx = -1;
    for (let i = 0; i < toks.length && antal == null; i++) {
      if (isNum(toks[i]) && UNIT.includes(toks[i + 1])) { antal = val(toks[i]); idx = i; }
    }
    for (let i = 0; i < toks.length && antal == null; i++) {
      // Et tal lige efter et skabsnavn eller "på" er bredden (fx "højskab 120"), ikke antallet.
      const prev = toks[i - 1];
      // ... og et tal foran "skuffer"/"låger" er skabets udførelse ("3 skuffer"), ikke antallet.
      const spec = /^(skuffer?|skuffe|låger?|låge|døre?)$/.test(toks[i + 1] || '') && i > 0;
      const countPos = !spec && (prev == null || (STOP.has(prev) && prev !== 'på'));
      if (isNum(toks[i]) && countPos && prev !== 'x' && toks[i + 1] !== 'x' && toks[i + 1] !== 'cm') { antal = val(toks[i]); idx = i; }
    }
    const mat = findBest(text, ws.materials, MAT_ALIAS);
    const modelId = findBest(text, ws.front_models, MODEL_ALIAS);
    const ctoks = toks.filter((t, i) => i !== idx && !STOP.has(t)).map((t) => SYN[t] || t);

    let best = null, bestScore = 0;
    for (const p of ws.prices) {
      const ptoks = norm(p.navn).split(' ').filter((t) => t && !STOP.has(t));
      const hits = ptoks.filter((pt) => ctoks.some((c) => tokMatch(pt, c)));
      if (!hits.some((h) => !/^\d/.test(h))) continue;
      // "åbent"/"pocket" skal siges, ellers vælges det almindelige skab
      if (REQ.some((r) => ptoks.includes(r) && !ctoks.includes(r))) continue;
      const exact = hits.filter((pt) => ctoks.includes(pt)).length;
      const bonus = ctoks.some((c) => (KAT[p.kat] || []).some((k) => tokMatch(k, c))) ? 0.5 : 0;
      // Tæl hvor mange af kundens ord der rammer (et sammensat ord som "højskabslåge" tæller kun én gang).
      const used = new Set(ctoks.filter((c) => ptoks.some((pt) => tokMatch(pt, c))));
      const sc = used.size + 0.2 * exact + bonus - 0.01 * (ptoks.length - hits.length);
      if (sc > bestScore) { bestScore = sc; best = p; }
    }

    if (best) {
      const matId = mat || prevMat || draft.matId;
      const o = { key: uid('s'), itemId: best.id, matId, antal: antal == null ? 1 : antal, raw };
      if (best.kat === 'reol') {
        // "bogreol på 3 meter" → væglængde 3000 mm → 6 fag à 500 mm
        const lm = norm(raw).match(LEN);
        if (lm) {
          o.b = String(Math.round(toMm(parseFloat(lm[1]), lm[2])));
          o.antal = reolFag(o.b, best.fagB);
        }
      }
      if (hasFronts(best)) {
        o.modelId = modelId || prevModel || draft.modelId || ws.front_models[0]?.id;
        prevModel = o.modelId;
      }
      if (best.kat === 'front') {
        o.modelId = modelId || prevModel || draft.modelId || ws.front_models[0]?.id;
        o.h = dims ? dims.h : best.h || '720';
        o.b = dims ? dims.b : best.b || '600';
        o.dimsSpoken = !!dims;
        prevModel = o.modelId;
      }
      sugg.push(o);
      prevMat = matId;
    } else if (mat && sugg.length) {
      sugg[sugg.length - 1] = { ...sugg[sugg.length - 1], matId: mat };
      prevMat = mat;
    } else if (ctoks.length) {
      unknown.push({ key: uid('u'), raw });
    }
  }
  return { sugg, unknown };
}
