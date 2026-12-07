// 07 Oversigt: alle henvendelser, hvor langt de er i forløbet, ratebetalinger og en kalender over forløbet.
// 1. rate (50 %) faktureres ved accept. 2. rate (restbeløbet) faktureres når projektet sættes i gang
// og skal være betalt, før produktet leveres.
import { useMemo, useState } from 'react';
import { STATUSES, ST } from '../lib/defaults.js';
import { computeProject, fmt } from '../lib/calc.js';
import { RATE1_PCT, forloebOf, naesteSkridt, raterOf, setBetalt, setTrinDato, withStatus } from '../lib/forloeb.js';
import { SectionHead, CardHead } from '../components/ui.jsx';
import Mappe from '../components/Mappe.jsx';
import { TilbudDoc } from './Tilbud.jsx';

const kort = (iso) => (iso ? new Date(iso).toLocaleDateString('da-DK', { day: 'numeric', month: 'short' }) : '');
const lang = (iso) => (iso ? new Date(iso).toLocaleDateString('da-DK', { day: 'numeric', month: 'long', year: 'numeric' }) : '—');
const kortNavn = (n) => n.replace('Overslagstilbud', 'Overslag');
// ISO-tidspunkt → yyyy-mm-dd i lokal tid (til datofelter).
const ymd = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
};

// Én farve pr. trin i forløbet (bruges både i forløbet og i kalenderen).
export const TRIN_FARVE = ['#8A8072', '#C49A64', '#7D8A72', '#4F78A8', '#2F7D4F', '#B0562F', '#1A1714'];
const BETALT_FARVE = '#6B4A33';

const FILTRE = [
  { id: 'aktive', navn: 'Aktive', f: (p) => (p.status || 0) < ST.LEVERET },
  { id: 'betaling', navn: 'Afventer betaling', f: (p) => [1, 2].some((n) => raterOf(p)[n] && !raterOf(p)[n].betalt) },
  { id: 'leveret', navn: 'Leveret', f: (p) => (p.status || 0) >= ST.LEVERET },
  { id: 'alle', navn: 'Alle', f: () => true }
];

function Rate({ p, nr, onFaktura, onBetalt }) {
  const r = raterOf(p)[nr];
  if (!r) return <span className="muted xs">{nr === 1 ? 'Ved accept' : 'Ved opstart'}</span>;
  const blokerer = nr === 2 && !r.betalt && (p.status || 0) >= ST.PRODUKTION;
  return (
    <div className="stack" style={{ gap: 4 }}>
      <span className="num strong">{fmt(r.beloeb)}</span>
      <div className="row" style={{ gap: 8 }}>
        <label className="row xs" style={{ gap: 4, color: r.betalt ? 'var(--ink)' : blokerer ? 'var(--red)' : 'var(--muted)' }} onClick={(e) => e.stopPropagation()}>
          <input type="checkbox" checked={!!r.betalt} onChange={(e) => onBetalt(nr, e.target.checked)} />
          {r.betalt ? 'Betalt ' + kort(r.betalt) : 'Ikke betalt'}
        </label>
        <button type="button" className="btn btn-sm btn-ghost" style={{ minHeight: 28, padding: '0 8px' }} onClick={(e) => { e.stopPropagation(); onFaktura('rate' + nr); }}>Faktura</button>
      </div>
    </div>
  );
}

function Forloeb({ p, onSet }) {
  const fl = forloebOf(p), s = p.status || 0;
  return (
    <ol className="steps" aria-label={'Forløb for ' + (p.customer?.navn || 'projekt')}>
      {STATUSES.map((navn, i) => (
        <li key={navn} className={i < s ? 'done' : i === s ? 'now' : ''}>
          <button type="button" title={`${navn}${fl[i] ? ' · ' + kort(fl[i]) : ''} – klik for at sætte status`} aria-pressed={i === s}
            onClick={(e) => { e.stopPropagation(); onSet(i); }}>
            <span className="dot" />
            <span className="lbl">{kortNavn(navn)}</span>
            <span className="dt">{i <= s && fl[i] ? kort(fl[i]) : ''}</span>
          </button>
        </li>
      ))}
    </ol>
  );
}

/* ---------------- Kalender ---------------- */
const dagKey = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const UGEDAGE = ['man', 'tir', 'ons', 'tor', 'fre', 'lør', 'søn'];

function Kalender({ events, valgtId, onVaelg }) {
  const [md, setMd] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [kunValgt, setKunValgt] = useState(false);
  const liste = kunValgt ? events.filter((e) => e.pid === valgtId) : events;
  const pr = useMemo(() => {
    const m = {};
    for (const e of liste) (m[dagKey(new Date(e.dato))] ||= []).push(e);
    return m;
  }, [liste]);

  const start = new Date(md);
  start.setDate(1 - ((md.getDay() + 6) % 7)); // mandag før/ved den 1.
  const dage = Array.from({ length: 42 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
  const uger = dage[35].getMonth() !== md.getMonth() ? dage.slice(0, 35) : dage;
  const idag = dagKey(new Date());
  const flyt = (n) => setMd(new Date(md.getFullYear(), md.getMonth() + n, 1));
  const iMaaned = liste.filter((e) => { const d = new Date(e.dato); return d.getMonth() === md.getMonth() && d.getFullYear() === md.getFullYear(); }).length;

  return (
    <section className="card">
      <div className="card-head">
        <div className="row" style={{ gap: 10 }}>
          <button className="btn btn-sm btn-ghost" aria-label="Forrige måned" onClick={() => flyt(-1)}>←</button>
          <h2 className="h2" style={{ minWidth: 170, textAlign: 'center', textTransform: 'capitalize' }}>{md.toLocaleDateString('da-DK', { month: 'long', year: 'numeric' })}</h2>
          <button className="btn btn-sm btn-ghost" aria-label="Næste måned" onClick={() => flyt(1)}>→</button>
          <button className="btn btn-sm btn-ghost" onClick={() => { const d = new Date(); setMd(new Date(d.getFullYear(), d.getMonth(), 1)); }}>I dag</button>
        </div>
        <div className="row" role="group" aria-label="Vis" style={{ gap: 6 }}>
          <span className="muted small">{iMaaned} hændelser</span>
          <button className="chip" style={{ minHeight: 32, padding: '0 12px', fontSize: 13 }} aria-pressed={!kunValgt} onClick={() => setKunValgt(false)}>Alle kunder</button>
          <button className="chip" style={{ minHeight: 32, padding: '0 12px', fontSize: 13 }} aria-pressed={kunValgt} disabled={!valgtId} onClick={() => setKunValgt(true)}>Kun valgte projekt</button>
        </div>
      </div>
      <div className="cal">
        {UGEDAGE.map((d) => <div key={d} className="cal-wd">{d}</div>)}
        {uger.map((d) => {
          const k = dagKey(d), ev = pr[k] || [];
          return (
            <div key={k} className={'cal-day' + (d.getMonth() !== md.getMonth() ? ' out' : '') + (k === idag ? ' today' : '')}>
              <span className="cal-n num">{d.getDate()}</span>
              {ev.slice(0, 4).map((e, i) => (
                <button key={i} type="button" className={'cal-ev' + (e.pid === valgtId ? ' sel' : '')} title={`${e.navn} · ${e.label} · ${lang(e.dato)}`} onClick={() => onVaelg(e.pid)}>
                  <span className={'cal-dot' + (e.ring ? ' ring' : '')} style={e.ring ? { borderColor: e.farve } : { background: e.farve }} /><span className="cal-txt">{e.navn}</span>
                </button>
              ))}
              {ev.length > 4 && <span className="muted xs">+{ev.length - 4} mere</span>}
            </div>
          );
        })}
      </div>
      <div className="cal-legend">
        {STATUSES.map((s, i) => <span key={s} className="row xs" style={{ gap: 5 }}><span className="cal-dot" style={{ background: TRIN_FARVE[i] }} />{kortNavn(s)}</span>)}
        <span className="row xs" style={{ gap: 5 }}><span className="cal-dot ring" style={{ borderColor: BETALT_FARVE }} />Rate betalt</span>
      </div>
    </section>
  );
}

/* ---------------- Fanen ---------------- */
export default function Oversigt({ projects, mails, ws, project, updateProject, setCurrentId, openDoc, setTab }) {
  const [filter, setFilter] = useState('aktive');
  const [advarsel, setAdvarsel] = useState('');

  const firstMail = useMemo(() => {
    const m = {};
    for (const x of mails || []) if (x.project_id && (!m[x.project_id] || x.received_at < m[x.project_id])) m[x.project_id] = x.received_at;
    return m;
  }, [mails]);

  const rows = useMemo(() => projects.map((p) => ({
    p, brutto: computeProject(p.lines, ws).totals.brutto,
    dato: firstMail[p.id] || p.customer?.henvendt || p.created_at
  })).sort((a, b) => String(a.dato).localeCompare(String(b.dato))), [projects, ws, firstMail]);

  // Alle datoer i forløbet som hændelser til kalenderen.
  const events = useMemo(() => rows.flatMap(({ p, dato }) => {
    const fl = forloebOf(p), s = p.status || 0, navn = p.customer?.navn || 'Uden navn', r = raterOf(p);
    const ev = STATUSES.map((label, i) => {
      const d = i === 0 ? fl[0] || dato : fl[i];
      return i <= s && d ? { pid: p.id, navn, label, dato: d, farve: TRIN_FARVE[i] } : null;
    }).filter(Boolean);
    [1, 2].forEach((n) => r[n]?.betalt && ev.push({ pid: p.id, navn, label: n + '. rate betalt', dato: r[n].betalt, farve: BETALT_FARVE, ring: true }));
    return ev;
  }), [rows]);

  const shown = rows.filter((r) => FILTRE.find((f) => f.id === filter).f(r.p));
  const nav = shown.some((r) => r.p.id === project.id) ? shown : rows;
  const idx = nav.findIndex((r) => r.p.id === project.id);
  const valgt = rows.find((r) => r.p.id === project.id);
  const udestaaende = rows.reduce((a, r) => a + [1, 2].reduce((s, n) => s + (raterOf(r.p)[n] && !raterOf(r.p)[n].betalt ? raterOf(r.p)[n].beloeb : 0), 0), 0);
  const antal = (s) => rows.filter((r) => (r.p.status || 0) === s).length;

  const saetStatus = (p, s) => {
    setAdvarsel('');
    // Levering kræver at slutraten er betalt.
    const r2 = raterOf(p)[2];
    if (s >= ST.LEVERET && (!r2 || !r2.betalt)) {
      setAdvarsel(`${p.customer?.navn || 'Projektet'}: 2. rate (slutrate) skal være registreret betalt, før projektet kan sættes til “Leveret”.`);
      if (!r2) updateProject(p.id, (x) => withStatus(x, ST.PRODUKTION, ws));
      return;
    }
    updateProject(p.id, (x) => withStatus(x, s, ws));
  };
  const betalt = (p) => (nr, b) => updateProject(p.id, (x) => setBetalt(x, nr, b));

  return (
    <>
      <SectionHead del="7" title="Oversigt" lead={`Alle henvendelser og hvor langt de er. Klik på et projekt for at se det her. Ved accept laves faktura på 1. rate (${RATE1_PCT} %). Når projektet sættes i gang, laves faktura på restbeløbet, som skal være betalt før levering.`} />

      <div className="grid g4">
        <div className="tile dark"><span className="muted small">Aktive sager</span><span className="big">{rows.filter((r) => (r.p.status || 0) < ST.LEVERET).length}</span><span className="muted xs">{antal(0)} nye henvendelser</span></div>
        <div className="tile"><span className="muted small">Tilbud ude</span><span className="big">{antal(3)}</span><span className="muted xs">venter på svar</span></div>
        <div className="tile"><span className="muted small">Accepteret / i produktion</span><span className="big">{antal(ST.ACCEPTERET) + antal(ST.PRODUKTION)}</span></div>
        <div className="tile"><span className="muted small">Udestående rater</span><span className="big" style={{ fontSize: 26 }}>{fmt(udestaaende)}</span><span className="muted xs">inkl. moms</span></div>
      </div>

      {advarsel && <div className="warn row between" role="alert"><span>{advarsel}</span><button className="btn btn-sm btn-ghost" onClick={() => setAdvarsel('')}>Luk</button></div>}

      {valgt && (
        <section className="card" aria-label="Valgt projekt">
          <div className="card-head">
            <div className="stack" style={{ gap: 2 }}>
              <span className="eyebrow">Valgt projekt</span>
              <h2 className="h2">{valgt.p.customer?.navn || 'Uden navn'} <span className="muted" style={{ fontWeight: 400 }}>· {valgt.p.customer?.projekt || '—'}</span></h2>
            </div>
            <div className="row" style={{ gap: 8 }}>
              <button className="btn btn-sm btn-ghost" disabled={idx <= 0} onClick={() => setCurrentId(nav[idx - 1].p.id)}>← Forrige</button>
              <span className="muted small num">{idx + 1} af {nav.length}</span>
              <button className="btn btn-sm btn-ghost" disabled={idx < 0 || idx >= nav.length - 1} onClick={() => setCurrentId(nav[idx + 1].p.id)}>Næste →</button>
            </div>
          </div>
          <div className="card-pad">
            <div className="steps-wrap"><Forloeb p={valgt.p} onSet={(i) => saetStatus(valgt.p, i)} /></div>
            <div className="trin-datoer">
              {STATUSES.map((navn, i) => {
                const s = valgt.p.status || 0, fl = forloebOf(valgt.p);
                const v = i === 0 ? fl[0] || valgt.dato : fl[i];
                return (
                  <label key={navn} className="field" style={{ gap: 4, opacity: i <= s ? 1 : 0.45 }}>
                    <span className="xs muted">{kortNavn(navn)}</span>
                    <input type="date" className="input" style={{ minHeight: 36, padding: '0 8px', fontSize: 13 }} disabled={i > s}
                      aria-label={'Dato for ' + navn} value={ymd(v)}
                      onChange={(e) => updateProject(valgt.p.id, (x) => setTrinDato(x, i, e.target.value))} />
                  </label>
                );
              })}
            </div>
            <div className="grid g4">
              <div className="stack" style={{ gap: 4 }}>
                <span className="eyebrow">Kunde</span>
                <span className="small">{valgt.p.customer?.tlf || '—'}</span>
                <span className="small">{valgt.p.customer?.email || ''}</span>
                <span className="muted xs">Henvendelse {lang(valgt.dato)}</span>
              </div>
              <div className="stack" style={{ gap: 4 }}>
                <span className="eyebrow">Pris inkl. moms</span>
                <span className="num strong" style={{ fontSize: 20 }}>{valgt.brutto > 0 ? fmt(valgt.brutto) : '—'}</span>
                <span className="muted xs">{naesteSkridt(valgt.p)}</span>
              </div>
              <div className="stack" style={{ gap: 4 }}><span className="eyebrow">1. rate · {RATE1_PCT} %</span><Rate p={valgt.p} nr={1} onFaktura={(d) => openDoc(valgt.p.id, d)} onBetalt={betalt(valgt.p)} /></div>
              <div className="stack" style={{ gap: 4 }}><span className="eyebrow">2. rate · rest</span><Rate p={valgt.p} nr={2} onFaktura={(d) => openDoc(valgt.p.id, d)} onBetalt={betalt(valgt.p)} /></div>
            </div>
            <div className="row" style={{ gap: 8 }}>
              <button className="btn btn-sm" onClick={() => setTab('kunde')}>Kunde & mail</button>
              <button className="btn btn-sm" onClick={() => setTab('udvikling')}>Projektlinjer</button>
              <button className="btn btn-sm" onClick={() => setTab('tilbud')}>Tilbud</button>
              <button className="btn btn-sm" onClick={() => setTab('skaere')}>Skæreliste</button>
            </div>
            <div className="stack" style={{ gap: 8 }}>
              <span className="eyebrow">Tilbuddet · klik på en side for at åbne den</span>
              <MappeOverblik p={valgt.p} ws={ws} openDoc={openDoc} />
            </div>
          </div>
        </section>
      )}

      <section className="card">
        <CardHead title="Henvendelser">
          <div className="row" role="group" aria-label="Filter" style={{ gap: 6 }}>
            {FILTRE.map((f) => (
              <button key={f.id} className="chip" style={{ minHeight: 32, padding: '0 12px', fontSize: 13 }} aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>{f.navn}</button>
            ))}
          </div>
        </CardHead>
        {shown.length === 0 ? <p className="muted small" style={{ padding: 24, margin: 0 }}>Ingen projekter her.</p> : (
          <div className="scroll">
            <table className="tbl stack-sm">
              <thead>
                <tr>
                  <th>Kunde</th>
                  <th>Forløb</th>
                  <th className="right">Pris inkl. moms</th>
                  <th>1. rate · {RATE1_PCT} %</th>
                  <th>2. rate · rest</th>
                  <th>Næste skridt</th>
                </tr>
              </thead>
              <tbody>
                {shown.map(({ p, brutto, dato }) => {
                  const active = p.id === project.id;
                  return (
                    <tr key={p.id} onClick={() => setCurrentId(p.id)} aria-current={active ? 'true' : undefined}
                      style={{ cursor: 'pointer', background: active ? 'var(--soft)' : undefined }}>
                      <td className="full" style={{ minWidth: 170, boxShadow: active ? 'inset 3px 0 0 var(--ink)' : undefined }}>
                        <button type="button" className="link-btn" style={{ fontWeight: active ? 600 : 500 }} onClick={(e) => { e.stopPropagation(); setCurrentId(p.id); }}>{p.customer?.navn || 'Uden navn'}</button>
                        <div className="muted xs">{p.customer?.projekt || '—'} · {kort(dato)}</div>
                      </td>
                      <td className="full"><Forloeb p={p} onSet={(i) => saetStatus(p, i)} /></td>
                      <td className="right num" data-label="Pris inkl. moms">{brutto > 0 ? fmt(brutto) : <span className="muted">—</span>}</td>
                      <td data-label="1. rate"><Rate p={p} nr={1} onFaktura={(d) => openDoc(p.id, d)} onBetalt={betalt(p)} /></td>
                      <td data-label="2. rate"><Rate p={p} nr={2} onFaktura={(d) => openDoc(p.id, d)} onBetalt={betalt(p)} /></td>
                      <td className="small" data-label="Næste skridt" style={{ minWidth: 150 }}>{naesteSkridt(p)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Kalender events={events} valgtId={project.id} onVaelg={setCurrentId} />
    </>
  );
}

// Tilbudsmappen som små kasser, så man hurtigt kan se, hvilket projekt det er.
function MappeOverblik({ p, ws, openDoc }) {
  const calc = useMemo(() => computeProject(p.lines, ws, p.customer?.rum), [p.lines, p.customer?.rum, ws]);
  return (
    <Mappe thumbs project={p} ws={ws} calc={calc} updateProject={() => {}} updateSettings={() => {}}
      tilbud={<TilbudDoc project={p} ws={ws} calc={calc} doc="tilbud" />}
      onOpen={(side) => openDoc(p.id, 'tilbud', side)} />
  );
}
