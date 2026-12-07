// 01 Kunde: kundeoplysninger og e-mail-indbakke koblet til "Henvendelse".
import { useState } from 'react';
import { KILDER, STATUSES, emptyCustomer } from '../lib/defaults.js';
import { computeProject, fmt } from '../lib/calc.js';
import { supabaseUrl } from '../lib/supabase.js';
import { SectionHead, CardHead, TextField, SelectField, Field } from '../components/ui.jsx';

const fmtDate = (iso, withTime) => (iso
  ? new Date(iso).toLocaleString('da-DK', withTime ? { dateStyle: 'long', timeStyle: 'short' } : { dateStyle: 'long' })
  : '—');
const fmtShort = (iso) => (iso ? new Date(iso).toLocaleDateString('da-DK', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');

// Ny henvendelse fra telefon, mundtligt osv. Datoen sættes automatisk til i dag.
function NewInquiry({ onCreate, onCancel }) {
  const [f, setF] = useState({ navn: '', tlf: '', email: '', adresse: '', projekt: '', kilde: 'Telefon', beskrivelse: '' });
  const [busy, setBusy] = useState(false);
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    await onCreate({ ...emptyCustomer(), ...f, projekt: f.projekt || 'Henvendelse', henvendt: new Date().toISOString() });
    setBusy(false);
  };
  return (
    <form className="card-pad" onSubmit={submit} style={{ borderBottom: '1px solid var(--line-soft)', background: 'var(--paper)' }}>
      <div className="row" role="group" aria-label="Hvordan kom henvendelsen">
        {KILDER.filter((k) => k !== 'E-mail').map((k) => (
          <button type="button" key={k} className="chip" aria-pressed={f.kilde === k} onClick={() => set('kilde')(k)}>{k}</button>
        ))}
      </div>
      <div className="grid g2">
        <TextField label="Navn" value={f.navn} onChange={set('navn')} />
        <TextField label="Telefon" type="tel" value={f.tlf} onChange={set('tlf')} />
        <TextField label="Projekt" placeholder="Fx køkken, garderobe" value={f.projekt} onChange={set('projekt')} />
        <TextField label="E-mail" type="email" value={f.email} onChange={set('email')} />
        <TextField label="Adresse" value={f.adresse} onChange={set('adresse')} />
      </div>
      <Field label="Hvad sagde kunden?">
        {(id) => <textarea id={id} className="textarea" rows={4} value={f.beskrivelse} onChange={(e) => set('beskrivelse')(e.target.value)} />}
      </Field>
      <div className="row">
        <button className="btn btn-primary" disabled={busy || !f.navn.trim()}>{busy ? 'Opretter …' : 'Opret henvendelse'}</button>
        <button type="button" className="btn btn-ghost" onClick={onCancel}>Annullér</button>
        <span className="muted small">Dato for henvendelse bliver i dag.</span>
      </div>
    </form>
  );
}

export default function Kunde({ project, projects, updateProject, deleteProject, mails, ws, updateSettings, createFromMail, createProject, setCurrentId }) {
  const c = project.customer || {};
  const set = (k) => (v) => updateProject(project.id, (p) => ({ ...p, customer: { ...p.customer, [k]: v } }));
  const [open, setOpen] = useState(null);
  const [copied, setCopied] = useState(false);
  const [adding, setAdding] = useState(false);
  const hook = `${supabaseUrl}/functions/v1/inbound-email?token=${ws.inbox_token}`;
  const nameOf = (id) => projects.find((p) => p.id === id)?.customer?.navn;
  // Den mail, projektet er oprettet fra (ældste mail koblet til projektet).
  const mail = mails.filter((m) => m.project_id === project.id).sort((a, b) => a.received_at.localeCompare(b.received_at))[0];
  const henvendt = mail?.received_at || c.henvendt || project.created_at;

  // Alle henvendelser i datoorden – ældste øverst, næste projekt under.
  const firstMail = {};
  for (const m of mails) {
    if (m.project_id && (!firstMail[m.project_id] || m.received_at < firstMail[m.project_id])) firstMail[m.project_id] = m.received_at;
  }
  const list = projects
    .map((p) => {
      const t = computeProject(p.lines, ws).totals;
      return { p, dato: firstMail[p.id] || p.customer?.henvendt || p.created_at, total: t.elementer > 0 ? t.brutto : 0 };
    })
    .sort((a, b) => String(a.dato).localeCompare(String(b.dato)));
  const idx = list.findIndex((r) => r.p.id === project.id);

  const copy = async () => {
    try { await navigator.clipboard.writeText(hook); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* ignore */ }
  };

  return (
    <>
      <SectionHead del="1" title="Kunde & henvendelse" lead="Første kontakt med kunden. Mails til værkstedets indbakke lander automatisk her som nye henvendelser." />

      <section className="card">
        <div className="card-head">
          <h2 className="h2">Henvendelser</h2>
          <div className="row" style={{ gap: 12 }}>
            <span className="muted small">{list.length} projekter · klik for at åbne</span>
            {!adding && <button className="btn btn-sm btn-primary" onClick={() => setAdding(true)}>+ Ny henvendelse</button>}
          </div>
        </div>
        {adding && <NewInquiry onCancel={() => setAdding(false)} onCreate={async (cust) => { await createProject(cust); setAdding(false); }} />}
        <div className="scroll">
          <table className="tbl stack-sm">
            <thead><tr><th>Dato</th><th>Kunde</th><th>Projekt</th><th>Status</th><th className="right">Tilbud inkl. moms</th></tr></thead>
            <tbody>
              {list.map((r) => {
                const active = r.p.id === project.id;
                return (
                  <tr key={r.p.id} onClick={() => setCurrentId(r.p.id)} aria-current={active ? 'true' : undefined}
                    style={{ cursor: 'pointer', background: active ? 'var(--soft)' : undefined }}>
                    <td className="num" data-label="Dato" style={{ whiteSpace: 'nowrap', boxShadow: active ? 'inset 3px 0 0 var(--ink)' : undefined }}>{fmtShort(r.dato)}</td>
                    <td data-label="Kunde">
                      <button type="button" onClick={(e) => { e.stopPropagation(); setCurrentId(r.p.id); }}
                        style={{ background: 'none', border: 0, padding: 0, textAlign: 'left', fontWeight: active ? 600 : 500 }}>
                        {r.p.customer?.navn || 'Uden navn'}
                      </button>
                    </td>
                    <td className="muted" data-label="Projekt">{r.p.customer?.projekt || '—'}</td>
                    <td data-label="Status"><span className="pill" style={{ fontSize: 12, whiteSpace: 'nowrap' }}>{STATUSES[r.p.status] || STATUSES[0]}</span></td>
                    <td className="right num" data-label="Tilbud inkl. moms">{r.total > 0 ? fmt(r.total) : <span className="muted">—</span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <div className="card-head">
          <h2 className="h2">Kundeoplysninger</h2>
          <div className="row" style={{ gap: 8 }}>
            <button className="btn btn-sm btn-ghost" disabled={idx <= 0} onClick={() => setCurrentId(list[idx - 1].p.id)}>← Forrige</button>
            <span className="muted small num">{idx + 1} af {list.length}</span>
            <button className="btn btn-sm btn-ghost" disabled={idx >= list.length - 1} onClick={() => setCurrentId(list[idx + 1].p.id)}>Næste →</button>
          </div>
        </div>
        <div className="card-pad">
          <div className="grid g2">
            <TextField label="Navn" value={c.navn} onChange={set('navn')} />
            <TextField label="Projekt" value={c.projekt} onChange={set('projekt')} />
            <TextField label="E-mail" type="email" value={c.email} onChange={set('email')} />
            <TextField label="Telefon" type="tel" value={c.tlf} onChange={set('tlf')} />
            <TextField label="Adresse" value={c.adresse} onChange={set('adresse')} />
            <div className="field">
              <span className="label">Dato for henvendelse</span>
              <div className="num" style={{ minHeight: 44, display: 'flex', alignItems: 'center', borderBottom: '1px dashed var(--line)' }}>
                {fmtDate(henvendt)} <span className="muted xs" style={{ marginLeft: 8 }}>{mail ? '· da mailen kom ind' : '· da projektet blev oprettet'}</span>
              </div>
            </div>
            <SelectField label="Kilde" value={c.kilde} onChange={set('kilde')} options={KILDER} />
          </div>
          {mail ? (
            <div className="field">
              <span className="label">Kundens mail</span>
              <div className="tile" style={{ gap: 4 }}>
                <span className="small"><span className="muted">Fra:</span> {mail.from_name ? mail.from_name + ' <' + mail.from_email + '>' : mail.from_email}</span>
                <span className="small"><span className="muted">Emne:</span> {mail.subject || '(uden emne)'}</span>
                <span className="small"><span className="muted">Modtaget:</span> {fmtDate(mail.received_at, true)}</span>
                <div style={{ whiteSpace: 'pre-wrap', marginTop: 10, lineHeight: 1.55 }}>{mail.body || c.beskrivelse}</div>
              </div>
            </div>
          ) : (
            <Field label="Beskrivelse (fx noter fra telefonsamtale)">
              {(id) => <textarea id={id} className="textarea" rows={6} value={c.beskrivelse || ''} onChange={(e) => set('beskrivelse')(e.target.value)} />}
            </Field>
          )}
          <div className="row">
            <button className="btn btn-sm btn-ghost" style={{ color: 'var(--danger)' }}
              onClick={() => { if (confirm('Slet projektet "' + (c.projekt || '') + '"? Det kan ikke fortrydes.')) deleteProject(project.id); }}>
              Slet projekt
            </button>
          </div>
        </div>
      </section>

      <section className="card">
        <CardHead title="Indbakke">{mails.filter((m) => !m.project_id).length} uden projekt</CardHead>
        <div className="card-pad">
          <p className="muted small" style={{ margin: 0 }}>
            Videresend værkstedets mails til en indgående-mail-tjeneste (fx Postmark, Mailgun eller CloudMailin) og sæt webhook-adressen nedenfor. Hver mail bliver til en henvendelse.
          </p>
          <div className="code">{hook}</div>
          <div className="row">
            <button className="btn btn-sm" onClick={copy}>{copied ? 'Kopieret ✓' : 'Kopiér webhook'}</button>
            <label className="row small" style={{ gap: 8 }}>
              <input type="checkbox" checked={ws.settings.inboxAuto !== false} onChange={(e) => updateSettings({ inboxAuto: e.target.checked })} />
              Opret projekt automatisk for hver ny mail
            </label>
          </div>
        </div>
        {mails.length === 0 ? (
          <p className="muted small" style={{ padding: '0 24px 24px', margin: 0 }}>Ingen mails endnu.</p>
        ) : (
          <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {mails.map((m) => (
              <li key={m.id} style={{ borderTop: '1px solid var(--line-soft)', padding: '14px 24px' }}>
                <div className="row between">
                  <button className="btn-link" style={{ background: 'none', border: 0, padding: 0, textAlign: 'left' }} onClick={() => setOpen(open === m.id ? null : m.id)} aria-expanded={open === m.id}>
                    <span className="strong">{m.from_name || m.from_email}</span>
                    <span className="muted"> · {m.subject || '(uden emne)'}</span>
                    <span className="muted xs"> · {new Date(m.received_at).toLocaleString('da-DK', { dateStyle: 'short', timeStyle: 'short' })}</span>
                  </button>
                  {m.project_id ? (
                    <button className="btn btn-sm btn-ghost" onClick={() => setCurrentId(m.project_id)}>Åbn {nameOf(m.project_id) || 'projekt'}</button>
                  ) : (
                    <button className="btn btn-sm" onClick={() => createFromMail(m)}>Opret henvendelse</button>
                  )}
                </div>
                {open === m.id && <p className="small" style={{ whiteSpace: 'pre-wrap', margin: '10px 0 0' }}>{m.body}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
