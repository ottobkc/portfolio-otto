// Carta fotográfica a los Reyes (mirardespacio.es/reyes/). La página la llama directamente en ottokols.es
// (no por /api/f/) para que el límite por persona vea la IP de cada visitante y no la del reenvío.
//  GET  ?c=codigo            -> la carta pública: { nombre, texto, n, max, abierto }
//  POST { a: 'crear', nombre, texto, email? }  -> { codigo, clave }
//  POST { a: 'mia', clave }                    -> el carrete de su dueño (los deseos, solo desde el 6 de enero)
//  POST { a: 'deseo', c, texto, firma? }       -> { n }
//  POST { a: 'hecha', clave, id, ok }          -> marca una foto como hecha
//  POST { a: 'quitar', clave, id }             -> borra un deseo
//  POST { a: 'avisos', clave, email }          -> pone o quita (email vacío) los avisos por correo
//  POST { a: 'borrar', clave }                 -> borra la carta entera
//  POST { a: 'denunciar', c }                  -> avisa a Otto; con 3 avisos se oculta sola
//  POST { a: 'moderar', c, t, oculta }         -> desde el enlace firmado del correo de Otto
const crypto = require('crypto');
const { db } = require('../lib/firestore');
const { permitir } = require('../lib/limite');
const { enviar, esc, remitente } = require('../lib/correo');
const R = require('../lib/reyes');

const ORIGENES = /^https:\/\/((www\.)?mirardespacio\.es|([a-z0-9-]+--)?mirar-despacio\.netlify\.app)$/;
const res = (statusCode, o) => ({ statusCode, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }, body: JSON.stringify(o) });
const limpio = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const emailValido = (e) => e.length <= 120 && /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]{2,}$/.test(e);

// Filtro de insultos y de publicidad (enlaces, correos, teléfonos). No es perfecto: por eso además
// se puede borrar cada deseo y denunciar cada carta.
const plano = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[013457@$]/g, (c) => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's' }[c]));
const FEAS = /(^|[^a-z])(put[ao]s?|put[oa]n(es)?|hij[oa]s? de put[ao]|hijoputas?|gilipollas|subnormal(es)?|imbecil(es)?|retrasad[oa]s?|mierdas?|cabron(a|as|es)?|zorr(on|ones)|maric(a|as|on|ones)|bolleras?|sudacas?|negratas?|moracos?|follar\w*|follad\w*|pollas?|cono de tu|chup[ao]mela|suicidat\w*|matate|muerete|porno|onlyfans|fuck\w*|bitch\w*|nigg\w+|faggots?|nazis?|hitler)(?![a-z])/;
const ENLACE = /(https?:|www\.|\b[a-z0-9-]+\.(com|net|org|app|gg|xyz|tk|ru)\b|\S+@\S+\.\S+|(\+?\d[\s.-]?){9,})/i;
const problema = (...s) => (s.some((x) => FEAS.test(plano(x))) ? 'palabra' : s.some((x) => ENLACE.test(x)) ? 'enlace' : null);

const PALABRAS = ('niebla charco farola esquina sombra anden balcon toldo portal azotea reflejo silueta contraluz verja adoquin paraguas ' +
  'bufanda kiosco tranvia plaza fuente buzon persiana ventana escalera tejado cornisa banco acera semaforo mercado puente').split(' ');
const azar = (a) => a[crypto.randomInt(a.length)];
const nuevaClave = () => `${azar(PALABRAS)}-${azar(PALABRAS)}-${crypto.randomInt(1000, 10000)}`;
const LETRAS = 'abcdefghjkmnpqrstuvwxyz23456789';
const nuevoCodigo = (nombre) => {
  const s = nombre.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 14).replace(/-+$/, '');
  return `${s || 'carta'}-${Array.from({ length: 4 }, () => azar(LETRAS)).join('')}`;
};
const CODIGO = /^[a-z0-9]+(-[a-z0-9]+)*$/;

async function porClave(fs, event, clave) {
  clave = limpio(clave, 40).toLowerCase().replace(/\s+/g, '-');
  if (!/^[a-z]+-[a-z]+-\d{4}$/.test(clave)) return null;
  const q = await fs.collection('reyes').where('clave', '==', clave).limit(1).get();
  if (!q.empty) return q.docs[0];
  // Solo cuentan los fallos: quien prueba claves a ciegas se queda fuera enseguida
  if (!await permitir(fs, event, 'reyes-fallos', 30)) throw Object.assign(new Error('lento'), { lento: true });
  return null;
}
function carrete(doc) {
  const c = doc.data(), rev = R.revelado();
  return {
    codigo: doc.id, nombre: c.nombre, texto: c.texto, clave: c.clave, n: c.deseos.length, max: R.MAX, revelado: rev,
    avisos: !!c.email, oculta: !!c.oculta,
    ...(rev ? { deseos: c.deseos.map(({ id, t, f, ok }) => ({ id, t, f, ok: !!ok })) } : {}),
  };
}

async function atender(event) {
  try {
    const fs = db();
    const col = fs.collection('reyes');
    if (event.httpMethod === 'GET') {
      const c = limpio((event.queryStringParameters || {}).c, 24);
      if (!c) return res(200, { abierto: R.abierto(), revelado: R.revelado() });
      const s = CODIGO.test(c) ? await col.doc(c).get() : null;
      if (!s || !s.exists || s.data().oculta) return res(404, { error: 'no-existe' });
      const d = s.data();
      return res(200, { nombre: d.nombre, texto: d.texto, n: d.deseos.length, max: R.MAX, abierto: R.abierto(), revelado: R.revelado() });
    }
    if (event.httpMethod !== 'POST') return res(405, {});
    let b;
    try { b = JSON.parse(event.body || '{}') || {}; } catch (e) { return res(400, { error: 'datos' }); }

    if (b.a === 'crear') {
      if (b.web) return res(400, { error: 'datos' });               // casilla trampa para robots
      if (!R.abierto()) return res(403, { error: 'cerrado' });
      const nombre = limpio(b.nombre, 24), texto = limpio(b.texto, 180), email = limpio(b.email, 121).toLowerCase();
      if (!nombre || texto.length < 3) return res(400, { error: 'faltan' });
      if (email && !emailValido(email)) return res(400, { error: 'email' });
      const p = problema(nombre, texto);
      if (p) return res(400, { error: p });
      if (!await permitir(fs, event, 'reyes-crear', 40)) return res(429, { error: 'lento' });
      let codigo, clave;
      for (let i = 0; ; i++) {
        codigo = nuevoCodigo(nombre); clave = nuevaClave();
        if (!(await col.where('clave', '==', clave).limit(1).get()).empty) continue;
        try {
          await col.doc(codigo).create({ nombre, texto, clave, creada: new Date(), deseos: [], email: email || null,
            nuevos: 0, pendiente: false, avisoEn: 0, avisoReyes: false, denuncias: 0, oculta: false });
          break;
        } catch (e) { if (i > 4 || e.code !== 6) throw e; }          // 6 = ese código ya existe
      }
      if (email) {
        try {
          if (await R.hayCupo(fs)) await enviar(R.correo('creada', { nombre, clave, email, deseos: [] }, codigo));
        } catch (e) { console.error('reyes correo', e.message); }
      }
      return res(200, { codigo, clave });
    }

    if (b.a === 'deseo') {
      if (b.web) return res(400, { error: 'datos' });
      const c = limpio(b.c, 24), t = limpio(b.texto, 110), f = limpio(b.firma, 24);
      if (!CODIGO.test(c)) return res(404, { error: 'no-existe' });
      if (t.length < 3) return res(400, { error: 'faltan' });
      const p = problema(t, f);
      if (p) return res(400, { error: p });
      if (!await permitir(fs, event, 'reyes-deseo', 80) || !await permitir(fs, event, 'reyes-deseo-' + c, 6)) return res(429, { error: 'lento' });
      const ref = col.doc(c);
      const r = await fs.runTransaction(async (tx) => {
        const s = await tx.get(ref);
        if (!s.exists || s.data().oculta) return { error: 'no-existe', st: 404 };
        const d = s.data();
        if (d.deseos.length >= R.MAX) return { error: 'lleno', st: 409 };
        const deseos = [...d.deseos, { id: crypto.randomBytes(5).toString('hex'), t, f, en: Date.now(), ok: false }];
        tx.update(ref, { deseos, ...(d.email ? { nuevos: (d.nuevos || 0) + 1, pendiente: true } : {}) });
        return { n: deseos.length, email: !!d.email };
      });
      if (r.error) return res(r.st, { error: r.error });
      if (r.email) await R.avisar(fs, ref).catch((e) => console.error('reyes aviso', e.message));
      return res(200, { n: r.n });
    }

    if (b.a === 'denunciar') {
      const c = limpio(b.c, 24);
      if (!CODIGO.test(c)) return res(404, { error: 'no-existe' });
      if (!await permitir(fs, event, 'reyes-denuncia-' + c, 1, 1440)) return res(200, { ok: true });   // una por persona y día
      const ref = col.doc(c);
      const d = await fs.runTransaction(async (tx) => {
        const s = await tx.get(ref);
        if (!s.exists) return null;
        const n = (s.data().denuncias || 0) + 1;
        tx.update(ref, { denuncias: n, ...(n === 3 ? { oculta: true } : {}) });
        return { ...s.data(), denuncias: n };
      });
      const para = process.env.AVISO_A || remitente();
      if (d && para && (d.denuncias === 1 || d.denuncias === 3)) {
        const url = `${R.WEB}${c}/#moderar=${R.firma(c)}`;
        const que = d.denuncias === 3 ? 'Lleva 3 avisos y se ha ocultado sola.' : 'Sigue publicada hasta que la mires.';
        await enviar({ para, asunto: `Carta a los Reyes: alguien ha avisado de «${d.nombre}»`,
          texto: `${que}\n\n${d.nombre}: quiero fotografiar ${d.texto}\n\nOcultarla o dejarla: ${url}`,
          html: `<p>${que}</p><p><strong>${esc(d.nombre)}</strong>: quiero fotografiar ${esc(d.texto)}</p><p><a href="${url}">Ocultarla o dejarla</a></p>` }).catch(() => {});
      }
      return res(200, { ok: true });
    }

    if (b.a === 'moderar') {
      const c = limpio(b.c, 24);
      if (!CODIGO.test(c) || !R.firmaValida(c, b.t)) return res(403, { error: 'firma' });
      const s = await col.doc(c).get();
      if (!s.exists) return res(404, { error: 'no-existe' });
      if (typeof b.oculta === 'boolean') await s.ref.update({ oculta: b.oculta, denuncias: b.oculta ? s.data().denuncias : -1000 });
      return res(200, { nombre: s.data().nombre, texto: s.data().texto, oculta: typeof b.oculta === 'boolean' ? b.oculta : !!s.data().oculta });
    }

    // Lo que sigue es solo para quien tiene la clave de su carta
    if (!['mia', 'hecha', 'quitar', 'avisos', 'borrar'].includes(b.a)) return res(400, { error: 'accion' });
    const doc = await porClave(fs, event, b.clave);
    if (!doc) return res(404, { error: 'clave' });
    if (b.a === 'borrar') { await doc.ref.delete(); return res(200, { ok: true }); }
    if (b.a === 'avisos') {
      if (R.revelado()) return res(403, { error: 'cerrado' });
      const email = limpio(b.email, 121).toLowerCase();
      if (email && !emailValido(email)) return res(400, { error: 'email' });
      await doc.ref.update({ email: email || null, nuevos: 0, pendiente: false, avisoReyes: false });
    }
    if (b.a === 'hecha' || b.a === 'quitar') {
      if (!R.revelado()) return res(403, { error: 'pronto' });
      await fs.runTransaction(async (tx) => {
        const d = (await tx.get(doc.ref)).data();
        tx.update(doc.ref, { deseos: b.a === 'quitar' ? d.deseos.filter((x) => x.id !== b.id)
          : d.deseos.map((x) => (x.id === b.id ? { ...x, ok: !!b.ok } : x)) });
      });
    }
    return res(200, carrete(b.a === 'mia' ? doc : await doc.ref.get()));
  } catch (e) {
    if (e.lento) return res(429, { error: 'lento' });
    console.error('reyes', e);
    return res(500, { error: 'servidor' });
  }
}

exports.handler = async (event) => {
  const o = (event.headers || {}).origin || '';
  const r = event.httpMethod === 'OPTIONS' ? { statusCode: 204, headers: {}, body: '' } : await atender(event);
  Object.assign(r.headers, {
    'Access-Control-Allow-Origin': ORIGENES.test(o) ? o : 'https://mirardespacio.es',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', Vary: 'Origin',
  });
  return r;
};
