// 02 Projekt: optælling af moduler, fronter, tilsætninger, gavle og sokler – med diktering.
import { useEffect, useRef, useState } from 'react';
import { KATS, reolFag, uid } from '../lib/defaults.js';
import { byId, fmt, hasFronts, num, priceLine } from '../lib/calc.js';
import { interpret } from '../lib/dictation.js';
import { SectionHead, CardHead, Stepper, TrashIcon, MicIcon } from '../components/ui.jsx';

const Rec = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;

export default function Udvikling({ project, ws, calc, updateProject }) {
  const setLines = (fn) => updateProject(project.id, (p) => ({ ...p, lines: fn(p.lines || []) }));
  const [kat, setKat] = useState('modul');
  const [itemId, setItemId] = useState('');
  const [matId, setMatId] = useState(ws.materials[0]?.id);
  const [modelId, setModelId] = useState(ws.front_models[0]?.id);
  const [antal, setAntal] = useState(1);
  const [h, setH] = useState('');
  const [b, setB] = useState('');

  const items = ws.prices.filter((p) => p.kat === kat);
  const item = byId(ws.prices)[itemId];

  const pickItem = (id) => {
    setItemId(id);
    const it = byId(ws.prices)[id];
    if (it?.kat === 'front') { setH(it.h || '720'); setB(it.b || '600'); }
    if (it?.kat === 'reol') setB('');
  };

  const isReol = item?.kat === 'reol';
  const reolAntal = isReol ? reolFag(b, item.fagB) : 0;

  const add = () => {
    if (!item || (isReol && !reolAntal)) return;
    const l = { id: uid('l'), itemId, matId, antal: isReol ? reolAntal : antal };
    if (item.kat === 'front') Object.assign(l, { modelId, h, b });
    if (hasFronts(item)) l.modelId = modelId;
    if (isReol) { l.b = b; setB(''); }
    setLines((ls) => [...ls, l]);
    setAntal(1);
  };

  const preview = item ? priceLine({ itemId, matId, antal: isReol ? reolAntal : antal, modelId, h, b }, ws) : null;

  return (
    <>
      <SectionHead del="2" title="Projekt" lead="Sig eller skriv hvad der skal bruges – fx “10 kabinetter i laminat og en højskabslåge 2 meter gange 60 cm i frame eg”. Du kan også bygge linjerne op manuelt." />

      <Dictation ws={ws} draft={{ matId, modelId }} onAccept={(sugg) => setLines((ls) => [...ls, ...sugg.map(({ key, raw, dimsSpoken, ...s }) => ({ id: uid('l'), ...s }))])} />

      <section className="card">
        <CardHead title="Tilføj manuelt" />
        <div className="card-pad">
          <div className="row" role="group" aria-label="Kategori">
            {KATS.map((k) => (
              <button key={k.id} className="chip" aria-pressed={kat === k.id} onClick={() => { setKat(k.id); setItemId(''); }}>{k.navn}</button>
            ))}
          </div>
          <div className="grid g3">
            {items.map((it) => (
              <button key={it.id} className="pick" aria-pressed={itemId === it.id} onClick={() => pickItem(it.id)}>
                <span>{it.navn}</span>
                <span className="sub">{it.kat === 'front' ? (it.h + ' × ' + it.b + ' mm') : (it.kat === 'modul' ? `${it.b}×${it.h}×${it.d} · ` : '') + fmt(num(it.pris)) + ' / ' + it.enhed}</span>
              </button>
            ))}
          </div>
          <span className="label">Materiale</span>
          <div className="row">
            {ws.materials.map((m) => (
              <button key={m.id} className="chip row" style={{ gap: 8 }} aria-pressed={matId === m.id} onClick={() => setMatId(m.id)}>
                <span className="swatch" style={{ background: m.swatch }} />{m.navn}
              </button>
            ))}
          </div>
          {(item?.kat === 'front' || hasFronts(item)) && (
            <>
              <span className="label">Frontmodel</span>
              <div className="row">
                {ws.front_models.map((m) => (
                  <button key={m.id} className="chip" aria-pressed={modelId === m.id} onClick={() => setModelId(m.id)}>{m.navn} <span className="muted num" style={{ fontSize: 12 }}>× {String(m.faktor).replace('.', ',')}</span></button>
                ))}
              </div>
            </>
          )}
          {item?.kat === 'front' && (
            <>
              <div className="grid g4">
                <div className="field"><label htmlFor="sh">Skabets højde</label><div className="unit"><input id="sh" className="input numeric" inputMode="decimal" value={h} onChange={(e) => setH(e.target.value)} /><span>mm</span></div></div>
                <div className="field"><label htmlFor="sb">Skabets bredde</label><div className="unit"><input id="sb" className="input numeric" inputMode="decimal" value={b} onChange={(e) => setB(e.target.value)} /><span>mm</span></div></div>
              </div>
              {preview && <p className="muted small" style={{ margin: 0 }}>Lågemål: <span className="num">{preview.fc.laage}</span> ({ws.settings.fuge} mm fuge på hver kant) · {preview.fc.area.toFixed(2).replace('.', ',')} m²</p>}
            </>
          )}
          <div className="row between">
            {isReol ? (
              <div className="row-end">
                <div className="field" style={{ width: 200 }}><label htmlFor="rl">Væglængde</label><div className="unit"><input id="rl" className="input numeric" inputMode="decimal" placeholder="fx 1000" value={b} onChange={(e) => setB(e.target.value)} /><span>mm</span></div></div>
                <span className="muted small" style={{ paddingBottom: 10 }}>= <span className="num strong">{reolAntal}</span> fag à {item.fagB || 500} mm</span>
              </div>
            ) : (
              <div className="row">
                <span className="label">Antal</span>
                <Stepper label="Antal" value={antal} onChange={setAntal} step={item && item.enhed !== 'stk' ? 0.5 : 1} />
              </div>
            )}
            <div className="row">
              {preview && <span className="num strong">{fmt(preview.total)}</span>}
              <button className="btn btn-primary" disabled={!item || (isReol && !reolAntal)} onClick={add}>Tilføj linje</button>
            </div>
          </div>
        </div>
      </section>

      <Lines project={project} ws={ws} calc={calc} setLines={setLines} />
    </>
  );
}

function Dictation({ ws, draft, onAccept }) {
  const [text, setText] = useState('');
  const [listening, setListening] = useState(false);
  const [res, setRes] = useState(null);
  const recRef = useRef(null);

  useEffect(() => () => recRef.current?.stop(), []);

  const toggle = () => {
    if (!Rec) return;
    if (listening) { recRef.current?.stop(); return; }
    const r = new Rec();
    r.lang = 'da-DK';
    r.interimResults = true;
    r.continuous = true;
    const base = text ? text.trim() + ' ' : '';
    r.onresult = (e) => {
      let s = '';
      for (let i = 0; i < e.results.length; i++) s += e.results[i][0].transcript;
      setText(base + s);
    };
    r.onend = () => setListening(false);
    r.onerror = () => setListening(false);
    recRef.current = r;
    r.start();
    setListening(true);
  };

  const run = () => setRes(interpret(text, ws, draft));
  const accept = () => { onAccept(res.sugg); setRes(null); setText(''); };

  return (
    <section className="card">
      <CardHead title="Diktér">{Rec ? 'Dansk tale (Chrome/Edge)' : 'Tale virker ikke i denne browser – skriv i stedet'}</CardHead>
      <div className="card-pad">
        <div className="row-end">
          <div className="field grow">
            <label htmlFor="dict">Hvad skal bruges?</label>
            <textarea id="dict" className="textarea" rows={3} value={text} onChange={(e) => setText(e.target.value)}
              placeholder="10 kabinetter i laminat, 4 meter sokkel og to synlige gavle i eg" />
          </div>
          {Rec && (
            <button className={'btn ' + (listening ? 'btn-primary' : '')} onClick={toggle} aria-pressed={listening}>
              <MicIcon /> {listening ? 'Stop' : 'Tal'}
            </button>
          )}
          <button className="btn btn-primary" disabled={!text.trim()} onClick={run}>Fortolk</button>
        </div>
        {res && (
          <div className="stack" style={{ gap: 10 }}>
            {res.sugg.length === 0 && <div className="warn">Jeg fandt ingen kendte elementer. Prøv fx “6 underskabe 60 cm i eg”.</div>}
            {res.sugg.map((s) => {
              const p = priceLine(s, ws);
              return (
                <div key={s.key} className="row between small" style={{ borderBottom: '1px solid var(--line-soft)', paddingBottom: 8 }}>
                  <span><span className="num strong">{String(s.antal).replace('.', ',')} ×</span> {p?.docNavn} · {p?.mat}{p?.isFront && <span className="muted"> · låge {p.fc.laage}</span>}</span>
                  <span className="num">{p ? fmt(p.total) : ''}</span>
                </div>
              );
            })}
            {res.unknown.length > 0 && <div className="warn">Forstod ikke: {res.unknown.map((u) => '“' + u.raw + '”').join(', ')}</div>}
            {res.sugg.length > 0 && (
              <div className="row"><button className="btn btn-primary" onClick={accept}>Tilføj {res.sugg.length} linjer</button><button className="btn btn-ghost" onClick={() => setRes(null)}>Annullér</button></div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

function Lines({ project, ws, calc, setLines }) {
  const upd = (id, patch) => setLines((ls) => ls.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  const del = (id) => setLines((ls) => ls.filter((l) => l.id !== id));
  return (
    <section className="card">
      <CardHead title="Projektets linjer">{(project.lines || []).length} linjer · {fmt(calc.totals.elementer)} ekskl. moms</CardHead>
      {calc.rows.length === 0 ? (
        <p className="muted small" style={{ padding: 24, margin: 0 }}>Ingen linjer endnu.</p>
      ) : (
        <div className="scroll">
          <table className="tbl stack-sm">
            <thead><tr><th>Pos.</th><th>Element</th><th>Materiale / front</th><th>Antal</th><th className="right">Stk.-pris</th><th className="right">I alt</th><th><span className="sr-only">Slet</span></th></tr></thead>
            <tbody>
              {calc.rows.map((l) => (
                <tr key={l.id}>
                  <td className="num strong" data-label="Pos." style={{ width: 56 }}>{l.pos}</td>
                  <td className="full">
                    <div>{l.docNavn}</div>
                    <div className="muted xs">{l.katNavn}{l.isFront && ' · skab ' + l.fc.skab + ' → låge ' + l.fc.laage}</div>
                  </td>
                  <td className="full">
                    <select className="select" aria-label="Materiale" value={l.matId} onChange={(e) => upd(l.id, { matId: e.target.value })}>
                      {ws.materials.map((m) => <option key={m.id} value={m.id}>{m.navn}</option>)}
                    </select>
                    {(l.hasFronts || l.isFront) && (
                      <select className="select" aria-label="Frontmodel" style={{ marginTop: 4 }} value={l.modelId || ''} onChange={(e) => upd(l.id, { modelId: e.target.value })}>
                        {!l.isFront && <option value="">Ingen frontmodel (× 1)</option>}
                        {ws.front_models.map((m) => <option key={m.id} value={m.id}>Front: {m.navn} (× {String(m.faktor).replace('.', ',')})</option>)}
                      </select>
                    )}
                  </td>
                  <td data-label="Antal">
                    {l.isReol ? (
                      <div className="row" style={{ gap: 6 }}>
                        <div className="unit" style={{ width: 120 }}><input className="input cell numeric" aria-label={'Væglængde for ' + l.navn} value={l.b || ''} onChange={(e) => upd(l.id, { b: e.target.value, antal: reolFag(e.target.value, l.it.fagB) })} /><span>mm</span></div>
                        <span className="num small muted">{l.antal} fag</span>
                      </div>
                    ) : <Stepper label="Antal" value={l.antal} step={l.enhed !== 'stk' ? 0.5 : 1} onChange={(v) => upd(l.id, { antal: v })} />}
                  </td>
                  <td className="right num" data-label="Stk.-pris">{fmt(l.unit)}</td>
                  <td className="right num strong" data-label="I alt">{fmt(l.total)}</td>
                  <td data-label="Slet linje"><button className="btn-icon" aria-label={'Slet ' + l.docNavn} onClick={() => del(l.id)}><TrashIcon /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
