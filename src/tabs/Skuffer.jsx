// 06 Skuffebestilling: indvendige mål til skuffeleverandøren, kabinet for kabinet.
import { useMemo, useState } from 'react';
import { DRAWER_MATERIALS } from '../lib/defaults.js';
import { drawers, mm } from '../lib/calc.js';
import { SectionHead, CardHead, TextField, SelectField } from '../components/ui.jsx';

const cm = (v) => mm(v / 10);
const posTxt = (list) => 'Pos. ' + list.join(', ');

export default function Skuffer({ project, ws, updateProject, updateSettings }) {
  const st = ws.settings;
  const res = useMemo(() => drawers(project.lines, ws), [project.lines, ws]);
  const s = (k) => (v) => updateSettings({ [k]: v });
  const updLine = (id, patch) => updateProject(project.id, (p) => ({ ...p, lines: p.lines.map((l) => (l.id === id ? { ...l, ...patch } : l)) }));
  const [copied, setCopied] = useState(false);

  const orderText = [
    `Skuffebestilling – ${project.customer?.projekt || ''} (${project.customer?.navn || ''})`,
    `Indvendige mål (bredde × højde × dybde), cm`,
    '',
    ...res.groups.map((g) => `• ${posTxt(g.pos)}: ${g.antal} × kabinet ${mm(g.B)} × ${mm(g.H)} × ${mm(g.D)} mm, ${g.mat}: ` +
      g.byH.map((d) => `${d.count * g.antal} stk. ${cm(g.w)} × ${cm(d.h)} × ${cm(g.len)}`).join(', ')),
    '',
    'Samlet:',
    ...res.sizes.map((z) => `• ${z.antal} stk. ${cm(z.w)} × ${cm(z.h)} × ${cm(z.len)} cm, ${z.mat}`),
    `I alt ${res.total} skuffer`
  ].join('\n');

  const copy = async () => {
    try { await navigator.clipboard.writeText(orderText); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* ignore */ }
  };

  return (
    <>
      <SectionHead del="6" title="Skuffebestilling" lead="Bestilling til skuffeleverandøren – ikke en prisliste. Bredde = modul − 2 × side − luft. Dybden er den største standardlængde under modulets dybde. Højden vælges ud fra frontens højde, eller angives manuelt." />

      <section className="card">
        <CardHead title="Regler" />
        <div className="card-pad">
          <div className="grid g4">
            <TextField label="Sidetykkelse" numeric unit="mm" value={st.sideTyk} onChange={s('sideTyk')} />
            <TextField label="Luft i alt" numeric unit="mm" value={st.skuffeLuft} onChange={s('skuffeLuft')} />
            <TextField label="Front − skuffehøjde" numeric unit="mm" value={st.skFradrag} onChange={s('skFradrag')} />
            <SelectField label="Standardmateriale" value={st.skMat} onChange={s('skMat')} options={DRAWER_MATERIALS} />
          </div>
          <div className="grid g2">
            <TextField label="Standardlængder (cm)" value={st.skuffeLgd} onChange={s('skuffeLgd')} />
            <TextField label="Standardhøjder (cm)" value={st.skHoejder} onChange={s('skHoejder')} />
          </div>
          <pre className="code" style={{ margin: 0 }}>{res.example}</pre>
        </div>
      </section>

      <section className="card">
        <CardHead title="Moduler med skuffer">{res.total} skuffer i alt</CardHead>
        {res.rows.length === 0 ? <p className="muted small" style={{ padding: 24, margin: 0 }}>Ingen moduler i projektet endnu.</p> : (
          <div className="scroll">
            <table className="tbl">
              <thead><tr><th>Pos.</th><th>Modul</th><th className="right">Antal</th><th className="right">Skuffer</th><th>Højder (cm, manuelt)</th><th>Materiale</th><th>Indvendige mål</th></tr></thead>
              <tbody>
                {res.rows.map((r) => (
                  <tr key={r.id}>
                    <td className="num strong" style={{ width: 56 }}>{r.pos}</td>
                    <td><div>{r.navn}</div><div className="muted xs num">{mm(r.B)} × {mm(r.H)} × {mm(r.D)} mm</div></td>
                    <td className="right num">{r.antal}</td>
                    <td style={{ width: 80 }}><input className="input cell numeric" aria-label={'Skuffer i ' + r.navn} value={r.skuffer} onChange={(e) => updLine(r.id, { skuffer: e.target.value })} /></td>
                    <td style={{ width: 150 }}><input className="input cell" aria-label={'Manuelle højder for ' + r.navn} placeholder={r.n ? 'auto ' + cm(r.auto) : '—'} value={r.skH} onChange={(e) => updLine(r.id, { skH: e.target.value })} /></td>
                    <td style={{ width: 140 }}>
                      <select className="select" aria-label={'Materiale for ' + r.navn} value={r.skMat} onChange={(e) => updLine(r.id, { skMat: e.target.value })}>
                        <option value="">Standard ({st.skMat})</option>
                        {DRAWER_MATERIALS.map((m) => <option key={m} value={m}>{m}</option>)}
                      </select>
                    </td>
                    <td className="small">
                      {r.n === 0 ? <span className="muted">Ingen skuffer</span> : !r.ok ? <span style={{ color: 'var(--red)' }}>Ingen standardmål passer</span> : (
                        <span className="num">{r.hs.map((h) => `${cm(r.w)} × ${cm(h)} × ${cm(r.len)}`).join(' · ')}{r.nonStd && <span style={{ color: 'var(--red)' }}> · ikke-standardhøjde</span>}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card">
        <CardHead title="Bestilling" />
        <div className="card-pad">
          {res.groups.length === 0 ? <p className="muted small" style={{ margin: 0 }}>Ingen skuffer at bestille.</p> : (
            <>
              <ul className="stack" style={{ margin: 0, paddingLeft: 18, gap: 10 }}>
                {res.groups.map((g, i) => (
                  <li key={i}>
                    <span className="pos-tag" style={{ fontSize: 12, padding: '1px 7px', marginRight: 8 }}>{posTxt(g.pos)}</span>
                    <span className="strong num">{g.antal} × kabinet {mm(g.B)} × {mm(g.H)} × {mm(g.D)} mm</span> <span className="muted">· {g.names.join(', ')} · {g.mat}</span>
                    <ul style={{ paddingLeft: 18, marginTop: 4 }}>
                      {g.byH.map((d) => <li key={d.h} className="num small">{d.count * g.antal} stk. {cm(g.w)} × {cm(d.h)} × {cm(g.len)} cm</li>)}
                    </ul>
                  </li>
                ))}
              </ul>
              <div className="tile">
                <span className="eyebrow">Samlet pr. størrelse</span>
                {res.sizes.map((z, i) => <span key={i} className="num small">{z.antal} stk. {cm(z.w)} × {cm(z.h)} × {cm(z.len)} cm · {z.mat}</span>)}
              </div>
              <div className="row"><button className="btn btn-primary" onClick={copy}>{copied ? 'Kopieret ✓' : 'Kopiér bestilling som tekst'}</button></div>
            </>
          )}
        </div>
      </section>
    </>
  );
}
