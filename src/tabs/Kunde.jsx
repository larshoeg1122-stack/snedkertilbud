// 01 Kunde: kundeoplysninger og e-mail-indbakke koblet til "Henvendelse".
import { useState } from 'react';
import { KILDER } from '../lib/defaults.js';
import { supabaseUrl } from '../lib/supabase.js';
import { SectionHead, CardHead, TextField, SelectField, Field } from '../components/ui.jsx';

export default function Kunde({ project, projects, updateProject, deleteProject, mails, ws, updateSettings, createFromMail, setCurrentId }) {
  const c = project.customer || {};
  const set = (k) => (v) => updateProject(project.id, (p) => ({ ...p, customer: { ...p.customer, [k]: v } }));
  const [open, setOpen] = useState(null);
  const [copied, setCopied] = useState(false);
  const hook = `${supabaseUrl}/functions/v1/inbound-email?token=${ws.inbox_token}`;
  const nameOf = (id) => projects.find((p) => p.id === id)?.customer?.navn;

  const copy = async () => {
    try { await navigator.clipboard.writeText(hook); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* ignore */ }
  };

  return (
    <>
      <SectionHead del="1" title="Kunde & henvendelse" lead="Første kontakt med kunden. Mails til værkstedets indbakke lander automatisk her som nye henvendelser." />

      <section className="card">
        <CardHead title="Kundeoplysninger" />
        <div className="card-pad">
          <div className="grid g2">
            <TextField label="Navn" value={c.navn} onChange={set('navn')} />
            <TextField label="Projekt" value={c.projekt} onChange={set('projekt')} />
            <TextField label="E-mail" type="email" value={c.email} onChange={set('email')} />
            <TextField label="Telefon" type="tel" value={c.tlf} onChange={set('tlf')} />
            <TextField label="Adresse" value={c.adresse} onChange={set('adresse')} />
            <TextField label="Ønsket deadline" type="date" value={c.deadline} onChange={set('deadline')} />
            <SelectField label="Kilde" value={c.kilde} onChange={set('kilde')} options={KILDER} />
          </div>
          <Field label="Beskrivelse">
            {(id) => <textarea id={id} className="textarea" rows={4} value={c.beskrivelse || ''} onChange={(e) => set('beskrivelse')(e.target.value)} />}
          </Field>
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
