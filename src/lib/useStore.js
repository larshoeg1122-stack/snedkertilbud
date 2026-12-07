// Indlæser og gemmer værkstedets data i Supabase.
// Ændringer vises med det samme lokalt og gemmes samlet ~0,6 sek. efter sidste tastetryk.
import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from './supabase.js';
import { CATALOG_VERSION, DEFAULT_MODULES, DEFAULT_REOLER, BAD_SKUFFER_MAP, DEFAULT_FRONT_MODELS, DEFAULT_MATERIALS, DEFAULT_PRICES, DEFAULT_SETTINGS, emptyCustomer } from './defaults.js';

const WS_FIELDS = ['materials', 'front_models', 'prices', 'settings'];

// Snedkerier (workspaces), som den indloggede bruger ejer.
export async function hentFirmaer() {
  const { data, error } = await supabase.from('workspaces').select('id, settings, created_at').order('created_at');
  if (error) throw error;
  const { data: ps, error: e2 } = await supabase.from('projects').select('workspace_id');
  if (e2) throw e2;
  const antal = {};
  for (const p of ps || []) antal[p.workspace_id] = (antal[p.workspace_id] || 0) + 1;
  return (data || []).map((w) => ({ id: w.id, navn: w.settings?.firma || 'Uden navn', antal: antal[w.id] || 0, logo: w.settings?.logo || null }));
}

// Slet et snedkeri for altid: projekter og mails slettes med (cascade), billeder ryddes op bagefter.
export async function sletFirma(id) {
  const { data: w } = await supabase.from('workspaces').select('settings').eq('id', id).maybeSingle();
  const { data: ps } = await supabase.from('projects').select('customer').eq('workspace_id', id);
  const stier = [w?.settings?.logo, ...(ps || []).flatMap((p) => Object.values(p.customer?.mappe?.billeder || {}))]
    .filter((x) => x && !/^(data:|https?:|blob:)/.test(x));
  const { error } = await supabase.from('workspaces').delete().eq('id', id);
  if (error) throw error;
  if (stier.length) await supabase.storage.from('billeder').remove(stier).catch(() => {});
}

// Nyt snedkeri: samme opbygning af prislisten, men alle priser står på 0 og skal sættes ind igen.
export async function opretFirma(navn) {
  const nul = (arr, k, v) => arr.map((x) => (x[k] !== undefined ? { ...x, [k]: v } : x));
  const settings = {
    ...DEFAULT_SETTINGS, firma: navn, forsideNavn: '', firmaInfo: '', firmaKontakt: '', bank: '', logo: null,
    timepris: '0', levering: '0', avance: '0', frontM2: '0', catalogVersion: CATALOG_VERSION
  };
  const { data, error } = await supabase.from('workspaces').insert({
    materials: nul(DEFAULT_MATERIALS, 'faktor', '1'),
    front_models: nul(DEFAULT_FRONT_MODELS, 'faktor', '1'),
    prices: nul(DEFAULT_PRICES, 'pris', '0'),
    settings
  }).select('id').single();
  if (error) throw error;
  return data.id;
}

export function useStore(session, wsId) {
  const [ws, setWs] = useState(null);
  const [projects, setProjects] = useState([]);
  const [mails, setMails] = useState([]);
  const [currentId, setCurrentId] = useState(null);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(0);
  const timers = useRef({});
  const wsRef = useRef(null);
  const projRef = useRef([]);

  const fail = (e) => { if (e) setError(e.message || String(e)); };

  const schedule = useCallback((key, fn) => {
    clearTimeout(timers.current[key]);
    setPending((n) => n + 1);
    timers.current[key] = setTimeout(async () => {
      try { await fn(); } catch (e) { fail(e); } finally { setPending((n) => Math.max(0, n - 1)); }
    }, 600);
  }, []);

  /* ---------- indlæsning ---------- */
  const loadProjects = useCallback(async () => {
    const { data, error } = await supabase.from('projects').select('*').eq('workspace_id', wsId).order('updated_at', { ascending: false });
    fail(error);
    projRef.current = data || [];
    setProjects(projRef.current);
    return projRef.current;
  }, [wsId]);

  useEffect(() => {
    if (!session || !wsId) return;
    let cancelled = false;
    (async () => {
      let { data: w, error: e1 } = await supabase.from('workspaces').select('*').eq('id', wsId).maybeSingle();
      fail(e1);
      if (!w && !e1) fail(new Error('Snedkeriet blev ikke fundet. Vælg et andet.'));
      if (cancelled || !w) return;
      // Opdatér ældre værksteder til det nyeste katalog (kører én gang pr. version).
      const ver = w.settings?.catalogVersion ?? 1;
      if (ver < CATALOG_VERSION) {
        let { prices = [], front_models = [] } = w;
        const settings = { ...w.settings, catalogVersion: CATALOG_VERSION };
        // v2: nyt modulkatalog (underskabe/højskabe)
        if (ver < 2) prices = [...DEFAULT_MODULES, ...prices.filter((p) => p.kat !== 'modul')];
        // v3: frontmodeller er en faktor på grundprisen pr. m² i stedet for egen m²-pris
        if (ver < 3) {
          const base = Number(settings.frontM2) || 2800;
          settings.frontM2 = String(base);
          front_models = front_models.map(({ pris, ...m }) => ({
            ...m, faktor: m.faktor ?? String(Math.round(((Number(pris) || base) / base) * 100) / 100)
          }));
        }
        // v4: åbne underskabe/højskabe, højskab 40/120 og Pocket Doors. v5: bademøbler.
        // Tilføj de standardmoduler, der mangler (dine egne priser bevares).
        if (ver < 5) {
          const have = new Set(prices.map((p) => p.id));
          prices = prices.map((p) => (p.id === 'h60' && p.navn === 'Højskab 60' ? { ...p, navn: 'Højskab 60, 1 låge' } : p));
          const nye = DEFAULT_MODULES.filter((m) => !have.has(m.id));
          const lastModul = prices.map((p) => p.kat).lastIndexOf('modul');
          prices = [...prices.slice(0, lastModul + 1), ...nye, ...prices.slice(lastModul + 1)];
        }
        // v6: skuffer i bademøbler (kun hvis du ikke selv har rettet dem) og bogreoler pr. fag.
        if (ver < 6) {
          prices = prices.map((p) => {
            const m = /^bad(plain|frame|prime)(\d+)$/.exec(p.id || '');
            const sk = m && BAD_SKUFFER_MAP[Number(m[2]) * 10];
            return sk && String(p.skuffer ?? '0') === '0' ? { ...p, skuffer: sk[0], skFag: sk[1] } : p;
          });
          const have = new Set(prices.map((p) => p.id));
          const lastModul = prices.map((p) => p.kat).lastIndexOf('modul');
          prices = [...prices.slice(0, lastModul + 1), ...DEFAULT_REOLER.filter((r) => !have.has(r.id)), ...prices.slice(lastModul + 1)];
        }
        const res = await supabase.from('workspaces').update({ prices, front_models, settings }).eq('id', w.id).select().single();
        fail(res.error);
        if (res.data) w = res.data;
      }
      w = { ...w, settings: { ...DEFAULT_SETTINGS, ...w.settings } };
      wsRef.current = w;
      setWs(w);

      let ps = await loadProjects();
      if (!ps.length) {
        const res = await supabase.from('projects').insert({ workspace_id: wsId, customer: emptyCustomer(), lines: [] }).select().single();
        fail(res.error);
        if (res.data) { ps = [res.data]; projRef.current = ps; setProjects(ps); }
      }
      if (!cancelled) setCurrentId(ps[0]?.id ?? null);

      const { data: m, error: e3 } = await supabase.from('inbox_mails').select('*').eq('workspace_id', wsId).order('received_at', { ascending: false }).limit(100);
      fail(e3);
      if (!cancelled) setMails(m || []);
    })();

    const channel = supabase
      .channel('inbox-' + wsId)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'inbox_mails', filter: 'workspace_id=eq.' + wsId }, (payload) => {
        setMails((m) => [payload.new, ...m.filter((x) => x.id !== payload.new.id)]);
        if (payload.new.project_id) loadProjects();
      })
      .subscribe();

    return () => { cancelled = true; supabase.removeChannel(channel); };
  }, [session, wsId, loadProjects]);

  /* ---------- workspace ---------- */
  const updateWs = useCallback((fn) => {
    const next = fn(wsRef.current);
    wsRef.current = next;
    setWs(next);
    schedule('ws', async () => {
      const cur = wsRef.current;
      const patch = Object.fromEntries(WS_FIELDS.map((k) => [k, cur[k]]));
      const { error } = await supabase.from('workspaces').update(patch).eq('id', cur.id);
      fail(error);
    });
  }, [schedule]);

  const updateSettings = useCallback((patch) => updateWs((w) => ({ ...w, settings: { ...w.settings, ...patch } })), [updateWs]);

  /* ---------- projekter ---------- */
  const updateProject = useCallback((id, fn) => {
    projRef.current = projRef.current.map((p) => (p.id === id ? fn(p) : p));
    setProjects(projRef.current);
    schedule('p' + id, async () => {
      const p = projRef.current.find((x) => x.id === id);
      if (!p) return;
      const { error } = await supabase.from('projects').update({ status: p.status, customer: p.customer, lines: p.lines }).eq('id', id);
      fail(error);
    });
  }, [schedule]);

  const createProject = useCallback(async (customer = emptyCustomer(), lines = []) => {
    const { data, error } = await supabase.from('projects').insert({ workspace_id: wsId, customer, lines, status: 0 }).select().single();
    fail(error);
    if (!data) return null;
    projRef.current = [data, ...projRef.current];
    setProjects(projRef.current);
    setCurrentId(data.id);
    return data;
  }, [wsId]);

  const deleteProject = useCallback(async (id) => {
    const { error } = await supabase.from('projects').delete().eq('id', id);
    fail(error);
    if (error) return;
    projRef.current = projRef.current.filter((p) => p.id !== id);
    setProjects(projRef.current);
    setCurrentId((cur) => (cur === id ? projRef.current[0]?.id ?? null : cur));
  }, []);

  const createFromMail = useCallback(async (mail) => {
    const phone = ((mail.body || '').match(/(\+45\s?)?\d{2}\s?\d{2}\s?\d{2}\s?\d{2}/) || [''])[0].trim();
    const p = await createProject({
      ...emptyCustomer(), navn: mail.from_name || mail.from_email, email: mail.from_email || '', tlf: phone,
      projekt: mail.subject || 'Henvendelse', kilde: 'E-mail', henvendt: mail.received_at, beskrivelse: (mail.body || '').trim()
    });
    if (!p) return;
    const { error } = await supabase.from('inbox_mails').update({ project_id: p.id }).eq('id', mail.id);
    fail(error);
    setMails((m) => m.map((x) => (x.id === mail.id ? { ...x, project_id: p.id } : x)));
  }, [createProject]);

  return {
    ws, projects, mails, currentId, setCurrentId, error, setError, saving: pending > 0,
    current: projects.find((p) => p.id === currentId) || null,
    updateWs, updateSettings, updateProject, createProject, deleteProject, createFromMail
  };
}
