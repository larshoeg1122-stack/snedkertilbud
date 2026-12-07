// 04 Tilbud: hurtigt overslag, tilbud og faktura – kan printes / gemmes som PDF.
import { useState } from 'react';
import { fmt, rumLabel } from '../lib/calc.js';
import { SectionHead } from '../components/ui.jsx';
import { RATE1_PCT, fakturaNr, raterOf } from '../lib/forloeb.js';
import Mappe from '../components/Mappe.jsx';

const DOCS = [
  { id: 'overslag', navn: 'Overslag' },
  { id: 'tilbud', navn: 'Tilbud' },
  { id: 'rate1', navn: 'Faktura 1. rate', titel: 'Faktura · 1. rate', rate: 1 },
  { id: 'rate2', navn: 'Faktura 2. rate', titel: 'Faktura · 2. rate (slutrate)', rate: 2 },
  { id: 'faktura', navn: 'Samlet faktura', titel: 'Faktura' }
];

export default function Tilbud({ project, ws, calc, initialDoc, initialSide, updateProject, updateSettings }) {
  const [doc, setDoc] = useState(initialDoc || 'tilbud');
  const c = project.customer || {};
  const st = ws.settings;
  const t = calc.totals;
  const D = DOCS.find((d) => d.id === doc);
  const rater = raterOf(project);
  const rate = D.rate ? rater[D.rate] : null;
  const today = rate ? new Date(rate.dato) : new Date();
  const nr = D.rate ? fakturaNr(project, D.rate) : (doc === 'faktura' ? 'F' : 'T') + '-' + today.getFullYear() + '-' + project.id.slice(0, 4).toUpperCase();
  const momsAf = (b) => (b * Number(st.moms || 0)) / (100 + Number(st.moms || 0));
  const r1 = rater[1]?.beloeb || 0;
  const valid = new Date(today.getTime() + 30 * 864e5).toLocaleDateString('da-DK');

  return (
    <>
      <div className="no-print stack-lg">
        <SectionHead del="4" title="Tilbud & faktura" lead="Vælg dokumenttype. Tilbuddet er en mappe på 8 sider, hvor du kan indsætte billeder. Brug Print for at gemme som PDF eller sende til kunden." />
        <div className="row between">
          <div className="row" role="group" aria-label="Dokumenttype">
            {DOCS.map((d) => (
              <button key={d.id} className="chip" aria-pressed={doc === d.id} disabled={d.rate && !rater[d.rate]}
                title={d.rate && !rater[d.rate] ? (d.rate === 1 ? 'Oprettes når tilbuddet er accepteret' : 'Oprettes når projektet er sat i gang') : undefined}
                onClick={() => setDoc(d.id)}>{d.navn}</button>
            ))}
          </div>
          <button className="btn btn-primary" disabled={D.rate && !rate} onClick={() => window.print()}>Print / gem PDF</button>
        </div>
        {D.rate && !rate && <div className="warn">{D.rate === 1 ? 'Fakturaen for 1. rate laves, når tilbuddet sættes til “Accepteret”.' : 'Fakturaen for 2. rate laves, når projektet sættes til “I produktion”.'}</div>}
        {rate && Math.round(rate.total) !== Math.round(t.brutto) && (
          <div className="warn">Projektet er ændret, efter raten blev oprettet: aftalt pris {fmt(rate.total)}, nuværende beregning {fmt(t.brutto)}. Raten bruger den aftalte pris.</div>
        )}
      </div>

      {doc === 'tilbud'
        ? <Mappe project={project} ws={ws} calc={calc} updateProject={updateProject} updateSettings={updateSettings} tilbud={<TilbudDoc project={project} ws={ws} calc={calc} doc="tilbud" />} start={initialSide} />
        : <TilbudDoc project={project} ws={ws} calc={calc} doc={doc} />}
    </>
  );
}

// Selve dokumentet (tilbud, overslag eller faktura). Bruges også som miniature i Oversigt.
export function TilbudDoc({ project, ws, calc, doc = 'tilbud' }) {
  const c = project.customer || {};
  const st = ws.settings;
  const t = calc.totals;
  const D = DOCS.find((d) => d.id === doc);
  const rater = raterOf(project);
  const rate = D.rate ? rater[D.rate] : null;
  const today = rate ? new Date(rate.dato) : new Date();
  const nr = D.rate ? fakturaNr(project, D.rate) : (doc === 'faktura' ? 'F' : 'T') + '-' + today.getFullYear() + '-' + project.id.slice(0, 4).toUpperCase();
  const momsAf = (b) => (b * Number(st.moms || 0)) / (100 + Number(st.moms || 0));
  const r1 = rater[1]?.beloeb || 0;
  const valid = new Date(today.getTime() + 30 * 864e5).toLocaleDateString('da-DK');

  return (
    <article className="paper doc">
      <div className="doc-top">
      <div className="row between" style={{ alignItems: 'flex-start' }}>
        <div className="stack" style={{ gap: 4 }}>
          <span className="doc-firma">{st.firma}</span>
          <span className="doc-meta">{st.firmaInfo}</span>
          <span className="doc-meta">{st.firmaKontakt}</span>
        </div>
        <div className="stack right" style={{ gap: 4 }}>
          <span className="doc-eyebrow">{D.titel || D.navn}</span>
          <span className="num doc-meta">Nr. {nr}</span>
          <span className="num doc-meta">Dato {today.toLocaleDateString('da-DK')}</span>
          {doc === 'tilbud' && <span className="num doc-meta">Gyldig til {valid}</span>}
        </div>
      </div>

      <div className="stack" style={{ gap: 4 }}>
        <span className="doc-eyebrow">Til</span>
        <span className="strong">{c.navn || '—'}</span>
        {c.adresse && <span className="small">{c.adresse}</span>}
        {(c.email || c.tlf) && <span className="small muted">{[c.email, c.tlf].filter(Boolean).join(' · ')}</span>}
      </div>

      <h2 className="doc-title">{c.projekt || 'Projekt'}</h2>

      {doc === 'overslag' ? (
        <>
          <p className="lead" style={{ color: 'var(--ink-2)' }}>
            Ud fra den foreløbige beskrivelse forventer vi en samlet pris i intervallet <strong className="num">{calc.range}</strong> inkl. moms. Endelig pris gives efter opmåling.
          </p>
          <div className="doc-lines">
            {calc.rum.length > 0
              ? calc.rum.filter((g) => g.rows.length).map((g) => (
                <div key={g.id || 'rest'}><span>{rumLabel(g)}</span><span className="num right">{g.rows.length} {g.rows.length === 1 ? 'linje' : 'linjer'}</span><span /><span className="num right">{fmt(g.sum)}</span></div>
              ))
              : calc.kats.filter((k) => k.antal > 0).map((k) => (
                <div key={k.id}><span>{k.navn}</span><span className="num right">{String(k.antal).replace('.', ',')}</span><span /><span className="num right">{fmt(k.sum)}</span></div>
              ))}
          </div>
        </>
      ) : (
        <div className="doc-lines with-pos">
          <div className="doc-head"><span>Pos.</span><span>Beskrivelse</span><span className="right">Antal</span><span className="right">Stk.-pris</span><span className="right">Beløb</span></div>
          {(calc.rum.length ? calc.rum.filter((g) => g.rows.length) : [{ id: 'alle', rows: calc.rows }]).flatMap((g) => [
            calc.rum.length > 0 && (
              <div key={'rum-' + g.id} className="doc-rum"><span>{rumLabel(g)}</span><span className="num">{fmt(g.sum * (1 + Number(st.avance || 0) / 100))}</span></div>
            ),
            ...g.rows.map((l) => (
            <div key={l.id}>
              <span className="num">{l.pos}</span>
              <span>
                {l.docNavn} · {l.mat}
                {l.isFront && <span className="muted xs" style={{ display: 'block' }}>Lågemål {l.fc.laage} (skab {l.fc.skab})</span>}
              </span>
              <span className="num right">{String(l.antal).replace('.', ',')} {l.enhed}</span>
              <span className="num right">{fmt(l.unit * (1 + Number(st.avance || 0) / 100))}</span>
              <span className="num right">{fmt(l.total * (1 + Number(st.avance || 0) / 100))}</span>
            </div>
            ))
          ])}
          <div><span /><span>Montage, {st.montageTimer} timer à {fmt(Number(st.timepris))}</span><span /><span /><span className="num right">{fmt(t.montage)}</span></div>
          <div><span /><span>Levering</span><span /><span /><span className="num right">{fmt(t.levering)}</span></div>
        </div>
      )}

      <div className="totals">
        <div><span>Subtotal ekskl. moms</span><span className="num">{fmt(t.netto)}</span></div>
        <div><span>Moms {st.moms} %</span><span className="num">{fmt(t.moms)}</span></div>
        <div style={{ borderTop: '1px solid var(--ink)', marginTop: 6, paddingTop: 10, fontWeight: 500, fontSize: 17 }}><span>{rate ? 'Aftalt pris inkl. moms' : 'I alt inkl. moms'}</span><span className="num">{fmt(rate ? rate.total : t.brutto)}</span></div>
        {rate && D.rate === 1 && (
          <div style={{ borderTop: '1px solid var(--ink)', marginTop: 6, paddingTop: 10, fontWeight: 600, fontSize: 17 }}><span>1. rate, {RATE1_PCT} % – at betale</span><span className="num">{fmt(rate.beloeb)}</span></div>
        )}
        {rate && D.rate === 2 && (
          <>
            <div><span>Betalt 1. rate ({fakturaNr(project, 1)})</span><span className="num">− {fmt(r1)}</span></div>
            <div style={{ borderTop: '1px solid var(--ink)', marginTop: 6, paddingTop: 10, fontWeight: 600, fontSize: 17 }}><span>2. rate, restbeløb – at betale</span><span className="num">{fmt(rate.beloeb)}</span></div>
          </>
        )}
        {rate && <div className="muted small"><span>Heraf moms</span><span className="num">{fmt(momsAf(rate.beloeb))}</span></div>}
      </div>

      <p className="doc-note">
        {D.rate === 1
          ? `1. rate udgør ${RATE1_PCT} % af den aftalte pris og faktureres ved accept af tilbuddet. Betaling senest 8 dage fra fakturadato til ${st.bank}. Angiv fakturanr. ${nr}.`
          : D.rate === 2
            ? `2. rate er restbeløbet og skal være betalt, inden produktet leveres. Betal til ${st.bank}. Angiv fakturanr. ${nr}.`
            : doc === 'faktura'
          ? `Betaling senest 8 dage fra fakturadato til ${st.bank}. Angiv fakturanr. ${nr}.`
          : doc === 'tilbud'
            ? `Tilbuddet er gældende til ${valid}. Lågemål er angivet med ${st.fuge} mm fuge på hver kant.`
            : 'Overslaget er uforpligtende og vejledende.'}
      </p>
      </div>
      <div className="doc-foot">
        <span className="doc-eyebrow">{st.docOverskrift}</span>
        <p>{st.docTekst}</p>
      </div>
    </article>
  );
}
