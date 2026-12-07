// 03 Prisliste: faste priser for moduler, fronter (modeller pr. m²), tilsætninger, gavle og sokler.
import { KATS, MODUL_GRUPPER, GRUPPE_INFO, reolFag, uid } from '../lib/defaults.js';
import { fmt, num } from '../lib/calc.js';
import { SectionHead, CardHead, TextField, TrashIcon } from '../components/ui.jsx';
import { Felt } from '../components/Mappe.jsx';

const cell = (value, onChange, label, numeric) => (
  <input className={'input cell' + (numeric ? ' numeric' : '')} aria-label={label} value={value ?? ''} inputMode={numeric ? 'decimal' : undefined}
    onChange={(e) => onChange(e.target.value)} />
);

export default function Prisliste({ ws, updateWs, updateSettings }) {
  const st = ws.settings;
  const setArr = (key, id, patch) => updateWs((w) => ({ ...w, [key]: w[key].map((x) => (x.id === id ? { ...x, ...patch } : x)) }));
  const addTo = (key, obj) => updateWs((w) => ({ ...w, [key]: [...w[key], obj] }));
  const delFrom = (key, id) => updateWs((w) => ({ ...w, [key]: w[key].filter((x) => x.id !== id) }));
  const s = (k) => (v) => updateSettings({ [k]: v });
  const exModul = ws.prices.find((p) => p.id === 'u60l1') || ws.prices.find((p) => p.kat === 'modul');
  const grupper =[...new Set([...MODUL_GRUPPER, ...ws.prices.filter((p) => p.kat === 'modul').map((p) => p.gruppe || 'Underskabe')])];

  return (
    <>
      <SectionHead del="3" title="Prisliste" lead="Faste priser pr. element. Materialet ganges på som en faktor, og fronter prissættes pr. m² efter model." />

      <section className="card">
        <CardHead title="Materialer">Faktor ganges på grundprisen</CardHead>
        <div className="scroll">
          <table className="tbl">
            <thead><tr><th>Farve</th><th>Navn</th><th>Note</th><th className="right">Faktor</th><th /></tr></thead>
            <tbody>
              {ws.materials.map((m) => (
                <tr key={m.id}>
                  <td><input type="color" aria-label={'Farve for ' + m.navn} value={m.swatch || '#cccccc'} onChange={(e) => setArr('materials', m.id, { swatch: e.target.value })} style={{ width: 36, height: 32, border: 0, background: 'none' }} /></td>
                  <td>{cell(m.navn, (v) => setArr('materials', m.id, { navn: v }), 'Navn')}</td>
                  <td>{cell(m.note, (v) => setArr('materials', m.id, { note: v }), 'Note')}</td>
                  <td style={{ width: 110 }}>{cell(m.faktor, (v) => setArr('materials', m.id, { faktor: v }), 'Faktor', true)}</td>
                  <td><button className="btn-icon" aria-label={'Slet ' + m.navn} onClick={() => delFrom('materials', m.id)}><TrashIcon /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="card-pad"><button className="btn btn-sm" onClick={() => addTo('materials', { id: uid('mat'), navn: 'Nyt materiale', faktor: '1', note: '', swatch: '#cccccc' })}>+ Materiale</button></div>
      </section>

      <section className="card">
        <CardHead title="Frontmodeller">Faktor ganges på modulets pris (moduler med låger/skuffer) og på grundprisen pr. m² for løse fronter</CardHead>
        <div className="scroll">
          <table className="tbl">
            <thead><tr><th>Model</th><th>Beskrivelse</th><th className="right">Faktor</th><th className="right">Løs front kr. pr. m²</th><th className="right">{exModul?.navn || 'Modul'}</th><th /></tr></thead>
            <tbody>
              {ws.front_models.map((m) => (
                <tr key={m.id}>
                  <td>{cell(m.navn, (v) => setArr('front_models', m.id, { navn: v }), 'Model')}</td>
                  <td>{cell(m.note, (v) => setArr('front_models', m.id, { note: v }), 'Beskrivelse')}</td>
                  <td style={{ width: 110 }}>{cell(m.faktor, (v) => setArr('front_models', m.id, { faktor: v }), 'Faktor', true)}</td>
                  <td className="right num muted" style={{ width: 140 }}>{fmt(num(st.frontM2) * num(m.faktor))}</td>
                  <td className="right num muted" style={{ width: 160 }} title="Eksempel: modulets pris × frontfaktor (før materiale)">{fmt(num(exModul?.pris) * num(m.faktor))}</td>
                  <td><button className="btn-icon" aria-label={'Slet ' + m.navn} onClick={() => delFrom('front_models', m.id)}><TrashIcon /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="card-pad">
          <div className="row">
            <button className="btn btn-sm" onClick={() => addTo('front_models', { id: uid('fm'), navn: 'Ny model', note: '', faktor: '1' })}>+ Frontmodel</button>
            <div style={{ width: 200 }}><TextField label="Grundpris låge pr. m²" numeric unit="kr." value={st.frontM2} onChange={s('frontM2')} /></div>
            <div style={{ width: 160 }}><TextField label="Fuge pr. kant" numeric unit="mm" value={st.fuge} onChange={s('fuge')} /></div>
          </div>
        </div>
      </section>

      <section className="card">
        <CardHead title="Moduler">Mål i mm: bredde × højde × dybde</CardHead>
        <div className="scroll">
          <table className="tbl">
            <thead>
              <tr><th>Navn</th><th className="right">B</th><th className="right">H</th><th className="right">D</th><th className="right">Låger</th><th className="right">Skuffer</th><th className="right" title="Skuffer ved siden af hinanden">Skuffefag</th><th className="right">Pris kr.</th><th /></tr>
            </thead>
            {grupper.map((g) => (
              <tbody key={g}>
                <tr>
                  <td colSpan={9} style={{ background: 'var(--bg)', paddingTop: 14 }}>
                    <div className="row between">
                      <span className="eyebrow" style={{ color: 'var(--ink)' }}>{g}</span>
                      {(() => {
                        const gi = GRUPPE_INFO[g] || { ental: g, h: '800', laager: '1' };
                        return <button className="btn btn-sm btn-ghost" onClick={() => addTo('prices', { id: uid('m'), kat: 'modul', gruppe: g, navn: gi.ental + ' ny', enhed: 'stk', pris: '0', b: '600', h: gi.h, d: gi.d || '580', skuffer: '0', laager: gi.laager })}>+ {gi.ental}</button>;
                      })()}
                    </div>
                  </td>
                </tr>
                {ws.prices.filter((p) => p.kat === 'modul' && (p.gruppe || 'Underskabe') === g).map((p) => {
                  const u = (f) => (v) => setArr('prices', p.id, { [f]: v });
                  return (
                    <tr key={p.id}>
                      <td style={{ minWidth: 220 }}>{cell(p.navn, u('navn'), 'Navn')}</td>
                      <td style={{ width: 80 }}>{cell(p.b, u('b'), 'Bredde', true)}</td>
                      <td style={{ width: 80 }}>{cell(p.h, u('h'), 'Højde', true)}</td>
                      <td style={{ width: 80 }}>{cell(p.d, u('d'), 'Dybde', true)}</td>
                      <td style={{ width: 70 }}>{cell(p.laager, u('laager'), 'Låger', true)}</td>
                      <td style={{ width: 70 }}>{cell(p.skuffer, u('skuffer'), 'Skuffer', true)}</td>
                      <td style={{ width: 80 }}>{cell(p.skFag || '1', u('skFag'), 'Skuffefag', true)}</td>
                      <td style={{ width: 110 }}>{cell(p.pris, u('pris'), 'Pris', true)}</td>
                      <td><button className="btn-icon" aria-label={'Slet ' + p.navn} onClick={() => delFrom('prices', p.id)}><TrashIcon /></button></td>
                    </tr>
                  );
                })}
              </tbody>
            ))}
          </table>
        </div>
      </section>

      <section className="card">
        <CardHead title="Bogreoler">Variabel længde · prisen er pr. fag · fag = væglængde ÷ fagbredde, rundet op</CardHead>
        <div className="scroll">
          <table className="tbl">
            <thead><tr><th>Navn</th><th className="right">Fagbredde mm</th><th className="right">Pris pr. fag kr.</th><th className="right">Eksempel 1000 mm</th><th /></tr></thead>
            <tbody>
              {ws.prices.filter((p) => p.kat === 'reol').map((p) => {
                const u = (f) => (v) => setArr('prices', p.id, { [f]: v });
                const n = reolFag(1000, p.fagB);
                return (
                  <tr key={p.id}>
                    <td style={{ minWidth: 220 }}>{cell(p.navn, u('navn'), 'Navn')}</td>
                    <td style={{ width: 130 }}>{cell(p.fagB, u('fagB'), 'Fagbredde', true)}</td>
                    <td style={{ width: 130 }}>{cell(p.pris, u('pris'), 'Pris pr. fag', true)}</td>
                    <td className="right num muted" style={{ width: 170 }}>{n} fag = {fmt(n * num(p.pris))}</td>
                    <td><button className="btn-icon" aria-label={'Slet ' + p.navn} onClick={() => delFrom('prices', p.id)}><TrashIcon /></button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="card-pad"><button className="btn btn-sm" onClick={() => addTo('prices', { id: uid('r'), kat: 'reol', navn: 'Ny bogreol', enhed: 'fag', pris: '0', fagB: '500' })}>+ Bogreol</button></div>
      </section>

      {KATS.filter((k) => k.id !== 'modul' && k.id !== 'reol').map((k) => {
        const rows = ws.prices.filter((p) => p.kat === k.id);
        const isModul = k.id === 'modul', isFront = k.id === 'front';
        return (
          <section className="card" key={k.id}>
            <CardHead title={k.navn}>{isFront ? 'Standardmål – prisen kommer fra modellen' : rows.length + ' elementer'}</CardHead>
            <div className="scroll">
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Navn</th>
                    {!isFront && <th>Enhed</th>}
                    {(isModul || isFront) && <><th className="right">H mm</th><th className="right">B mm</th></>}
                    {isModul && <><th className="right">D mm</th><th className="right">Skuffer</th></>}
                    {!isFront && <th className="right">Pris kr.</th>}
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((p) => {
                    const u = (f) => (v) => setArr('prices', p.id, { [f]: v });
                    return (
                      <tr key={p.id}>
                        <td style={{ minWidth: 200 }}>{cell(p.navn, u('navn'), 'Navn')}</td>
                        {!isFront && (
                          <td style={{ width: 90 }}>
                            <select className="select" aria-label="Enhed" value={p.enhed} onChange={(e) => u('enhed')(e.target.value)}>
                              <option value="stk">stk</option><option value="lbm">lbm</option><option value="m²">m²</option>
                            </select>
                          </td>
                        )}
                        {(isModul || isFront) && <><td style={{ width: 90 }}>{cell(p.h, u('h'), 'Højde', true)}</td><td style={{ width: 90 }}>{cell(p.b, u('b'), 'Bredde', true)}</td></>}
                        {isModul && <><td style={{ width: 90 }}>{cell(p.d, u('d'), 'Dybde', true)}</td><td style={{ width: 80 }}>{cell(p.skuffer, u('skuffer'), 'Skuffer', true)}</td></>}
                        {!isFront && <td style={{ width: 120 }}>{cell(p.pris, u('pris'), 'Pris', true)}</td>}
                        <td><button className="btn-icon" aria-label={'Slet ' + p.navn} onClick={() => delFrom('prices', p.id)}><TrashIcon /></button></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="card-pad">
              <button className="btn btn-sm" onClick={() => addTo('prices', { id: uid(k.id[0]), kat: k.id, navn: 'Nyt element', enhed: 'stk', pris: isFront ? '0' : '1000', ...(isModul || isFront ? { h: '720', b: '600' } : {}) })}>+ {k.navn.replace(/er$|e$/, '')}</button>
            </div>
          </section>
        );
      })}

      <section className="card">
        <CardHead title="Satser" />
        <div className="card-pad">
          <div className="grid g5">
            <TextField label="Timepris" numeric unit="kr." value={st.timepris} onChange={s('timepris')} />
            <TextField label="Montagetimer" numeric unit="t" value={st.montageTimer} onChange={s('montageTimer')} />
            <TextField label="Levering" numeric unit="kr." value={st.levering} onChange={s('levering')} />
            <TextField label="Avance" numeric unit="%" value={st.avance} onChange={s('avance')} />
            <TextField label="Moms" numeric unit="%" value={st.moms} onChange={s('moms')} />
          </div>
        </div>
      </section>

      <section className="card">
        <CardHead title="Forside i tilbuddet">Dit logo og navn på forsiden og look-siden. Forsidebilledet vælges pr. projekt under Tilbud.</CardHead>
        <div className="card-pad">
          <div className="grid g2">
            <div className="field">
              <span className="label">Logo (gerne PNG med gennemsigtig baggrund)</span>
              <Felt path={st.logo} onSet={(v) => updateSettings({ logo: v })} mappe="firma" className="logo-felt" label="Indsæt logo" fit="contain" png />
            </div>
            <div className="stack" style={{ gap: 14 }}>
              <TextField label="Navn på forsiden" placeholder={st.firma} value={st.forsideNavn} onChange={s('forsideNavn')} />
              <TextField label="Undertitel" value={st.forsideUndertitel} onChange={s('forsideUndertitel')} />
              <TextField label="Lille tekst, venstre" value={st.forsideTekstV} onChange={s('forsideTekstV')} />
              <TextField label="Lille tekst, højre" value={st.forsideTekstH} onChange={s('forsideTekstH')} />
            </div>
          </div>
        </div>
      </section>

      <section className="card">
        <CardHead title="Firmaoplysninger">Vises på tilbud og faktura</CardHead>
        <div className="card-pad">
          <div className="grid g2">
            <TextField label="Firmanavn" value={st.firma} onChange={s('firma')} />
            <TextField label="Adresse og CVR" value={st.firmaInfo} onChange={s('firmaInfo')} />
            <TextField label="Kontakt" value={st.firmaKontakt} onChange={s('firmaKontakt')} />
            <TextField label="Bankoplysninger" value={st.bank} onChange={s('bank')} />
            <TextField label="Overskrift nederst på tilbud" value={st.docOverskrift} onChange={s('docOverskrift')} />
            <TextField label="Tekst nederst på tilbud" value={st.docTekst} onChange={s('docTekst')} />
          </div>
        </div>
      </section>
    </>
  );
}
