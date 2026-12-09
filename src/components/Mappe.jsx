// Tilbudsmappen: 8 sider i A4, hvor side 7 er selve tilbuddet.
// Billeder og tekster gemmes pr. projekt i customer.mappe; logo og forsidetekster pr. firma i indstillingerne.
import { Fragment, useEffect, useRef, useState } from 'react';
import { drawers, fmtF, mm, num, rumLabel } from '../lib/calc.js';
import { uploadBillede, sletBillede, useBillede } from '../lib/billeder.js';

export const SIDER = [
  { id: 'front', navn: 'Front page' },
  { id: 'info', navn: 'Info fra kunde' },
  { id: 'look', navn: 'Look' },
  { id: 'ops', navn: 'Opsætning af projekt' },
  { id: 'detaljer', navn: 'Detaljer' },
  { id: 'tilbud', navn: 'Tilbud og faktura' },
  { id: 'salg', navn: 'Materiale' },
  { id: 'tegning', navn: 'Arbejdstegning' },
  { id: 'bag', navn: 'Bagside' }
];

const TEKST = {
  infoTitel: 'Jeres ønsker, *vores udgangspunkt.*',
  infoUnder: 'Inspiration',
  lookTitel: 'Rum · der · taler',
  lookBund: 'Lys · form · ro',
  tegningTitel: 'Arbejdstegning',
  detaljerTekst: 'Hvor struktur møder stille detalje',
  salgTitel: 'Materiale',
  bagTekst: 'Tak for tilliden',
  salgTekst: 'Det gode resultat ligger i den omhyggelige bearbejdning, ærlige materialer og rum, der er lette at leve i.'
};

// "*kursiv*" i en tekst vises i kursiv.
const Rich = ({ t }) => String(t || '').split('*').map((s, i) => (i % 2 ? <em key={i}>{s}</em> : <span key={i}>{s}</span>));
const Spaced = ({ t, className }) => <span className={className}>{String(t || '').toUpperCase()}</span>;

export function Billede({ path, className = '', style, alt = '' }) {
  const url = useBillede(path);
  return url ? <img className={className} style={style} src={url} alt={alt} /> : null;
}

// Et billedfelt: viser billedet, eller en tom ramme med "Indsæt billede" (vises ikke på print).
export function Felt({ path, onSet, mappe, className = '', label = 'Indsæt billede', fit = 'cover', tone = 'light', png = false, readOnly = false }) {
  const url = useBillede(path);
  const ref = useRef(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const pick = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    setBusy(true); setErr('');
    try {
      const p = await uploadBillede(f, mappe, png ? { keepPng: true, max: 1800 } : undefined);
      if (path) sletBillede(path).catch(() => {});
      onSet(p);
    } catch (x) { setErr(x.message || String(x)); } finally { setBusy(false); }
  };
  return (
    <div className={`mp-felt ${url ? 'has' : 'empty'} tone-${tone} ${className}`}>
      {url && <img src={url} alt="" style={{ objectFit: fit }} />}
      {!readOnly && <div className="mp-felt-ctl no-print">
        <input ref={ref} type="file" accept="image/*" hidden onChange={pick} />
        <button type="button" className="mp-btn" onClick={() => ref.current?.click()} disabled={busy}>{busy ? 'Uploader …' : url ? 'Skift billede' : '+ ' + label}</button>
        {url && <button type="button" className="mp-btn" onClick={() => { sletBillede(path).catch(() => {}); onSet(null); }}>Fjern</button>}
        {err && <span className="mp-err">{err}</span>}
      </div>}
    </div>
  );
}

// Knap til at indsætte firmaets logo/navn som billede (PNG med gennemsigtig baggrund bevares).
function LogoKnap({ path, onSet }) {
  const ref = useRef(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const pick = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    setBusy(true); setErr('');
    try {
      const p = await uploadBillede(f, 'firma', { keepPng: true, max: 1600 });
      if (path) sletBillede(path).catch(() => {});
      onSet(p);
    } catch (x) { setErr(x.message || String(x)); } finally { setBusy(false); }
  };
  return (
    <div className="mp-edit-f wide">
      <span>Logo / firmanavn som billede (PNG med gennemsigtig baggrund) – ligger over forsidebilledet og erstatter teksten</span>
      <div className="row">
        <input ref={ref} type="file" accept="image/png,image/webp,image/jpeg" hidden onChange={pick} />
        <button type="button" className="btn" onClick={() => ref.current?.click()} disabled={busy}>{busy ? 'Uploader …' : path ? 'Skift logobillede' : '+ Indsæt logobillede'}</button>
        {path && <button type="button" className="btn" onClick={() => { sletBillede(path).catch(() => {}); onSet(null); }}>Fjern – brug tekst</button>}
        {err && <span className="mp-err">{err}</span>}
      </div>
    </div>
  );
}

// thumbs: vis siderne som små kasser (Oversigt); onOpen(sideId) åbner tilbuddet ved den side.
export default function Mappe({ project, ws, calc, updateProject, updateSettings, tilbud, thumbs = false, grid = false, onOpen, start }) {
  const st = ws.settings;
  const c = project.customer || {};
  const m = c.mappe || {};
  const B = m.billeder || {};
  const T = { ...TEKST, ...(m.tekst || {}) };
  const skjul = m.skjul || {};
  const mappe = 'projekter/' + project.id;

  const setM = (fn) => updateProject(project.id, (p) => {
    const cm = p.customer?.mappe || {};
    return { ...p, customer: { ...p.customer, mappe: fn(cm) } };
  });
  const setB = (k) => (v) => setM((cm) => ({ ...cm, billeder: { ...(cm.billeder || {}), [k]: v } }));
  const setT = (k) => (e) => setM((cm) => ({ ...cm, tekst: { ...(cm.tekst || {}), [k]: e.target.value } }));
  const toggle = (id) => setM((cm) => ({ ...cm, skjul: { ...(cm.skjul || {}), [id]: !cm.skjul?.[id] } }));
  const felt = (k, props = {}) => <Felt path={B[k]} onSet={setB(k)} mappe={mappe} readOnly={thumbs} {...props} />;
  const edit = (k, label) => (
    <label className="mp-edit-f"><span>{label}</span><input value={T[k]} onChange={setT(k)} /></label>
  );

  const navn = st.forsideNavn || st.firma;
  const sEdit = (k, label, ph) => (
    <label className="mp-edit-f"><span>{label}</span><input value={st[k] ?? ''} placeholder={ph} onChange={(e) => updateSettings({ [k]: e.target.value })} /></label>
  );
  const under = st.forsideUndertitel ?? '';
  // Kontaktboksen på forsiden: egen tekst, ellers bygget af firmaoplysningerne.
  const kontakt = st.forsideKontakt ?? [st.firma, ...String(st.firmaInfo || '').split(' · '), '', ...String(st.firmaKontakt || '').split(' · ')].join('\n');
  const logo = <Billede path={st.logo} className="mp-logo" alt={navn} />;
  // Åbnet fra Oversigt ved en bestemt side: rul hen til den.
  const startRef = useRef(null);
  // Overblik: alle sider som små kasser. Klik åbner én side ad gangen (print tager stadig alle).
  const [aaben, setAaben] = useState(thumbs ? null : start || null);
  const go = (id) => { setAaben(id); requestAnimationFrame(() => startRef.current?.scrollIntoView({ block: 'start' })); };
  useEffect(() => { if (aaben) startRef.current?.querySelector('.mp-nav [aria-pressed="true"]')?.scrollIntoView({ inline: 'center', block: 'nearest' }); }, [aaben]);
  const orden = []; // sidernes rækkefølge (pid) – til Forrige/Næste
  const delAf = {}; // pid -> side-id i SIDER

  // del: en side kan fylde flere ark (fx Opsætning: ét ark pr. rum) – { id, navn } for det enkelte ark.
  const side = (id, cls, body, tools, del) => {
    const nr = SIDER.findIndex((s) => s.id === id) + 1;
    const S = SIDER[nr - 1];
    const pid = del?.id || id;
    const titel = del?.titel || (del?.navn ? S.navn + ' · ' + del.navn : S.navn);
    orden.push(pid); delAf[pid] = { id, titel, kort: del?.kort || del?.navn || S.navn };
    if (thumbs) return (
      <button key={pid} type="button" className={`mp-thumb ${skjul[pid] ? 'is-skjult' : ''}`} onClick={() => onOpen?.(pid)} title={'Åbn ' + titel}>
        <span className="mp-thumb-box" aria-hidden="true"><span className="mp-thumb-sc"><span className={`mp-page ${cls}`}>{body}</span></span></span>
        <span className="mp-thumb-lbl"><span className="num muted">{orden.length}</span> {del?.kort || del?.navn || S.navn}</span>
      </button>
    );
    return (
      <section key={pid} id={'mp-' + pid} className={`mp-wrap ${skjul[pid] ? 'is-skjult' : ''} ${aaben === pid ? '' : 'is-lukket'}`}>
        <div className="mp-bar no-print">
          <label className="mp-med"><input type="checkbox" checked={!skjul[pid]} onChange={() => toggle(pid)} /> Med i tilbuddet</label>
        </div>
        <div className={`mp-page ${cls}`}>{body}</div>
        {tools && <div className="mp-edit no-print">{tools}</div>}
      </section>
    );
  };

  const rows = calc.rows || [];
  // Skuffebestilling pr. rum: en ekstra side efter rummet, kun når rummet har skuffer.
  const rumIds = new Set((c.rum || []).map((r) => r.id));
  const skufferFor = (g) => drawers(project.lines, ws, g ? (l) => (g.id ? l.rumId === g.id : !rumIds.has(l.rumId)) : null);
  const cmT = (v) => mm(v / 10);
  // Billeder og tekster på skuffesiden – nøglen starter med ops-<rum>-, så de ryddes op, når rummet slettes.
  const skK = (g, n) => (g?.id ? `ops-${g.id}-sk-${n}` : 'ops-sk-' + n);
  const skuffeSide = (g, sk) => side('ops', 'mp-ops mp-skuffer', (
    <>
      <div className="mp-row-top"><span className="mp-micro">Skuffebestilling</span><span className="mp-micro">{g ? rumLabel(g) : c.projekt}</span></div>
      <h3 className="mp-serif mp-h">Skuffebestilling</h3>
      <div className="mp-ops-tbl">
        <div className="mp-ops-head"><span className="mp-h3">{g ? rumLabel(g) : 'Alle skuffer'}</span><span className="mp-micro">{sk.total} skuffer · indvendige mål i cm (b × h × d)</span></div>
        <table>
          <thead><tr><th>Pos.</th><th>Kabinet</th><th>Skuffer</th><th>Indvendige mål (cm)</th><th>Materiale</th></tr></thead>
          <tbody>
            {sk.groups.map((d, n) => (
              <tr key={n}>
                <td className="num">{d.pos.join(', ')}</td>
                <td>{d.names.join(', ')}<div className="mp-sub num">{mm(d.B)} × {mm(d.H)} × {mm(d.D)} mm</div></td>
                <td className="num">{d.antal} {d.antal === 1 ? 'kabinet' : 'kabinetter'} × {d.n} = <strong>{d.antal * d.n} skuffer</strong></td>
                <td className="num">{d.byH.map((x) => <div key={x.h}>{x.count * d.antal} stk. à {cmT(d.w)} × {cmT(x.h)} × {cmT(d.len)}</div>)}</td>
                <td>{d.mat}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mp-ops-tbl">
        <div className="mp-ops-head"><span className="mp-h3">Samlet pr. størrelse</span><span className="mp-micro">I alt {sk.total} skuffer</span></div>
        <table>
          <thead><tr><th>Antal skuffer</th><th>Bredde × højde × dybde (cm)</th><th>Materiale</th></tr></thead>
          <tbody>
            {sk.sizes.map((z, n) => <tr key={n}><td className="num">{z.antal} stk.</td><td className="num">{cmT(z.w)} × {cmT(z.h)} × {cmT(z.len)}</td><td>{z.mat}</td></tr>)}
          </tbody>
        </table>
      </div>
      <div className="mp-sk-imgs">
        {[0, 1, 2, 3, 4, 5].map((n) => (
          <div key={n} className="mp-sk-fig">
            {felt(skK(g, n), { fit: 'contain', png: true, label: 'Billede' })}
            {String(T[skK(g, n)] || '').trim() && <p className="mp-sk-txt">{T[skK(g, n)]}</p>}
          </div>
        ))}
      </div>
    </>
  ), (
    <>
      {[0, 1, 2, 3, 4, 5].map((n) => (
        <label key={n} className="mp-edit-f"><span>Tekst under billede {n + 1}</span><input value={T[skK(g, n)] ?? ''} onChange={setT(skK(g, n))} /></label>
      ))}
    </>
  ), { id: 'skuffer-' + (g?.id || 'alle'), titel: 'Skuffebestilling' + (g ? ' · ' + rumLabel(g) : ''), kort: 'Skuffer' + (g ? ' · ' + rumLabel(g) : '') });
  const maal = (l) => {
    const it = l.it || {};
    if (l.isFront) return `${fmtF(num(l.h))} × ${fmtF(num(l.b))}`;
    if (l.isReol) return num(l.b) ? `${fmtF(num(l.b))} mm` : '—';
    if (it.kat === 'modul') return [it.b, it.h, it.d].filter((x) => num(x)).map((x) => fmtF(num(x))).join(' × ') || '—';
    return '—';
  };

  return (
    <div className={thumbs ? `mp-thumbs ${grid ? 'is-grid' : ''}` : 'mappe'} ref={startRef}>

      {side('front', `mp-front ${B.front ? 'on-img' : ''}`, (
        <>
          {felt('front', { className: 'mp-fill', label: 'Indsæt forsidebillede', tone: 'dark' })}
          <div className="mp-front-top">
            <Spaced t={st.forsideTekstV} className="mp-micro" />
            <Spaced t={st.forsideTekstH} className="mp-micro mp-micro-r" />
          </div>
          <div className={`mp-front-brand ${st.logo ? 'is-img' : ''}`}>
            {st.logo ? <Billede path={st.logo} className="mp-brand-img" alt={navn} /> : (
              <>
                <span className="mp-brand-navn">{String(navn || '').toUpperCase()}</span>
                {under && <span className="mp-brand-under">{under.toUpperCase()}</span>}
              </>
            )}
          </div>
          {kontakt.trim() && <div className="mp-front-kontakt">{kontakt}</div>}
        </>
      ), (
        <>
          <LogoKnap path={st.logo} onSet={(v) => updateSettings({ logo: v })} />
          {!st.logo && sEdit('forsideNavn', 'Navn (når der ikke er logobillede)', st.firma)}
          {!st.logo && sEdit('forsideUndertitel', 'Undertitel')}
          {sEdit('forsideTekstV', 'Lille tekst, venstre')}
          {sEdit('forsideTekstH', 'Lille tekst, højre')}
          <label className="mp-edit-f wide"><span>Kontaktoplysninger nederst til højre (tom = skjult)</span>
            <textarea rows={6} value={kontakt} onChange={(e) => updateSettings({ forsideKontakt: e.target.value })} />
          </label>
          <p className="muted xs" style={{ margin: 0, gridColumn: '1 / -1' }}>Logo og tekster gælder for alle dine tilbud. Forsidebilledet hører til dette projekt.</p>
        </>
      ))}

      {side('info', 'mp-info', (
        <>
          <div className="mp-info-top">
            <span className="mp-micro">Info fra kunde</span>
            {String(T.infoUnder || '').trim() && <span className="mp-info-under">{T.infoUnder}</span>}
          </div>
          {felt('info', { className: 'mp-info-img', fit: 'contain', png: true, label: 'Indsæt billede (PNG, gennemsigtigt)' })}
          <div className="mp-info-body">
            <h3 className="mp-serif mp-h"><Rich t={T.infoTitel} /></h3>
            <div className={`mp-oensker ${String(T.infoOensker || '').trim() ? '' : 'tom'}`}>
              <span className="mp-micro">Kundens ønsker</span>
              <p>{String(T.infoOensker || '').trim() ? T.infoOensker : 'Skriv kundens ønsker i feltet under siden'}</p>
            </div>
            <p className="mp-p">{T.infoTekst ?? c.beskrivelse ?? ''}</p>
            <dl className="mp-kunde">
              <div><dt>Kunde</dt><dd>{c.navn || '—'}</dd></div>
              {c.adresse && <div><dt>Adresse</dt><dd>{c.adresse}</dd></div>}
              {(c.email || c.tlf) && <div><dt>Kontakt</dt><dd>{[c.email, c.tlf].filter(Boolean).join(' · ')}</dd></div>}
              <div><dt>Projekt</dt><dd>{c.projekt || '—'}</dd></div>
            </dl>
          </div>
          <div className="mp-row-bot"><span className="mp-mono">{logo}</span><span className="mp-micro">{st.firma}</span></div>
        </>
      ), (
        <>
          <label className="mp-edit-f wide"><span>Lille tekst under "Info fra kunde" (tom = skjult)</span>
            <textarea rows={2} value={T.infoUnder} onChange={setT('infoUnder')} />
          </label>
          {edit('infoTitel', 'Overskrift (*kursiv*)')}
          <label className="mp-edit-f wide"><span>Kundens ønsker (vises i boksen under overskriften – én linje pr. ønske)</span>
            <textarea rows={4} value={T.infoOensker ?? ''} placeholder={'Fx\n– Lyst egetræ med synlige årer\n– Grebsfri låger\n– Plads til opvaskemaskine'} onChange={setT('infoOensker')} />
          </label>
          <label className="mp-edit-f wide"><span>Tekst (henter kundens beskrivelse, til du retter den)</span>
            <textarea rows={3} value={T.infoTekst ?? c.beskrivelse ?? ''} onChange={setT('infoTekst')} />
          </label>
        </>
      ))}

      {side('look', 'mp-look', (
        <>
          <div className="mp-row-top mp-3">{String(T.lookTitel).split('·').map((w, i) => <span key={i} className="mp-micro">{w.trim()}</span>)}</div>
          {felt('look-0', { className: 'mp-look-img', tone: 'dark', fit: 'contain', png: true, label: 'Indsæt billede (PNG, gennemsigtigt)' })}
          <div className="mp-look-brand">{st.logo ? <Billede path={st.logo} className="mp-brand-img sm" alt={navn} /> : <><span className="mp-brand-navn sm">{String(navn || '').toUpperCase()}</span>{under && <span className="mp-brand-under sm">{under.toUpperCase()}</span>}</>}</div>
          {felt('look-1', { className: 'mp-look-img', tone: 'dark', fit: 'contain', png: true, label: 'Indsæt billede (PNG, gennemsigtigt)' })}
          <div className="mp-row-bot mp-3">{String(T.lookBund).split('·').map((w, i) => <span key={i} className="mp-micro">{w.trim()}</span>)}</div>
        </>
      ), (
        <>{edit('lookTitel', 'Ord øverst (adskil med ·)')}{edit('lookBund', 'Ord nederst (adskil med ·)')}</>
      ))}

      {/* Opsætning: ét ark pr. rum med 3 billeder; uden rum ét ark med alle linjer. */}
      {(calc.rum?.length ? calc.rum : [null]).map((g, i) => {
        const k = (n) => (g?.id ? `ops-${g.id}-${n}` : 'ops-' + n);
        const sk = skufferFor(g);
        const ls = g ? g.rows : rows;
        const check = String(T[k('check')] ?? '');
        const punkter = check.split('\n').map((s) => s.replace(/^\s*[-–•*☐]\s*/, '').trim()).filter(Boolean);
        const beskr = String(T[k('beskr')] ?? '');
        return [side('ops', 'mp-ops', (
          <>
            <div className="mp-ops-imgs stor">
              {[0, 1, 2].map((n) => <Fragment key={n}>{felt(k('top-' + n), { fit: 'contain', png: true, label: 'Indsæt billede (PNG)' })}</Fragment>)}
            </div>
            <div className="mp-ops-imgs">
              {[0, 1, 2].map((n) => <Fragment key={n}>{felt(k(n), { fit: 'contain', png: true, label: 'Indsæt billede (PNG)' })}</Fragment>)}
            </div>
            <div className="mp-ops-check">
              <h3 className="mp-serif mp-h">Checkliste</h3>
              {punkter.length
                ? <ul>{punkter.map((p, n) => <li key={n}><span className="mp-box" aria-hidden="true" />{p}</li>)}</ul>
                : <p className="mp-tom no-print">Skriv checkpunkterne i feltet under siden – ét punkt pr. linje.</p>}
            </div>
            <div className="mp-ops-tbl">
              <div className="mp-ops-head"><span className="mp-h3">{g ? rumLabel(g) : 'Opsætning'}</span><span className="mp-micro">{c.projekt}</span></div>
              <table>
                <thead><tr><th>Pos.</th><th>Beskrivelse</th><th>Materiale</th><th>Mål (mm)</th><th className="right">Antal</th></tr></thead>
                <tbody>
                  {ls.map((l) => (
                    <tr key={l.id}><td className="num">{l.pos}</td><td>{l.docNavn}</td><td>{l.mat}</td><td className="num">{maal(l)}</td><td className="num right">{fmtF(l.antal)} {l.enhed}</td></tr>
                  ))}
                  {!ls.length && <tr><td colSpan={5} className="muted">{g ? 'Ingen linjer i dette rum endnu – de lægges ind i fanen Projekt.' : 'Ingen linjer i projektet endnu – de hentes fra fanen Projekt.'}</td></tr>}
                </tbody>
              </table>
            </div>
            <div className="mp-ops-beskr">
              <h3 className="mp-serif mp-h">Beskrivelse</h3>
              {beskr.trim() ? <p className="mp-p">{beskr}</p> : <p className="mp-tom no-print">Skriv beskrivelsen i feltet under siden.</p>}
            </div>
          </>
        ), (
          <>
            <label className="mp-edit-f wide"><span>Checkliste – ét punkt pr. linje{g ? ' (' + rumLabel(g) + ')' : ''}</span>
              <textarea rows={5} value={check} placeholder={'Fx\nMål tjekket på stedet\nStikkontakter flyttet\nGulv i vater'} onChange={setT(k('check'))} />
            </label>
            <label className="mp-edit-f wide"><span>Beskrivelse{g ? ' (' + rumLabel(g) + ')' : ''}</span>
              <textarea rows={4} value={beskr} onChange={setT(k('beskr'))} />
            </label>
          </>
        ), g && i > 0 ? { id: 'ops-' + (g.id || 'rest'), navn: rumLabel(g) } : g ? { id: 'ops', navn: rumLabel(g) } : null), sk.total > 0 && skuffeSide(g, sk)];
      })}

      {side('detaljer', 'mp-detaljer', (
        <>
          <div className="mp-row-top"><span className="mp-micro">Detaljer</span></div>
          <div className="mp-det-imgs">
            {felt('detalj-0', { label: 'Detaljebillede' })}
            {felt('detalj-1', { label: 'Detaljebillede' })}
          </div>
          <p className="mp-det-tekst"><Rich t={T.detaljerTekst} /></p>
        </>
      ), edit('detaljerTekst', 'Tekst'))}

      {side('tilbud', 'mp-tilbud', tilbud)}

      {side('salg', 'mp-salg', (
        <>
          <h3 className="mp-serif mp-h mp-salg-h"><Rich t={T.salgTitel} /></h3>
          <div className="mp-salg-grid">
            {felt('salg-0', { className: 'a', label: 'Billede', fit: 'contain', png: true })}
            {felt('salg-1', { className: 'b', label: 'Billede', fit: 'contain', png: true })}
            {felt('salg-2', { className: 'c', label: 'Billede', fit: 'contain', png: true })}
            <div className="d"><p className="mp-p">{T.salgTekst}</p><span className="mp-micro">— {st.firma}</span></div>
          </div>
        </>
      ), (
        <>{edit('salgTitel', 'Overskrift (*kursiv*)')}<label className="mp-edit-f wide"><span>Tekst</span><textarea rows={2} value={T.salgTekst} onChange={setT('salgTekst')} /></label></>
      ))}

      {side('tegning', 'mp-tegning', (
        <>
          <div className="mp-row-top"><span className="mp-micro">{T.tegningTitel}</span><span className="mp-micro">{c.projekt}</span></div>
          {felt('tegning-0', { className: 'mp-tegning-img', fit: 'contain', png: true, tone: 'dark', label: 'Indsæt arbejdstegning (PNG, gennemsigtig)' })}
          <div className="mp-row-bot"><span className="mp-micro">{c.navn}</span><span className="mp-micro">{st.firma}</span></div>
        </>
      ), edit('tegningTitel', 'Overskrift'))}

      {side('bag', `mp-front mp-bag ${B.bag ? 'on-img' : ''}`, (
        <>
          {felt('bag', { className: 'mp-fill', label: 'Indsæt billede til bagsiden', tone: 'dark' })}
          <div className="mp-bag-midt">
            {st.logo ? <Billede path={st.logo} className="mp-brand-img mp-bag-logo" alt={navn} /> : (
              <>
                <span className="mp-brand-navn">{String(navn || '').toUpperCase()}</span>
                {under && <span className="mp-brand-under">{under.toUpperCase()}</span>}
              </>
            )}
            {String(T.bagTekst || '').trim() && <span className="mp-serif mp-bag-tekst"><Rich t={T.bagTekst} /></span>}
          </div>
          {kontakt.trim() && <div className="mp-bag-kontakt">{kontakt}</div>}
        </>
      ), (
        <>
          {edit('bagTekst', 'Tekst under logoet (*kursiv*, tom = skjult)')}
          <p className="muted xs" style={{ margin: 0, gridColumn: '1 / -1' }}>Logo og kontaktoplysninger hentes fra forsiden. Billedet hører til dette projekt.</p>
        </>
      ))}
      {!thumbs && (aaben ? (() => {
        const i = orden.indexOf(aaben);
        const cur = delAf[aaben];
        return (
          <div className="mp-top no-print">
            <div className="mp-top-row">
              <button type="button" className="btn" onClick={() => go(null)}>← Alle sider</button>
              <span className="mp-top-titel"><span className="mp-nr">{String(i + 1).padStart(2, '0')} / {String(orden.length).padStart(2, '0')}</span> {cur?.titel}</span>
              <span className="mp-top-pil">
                <button type="button" className="btn" disabled={i <= 0} onClick={() => go(orden[i - 1])} aria-label="Forrige side">‹ Forrige</button>
                <button type="button" className="btn" disabled={i >= orden.length - 1} onClick={() => go(orden[i + 1])} aria-label="Næste side">Næste ›</button>
              </span>
            </div>
            <nav className="mp-nav" aria-label="Sider i tilbuddet">
              {orden.map((pid, n) => (
                <button key={pid} type="button" className={`chip ${skjul[pid] ? 'chip-off' : ''}`} aria-pressed={pid === aaben} onClick={() => go(pid)}>
                  <span className="num muted">{n + 1}</span> {delAf[pid].kort}
                </button>
              ))}
            </nav>
          </div>
        );
      })() : (
        <div className="mp-oversigt no-print">
          <p className="muted" style={{ margin: 0 }}>Klik på en side for at åbne og redigere den. Udfaldne sider er ikke med i tilbuddet.</p>
          <Mappe thumbs grid project={project} ws={ws} calc={calc} updateProject={updateProject} updateSettings={updateSettings} tilbud={tilbud} onOpen={go} />
        </div>
      ))}
    </div>
  );
}
