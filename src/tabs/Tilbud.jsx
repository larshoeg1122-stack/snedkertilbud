// 04 Tilbud: hurtigt overslag, tilbud og faktura – kan printes / gemmes som PDF.
import { useState } from 'react';
import { fmt } from '../lib/calc.js';
import { SectionHead } from '../components/ui.jsx';

const DOCS = [
  { id: 'overslag', navn: 'Overslag' },
  { id: 'tilbud', navn: 'Tilbud' },
  { id: 'faktura', navn: 'Faktura' }
];

export default function Tilbud({ project, ws, calc }) {
  const [doc, setDoc] = useState('tilbud');
  const c = project.customer || {};
  const st = ws.settings;
  const t = calc.totals;
  const today = new Date();
  const nr = (doc === 'faktura' ? 'F' : 'T') + '-' + today.getFullYear() + '-' + project.id.slice(0, 4).toUpperCase();
  const valid = new Date(today.getTime() + 30 * 864e5).toLocaleDateString('da-DK');

  return (
    <>
      <div className="no-print stack-lg">
        <SectionHead del="4" title="Tilbud & faktura" lead="Vælg dokumenttype. Brug Print for at gemme som PDF eller sende til kunden." />
        <div className="row between">
          <div className="row" role="group" aria-label="Dokumenttype">
            {DOCS.map((d) => <button key={d.id} className="chip" aria-pressed={doc === d.id} onClick={() => setDoc(d.id)}>{d.navn}</button>)}
          </div>
          <button className="btn btn-primary" onClick={() => window.print()}>Print / gem PDF</button>
        </div>
      </div>

      <article className="paper">
        <div className="row between" style={{ alignItems: 'flex-start' }}>
          <div className="stack" style={{ gap: 4 }}>
            <span className="brand-name" style={{ fontSize: 22 }}>{st.firma}</span>
            <span className="muted small">{st.firmaInfo}</span>
            <span className="muted small">{st.firmaKontakt}</span>
          </div>
          <div className="stack right" style={{ gap: 4 }}>
            <span className="eyebrow">{DOCS.find((d) => d.id === doc).navn}</span>
            <span className="num small">Nr. {nr}</span>
            <span className="num small">Dato {today.toLocaleDateString('da-DK')}</span>
          </div>
        </div>

        <div className="stack" style={{ gap: 4 }}>
          <span className="eyebrow">Til</span>
          <span className="strong">{c.navn || '—'}</span>
          {c.adresse && <span className="small">{c.adresse}</span>}
          {(c.email || c.tlf) && <span className="small muted">{[c.email, c.tlf].filter(Boolean).join(' · ')}</span>}
        </div>

        <h2 className="display" style={{ fontSize: 36 }}>{c.projekt || 'Projekt'}</h2>

        {doc === 'overslag' ? (
          <>
            <p className="lead" style={{ color: 'var(--ink-2)' }}>
              Ud fra den foreløbige beskrivelse forventer vi en samlet pris i intervallet <strong className="num">{calc.range}</strong> inkl. moms. Endelig pris gives efter opmåling.
            </p>
            <div className="doc-lines">
              {calc.kats.filter((k) => k.antal > 0).map((k) => (
                <div key={k.id}><span>{k.navn}</span><span className="num right">{String(k.antal).replace('.', ',')}</span><span /><span className="num right">{fmt(k.sum)}</span></div>
              ))}
            </div>
          </>
        ) : (
          <div className="doc-lines with-pos">
            <div className="muted xs" style={{ textTransform: 'uppercase', letterSpacing: '0.04em' }}><span>Pos.</span><span>Beskrivelse</span><span className="right">Antal</span><span className="right">Stk.-pris</span><span className="right">Beløb</span></div>
            {calc.rows.map((l) => (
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
            ))}
            <div><span /><span>Montage, {st.montageTimer} timer à {fmt(Number(st.timepris))}</span><span /><span /><span className="num right">{fmt(t.montage)}</span></div>
            <div><span /><span>Levering</span><span /><span /><span className="num right">{fmt(t.levering)}</span></div>
          </div>
        )}

        <div className="totals">
          <div><span>Subtotal ekskl. moms</span><span className="num">{fmt(t.netto)}</span></div>
          <div><span>Moms {st.moms} %</span><span className="num">{fmt(t.moms)}</span></div>
          <div style={{ borderTop: '1px solid var(--ink)', marginTop: 6, paddingTop: 10, fontWeight: 500, fontSize: 17 }}><span>I alt inkl. moms</span><span className="num">{fmt(t.brutto)}</span></div>
        </div>

        <p className="muted small" style={{ margin: 0 }}>
          {doc === 'faktura'
            ? `Betaling senest 8 dage fra fakturadato til ${st.bank}. Angiv fakturanr. ${nr}.`
            : doc === 'tilbud'
              ? `Tilbuddet er gældende til ${valid}. Lågemål er angivet med ${st.fuge} mm fuge på hver kant.`
              : 'Overslaget er uforpligtende og vejledende.'}
        </p>
      </article>
    </>
  );
}
