// Modtager kundemails og lægger dem i henvendelses-indbakken.
//
// Opsætning: peg din mailudbyders "inbound webhook" (fx Postmark, Mailgun,
// Cloudmailin eller en Gmail-videresendelse via Zapier/Make) på
//   https://<projekt-ref>.supabase.co/functions/v1/inbound-email?token=<inbox_token>
// Tokenet står i appen under Kunde › Indbakke.
//
// Deploy:  supabase functions deploy inbound-email --no-verify-jwt
import { createClient } from 'npm:@supabase/supabase-js@2';

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
);

// Læser de mest almindelige felter fra Postmark, Mailgun, Cloudmailin og simpel JSON.
function parse(body: Record<string, any>) {
  const fromRaw: string =
    body.From ?? body.from ?? body.sender ?? body.envelope?.from ?? body.headers?.from ?? '';
  const m = /^\s*"?([^"<]*)"?\s*<([^>]+)>/.exec(fromRaw);
  return {
    from_name: body.FromName ?? body.from_name ?? (m ? m[1].trim() : '') ?? '',
    from_email: body.FromFull?.Email ?? body.from_email ?? (m ? m[2] : fromRaw),
    subject: body.Subject ?? body.subject ?? body.headers?.subject ?? '(uden emne)',
    body: body.TextBody ?? body['body-plain'] ?? body.plain ?? body.text ?? body.body ?? ''
  };
}

const customerFromMail = (m: ReturnType<typeof parse>) => {
  const phone = (m.body.match(/(\+45\s?)?\d{2}\s?\d{2}\s?\d{2}\s?\d{2}/) ?? [''])[0].trim();
  return {
    navn: m.from_name || m.from_email, email: m.from_email, tlf: phone, adresse: '',
    projekt: m.subject, kilde: 'E-mail',
    henvendt: new Date().toISOString(), // datoen hvor mailen kom ind – låst i appen
    beskrivelse: m.body.trim() // kundens mail, uændret
  };
};

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  const token = new URL(req.url).searchParams.get('token');
  if (!token) return new Response('Missing token', { status: 401 });

  const { data: ws } = await supabase
    .from('workspaces').select('id, owner_id, settings').eq('inbox_token', token).maybeSingle();
  if (!ws) return new Response('Unknown token', { status: 401 });

  let payload: Record<string, any> = {};
  const type = req.headers.get('content-type') ?? '';
  if (type.includes('application/json')) payload = await req.json();
  else payload = Object.fromEntries((await req.formData()).entries());

  const mail = parse(payload);
  let project_id: string | null = null;

  if (ws.settings?.inboxAuto !== false) {
    const { data: p, error } = await supabase.from('projects').insert({
      owner_id: ws.owner_id, workspace_id: ws.id, status: 0, customer: customerFromMail(mail), lines: []
    }).select('id').single();
    if (error) return new Response(error.message, { status: 500 });
    project_id = p.id;
  }

  const { error } = await supabase.from('inbox_mails').insert({ owner_id: ws.owner_id, workspace_id: ws.id, project_id, ...mail });
  if (error) return new Response(error.message, { status: 500 });
  return new Response('ok');
});
