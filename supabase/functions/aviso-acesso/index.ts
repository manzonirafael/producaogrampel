import { createClient } from 'npm:@supabase/supabase-js@2';
import { sendPush } from './webpush.ts';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const resp = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  try {
    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
    const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    const { data: u, error: eu } = await admin.auth.getUser(token);
    if (eu || !u?.user) return resp({ erro: 'sem login' }, 401);
    let corpo: Record<string, unknown> = {};
    try { corpo = await req.json(); } catch (_) { /* sem corpo */ }
    const teste = corpo.teste === true;

    const { data: quem } = await admin.from('perfis').select('nome,principal').eq('id', u.user.id).maybeSingle();
    if (!quem) return resp({ erro: 'sem perfil' }, 403);
    if (quem.principal && !teste) return resp({ ok: true, ignorado: 'principal' });
    if (teste && !quem.principal) return resp({ erro: 'só o principal' }, 403);

    const { data: seg, error: es } = await admin.from('app_segredos').select('nome,valor').in('nome', ['vapid_publica', 'vapid_privada']);
    if (es) return resp({ erro: 'segredos: ' + es.message }, 500);
    const pub = seg?.find((x) => x.nome === 'vapid_publica')?.valor, priv = seg?.find((x) => x.nome === 'vapid_privada')?.valor;
    if (!pub || !priv) return resp({ erro: 'sem chaves' }, 500);

    let alvo: string[] = [];
    if (teste) alvo = [u.user.id];
    else { const { data: ps } = await admin.from('perfis').select('id').eq('principal', true); alvo = (ps || []).map((p) => p.id); }
    if (!alvo.length) return resp({ ok: true, aparelhos: 0, enviados: 0 });
    const { data: subs, error: ei } = await admin.from('push_inscricoes').select('endpoint,inscricao').in('user_id', alvo);
    if (ei) return resp({ erro: 'inscrições: ' + ei.message }, 500);

    const quando = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' });
    const payload = JSON.stringify(teste
      ? { title: 'Grampel', body: 'Avisos de acesso ativados neste aparelho.', tag: 'grampel-teste' }
      : { title: 'Grampel', body: `${quem.nome} entrou no sistema às ${quando}.`, tag: 'grampel-acesso-' + u.user.id });

    const resultados = await Promise.all((subs || []).map(async (s) => {
      try {
        const r = await sendPush(s.inscricao as { endpoint: string; keys: { p256dh: string; auth: string } }, payload, pub, priv, 'mailto:contato@grampel.app');
        if (r.status === 404 || r.status === 410) await admin.from('push_inscricoes').delete().eq('endpoint', s.endpoint);
        return { servico: new URL(s.endpoint).host, status: r.status, detalhe: r.texto };
      } catch (e) { return { servico: new URL(s.endpoint).host, status: 0, detalhe: String(e).slice(0, 200) }; }
    }));
    const enviados = resultados.filter((r) => r.status >= 200 && r.status < 300).length;
    return resp({ ok: true, aparelhos: resultados.length, enviados, resultados });
  } catch (e) {
    return resp({ erro: String(e) }, 500);
  }
});
