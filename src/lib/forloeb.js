// Sagsforløb: hvornår hvert trin er nået, og rater (1. rate 50 % ved accept, restbeløb før levering).
// Gemmes i projektets customer-felt (customer.forloeb og customer.rater), så der ikke skal ændres i databasen.
import { ST, STATUSES } from './defaults.js';
import { computeProject } from './calc.js';

export const RATE1_PCT = 50;

export const forloebOf = (p) => p.customer?.forloeb || {};
export const raterOf = (p) => p.customer?.rater || {};
export const bruttoOf = (p, ws) => computeProject(p.lines, ws).totals.brutto;

/** Sæt status. Trinnet får dags dato, når sagen rykkes frem til det (henvendelse 2/12, overslag i dag 4/12 osv.).
 *  Rykkes sagen tilbage, slettes datoerne for de senere trin og ubetalte rater, der ikke længere gælder.
 *  Opretter fakturaen for 1. rate ved accept og 2. rate (slutrate) når projektet sættes i gang. */
export function withStatus(p, status, ws) {
  const now = new Date().toISOString();
  const prev = p.status || 0;
  const forloeb = { ...forloebOf(p) };
  for (const k of Object.keys(forloeb)) if (Number(k) > status) delete forloeb[k];
  if (status === 0) forloeb[0] ||= p.customer?.henvendt || p.created_at || now; // henvendelsen har sin egen dato
  else if (status > prev || !forloeb[status]) forloeb[status] = now;
  const rater = { ...raterOf(p) };
  if (status < ST.ACCEPTERET && rater[1] && !rater[1].betalt) delete rater[1];
  if (status < ST.PRODUKTION && rater[2] && !rater[2].betalt) delete rater[2];
  const brutto = Math.round(bruttoOf(p, ws));
  if (status >= ST.ACCEPTERET && !rater[1]) {
    rater[1] = { dato: now, beloeb: Math.round((brutto * RATE1_PCT) / 100), total: brutto, betalt: null };
  }
  if (status >= ST.PRODUKTION && !rater[2]) {
    const r1 = rater[1]?.beloeb || 0;
    rater[2] = { dato: now, beloeb: Math.max(0, brutto - r1), total: brutto, betalt: null };
  }
  return { ...p, status, customer: { ...p.customer, forloeb, rater } };
}

/** Ret datoen for et trin manuelt (yyyy-mm-dd fra datofeltet). Gemmes kl. 12, så tidszonen ikke flytter dagen. */
export function setTrinDato(p, i, ymd) {
  const forloeb = { ...forloebOf(p) };
  if (ymd) forloeb[i] = new Date(ymd + 'T12:00:00').toISOString();
  else if (i > 0) delete forloeb[i];
  return { ...p, customer: { ...p.customer, forloeb } };
}

export function setBetalt(p, nr, betalt) {
  const rater = { ...raterOf(p) };
  if (rater[nr]) rater[nr] = { ...rater[nr], betalt: betalt ? new Date().toISOString() : null };
  return { ...p, customer: { ...p.customer, rater } };
}

/** Næste skridt i forløbet, som tekst. */
export function naesteSkridt(p) {
  const s = p.status || 0, r = raterOf(p);
  if (s >= ST.LEVERET) return r[2] && !r[2].betalt ? 'Leveret – slutrate ikke registreret betalt' : 'Afsluttet';
  if (s >= ST.PRODUKTION) return r[2]?.betalt ? 'Klar til levering' : 'Slutrate skal betales før levering';
  if (s >= ST.ACCEPTERET) return r[1]?.betalt ? 'Kan sættes i gang' : 'Afventer betaling af 1. rate';
  return 'Næste: ' + STATUSES[s + 1];
}

export const fakturaNr = (p, nr) => 'F-' + new Date(raterOf(p)[nr]?.dato || Date.now()).getFullYear() + '-' + p.id.slice(0, 4).toUpperCase() + '-' + nr;
