// Reservas de sesiones de ottokols.es (actores y retrato personal). Configuración en netlify/lib/sesiones.js
//  GET  -> días y horas libres de las próximas semanas
//  POST -> reserva: guarda el hueco unos minutos y devuelve el enlace para pagar la señal.
//          Cuando Stripe avisa del pago (stripe-webhook), la reserva queda confirmada y os llega un correo a los dos.
// Para anular una reserva: en Firestore, borra su documento en sesiones_huecos y marca la reserva como cancelada.
const { db } = require('../lib/firestore');
const { permitir } = require('../lib/limite');
const { enviar, esc } = require('../lib/correo');
const C = require('../lib/sesiones');

const JSON_H = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
const resp = (code, obj) => ({ statusCode: code, headers: JSON_H, body: JSON.stringify(obj) });
const ms = (x) => (!x ? 0 : x.toDate ? x.toDate().getTime() : new Date(x).getTime());
const limpio = (s, n = 200) => String(s == null ? '' : s).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);

// Franjas (día + mañana/tarde) ocupadas por otras cosas: salidas, talleres, Navidad y reservas de aquí
async function ocupadas(fs) {
  const set = new Set();
  const ahora = Date.now();
  const [huecos, navidad, agenda] = await Promise.all([
    fs.collection('sesiones_huecos').get(),
    fs.collection('navidad_huecos').get().catch(() => ({ docs: [] })),
    require('./agenda').eventos(true, false).catch(() => []),
  ]);
  huecos.docs.forEach((d) => {
    const h = d.data();
    if (h.estado === 'confirmado' || ms(h.hasta) > ahora) set.add(d.id);
  });
  navidad.docs.forEach((d) => {
    const m = d.id.match(/_(\d{4}-\d{2}-\d{2})_(\d{2})(\d{2})$/);
    if (m) set.add(C.clave(m[1], `${m[2]}:${m[3]}`));
  });
  agenda.forEach((e) => {
    // Bloquea la franja en la que empieza y la de la tarde si acaba después de las 14:00
    const ini = C.enMadrid(new Date(e.inicio));
    const fin = C.enMadrid(new Date(e.fin));
    set.add(C.clave(ini.dia, ini.hora));
    if (fin.dia === ini.dia && fin.hora >= '14:00') set.add(C.clave(ini.dia, '16:00'));
  });
  C.BLOQUEOS.forEach((b) => {
    const [dia, parte] = String(b).split(' ');
    if (!parte || parte === 'mañana' || parte === 'manana') set.add(`${dia}_manana`);
    if (!parte || parte === 'tarde') set.add(`${dia}_tarde`);
  });
  return set;
}

function huecosLibres(tomadas) {
  const limite = Date.now() + C.MARGEN_H * 3600e3;
  const hoy = C.enMadrid(new Date()).dia;
  const out = [];
  for (let i = 0; i < C.SEMANAS * 7; i++) {
    const d = new Date(`${hoy}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() + i);
    const dia = d.toISOString().slice(0, 10);
    const horas = (C.HORARIO[d.getUTCDay()] || [])
      .filter((h) => C.madrid(dia, h).getTime() > limite)
      .filter((h) => !tomadas.has(C.clave(dia, h)));
    if (horas.length) out.push({ dia, horas });
  }
  return out;
}

function fechaLarga(dia, hora) {
  return C.madrid(dia, hora).toLocaleDateString('es-ES', { timeZone: 'Europe/Madrid', weekday: 'long', day: 'numeric', month: 'long' }) + ' a las ' + hora;
}

exports.handler = async (event) => {
  let fs;
  try { fs = db(); } catch (e) { return resp(503, { error: 'no-disponible' }); }

  if (event.httpMethod === 'GET') {
    try {
      const tipos = Object.fromEntries(Object.entries(C.TIPOS).map(([k, v]) => [k, v]));
      return resp(200, { libres: huecosLibres(await ocupadas(fs)), tipos, senal: C.SENAL, pagoDirecto: !!C.SENAL_URL });
    } catch (e) {
      console.error('sesiones GET', e);
      return resp(500, { error: 'error' });
    }
  }
  if (event.httpMethod !== 'POST') return resp(405, { error: 'metodo' });

  let d;
  try { d = JSON.parse(event.body || '{}'); } catch (e) { return resp(400, { error: 'datos' }); }
  if (d.web) return resp(200, { ok: true }); // campo trampa para bots

  const tipo = limpio(d.tipo, 30);
  const nombre = limpio(d.nombre, 80);
  const email = limpio(d.email, 120).toLowerCase();
  const dia = limpio(d.dia, 10);
  const hora = limpio(d.hora, 5);
  if (!C.TIPOS[tipo] || !nombre || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || d.acepta !== true) return resp(400, { error: 'faltan-datos' });
  if (!(await permitir(fs, event, 'sesiones', 8))) return resp(429, { error: 'demasiadas' });

  let tomadas;
  try { tomadas = await ocupadas(fs); } catch (e) { console.error('sesiones ocupadas', e); return resp(500, { error: 'error' }); }
  const libre = huecosLibres(tomadas).some((x) => x.dia === dia && x.horas.includes(hora));
  if (!libre) return resp(409, { error: 'ocupado' });

  const t = C.TIPOS[tipo];
  const ref = fs.collection('sesiones_reservas').doc();
  const k = C.clave(dia, hora);
  const directo = !!C.SENAL_URL;
  const hasta = new Date(Date.now() + (directo ? C.RETENER_MIN * 60e3 : 7 * 24 * 3600e3));
  const reserva = {
    tipo, sesion: t.nombre, precio: t.precio, senal: C.SENAL, nombre, email,
    telefono: limpio(d.telefono, 30), mensaje: limpio(d.mensaje, 1500), pagina: limpio(d.pagina, 60),
    dia, hora, hueco: k, estado: directo ? 'pendiente-pago' : 'solicitada', creada: new Date(),
  };
  try {
    await fs.runTransaction(async (tx) => {
      const h = await tx.get(fs.collection('sesiones_huecos').doc(k));
      if (h.exists) {
        const x = h.data();
        if (x.estado === 'confirmado' || ms(x.hasta) > Date.now()) throw Object.assign(new Error('ocupado'), { ocupado: true });
      }
      tx.set(fs.collection('sesiones_huecos').doc(k), { reserva: ref.id, estado: 'retenido', hasta });
      tx.set(ref, reserva);
    });
  } catch (e) {
    if (e.ocupado) return resp(409, { error: 'ocupado' });
    console.error('sesiones POST', e);
    return resp(500, { error: 'error' });
  }

  if (directo) {
    const u = new URL(C.SENAL_URL);
    u.searchParams.set('client_reference_id', 'sesion_' + ref.id);
    u.searchParams.set('prefilled_email', email);
    return resp(200, { ok: true, id: ref.id, pago: u.toString() });
  }

  // Sin enlace de pago configurado: aviso a Otto para que confirme y mande él el enlace
  try {
    const filas = [['Sesión', `${t.nombre} · ${t.desde ? 'desde ' : ''}${t.precio} €`], ['Cuándo', fechaLarga(dia, hora)],
      ['Nombre', nombre], ['Email', email], ['Teléfono', reserva.telefono], ['Mensaje', reserva.mensaje], ['Id', ref.id]].filter(([, v]) => v);
    await enviar({
      para: process.env.AVISO_OTTOKOLS || 'ottobkc@gmail.com',
      asunto: `Reserva de sesión · ${t.nombre} · ${fechaLarga(dia, hora)} · ${nombre}`,
      html: `<p>Nueva solicitud de sesión (el hueco queda guardado 7 días):</p><table cellpadding="4">${filas.map(([a, b]) => `<tr><td><b>${esc(a)}</b></td><td>${esc(b)}</td></tr>`).join('')}</table><p>Contesta a este correo para escribirle y mándale el enlace de la señal.</p>`,
      texto: filas.map(([a, b]) => `${a}: ${b}`).join('\n'),
      responderA: email, nombre: 'ottokols.es',
    });
  } catch (e) { console.warn('sesiones aviso', e.message); }
  return resp(200, { ok: true, id: ref.id });
};

// Lo usa stripe-webhook cuando llega el pago de una señal (client_reference_id = sesion_<id>)
exports.confirmarPago = async function (fs, id, pago) {
  const ref = fs.collection('sesiones_reservas').doc(id);
  const snap = await ref.get();
  if (!snap.exists) return null;
  const r = snap.data();
  await ref.set({ estado: 'confirmada', pagada: new Date(), pagoId: pago.id, importePagado: pago.importe }, { merge: true });
  await fs.collection('sesiones_huecos').doc(r.hueco).set({ reserva: id, estado: 'confirmado', hasta: null });
  const cuando = fechaLarga(r.dia, r.hora);
  const resto = r.precio - r.senal;
  const restoTxt = C.TIPOS[r.tipo] && C.TIPOS[r.tipo].desde ? 'El resto, según la sesión que cerremos.' : `El resto (${resto} €) se paga el día de la sesión.`;
  await enviar({
    para: r.email,
    asunto: `Tu sesión está reservada · ${cuando}`,
    html: `<p>¡Hola, ${esc(r.nombre)}!</p><p>Tu sesión de <b>${esc(r.sesion)}</b> queda reservada para el <b>${esc(cuando)}</b>. He recibido la señal de ${r.senal} €. ${esc(restoTxt)}</p><p>En los próximos días te escribo para preparar la sesión: el sitio, la ropa y lo que necesites. Si tienes cualquier duda, contesta a este correo o escríbeme por WhatsApp al 655 14 68 26.</p><p>Un abrazo,<br>Otto</p>`,
    texto: `¡Hola, ${r.nombre}!\n\nTu sesión de ${r.sesion} queda reservada para el ${cuando}. He recibido la señal de ${r.senal} €. ${restoTxt}\n\nEn los próximos días te escribo para preparar la sesión. Si tienes cualquier duda, contesta a este correo o escríbeme por WhatsApp al 655 14 68 26.\n\nUn abrazo,\nOtto`,
    responderA: process.env.AVISO_OTTOKOLS || 'ottobkc@gmail.com', nombre: 'Otto Kols',
  }).catch((e) => console.warn('sesiones correo cliente', e.message));
  return { ...r, cuando };
};
