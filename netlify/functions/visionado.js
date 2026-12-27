// Visionado mensual (mirardespacio.es/visionado/ y /socios/visionado/). Los datos, en lib/visionados.js.
//
//  GET  (sin sesión)          -> {visionado:{id,inicio,conSalida,salida}} el próximo, sin el enlace
//  GET  (con sesión MD+)      -> además {voy, enlace (si va)}
//  GET  ?fotos=1 (MD+)        -> fotos del visionado. Socios: solo las que su autor deja publicar. Otto: todas.
//  GET  ?ajustes=1 (Otto)     -> {visionado, apuntados, salidas, retos}
//  POST {accion:'voy', valor}      (MD+)
//  POST {accion:'apuntarme', nombre, email, web}   sin cuenta: solo quien vino a esa salida, y si conSalida está activado
//  POST {accion:'guardar', inicio, enlace, salidaId, retoId, conSalida}   (Otto) crea o cambia el próximo
//  POST {accion:'anular'}          (Otto)
const { db, FieldValue, conLimite } = require('../lib/firestore');
const { usuarioDe } = require('../lib/cuentas');
const { permitir } = require('../lib/limite');
const V = require('../lib/visionados');

const res = (code, obj) => ({ statusCode: code, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }, body: JSON.stringify(obj) });
const limpio = (s, n) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);
const EMAIL = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/;
const ms = (t) => (t && t.toMillis ? t.toMillis() : t ? new Date(t).getTime() : 0);
const mini = (url, ancho) => String(url || '').replace('/image/upload/', `/image/upload/c_limit,w_${ancho},q_auto,f_auto/`);

async function apuntar(v, datos) {
  const ref = v.ref.collection('apuntados').doc(V.huella(datos.email));
  if ((await ref.get()).exists) return { yaEstaba: true };
  await ref.set({ ...datos, creado: FieldValue.serverTimestamp() });
  const salio = await conLimite(V.mandar('apuntado', v, datos), 6000);
  if (salio && v.enlace) await ref.update({ enlaceEn: FieldValue.serverTimestamp() });
  return { yaEstaba: false };
}

// ¿Vino a esa salida? Si en la lista ya hay gente marcada como «asistió», solo cuentan ellos.
async function vino(fs, salidaId, emails) {
  const [p, su] = await Promise.all([
    fs.collection('people').where('email', 'in', emails).get(), fs.collection('signups').where('eventId', '==', salidaId).get(),
  ]);
  const ids = p.docs.map((d) => d.id), lista = su.docs.map((d) => d.data());
  const pasada = lista.some((s) => s.attended);
  return lista.some((s) => ids.includes(s.personId) && (pasada ? s.attended : s.status !== 'espera' && s.status !== 'baja'));
}

async function fotosDe(fs, v, todas) {
  const ids = [v.salidaId, v.retoId].filter(Boolean);
  if (!ids.length) return [];
  const q = await fs.collection('fotos').where('refId', 'in', ids).get();
  return q.docs.map((d) => ({ id: d.id, ...d.data() }))
    .filter((f) => f.url && !f.archivada && f.comentario && (todas || f.publicable))
    // Primero la salida; dentro, por autor (así se habla de las dos o tres fotos de una persona seguidas)
    .sort((a, b) => (a.tipo === b.tipo ? 0 : a.tipo === 'salida' ? -1 : 1)
      || String(a.nombreMuro).localeCompare(String(b.nombreMuro), 'es') || ms(a.creada) - ms(b.creada))
    .map((f) => ({ id: f.id, nombre: f.nombreMuro || 'Anónimo', donde: f.refNombre || '', tipo: f.tipo, url: mini(f.url, 500), grande: mini(f.url, 2000),
      comentario: f.comentario, texto: f.texto || '', ...(todas ? { publicable: !!f.publicable } : {}) }));
}

exports.handler = async (event, context) => {
  try {
    const fs = db();
    const qs = event.queryStringParameters || {};
    const yo = await usuarioDe(event, context).catch(() => null);
    const v = await V.proximo(fs);

    if (event.httpMethod === 'GET') {
      if (qs.ajustes) {
        if (!yo || !yo.admin) return res(403, { error: 'no-admin' });
        const desde = new Date(Date.now() - 80 * 864e5).toISOString().slice(0, 10);
        const [ev, re, ap] = await Promise.all([
          fs.collection('events').where('date', '>=', desde).get(), fs.collection('retos').get(),
          v ? v.ref.collection('apuntados').get() : { docs: [] },
        ]);
        return res(200, {
          visionado: v && { id: v.id, inicio: v.inicio, enlace: v.enlace || '', salidaId: v.salidaId || '', retoId: v.retoId || '', conSalida: !!v.conSalida },
          apuntados: ap.docs.map((d) => d.data()).sort((a, b) => ms(a.creado) - ms(b.creado)).map((a) => ({ nombre: a.nombre, email: a.email, socio: !!a.socio })),
          salidas: ev.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => String(b.date).localeCompare(a.date)).map((e) => ({ id: e.id, nombre: [e.date, e.location || e.name].filter(Boolean).join(' · ') })),
          retos: re.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => String(b.inicio || '').localeCompare(String(a.inicio || ''))).slice(0, 6).map((r) => ({ id: r.id, nombre: r.titulo })),
        });
      }
      if (qs.fotos) {
        if (!yo || !yo.plus) return res(403, { error: 'solo-plus' });
        return res(200, { inicio: v ? v.inicio : null, fotos: v ? await fotosDe(fs, v, yo.admin && qs.fotos === 'todas') : [] });
      }
      const r = { visionado: v && { id: v.id, inicio: v.inicio, conSalida: !!(v.conSalida && v.salidaId), salida: v.salidaNombre || '' } };
      if (!v) return res(200, r);
      if (yo && yo.plus) {
        const a = await v.ref.collection('apuntados').doc(V.huella(yo.email)).get();
        r.voy = a.exists;
        if (a.exists) r.enlace = v.enlace || '';
      }
      return res(200, r);
    }
    if (event.httpMethod !== 'POST') return res(405, {});
    const b = JSON.parse(event.body || '{}');

    if (b.accion === 'guardar' || b.accion === 'anular') {
      if (!yo || !yo.admin) return res(403, { error: 'no-admin' });
      if (b.accion === 'anular') {
        if (!v) return res(400, { error: 'no-hay' });
        await fs.recursiveDelete(v.ref);
        return res(200, { ok: true });
      }
      const inicio = new Date(b.inicio || '');
      if (isNaN(inicio) || inicio < Date.now()) return res(400, { error: 'fecha' });
      const enlace = limpio(b.enlace, 300);
      if (enlace && !/^https:\/\/\S+$/.test(enlace)) return res(400, { error: 'enlace' });
      const datos = { inicio: inicio.toISOString(), enlace, salidaId: limpio(b.salidaId, 80), retoId: limpio(b.retoId, 80), conSalida: !!b.conSalida, salidaNombre: '' };
      if (datos.salidaId) {
        const e = await fs.collection('events').doc(datos.salidaId).get();
        if (!e.exists) return res(400, { error: 'salida' });
        datos.salidaNombre = e.data().location || e.data().name || '';
      }
      let avisados = 0;
      if (v) {
        await v.ref.update(datos);
        const nuevo = { ...v, ...datos };
        if (v.inicio !== datos.inicio) avisados = await V.mandarATodos('cambio', nuevo, FieldValue);
        else if (enlace && enlace !== v.enlace) avisados = await V.mandarATodos('enlace', nuevo, FieldValue);
      } else await fs.collection('visionados').doc().set({ ...datos, creado: FieldValue.serverTimestamp() });
      return res(200, { ok: true, avisados });
    }

    if (!v) return res(400, { error: 'no-hay' });

    if (b.accion === 'voy') {
      if (!yo || !yo.plus) return res(403, { error: 'solo-plus' });
      if (b.valor === false) { await v.ref.collection('apuntados').doc(V.huella(yo.email)).delete(); return res(200, { voy: false }); }
      await apuntar(v, { email: yo.email, nombre: yo.nombre || '', socio: true });
      return res(200, { voy: true, enlace: v.enlace || '' });
    }

    if (b.accion === 'apuntarme') {
      if (b.web) return res(200, { ok: true }); // casilla trampa para robots
      if (!(await permitir(fs, event, 'visionado', 6))) return res(429, { error: 'demasiadas' });
      const nombre = limpio(b.nombre, 60), email = limpio(b.email, 120).toLowerCase();
      if (!nombre || !EMAIL.test(email)) return res(400, { error: 'datos' });
      if (!v.conSalida || !v.salidaId) return res(403, { error: 'solo-plus' });
      // Se contesta lo mismo vengan o no: así nadie puede usar esto para saber quién viene a las salidas
      if (await vino(fs, v.salidaId, Array.from(new Set([email, limpio(b.email, 120)])))) await apuntar(v, { email, nombre });
      return res(200, { ok: true });
    }
    return res(400, { error: 'accion' });
  } catch (e) {
    console.error('visionado', e);
    return res(500, { error: 'servidor' });
  }
};
