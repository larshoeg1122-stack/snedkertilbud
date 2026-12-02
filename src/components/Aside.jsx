// Højre kolonne: projektstatus og løbende overslag.
import { STATUSES, ST } from '../lib/defaults.js';
import { fmt } from '../lib/calc.js';
import { raterOf, withStatus } from '../lib/forloeb.js';

export default function Aside({ project, ws, calc, updateProject, setTab }) {
  const t = calc.totals;
  return (
    <aside className="aside">
      <div className="card card-pad">
        <span className="eyebrow">Projektstatus</span>
        <div className="row" style={{ gap: 6 }}>
          {STATUSES.map((s, i) => (
            <button
              key={s} className="chip" aria-pressed={project.status === i}
              disabled={i === ST.LEVERET && !raterOf(project)[2]?.betalt}
              title={i === ST.LEVERET && !raterOf(project)[2]?.betalt ? '2. rate skal være betalt før levering' : undefined}
              style={{ minHeight: 36, padding: '0 12px', fontSize: 13 }}
              onClick={() => updateProject(project.id, (p) => withStatus(p, i, ws))}
            >{s}</button>
          ))}
        </div>
      </div>
      <div className="card-dark">
        <span className="eyebrow muted">Overslag inkl. moms</span>
        <span className="num" style={{ fontFamily: 'var(--display)', fontSize: 40, letterSpacing: '-0.04em' }}>{fmt(t.brutto)}</span>
        <span className="muted small">Interval {calc.range}</span>
      </div>
      <div className="card card-pad" style={{ gap: 8 }}>
        {calc.kats.map((k) => (
          <div key={k.id} className="row between small">
            <span>{k.navn} <span className="muted num">· {String(Math.round(k.antal * 10) / 10).replace('.', ',')}</span></span>
            <span className="num">{fmt(k.sum)}</span>
          </div>
        ))}
        <div className="row between small"><span className="muted">Avance</span><span className="num">{fmt(t.avance)}</span></div>
        <div className="row between small"><span className="muted">Montage + levering</span><span className="num">{fmt(t.montage + t.levering)}</span></div>
        <button className="btn btn-sm" style={{ marginTop: 8 }} onClick={() => setTab('tilbud')}>Se tilbud →</button>
      </div>
    </aside>
  );
}
