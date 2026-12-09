// Alle beregninger: priser, lågemål, skæreliste/pladeoptimering og skuffer.
import { KATS } from './defaults.js';

export const num = (v) => parseFloat(String(v ?? '').replace(/\s/g, '').replace(',', '.')) || 0;
export const fmt = (n) => Math.round(n).toLocaleString('da-DK') + ' kr.';
export const fmtF = (n) => (Math.round(n * 100) / 100).toLocaleString('da-DK');
export const mm = (n) => (Math.round(n * 10) / 10).toLocaleString('da-DK');
const orDef = (v, d) => (v != null && String(v) !== '' ? v : d);

export const byId = (arr) => Object.fromEntries((arr || []).map((x) => [x.id, x]));
export const katNavn = Object.fromEntries(KATS.map((k) => [k.id, k.navn]));

/** Lågemål = skabsmål minus fuge på alle kanter; pris = areal × grundpris pr. m² × modelfaktor × materialefaktor. */
export function frontCalc(h, b, model, matF, fuge, m2) {
  const lh = Math.max(0, num(h) - 2 * fuge);
  const lb = Math.max(0, num(b) - 2 * fuge);
  const area = (lh * lb) / 1e6;
  return {
    lh, lb, area,
    unit: area * num(m2) * (model ? num(model.faktor) : 0) * matF,
    modelNavn: model ? model.navn : 'Vælg model',
    skab: mm(num(h)) + ' × ' + mm(num(b)) + ' mm',
    laage: mm(lh) + ' × ' + mm(lb) + ' mm'
  };
}

/** Har modulet fronter (låger eller skuffer), som frontmodellen gælder for? */
// Bademøbler har designet (Plain/Frame/Prime) med i prisen og får derfor ingen ekstra frontfaktor.
export const hasFronts = (it) => it?.kat === 'modul' && it.gruppe !== 'Bademøbler' && (num(it.laager) > 0 || num(it.skuffer) > 0);

/** Prisberegning for én linje (eller et forslag fra diktering). */
export function priceLine(l, ws) {
  const it = byId(ws.prices)[l.itemId];
  const m = byId(ws.materials)[l.matId];
  if (!it || !m) return null;
  const fuge = num(ws.settings.fuge);
  const isFront = it.kat === 'front';
  const fc = isFront ? frontCalc(l.h, l.b, byId(ws.front_models)[l.modelId], num(m.faktor), fuge, ws.settings.frontM2) : null;
  // Moduler med låger/skuffer får frontmodellens faktor ganget på (ligesom materialet). Åbne skabe har ingen fronter.
  const model = hasFronts(it) ? byId(ws.front_models)[l.modelId] : null;
  const modelF = model ? num(model.faktor) || 1 : 1;
  const unit = isFront ? fc.unit : num(it.pris) * num(m.faktor) * modelF;
  return {
    ...l, it, m, isFront, fc, kat: it.kat, katNavn: katNavn[it.kat] || it.kat,
    navn: it.navn, enhed: it.enhed, mat: m.navn, unit, total: unit * l.antal,
    isReol: it.kat === 'reol', model, modelF, hasFronts: hasFronts(it),
    docNavn: isFront ? it.navn + ', ' + fc.modelNavn
      : model ? `${it.navn}, front ${model.navn}`
      : it.kat === 'reol' && num(l.b) > 0 ? `${it.navn}, ${mm(num(l.b))} mm (${fmtF(l.antal)} fag à ${mm(num(it.fagB) || 500)} mm)`
      : it.navn
  };
}

/** Projektets rum (customer.rum = [{ id, navn }]): linjerne grupperet pr. rum. Linjer uden rum samles som "Øvrigt" til sidst. */
export function rumGrupper(rows, rum) {
  if (!rum?.length) return [];
  const g = rum.map((r, i) => ({ id: r.id, nr: i + 1, navn: r.navn || 'Rum ' + (i + 1), rows: [] }));
  const ids = byId(g);
  const rest = { id: null, nr: null, navn: 'Øvrigt', rows: [] };
  rows.forEach((l) => (ids[l.rumId] || rest).rows.push(l));
  return [...g, rest].filter((x) => x.id || x.rows.length).map((x) => ({ ...x, sum: x.rows.reduce((a, l) => a + l.total, 0) }));
}
export const rumLabel = (g) => (g.id ? `Rum ${g.nr} · ${g.navn}` : g.navn);

/** Sorterer linjerne, så hvert rum ligger samlet i rummenes rækkefølge – så følger positionsnumrene rummene. */
export function sortLinjer(lines, rum) {
  if (!rum?.length) return lines;
  const idx = Object.fromEntries(rum.map((r, i) => [r.id, i]));
  const k = (l) => idx[l.rumId] ?? rum.length;
  return lines.map((l, i) => [l, i]).sort((a, b) => k(a[0]) - k(b[0]) || a[1] - b[1]).map((x) => x[0]);
}

export function computeProject(lines, ws, rum) {
  // Position = linjens nummer i projektet (1, 2, 3 …) – går igen i tilbud, skæreliste og skuffer.
  const rows = (lines || []).map((l, i) => { const r = priceLine(l, ws); return r && { ...r, pos: i + 1 }; }).filter(Boolean);
  const st = ws.settings;
  const elementer = rows.reduce((a, l) => a + l.total, 0);
  const avance = (elementer * num(st.avance)) / 100;
  const montage = num(st.montageTimer) * num(st.timepris);
  const levering = num(st.levering);
  const netto = elementer + avance + montage + levering;
  const moms = (netto * num(st.moms)) / 100;
  const brutto = netto + moms;
  const r = (n) => Math.round(n / 1000) * 1000;
  const kats = KATS.map((k) => {
    const ls = rows.filter((l) => l.kat === k.id);
    return { ...k, lines: ls, antal: ls.reduce((a, l) => a + l.antal, 0), sum: ls.reduce((a, l) => a + l.total, 0) };
  });
  return {
    rows, kats, rum: rumGrupper(rows, rum),
    totals: { elementer, avance, montage, levering, netto, moms, brutto },
    range: r(brutto * 0.9).toLocaleString('da-DK') + ' – ' + r(brutto * 1.1).toLocaleString('da-DK') + ' kr.'
  };
}

/* ---------------- Moduler (til skæreliste og skuffer) ---------------- */
export function cabinetsOf(lines, ws) {
  const prices = byId(ws.prices);
  const mats = byId(ws.materials);
  return (lines || [])
    .map((l, i) => ({ l, pos: i + 1 }))
    .filter(({ l }) => prices[l.itemId]?.kat === 'modul' && mats[l.matId])
    .map(({ l, pos }) => {
      const it = prices[l.itemId];
      const h = orDef(l.h, it.h || '720');
      const b = orDef(l.b, it.b || '600');
      const d = orDef(l.d, it.d || ws.settings.dybde);
      return {
        line: l, id: l.id, pos, navn: it.navn, mat: mats[l.matId].navn, matId: l.matId, antal: l.antal,
        h, b, d, H: num(h), B: num(b), D: num(d),
        skuffer: orDef(l.skuffer, it.skuffer != null ? String(it.skuffer) : '0'),
        skFag: orDef(l.skFag, it.skFag || '1'),
        skH: l.skH || '', skMat: l.skMat || ''
      };
    });
}

/* ---------------- Pladeoptimering (guillotine, største del først) ---------------- */
export function pack(parts, PW, PH, kerf, rot) {
  const plates = [], tooBig = [];
  if (!(PW > 0 && PH > 0)) return { plates, tooBig: parts.slice() };
  const items = parts.slice().sort((a, b) => Math.max(b.w, b.h) - Math.max(a.w, a.h) || b.w * b.h - a.w * a.h);
  const tryPlace = (p, it) => {
    let best = null;
    p.free.forEach((f, fi) => {
      const opts = [[it.w, it.h, false]];
      if (rot && it.w !== it.h) opts.push([it.h, it.w, true]);
      for (const [w, h, r] of opts) {
        if (w <= f.w && h <= f.h) {
          const ss = Math.min(f.w - w, f.h - h), waste = f.w * f.h - w * h;
          if (!best || ss < best.ss || (ss === best.ss && waste < best.waste)) best = { fi, w, h, r, ss, waste };
        }
      }
    });
    if (!best) return false;
    const f = p.free[best.fi];
    p.parts.push({ ...it, x: f.x, y: f.y, pw: best.w, ph: best.h, rotated: best.r });
    const W = best.w + kerf, H = best.h + kerf;
    const rw = f.w - W, rh = f.h - H;
    p.free.splice(best.fi, 1);
    if (rw > rh) {
      if (rw > 0) p.free.push({ x: f.x + W, y: f.y, w: rw, h: f.h });
      if (rh > 0) p.free.push({ x: f.x, y: f.y + H, w: Math.min(W, f.w), h: rh });
    } else {
      if (rh > 0) p.free.push({ x: f.x, y: f.y + H, w: f.w, h: rh });
      if (rw > 0) p.free.push({ x: f.x + W, y: f.y, w: rw, h: Math.min(H, f.h) });
    }
    return true;
  };
  for (const it of items) {
    const fits = (it.w <= PW && it.h <= PH) || (rot && it.h <= PW && it.w <= PH);
    if (!fits) { tooBig.push(it); continue; }
    if (plates.some((p) => tryPlace(p, it))) continue;
    const np = { free: [{ x: 0, y: 0, w: PW, h: PH }], parts: [] };
    plates.push(np);
    tryPlace(np, it);
  }
  return { plates, tooBig };
}

export function cutting(lines, ws) {
  const st = ws.settings;
  const PW = num(st.pladeL), PH = num(st.pladeB), kerf = num(st.savsnit), fr = num(st.fradrag);
  const rot = st.cutRot !== false;
  const mats = byId(ws.materials);
  const cabinets = cabinetsOf(lines, ws);
  const partsFor = (c, n) => {
    const out = [], tb = Math.max(0, c.B - fr);
    for (let i = 0; i < n; i++) {
      out.push(
        { w: c.H, h: c.D, label: 'Side', cab: c.navn, pos: c.pos, kind: 'side' },
        { w: c.H, h: c.D, label: 'Side', cab: c.navn, pos: c.pos, kind: 'side' },
        { w: tb, h: c.D, label: 'Top', cab: c.navn, pos: c.pos, kind: 'tb' },
        { w: tb, h: c.D, label: 'Bund', cab: c.navn, pos: c.pos, kind: 'tb' }
      );
    }
    return out.filter((p) => p.w > 0 && p.h > 0);
  };
  const matOrder = [...new Set(cabinets.map((c) => c.matId))];
  const plates = [], tooBig = [], matSummary = [];
  let usedArea = 0, partCount = 0;
  for (const mid of matOrder) {
    const parts = cabinets.filter((c) => c.matId === mid).flatMap((c) => partsFor(c, Math.round(c.antal)));
    partCount += parts.length;
    const res = pack(parts, PW, PH, kerf, rot);
    res.tooBig.forEach((p) => tooBig.push(`Pos. ${p.pos} ${p.label.toLowerCase()} (${p.cab}): ${mm(p.w)} × ${mm(p.h)} mm er større end pladen`));
    matSummary.push(res.plates.length + ' ' + mats[mid].navn.toLowerCase());
    for (const pl of res.plates) {
      const used = pl.parts.reduce((a, p) => a + p.pw * p.ph, 0);
      usedArea += used;
      plates.push({ nr: plates.length + 1, mat: mats[mid].navn, util: Math.round((used / (PW * PH)) * 100), parts: pl.parts });
    }
  }
  const plateArea = plates.length * PW * PH;
  const cutMap = new Map();
  for (const mid of matOrder) {
    for (const c of cabinets.filter((x) => x.matId === mid)) {
      const n = Math.round(c.antal), tb = Math.max(0, c.B - fr);
      for (const [del, L] of [['Side', c.H], ['Top/bund', tb]]) {
        const key = [c.pos, del].join('|');
        if (!cutMap.has(key)) cutMap.set(key, { pos: c.pos, del, cab: c.navn, L, W: c.D, mat: mats[mid].navn, antal: 0 });
        cutMap.get(key).antal += 2 * n;
      }
    }
  }
  // Bagklædning på 6 mm plade: modulets bredde og højde minus fradrag (fx 600 → 590 bred).
  const BW = num(st.bagL), BH = num(st.bagB), bFrB = num(st.bagFrB), bFrH = num(st.bagFrH);
  const bagMaal = (c) => ({ w: Math.max(0, c.H - bFrH), h: Math.max(0, c.B - bFrB) });
  const bagParts = cabinets.flatMap((c) => Array.from({ length: Math.round(c.antal) }, () => {
    const m = bagMaal(c);
    return { ...m, label: 'Bag', cab: c.navn, pos: c.pos, kind: 'bag' };
  })).filter((p) => p.w > 0 && p.h > 0);
  const bagRes = pack(bagParts, BW, BH, kerf, rot);
  const bagPlates = bagRes.plates.map((pl, i) => {
    const used = pl.parts.reduce((a, p) => a + p.pw * p.ph, 0);
    return { nr: i + 1, mat: mm(num(st.bagTyk)) + ' mm bagplade', used, util: Math.round((used / (BW * BH)) * 100), parts: pl.parts };
  });
  bagRes.tooBig.forEach((p) => tooBig.push(`Pos. ${p.pos} bagplade (${p.cab}): ${mm(p.w)} × ${mm(p.h)} mm er større end 6 mm-pladen`));
  const bagUsed = bagPlates.reduce((a, p) => a + p.used, 0), bagArea = bagPlates.length * BW * BH;
  for (const c of cabinets) {
    const m = bagMaal(c);
    cutMap.set(c.pos + '|Bag', { pos: c.pos, del: 'Bagklædning', cab: c.navn, L: m.w, W: m.h, mat: mm(num(st.bagTyk)) + ' mm', antal: Math.round(c.antal) });
  }

  const cabRows = cabinets.map((c) => {
    const res = pack(partsFor(c, 10), PW, PH, kerf, rot);
    const n = res.plates.length;
    return { ...c, bag: bagMaal(c), perPlate: n && !res.tooBig.length ? fmtF(Math.round((10 / n) * 10) / 10) : '–', for10: n ? n + ' plader' : '–' };
  });
  const order = { Side: 0, 'Top/bund': 1, Bagklædning: 2 };
  return {
    PW, PH, BW, BH, rot, cabinets, cabRows, plates, bagPlates, tooBig,
    cutRows: [...cutMap.values()].sort((a, b) => a.pos - b.pos || order[a.del] - order[b.del]),
    bagSummary: {
      plates: bagPlates.length, parts: bagParts.length,
      util: bagArea ? Math.round((bagUsed / bagArea) * 100) : 0,
      waste: fmtF(Math.round((bagArea - bagUsed) / 1e5) / 10)
    },
    summary: {
      plates: plates.length, parts: partCount, matLine: matSummary.join(' · ') || 'ingen',
      util: plateArea ? Math.round((usedArea / plateArea) * 100) : 0,
      waste: fmtF(Math.round((plateArea - usedArea) / 1e5) / 10)
    }
  };
}

/* ---------------- Skuffebestilling ---------------- */
const cmList = (txt) => String(txt || '').split(/[\s;,]+/).map((x) => num(x) * 10).filter((x) => x > 0);

/** keep(line): kun skuffer fra disse linjer (fx ét rum) – positionsnumrene bevares. */
export function drawers(lines, ws, keep) {
  const st = ws.settings;
  const sideT = num(st.sideTyk), luft = num(st.skuffeLuft), skFr = num(st.skFradrag), fuge = num(st.fuge);
  const lengths = cmList(st.skuffeLgd).sort((a, b) => a - b);
  const heights = cmList(st.skHoejder).sort((a, b) => a - b);
  const drawerLen = (D) => lengths.reduce((best, L) => (L < D && L > best ? L : best), 0);
  // Med flere skuffefag (skuffer ved siden af hinanden) deles bredden af mellemvægge.
  const drawerW = (B, fag = 1) => Math.max(0, (B - (fag + 1) * sideT) / fag - luft);
  const autoH = (frontH) => heights.reduce((best, h) => (h <= frontH - skFr && h > best ? h : best), 0);

  const groups = new Map(), sizes = new Map();
  let total = 0;
  const rows = cabinetsOf(lines, ws).filter((c) => !keep || keep(c.line)).map((c) => {
    const n = Math.max(0, Math.round(num(c.skuffer)));
    const fag = Math.max(1, Math.min(n || 1, Math.round(num(c.skFag)) || 1));
    const perFag = Math.ceil(n / fag);
    const len = drawerLen(c.D), w = drawerW(c.B, fag);
    const mat = c.skMat || st.skMat;
    const frontH = n > 0 ? c.H / perFag - 2 * fuge : 0;
    const auto = autoH(frontH);
    const manual = cmList(c.skH);
    // Manuelle højder gælder ét fag og gentages i hvert fag.
    const hs = Array.from({ length: n }, (_, i) => (manual.length ? manual[i % perFag] ?? manual[manual.length - 1] : auto));
    const nonStd = hs.some((h) => !heights.includes(h));
    const ok = len > 0 && hs.every((h) => h > 0);
    const cabs = Math.round(c.antal);
    const byH = [];
    hs.forEach((h) => { const g = byH.find((x) => x.h === h); if (g) g.count++; else byH.push({ h, count: 1 }); });
    if (n * cabs > 0) {
      total += n * cabs;
      const key = [c.B, c.H, c.D, mat, hs.join('-'), len, w].join('|');
      if (!groups.has(key)) groups.set(key, { antal: 0, names: [], pos: [], B: c.B, H: c.H, D: c.D, mat, byH, len, w, n });
      const g = groups.get(key);
      g.antal += cabs;
      g.pos.push(c.pos);
      if (!g.names.includes(c.navn)) g.names.push(c.navn);
      byH.forEach((d) => {
        const k = [w, d.h, len, mat].join('|');
        if (!sizes.has(k)) sizes.set(k, { w, h: d.h, len, mat, antal: 0 });
        sizes.get(k).antal += d.count * cabs;
      });
    }
    return {
      ...c, n, fag, len, w, mat, total: n * cabs, auto, manual: manual.length > 0, frontH, hs, ok, nonStd
    };
  });
  const sizeList = [...sizes.values()].sort((a, b) => a.mat.localeCompare(b.mat) || b.len - a.len || b.w - a.w || b.h - a.h);
  const exFront = 800 / 2 - 2 * fuge;
  return {
    rows, groups: [...groups.values()], sizes: sizeList, total,
    example: [
      `Bredde: 600 − 2 × ${mm(sideT)} − ${mm(luft)} = ${mm(drawerW(600))} mm`,
      `Dybde:  modul 580 mm → ${drawerLen(580) ? mm(drawerLen(580)) : '–'} mm`,
      `Højde:  800 mm modul med 2 skuffer → front ${mm(exFront)} mm − ${mm(skFr)} → ${autoH(exFront) ? mm(autoH(exFront) / 10) + ' cm' : 'ingen passer'}`
    ].join('\n')
  };
}
