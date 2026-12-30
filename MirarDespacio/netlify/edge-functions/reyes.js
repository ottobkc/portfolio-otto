// Vista previa de cada carta a los Reyes al compartir el enlace (WhatsApp, Instagram, etc.):
// pone el nombre en el título y evita que las cartas de la gente salgan en Google.
// Si algo falla, sale la página normal.
const API = 'https://ottokols.es/.netlify/functions/reyes?c=';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export default async (request, context) => {
  const m = new URL(request.url).pathname.match(/^\/reyes\/([a-z0-9-]{3,24})\/?$/);
  const res = await context.next();
  if (!m || !(res.headers.get('content-type') || '').includes('text/html')) return res;
  let c = null;
  try {
    const r = await fetch(API + m[1], { signal: AbortSignal.timeout(2500) });
    if (r.ok) c = await r.json();
  } catch (e) { console.error('reyes', e.message); }
  let html = (await res.text()).replace('</head>', '  <meta name="robots" content="noindex">\n</head>');
  if (c && c.nombre) {
    const t = esc(`La carta fotográfica de ${c.nombre} a los Reyes`);
    const d = esc(`Este año quiere fotografiar ${c.texto}. Déjale un deseo en el carrete.`);
    const pon = (re, v) => { html = html.replace(re, (_, a, b) => a + v + b); };
    pon(/(<title>)[^<]*(<\/title>)/, t);
    pon(/(<meta property="og:title" content=")[^"]*(")/, t);
    pon(/(<meta name="description" content=")[^"]*(")/, d);
    pon(/(<meta property="og:description" content=")[^"]*(")/, d);
    pon(/(<meta property="og:url" content=")[^"]*(")/, `https://mirardespacio.es/reyes/${m[1]}/`);
  }
  const h = new Headers(res.headers);
  h.delete('content-length'); h.delete('etag'); h.set('cache-control', 'public, max-age=0, must-revalidate');
  return new Response(html, { status: res.status, headers: h });
};

export const config = { path: '/reyes/*', onError: 'bypass' };
