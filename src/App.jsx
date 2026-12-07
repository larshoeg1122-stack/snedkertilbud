import { useEffect, useMemo, useState } from 'react';
import { isConfigured, supabase } from './lib/supabase.js';
import { useStore, hentFirmaer, opretFirma, sletFirma } from './lib/useStore.js';
import { Billede } from './components/Mappe.jsx';
import { TrashIcon } from './components/ui.jsx';
import { computeProject } from './lib/calc.js';
import Aside from './components/Aside.jsx';
import Kunde from './tabs/Kunde.jsx';
import Udvikling from './tabs/Udvikling.jsx';
import Prisliste from './tabs/Prisliste.jsx';
import Tilbud from './tabs/Tilbud.jsx';
import Skaereliste from './tabs/Skaereliste.jsx';
import Skuffer from './tabs/Skuffer.jsx';
import Oversigt from './tabs/Oversigt.jsx';

const TABS = [
  { id: 'kunde', label: 'Kunde', sub: 'Henvendelse', C: Kunde },
  { id: 'udvikling', label: 'Projekt', sub: 'Optælling', C: Udvikling },
  { id: 'prisliste', label: 'Prisliste', sub: 'Faste priser', C: Prisliste },
  { id: 'tilbud', label: 'Tilbud', sub: 'Overslag & faktura', C: Tilbud },
  { id: 'skaere', label: 'Skæreliste', sub: 'Pladeoptimering', C: Skaereliste },
  { id: 'skuffer', label: 'Skuffebestilling', sub: 'Til leverandør', C: Skuffer },
  { id: 'oversigt', label: 'Oversigt', sub: 'Forløb & rater', C: Oversigt }
];
const NO_ASIDE = ['tilbud', 'oversigt'];

export default function App() {
  const [session, setSession] = useState(undefined);

  useEffect(() => {
    if (!isConfigured) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  if (!isConfigured) return <NotConfigured />;
  if (session === undefined) return <div className="login muted">Indlæser …</div>;
  if (!session) return <Login />;
  return <Snedkerier session={session} />;
}

// Efter login vælger man snedkeri (eller opretter et nyt). Valget huskes, til fanen lukkes eller man logger ud.
const VALGT = 'snedkeri';
function Snedkerier({ session }) {
  const [wsId, setWsId] = useState(() => sessionStorage.getItem(VALGT));
  const vaelg = (id) => { if (id) sessionStorage.setItem(VALGT, id); else sessionStorage.removeItem(VALGT); setWsId(id); };
  if (!wsId) return <Firmavalg onVaelg={vaelg} />;
  return <Workspace key={wsId} session={session} wsId={wsId} onSkift={() => vaelg(null)} />;
}

function Firmavalg({ onVaelg }) {
  const [firmaer, setFirmaer] = useState(null);
  const [fejl, setFejl] = useState('');
  const [navn, setNavn] = useState('');
  const [busy, setBusy] = useState(false);
  const [slet, setSlet] = useState(null); // { id, navn, tekst }
  const hent = () => hentFirmaer().then(setFirmaer).catch((e) => setFejl(e.code === '42703' || /workspace_id/.test(e.message || '')
      ? 'Databasen skal opdateres, før du kan have flere snedkerier. Kør filen supabase/migrations/20261208000000_flere_snedkerier.sql i Supabase → SQL Editor, og genindlæs siden.'
      : e.message || String(e)));
  useEffect(() => { hent(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const bekraeftSlet = async () => {
    setBusy(true); setFejl('');
    try { await sletFirma(slet.id); setSlet(null); await hent(); } catch (x) { setFejl(x.message || String(x)); } finally { setBusy(false); }
  };
  const opret = async (e) => {
    e.preventDefault();
    if (!navn.trim()) return;
    setBusy(true); setFejl('');
    try { onVaelg(await opretFirma(navn.trim())); } catch (x) {
      setFejl(/duplicate|unique/i.test(x.message || '') ? 'Databasen tillader kun ét snedkeri endnu. Kør filen supabase/migrations/20261208000000_flere_snedkerier.sql i Supabase → SQL Editor.' : x.message || String(x));
      setBusy(false);
    }
  };
  return (
    <div className="login">
      <div className="stack firmavalg" style={{ gap: 20 }}>
        <span className="eyebrow">• Snedkertilbud</span>
        <h1 className="display" style={{ fontSize: 44 }}>Vælg snedkeri</h1>
        {fejl && <div className="warn" role="alert">{fejl}</div>}
        {!firmaer && !fejl && <span className="muted">Henter …</span>}
        {firmaer && (
          <div className="stack" style={{ gap: 10 }}>
            {firmaer.map((f) => (
              <div key={f.id} className="stack" style={{ gap: 0 }}>
                <div className="firma-row">
                  <button className="firma-kort" onClick={() => onVaelg(f.id)}>
                    <span className="firma-logo">{f.logo ? <Billede path={f.logo} alt="" /> : <span>{f.navn.slice(0, 1).toUpperCase()}</span>}</span>
                    <span className="stack" style={{ gap: 2 }}><span className="strong">{f.navn}</span><span className="muted small">{f.antal} {f.antal === 1 ? 'projekt' : 'projekter'}</span></span>
                    <span aria-hidden="true" className="muted">→</span>
                  </button>
                  <button type="button" className="btn-icon" title={'Slet ' + f.navn} aria-label={'Slet ' + f.navn}
                    onClick={() => setSlet(slet?.id === f.id ? null : { id: f.id, navn: f.navn, tekst: '' })}><TrashIcon /></button>
                </div>
                {slet?.id === f.id && (
                  <div className="firma-slet">
                    <strong>Slet {f.navn} for altid?</strong>
                    <span className="small">Alle {f.antal} {f.antal === 1 ? 'projekt' : 'projekter'}, prislisten, logo og billeder slettes og kan ikke hentes tilbage. Skriv navnet for at bekræfte.</span>
                    <input className="input" value={slet.tekst} placeholder={f.navn} onChange={(e) => setSlet({ ...slet, tekst: e.target.value })} />
                    <div className="row">
                      <button type="button" className="btn btn-danger" disabled={busy || slet.tekst.trim() !== f.navn.trim()} onClick={bekraeftSlet}>{busy ? 'Sletter …' : 'Slet snedkeri'}</button>
                      <button type="button" className="btn btn-ghost" onClick={() => setSlet(null)}>Fortryd</button>
                    </div>
                  </div>
                )}
              </div>
            ))}
            {!firmaer.length && <p className="muted" style={{ margin: 0 }}>Du har ikke noget snedkeri endnu. Opret det første herunder.</p>}
          </div>
        )}
        <form onSubmit={opret} className="stack" style={{ gap: 10, borderTop: '1px solid var(--line)', paddingTop: 20 }}>
          <label htmlFor="nytfirma" className="label">Nyt snedkeri</label>
          <input id="nytfirma" className="input" placeholder="Fx Nordisk Møbelsnedkeri" value={navn} onChange={(e) => setNavn(e.target.value)} />
          <span className="muted xs">Starter med en tom tilbudsliste: prislisten har samme opbygning, men alle priser står på 0 og skal sættes ind.</span>
          <button className="btn btn-primary" disabled={busy || !navn.trim()}>{busy ? 'Opretter …' : '+ Opret snedkeri'}</button>
        </form>
        <button type="button" className="btn btn-ghost" onClick={() => { sessionStorage.removeItem(VALGT); supabase.auth.signOut(); }}>Log ud</button>
      </div>
    </div>
  );
}

function NotConfigured() {
  return (
    <div className="login">
      <div className="stack" style={{ maxWidth: 520, gap: 16 }}>
        <span className="eyebrow">• Opsætning mangler</span>
        <h1 className="display" style={{ fontSize: 40 }}>Forbind til Supabase</h1>
        <p className="lead">Opret filen <code>.env.local</code> i projektmappen med projektets URL og anon-nøgle, og genstart <code>npm run dev</code>. Se README.md.</p>
        <pre className="code">VITE_SUPABASE_URL=https://xxxx.supabase.co{'\n'}VITE_SUPABASE_ANON_KEY=eyJ…</pre>
      </div>
    </div>
  );
}

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState('login');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setMsg('');
    const fn = mode === 'login' ? supabase.auth.signInWithPassword : supabase.auth.signUp;
    const { data, error } = await fn.call(supabase.auth, { email, password });
    setBusy(false);
    if (error) setMsg(error.message);
    else if (mode === 'signup' && !data.session) setMsg('Tjek din e-mail og klik på bekræftelseslinket.');
  };

  return (
    <div className="login">
      <form onSubmit={submit}>
        <span className="eyebrow">• Snedkertilbud</span>
        <h1 className="display" style={{ fontSize: 44 }}>{mode === 'login' ? 'Log ind' : 'Opret værksted'}</h1>
        <div className="field">
          <label htmlFor="em">E-mail</label>
          <input id="em" className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="pw">Adgangskode</label>
          <input id="pw" className="input" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={6} required value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        {msg && <div className="warn" role="status">{msg}</div>}
        <button className="btn btn-primary" disabled={busy}>{busy ? 'Vent …' : mode === 'login' ? 'Log ind' : 'Opret konto'}</button>
        <button type="button" className="btn btn-ghost" onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setMsg(''); }}>
          {mode === 'login' ? 'Ny bruger? Opret konto' : 'Har du en konto? Log ind'}
        </button>
      </form>
    </div>
  );
}

function Workspace({ session, wsId, onSkift }) {
  const store = useStore(session, wsId);
  const [tab, setTab] = useState('kunde');
  const [docReq, setDocReq] = useState(null);
  const { ws, projects, current, currentId, setCurrentId, createProject, saving, error, setError } = store;
  const calc = useMemo(() => (ws && current ? computeProject(current.lines, ws, current.customer?.rum) : null), [ws, current]);
  // Fanen åbner altid i toppen.
  useEffect(() => { window.scrollTo(0, 0); }, [tab, docReq?.n]);

  if (!ws || !current) {
    return (
      <div className="login muted">
        <div className="stack" style={{ gap: 12, maxWidth: 520 }}>
          {error ? <div className="warn">{/workspace_id/.test(error) ? 'Databasen skal opdateres: kør supabase/migrations/20261208000000_flere_snedkerier.sql i Supabase → SQL Editor.' : error}</div> : 'Indlæser snedkeriet …'}
          {error && <button className="btn" onClick={onSkift}>Tilbage til valg af snedkeri</button>}
        </div>
      </div>
    );
  }
  const T = TABS.find((t) => t.id === tab);
  // Åbn et bestemt dokument (fx faktura for 1. rate) for et projekt i fanen Tilbud.
  // Fanen åbner altid i toppen. Et almindeligt fanevalg glemmer en tidligere "åbn ved side X" fra Oversigt.
  const goTab = (id) => { setDocReq(null); setTab(id); };
  const openDoc = (id, doc, side) => { setCurrentId(id); setDocReq({ doc, side, n: Date.now() }); setTab('tilbud'); };
  const props = { ...store, project: current, calc, setTab: goTab, openDoc, initialDoc: docReq?.doc, initialSide: docReq?.side };

  return (
    <>
      <header className="header">
        <div className="header-inner">
          <div className="brand">
            <button type="button" className="brand-back" onClick={onSkift} title="Tilbage til valg af snedkeri">‹ Snedkerier</button>
            <span className="brand-name">{ws.settings.firma || 'Snedkertilbud'}</span>
            <span className="pill">{saving ? 'Gemmer …' : 'Gemt'}</span>
          </div>
          <div className="row">
            <label className="sr-only" htmlFor="proj">Projekt</label>
            <select id="proj" className="select" style={{ minWidth: 240 }} value={currentId} onChange={(e) => setCurrentId(e.target.value)}>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{(p.customer?.navn || 'Uden navn') + ' – ' + (p.customer?.projekt || '')}</option>
              ))}
            </select>
            <button className="btn btn-sm" onClick={() => { createProject(); goTab('kunde'); }}>+ Nyt projekt</button>
            <button className="btn btn-sm btn-ghost" onClick={() => { sessionStorage.removeItem(VALGT); supabase.auth.signOut(); }}>Log ud</button>
          </div>
        </div>
        <nav className="tabs" aria-label="Faner">
          {TABS.map((t, i) => (
            <button key={t.id} className="tab" aria-current={tab === t.id ? 'page' : undefined} onClick={() => goTab(t.id)}>
              <span className="tab-nr">{String(i + 1).padStart(2, '0')}</span>
              <span><span className="tab-label">{t.label}</span><span className="tab-sub">{t.sub}</span></span>
            </button>
          ))}
        </nav>
      </header>
      <main className="main">
        <div className="content">
          {error && (
            <div className="warn row between" role="alert">
              <span>Noget gik galt: {error}</span>
              <button className="btn btn-sm btn-ghost" onClick={() => setError('')}>Luk</button>
            </div>
          )}
          <T.C key={tab === 'tilbud' ? 'tilbud-' + current.id + '-' + (docReq?.n || 0) : tab} {...props} />
        </div>
        {!NO_ASIDE.includes(tab) && <Aside {...props} />}
      </main>
    </>
  );
}
