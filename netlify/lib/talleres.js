// Lógica común de talleres, bonos regalo y Mirar Despacio+ (pagos por Stripe).
// Lo usan las funciones stripe-webhook (pagos) y talleres (plazas, bonos, canje).
const crypto = require('crypto');
const { normalizarUrl } = require('./stripe');
const { FieldValue } = require('./firestore');
const { enviar, esc, remitente } = require('./correo');
const { traerAlguien, tarjeta, fechaLarga, enlacesCalendario, aTexto } = require('./plantillas-salida');

const DATOS = 'https://mirardespacio.es/talleres-data.json';
const WEB = 'https://mirardespacio.es';
const ORIGENES = /^https:\/\/((www\.)?mirardespacio\.es|([a-z0-9-]+--)?mirar-despacio\.netlify\.app)$/;
const VALIDEZ_BONO_DIAS = 365;

function cabeceras(origen) {
  return {
    'Access-Control-Allow-Origin': ORIGENES.test(origen || '') ? origen : WEB,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json',
    Vary: 'Origin',
  };
}

const limpio = (v, max = 200) => String(v == null ? '' : v).trim().slice(0, max);
const emailValido = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e || '');
const eur = (n) => (Math.round(Number(n) * 100) / 100).toLocaleString('es-ES', { minimumFractionDigits: 0, maximumFractionDigits: 2 }) + ' €';

// En una Deploy Preview de ottokols.es (deploy-preview-N--stalwart-panda-…) los datos se leen de la
// Deploy Preview de mirardespacio.es con el mismo número: así se puede probar Stripe en modo de prueba
// con enlaces de prueba sin tocar la web publicada.
let datosUrl = DATOS;
function fuenteDatos(host) {
  const m = /^(deploy-preview-\d+)--stalwart-panda-3d94db\.netlify\.app$/.exec(String(host || '').toLowerCase());
  const nueva = m ? `https://${m[1]}--mirar-despacio.netlify.app/talleres-data.json` : DATOS;
  if (nueva !== datosUrl) { datosUrl = nueva; cache = null; }
}
// Pagos del modo de prueba de Stripe: se apuntan marcados «[PRUEBA]» para poder borrarlos luego
let prueba = false;
const modoPrueba = (v) => { prueba = !!v; };

let cache = null;
async function datos() {
  if (cache && Date.now() - cache.t < 60e3) return cache.d;
  const r = await fetch(datosUrl + '?t=' + Date.now(), { signal: AbortSignal.timeout(5000) });
  if (!r.ok) throw new Error('No se pudo leer talleres-data.json');
  const d = await r.json();
  cache = { t: Date.now(), d };
  return d;
}

const taller = (d, id) => (d.talleres || []).find((t) => t.id === id);
const edicion = (d, id) => (d.ediciones || []).find((e) => e.id === id);
const eventoId = (edicionId) => 'taller-' + edicionId;
const pasada = (ed) => ed.fechaISO && new Date(ed.fechaISO).getTime() < Date.now();

// ¿A qué corresponde un pago de Stripe?
// La web añade a cada enlace de pago ?client_reference_id=<tipo>_<id> (ver assets/talleres.js):
//   edicion_<id edición> · bonotaller_<id taller> · bonoplus_<id regalo> · plus_sinSalidas / plus_conSalidas
// Si el pago llega sin esa referencia (alguien abrió el enlace de Stripe directamente),
// se busca por la URL del enlace de pago en talleres-data.json.
function producto(d, ref, urlEnlace) {
  const [tipo, ...resto] = String(ref || '').split('_');
  const id = resto.join('_');
  const porRef = {
    edicion: () => { const ed = edicion(d, id); return ed && { tipo: 'taller', edicion: ed, taller: taller(d, ed.taller) }; },
    bonotaller: () => { const t = taller(d, id); return t && { tipo: 'bono-taller', taller: t }; },
    bonoplus: () => { const rp = (d.regalosPlus || []).find((x) => x.id === id); return rp && { tipo: 'bono-plus', regalo: rp }; },
    plus: () => (d.plus && d.plus[id] ? { tipo: 'plus', nivel: id === 'conSalidas' ? 'con-salidas' : 'sin-salidas' } : null),
  };
  const r = porRef[tipo] && porRef[tipo]();
  if (r) return r;

  const u = normalizarUrl(urlEnlace);
  if (!u) return null;
  const igual = (x) => x && normalizarUrl(x) === u;
  const ed = (d.ediciones || []).find((e) => igual(e.pago));
  if (ed) return { tipo: 'taller', edicion: ed, taller: taller(d, ed.taller) };
  const t = (d.talleres || []).find((x) => igual(x.bonoPago));
  if (t) return { tipo: 'bono-taller', taller: t };
  const rp = (d.regalosPlus || []).find((x) => igual(x.pago));
  if (rp) return { tipo: 'bono-plus', regalo: rp };
  for (const k of ['sinSalidas', 'conSalidas']) {
    if (d.plus && d.plus[k] && igual(d.plus[k].url)) return { tipo: 'plus', nivel: k === 'conSalidas' ? 'con-salidas' : 'sin-salidas' };
  }
  return null;
}

// Si una edición se ha llenado, desactiva su enlace de pago en Stripe para que nadie
// pague una plaza que ya no existe (la web ya muestra "Completo", esto es por si alguien
// tiene el enlace abierto o guardado).
async function cerrarSiCompleto(fs, d, ed) {
  if (!ed || !ed.pago || !process.env.STRIPE_SECRET_KEY) return null;
  const t = taller(d, ed.taller) || {};
  const plazas = Number(ed.plazas || t.plazas) || 8;
  if ((await ocupadas(fs, ed.id)) < plazas) return null;
  return require('./stripe').desactivarEnlace(ed.pago).catch((e) => 'error: ' + e.message);
}

// Código de bono legible: MD-XXXX-XXXX (sin 0/O/1/I para que no haya confusiones)
function nuevoCodigo() {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const b = crypto.randomBytes(8);
  let s = '';
  for (let i = 0; i < 8; i++) s += abc[b[i] % abc.length];
  return 'MD-' + s.slice(0, 4) + '-' + s.slice(4);
}
const normalizarCodigo = (c) => limpio(c, 20).toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^MD/, '').replace(/^(.{4})(.{4})$/, 'MD-$1-$2');

// Ficha previa del taller: enlace privado para que cada persona cuente cámara, nivel, qué espera…
const fichaToken = () => crypto.randomBytes(18).toString('base64url');
const urlFicha = (signupId, token) => `${WEB}/talleres/ficha/?i=${encodeURIComponent(signupId)}&t=${encodeURIComponent(token)}`;
const OPCIONES_FICHA = {
  camara: ['movil', 'compacta', 'sin-espejo', 'reflex', 'analogica', 'otra'],
  nivel: ['empiezo', 'automatico', 'manual-a-veces', 'manual'],
  conocio: ['instagram', 'google', 'timeout', 'hoymadrid', 'amigo', 'salida', 'otro'],
};

// ---------- CRM ----------
async function personaPorEmail(fs, datosP) {
  const email = datosP.email.toLowerCase();
  const q = await fs.collection('people').where('email', 'in', [...new Set([datosP.email, email])]).limit(1).get();
  if (!q.empty) {
    const doc = q.docs[0];
    const p = doc.data();
    const cambios = {};
    for (const k of ['apellidos', 'telefono']) if (datosP[k] && !p[k]) cambios[k] = datosP[k];
    if (datosP.nombre && !p.name) cambios.name = datosP.nombre;
    if (Object.keys(cambios).length) await doc.ref.set(cambios, { merge: true });
    return { id: doc.id, ref: doc.ref, ...p, ...cambios };
  }
  const ref = fs.collection('people').doc();
  const nueva = {
    name: datosP.nombre || email.split('@')[0],
    apellidos: datosP.apellidos || '',
    email,
    telefono: datosP.telefono || '',
    origen: datosP.origen || 'web',
    createdAt: FieldValue.serverTimestamp(),
  };
  await ref.set(nueva);
  return { id: ref.id, ref, ...nueva };
}

async function eventoTaller(fs, d, ed) {
  const t = taller(d, ed.taller) || {};
  const ref = fs.collection('events').doc(eventoId(ed.id));
  const snap = await ref.get();
  if (!snap.exists) {
    await ref.set({
      name: 'Taller · ' + (t.titulo || ed.taller), date: ed.fechaISO ? ed.fechaISO.slice(0, 10) : '',
      location: ed.zona || '', tipo: 'taller', plazas: t.plazas || 8, creadaDesdeWeb: true,
    });
  }
  return ref;
}

async function ocupadas(fs, edicionId) {
  const q = await fs.collection('signups').where('eventId', '==', eventoId(edicionId)).get();
  return q.docs.reduce((n, x) => n + (x.data().status === 'espera' ? 0 : Number(x.data().plazasCompradas) || 1), 0);
}

async function ingreso(fs, id, datosI) {
  await fs.collection('ingresos').doc(id).set({
    tipo: 'ingreso', fecha: FieldValue.serverTimestamp(), metodo: 'stripe', origen: 'auto', ...datosI,
    ...(prueba ? { prueba: true, concepto: '[PRUEBA] ' + (datosI.concepto || '') } : {}),
  });
}

// ---------- Correos ----------
function datosEdicion(d, ed) {
  const t = taller(d, ed.taller) || {};
  const filas = [['🎟️', 'Taller · ' + esc(t.titulo || '')], ['📅', esc(fechaLarga(ed.fechaISO, ed.fecha))]];
  const hora = ed.hora || t.hora;
  if (hora) filas.push(['🕙', esc(hora) + 'h']);
  if (ed.zona) filas.push(['📍', 'Zona ' + esc(ed.zona)]);
  const horas = ed.fechaFinISO ? null : 4;
  const cal = enlacesCalendario({
    iso: ed.fechaISO, finISO: ed.fechaFinISO || (ed.fechaISO ? new Date(new Date(ed.fechaISO).getTime() + horas * 3600e3).toISOString() : ''),
    zona: ed.zona, tituloCal: 'Mirar Despacio - Taller ' + (t.titulo || ''),
    detallesCal: 'Taller de Mirar Despacio: ' + (t.titulo || '') + '. El punto de encuentro se enviará por email antes de la fecha.',
  });
  return { t, filas, cal };
}

async function correoPlazaTaller({ d, ed, nombre, email, regalo, invitado, ficha }) {
  const { t, filas, cal } = datosEdicion(d, ed);
  const html = tarjeta({
    boton: ficha ? { antes: 'Para prepararlo a tu medida, cuéntame en dos minutos qué cámara llevas, tu nivel y qué te gustaría llevarte del taller:', url: ficha, texto: '✍️ Rellenar mi ficha' } : null,
    titulo: 'Taller ' + (t.titulo || '') + ' · Mirar Despacio',
    nombre,
    intro: [regalo
      ? 'Ya has canjeado tu regalo: tienes plaza en el taller. Estos son los datos:'
      : invitado
        ? 'Vienes invitado al taller de Mirar Despacio: tienes tu plaza y no tienes que pagar nada. Estos son los datos:'
        : 'Te confirmo tu plaza en el taller de Mirar Despacio. Estos son los datos:'],
    filas,
    calendario: cal,
    cuerpo: [
      'El punto de encuentro exacto y lo que conviene llevar te los mando en un mail unos días antes.',
      'Incluye: ' + esc((t.incluye || []).join(', ').toLowerCase()) + '.',
      traerAlguien(`Me he apuntado al taller ${t.titulo || ''} de Mirar Despacio, en Madrid, el ${fechaLarga(ed.fechaISO, ed.fecha).toLowerCase()}, y me he acordado de ti. ¿Te vienes conmigo? https://mirardespacio.es/talleres/`, '¿Te vienes a un taller de fotografía conmigo?'),
      ...(invitado ? [
        'Si por lo que sea ese día no puedes, avísame cuanto antes para dejarle el sitio a otra persona.',
      ] : regalo ? [
        // Quien viene con un regalo no ha pagado: las devoluciones se tratan con quien lo compró (ver /condiciones/)
        'Si por lo que sea ese día no puedes, avísame cuanto antes y buscamos otra fecha. También puedes pasarle la plaza a otra persona.',
        'El taller necesita un mínimo de ' + (Number(t.minimo) || 4) + ' personas. Si 72 horas antes no se llega, te escribo para buscar otra fecha.',
      ] : [
        'Si por lo que sea ese día no puedes, avísame cuanto antes: con 7 días o más de antelación te devuelvo el importe o te cambio la fecha; con menos, puedes pasar la plaza a otra fecha o a otra persona.',
        'El taller necesita un mínimo de ' + (Number(t.minimo) || 4) + ' personas. Si 72 horas antes no se llega, te escribo para que elijas entre otra fecha o la devolución íntegra.',
      ]),
    ],
  });
  return enviar({ para: email, asunto: `Tienes plaza · Taller ${t.titulo || ''}, ${fechaLarga(ed.fechaISO, ed.fecha).toLowerCase()}`, html, texto: aTexto(html) });
}

// Manda un correo sin cortar el proceso si falla. Devuelve '' si ha salido o el motivo si no.
async function intentar(envio) {
  try { return (await envio) ? '' : 'el correo no está configurado'; } catch (e) {
    console.error('correo:', e.message);
    return limpio(e.message, 200) || 'error al enviar';
  }
}

async function correoBonoComprador({ email, nombre, codigo, titulo, caduca }) {
  const url = `${WEB}/regalo/?c=${encodeURIComponent(codigo)}`;
  const html = tarjeta({
    titulo: 'Tu regalo de Mirar Despacio',
    nombre,
    intro: ['¡Gracias! Tu regalo ya está listo. Estos son los datos:'],
    filas: [['🎁', esc(titulo)], ['🔑', 'Código <span style="font-family:monospace; letter-spacing:1px;">' + esc(codigo) + '</span>'], ['⏳', 'Válido hasta el ' + esc(caduca)]],
    calendario: null,
    boton: { antes: 'Abre la tarjeta y escribe para quién es y una dedicatoria. Se queda guardada, así que después puedes imprimirla o reenviar el enlace:', url, texto: '🎁 Ver la tarjeta regalo' },
    cuerpo: [
      'Quien lo reciba solo tiene que entrar en el enlace de la tarjeta (o en mirardespacio.es/regalo/ con el código) y elegir fecha.',
      'Si tienes cualquier duda, contesta a este correo.',
    ],
  });
  return enviar({ para: email, asunto: 'Tu regalo de Mirar Despacio está listo', html, texto: aTexto(html) });
}

// Quien recibe un regalo y no puede en las fechas que hay: su código sigue sin gastar
async function correoOtraFecha({ email, nombre, codigo, titulo, caduca }) {
  const html = tarjeta({
    titulo: 'Tu regalo de Mirar Despacio',
    nombre,
    intro: ['Apuntado: te escribo en cuanto haya una fecha nueva para tu taller.'],
    filas: [['🎁', esc(titulo)], ['🔑', 'Código <span style="font-family:monospace; letter-spacing:1px;">' + esc(codigo) + '</span>'], ...(caduca ? [['⏳', 'Válido hasta el ' + esc(caduca)]] : [])],
    calendario: null,
    boton: { antes: 'Tu código sigue sin usar. Cuando te encaje una fecha, la eliges aquí:', url: `${WEB}/regalo/?c=${encodeURIComponent(codigo)}`, texto: 'Ver mi regalo' },
    cuerpo: ['Si hay días que te vienen mejor, contesta a este correo y lo tengo en cuenta.'],
  });
  return enviar({ para: email, asunto: 'Te aviso cuando haya otra fecha para tu taller', html, texto: aTexto(html) });
}

async function correoBienvenidaPlus({ email, nombre, hasta, regalo, nivel, portal }) {
  const html = tarjeta({
    titulo: 'Bienvenida a Mirar Despacio+',
    nombre,
    intro: [regalo ? 'Ya has canjeado tu regalo: estás dentro de Mirar Despacio+.' : 'Gracias por unirte a Mirar Despacio+. Ya estás dentro.'],
    filas: [['✨', 'Mirar Despacio+' + (nivel === 'con-salidas' ? ' con salidas' : '')], ...(hasta ? [['⏳', 'Acceso hasta el ' + esc(hasta)]] : [])],
    calendario: null,
    cuerpo: [
      'Para entrar en la zona de miembros no hace falta contraseña: ve a <a href="https://mirardespacio.es/acceso/?a=socios">mirardespacio.es/acceso</a>, escribe este mismo email y te llega un enlace para entrar. Si es tu primera vez, en unos minutos te llegará también ese correo.',
      nivel === 'con-salidas' ? 'Las salidas están incluidas: cuando te apuntes a una, tendrás plaza.' : '',
      !regalo && portal ? `Sin permanencia: para cambiar la tarjeta, ver tus recibos o darte de baja, entra en <a href="${esc(portal)}">tu área de pagos</a> con este mismo email.` : '',
      'Si tienes cualquier duda, contesta a este correo.',
    ].filter(Boolean),
  });
  return enviar({ para: email, asunto: 'Bienvenida a Mirar Despacio+', html, texto: aTexto(html) });
}

async function avisoOtto(asunto, filas, responderA) {
  if (prueba) asunto = '[PRUEBA] ' + asunto;
  const html = `<!doctype html><html><body style="font:15px/1.5 system-ui,sans-serif;color:#1a1814;">
<table style="border-collapse:collapse;">${filas.map(([k, v]) => `<tr><td style="padding:4px 12px 4px 0;color:#6b655a;vertical-align:top;">${esc(k)}</td><td style="padding:4px 0;">${esc(v)}</td></tr>`).join('')}</table>
<p><a href="https://ottokols.es/crm/">Abrir el CRM</a></p></body></html>`;
  return enviar({ para: process.env.AVISO_A || remitente(), asunto, html, texto: aTexto(html), responderA });
}

// ---------- Acceso a la zona de miembros ----------
// Da acceso MD+ completo (cuentas de Firebase, ver netlify/lib/cuentas.js). Si no tenía cuenta se
// crea y le llega el correo para entrar; si ya tenía (p. ej. solo cuaderno), se le sube a MD+.
async function invitarIdentity(context, email) {
  return require('./cuentas').invitarCon(context, email, 'plus');
}

function sumarMeses(base, meses) {
  const d = new Date(base);
  d.setMonth(d.getMonth() + meses);
  return d;
}
const fechaCorta = (d) => new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Madrid' }).format(d);

// Da o amplía Mirar Despacio+ (pagos de Stripe y regalos). Usa la misma ficha que las altas del CRM
// (subscription), así la caducidad, las pausas y la plaza en salidas funcionan igual.
async function darPlus(fs, persona, { meses, nivel, origen }) {
  const plus = require('./plus');
  const s = persona.subscription || {};
  const base = s.active && s.until && s.until >= plus.hoy() ? s.until : plus.hoy();
  const until = plus.sumarMeses(base, Number(meses) || 1);
  const pausas = (persona.pausas || []).map((x) => (x.hasta ? x : { ...x, hasta: plus.hoy() }));
  await persona.ref.set({
    subscription: { active: true, since: s.active && s.since ? s.since : plus.hoy(), until, nivel: nivel === 'sin-salidas' ? 'online' : 'salidas', origen: origen || 'stripe' },
    avisoCaducidad: null, ...(persona.pausas ? { pausas } : {}),
  }, { merge: true });
  return new Date(until + 'T12:00:00');
}

module.exports = {
  cabeceras, limpio, emailValido, eur, datos, taller, edicion, eventoId, pasada, producto, cerrarSiCompleto,
  nuevoCodigo, normalizarCodigo, personaPorEmail, eventoTaller, ocupadas, ingreso,
  fichaToken, urlFicha, OPCIONES_FICHA,
  correoPlazaTaller, correoBonoComprador, correoOtraFecha, correoBienvenidaPlus, intentar, avisoOtto, invitarIdentity,
  darPlus, fechaCorta, VALIDEZ_BONO_DIAS, fuenteDatos, modoPrueba,
};
