// 05 Skæreliste: sider (H × D) og top/bund (B × D) på 19 mm plade + bagklædning på 6 mm plade,
// pr. modul, optimeret på standardplader.
import { useMemo } from 'react';
import { cutting, mm } from '../lib/calc.js';
import { SectionHead, CardHead, TextField } from '../components/ui.jsx';
// Sektioner med data-sec udskrives; alt andet skjules ved print (se styles.css).

// Kontrol: hver position skal have `perModul` dele pr. modul på pladerne.
function checkPlates(plates, cabinets, perModul) {
  const placed = {};
  plates.forEach((p) => p.parts.forEach((x) => { placed[x.pos] = (placed[x.pos] || 0) + 1; }));
  const list = cabinets.map((c) => ({ pos: c.pos, expected: perModul * Math.round(c.antal), placed: placed[c.pos] || 0 }));
  return { list, missing: list.filter((c) => c.placed < c.expected) };
}

// Udskriv kun én del af siden (moduler, skæreliste, plader eller alt) – "Gem som PDF" i printdialogen.
function printSection(key) {
  document.body.dataset.print = key;
  const done = () => { delete document.body.dataset.print; window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  window.print();
}

const PdfButton = ({ sec, label = 'PDF' }) => (
  <button type="button" className="btn btn-sm btn-ghost no-print" onClick={() => printSection(sec)}>↓ {label}</button>
);

function PlateLayout({ title, plates, PW, PH, check }) {
  if (!plates.length) return null;
  return (
    <section className="stack plate-section" style={{ gap: 14 }} data-sec="plader alt">
      <div className="row between"><h2 className="h2">{title}</h2><div className="row" style={{ gap: 10 }}><span className="muted small">{mm(PW)} × {mm(PH)} mm · {plates.length} plader</span><PdfButton sec="plader" /></div></div>
      {check.missing.length === 0
        ? <div className="ok">✓ Alle positioner er lagt ud: {check.list.map((c) => `pos. ${c.pos} (${c.placed} dele)`).join(' · ')}</div>
        : <div className="warn">Mangler på pladerne: {check.missing.map((c) => `pos. ${c.pos} – ${c.placed} af ${c.expected} dele`).join(' · ')}</div>}
      <div className="plates">
        {plates.map((p) => (
          <figure key={p.nr} style={{ margin: 0 }} className="stack">
            <div className="plate" style={{ aspectRatio: PW + ' / ' + PH }}>
              {p.parts.map((x, i) => (
                <div key={i} className={'part ' + x.kind} title={`Pos. ${x.pos} · ${x.label} · ${x.cab} · ${mm(x.w)} × ${mm(x.h)}`}
                  style={{ left: (x.x / PW) * 100 + '%', top: (x.y / PH) * 100 + '%', width: (x.pw / PW) * 100 + '%', height: (x.ph / PH) * 100 + '%' }}>
                  <span><span className="pos-tag">{x.pos}</span> {x.label}</span><span className="num">{mm(x.w)}×{mm(x.h)}</span>
                </div>
              ))}
            </div>
            <figcaption className="row between small"><span>Plade {p.nr} · {p.mat}</span><span className="muted num">{p.util} % udnyttet</span></figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

export default function Skaereliste({ project, ws, updateProject, updateSettings }) {
  const st = ws.settings;
  const res = useMemo(() => cutting(project.lines, ws), [project.lines, ws]);
  const s = (k) => (v) => updateSettings({ [k]: v });
  const check19 = useMemo(() => checkPlates(res.plates, res.cabinets, 4), [res]);
  const check6 = useMemo(() => checkPlates(res.bagPlates, res.cabinets, 1), [res]);
  const updLine = (id, patch) => updateProject(project.id, (p) => ({ ...p, lines: p.lines.map((l) => (l.id === id ? { ...l, ...patch } : l)) }));

  return (
    <>
      <SectionHead del="5" title="Skæreliste" lead={`Hvert modul giver 2 sider (højde × dybde) og top + bund (bredde × dybde) på ${st.pladeTyk} mm plade, og en bagklædning på ${st.bagTyk} mm plade. Delene lægges ud på standardplader med mindst muligt spild.`} />

      <section className="card">
        <CardHead title="Plade og snit" />
        <div className="card-pad">
          <div className="grid g2" style={{ gap: 32 }}>
            <div className="stack" style={{ gap: 12 }}>
              <span className="eyebrow" style={{ color: 'var(--ink)' }}>Korpusplade · sider, top og bund</span>
              <div className="grid g3">
                <TextField label="Længde" numeric unit="mm" value={st.pladeL} onChange={s('pladeL')} />
                <TextField label="Bredde" numeric unit="mm" value={st.pladeB} onChange={s('pladeB')} />
                <TextField label="Tykkelse" numeric unit="mm" value={st.pladeTyk} onChange={s('pladeTyk')} />
              </div>
              <TextField label="Fradrag top/bund i bredden" numeric unit="mm" value={st.fradrag} onChange={s('fradrag')} />
            </div>
            <div className="stack" style={{ gap: 12 }}>
              <span className="eyebrow" style={{ color: 'var(--ink)' }}>Bagplade · bagklædning</span>
              <div className="grid g3">
                <TextField label="Længde" numeric unit="mm" value={st.bagL} onChange={s('bagL')} />
                <TextField label="Bredde" numeric unit="mm" value={st.bagB} onChange={s('bagB')} />
                <TextField label="Tykkelse" numeric unit="mm" value={st.bagTyk} onChange={s('bagTyk')} />
              </div>
              <div className="grid g2">
                <TextField label="Fradrag i bredden (i alt)" numeric unit="mm" value={st.bagFrB} onChange={s('bagFrB')} />
                <TextField label="Fradrag i højden (i alt)" numeric unit="mm" value={st.bagFrH} onChange={s('bagFrH')} />
              </div>
            </div>
          </div>
          <div className="grid g3" style={{ marginTop: 8 }}>
            <TextField label="Standarddybde" numeric unit="mm" value={st.dybde} onChange={s('dybde')} />
            <TextField label="Savsnit" numeric unit="mm" value={st.savsnit} onChange={s('savsnit')} />
          </div>
          <label className="row small" style={{ gap: 8 }}>
            <input type="checkbox" checked={st.cutRot !== false} onChange={(e) => updateSettings({ cutRot: e.target.checked })} />
            Delene må drejes (ingen årretning)
          </label>
        </div>
      </section>

      <div className="grid g3">
        <div className="tile dark"><span className="muted small">Plader {st.pladeTyk} mm</span><span className="big">{res.summary.plates}</span><span className="muted xs">{res.summary.matLine} · {res.summary.parts} dele</span></div>
        <div className="tile"><span className="muted small">Udnyttelse {st.pladeTyk} mm</span><span className="big">{res.summary.util} %</span></div>
        <div className="tile"><span className="muted small">Spild {st.pladeTyk} mm</span><span className="big">{res.summary.waste}</span><span className="muted xs">m²</span></div>
        <div className="tile dark"><span className="muted small">Plader {st.bagTyk} mm</span><span className="big">{res.bagSummary.plates}</span><span className="muted xs">{res.bagSummary.parts} bagklædninger</span></div>
        <div className="tile"><span className="muted small">Udnyttelse {st.bagTyk} mm</span><span className="big">{res.bagSummary.util} %</span></div>
        <div className="tile"><span className="muted small">Spild {st.bagTyk} mm</span><span className="big">{res.bagSummary.waste}</span><span className="muted xs">m²</span></div>
      </div>

      {res.tooBig.length > 0 && <div className="warn">{res.tooBig.join(' · ')}</div>}

      <div className="row between no-print">
        <span className="muted small">Hent som PDF: vælg “Gem som PDF” som printer i dialogen.</span>
        <div className="row" style={{ gap: 8 }}>
          <PdfButton sec="moduler" label="Moduler" />
          <PdfButton sec="liste" label="Skæreliste" />
          <PdfButton sec="plader" label="Pladeudlægning" />
          <button type="button" className="btn btn-sm btn-primary" onClick={() => printSection('alt')}>↓ Alt som én PDF</button>
        </div>
      </div>

      <div className="print-head">
        <div className="row between" style={{ alignItems: 'flex-end' }}>
          <div className="stack" style={{ gap: 2 }}>
            <span className="eyebrow">{st.firma}</span>
            <span className="h2">Skæreliste · {project.customer?.projekt || 'Projekt'}</span>
            <span className="small">{project.customer?.navn}{project.customer?.adresse ? ' · ' + project.customer.adresse : ''}</span>
          </div>
          <span className="small num">{new Date().toLocaleDateString('da-DK')}</span>
        </div>
        <p className="xs muted" style={{ margin: '6px 0 0' }}>
          {st.pladeTyk} mm: {mm(res.PW)} × {mm(res.PH)} mm, {res.summary.plates} plader · {st.bagTyk} mm: {mm(res.BW)} × {mm(res.BH)} mm, {res.bagSummary.plates} plader · savsnit {st.savsnit} mm
        </p>
      </div>

      <section className="card" data-sec="moduler alt">
        <div className="card-head">
          <h2 className="h2">Moduler</h2>
          <div className="row" style={{ gap: 10 }}><span className="muted small no-print">Ret mål pr. linje – standard kommer fra prislisten</span><PdfButton sec="moduler" /></div>
        </div>
        {res.cabRows.length === 0 ? <p className="muted small" style={{ padding: 24, margin: 0 }}>Ingen moduler i projektet endnu.</p> : (
          <div className="scroll">
            <table className="tbl">
              <thead><tr><th>Pos.</th><th>Modul</th><th>Materiale</th><th className="right">Antal</th><th className="right">H mm</th><th className="right">B mm</th><th className="right">D mm</th><th className="right">Bagplade H × B</th><th className="right">Moduler pr. plade</th></tr></thead>
              <tbody>
                {res.cabRows.map((c) => (
                  <tr key={c.id}>
                    <td className="num strong" style={{ width: 56 }}>{c.pos}</td>
                    <td>{c.navn}</td>
                    <td>{c.mat}</td>
                    <td className="right num">{c.antal}</td>
                    {['h', 'b', 'd'].map((k) => (
                      <td key={k} style={{ width: 96 }}>
                        <input className="input cell numeric" aria-label={k.toUpperCase() + ' for ' + c.navn} value={c[k]} onChange={(e) => updLine(c.id, { [k]: e.target.value })} />
                      </td>
                    ))}
                    <td className="right num">{mm(c.bag.w)} × {mm(c.bag.h)}</td>
                    <td className="right num">{c.perPlate}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card" data-sec="liste alt">
        <div className="card-head">
          <h2 className="h2">Skæreliste</h2>
          <div className="row" style={{ gap: 10 }}><span className="muted small">Pr. position</span><PdfButton sec="liste" /></div>
        </div>
        <div className="scroll">
          <table className="tbl">
            <thead><tr><th>Pos.</th><th>Del</th><th>Modul</th><th>Materiale</th><th className="right">Længde</th><th className="right">Bredde</th><th className="right">Antal</th></tr></thead>
            <tbody>
              {res.cutRows.map((r, i) => (
                <tr key={i}><td className="num strong" style={{ width: 56 }}>{r.pos}</td><td>{r.del}</td><td>{r.cab}</td><td>{r.mat}</td><td className="right num">{mm(r.L)}</td><td className="right num">{mm(r.W)}</td><td className="right num strong">{r.antal}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <PlateLayout title={`Pladeudlægning · ${st.pladeTyk} mm`} plates={res.plates} PW={res.PW} PH={res.PH} check={check19} />
      <PlateLayout title={`Pladeudlægning · ${st.bagTyk} mm bagplader`} plates={res.bagPlates} PW={res.BW} PH={res.BH} check={check6} />
    </>
  );
}
