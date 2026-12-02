// Autorizaciones de uso de imagen y voz (mirardespacio.es/autorizacion/?t=…).
// Guarda en Firestore (colección «autorizaciones», solo la lee el admin) cada autorización:
// Otto crea un enlace desde el CRM, la persona lo abre en el móvil, lee, marca y firma con el dedo.
//
// Públicas (las usa la página de firma; el enlace lleva un código imposible de adivinar):
//   {accion:'leer', id}                                         -> textos y estado
//   {accion:'firmar', id, nombre, email, usos:[], mayor, firma} -> guarda la firma y manda copia por correo
// Solo Otto (sesión de Firebase del CRM, Authorization: Bearer <idToken>):
//   {accion:'crear', tipo, contexto:{}, nombre?, email?, horas?} -> {id, url}
//   {accion:'listar'} / {accion:'ver', id} / {accion:'revocar', id, motivo?} / {accion:'borrar', id} (solo pendientes)
const crypto = require('crypto');
const { db, FieldValue } = require('../lib/firestore');
const { verificarToken } = require('../lib/sesion-firebase');
const { ADMIN } = require('../lib/cuentas'); // la misma cuenta de administración que usan las demás funciones del CRM
const { enviar, esc, remitente } = require('../lib/correo');
const { aTexto } = require('../lib/plantillas-salida');
const { permitir } = require('../lib/limite');
const T = require('../lib/autorizaciones-textos');

const BASE = 'https://mirardespacio.es/autorizacion/?t=';
const ORIGENES = /^https:\/\/((www\.)?mirardespacio\.es|([a-z0-9-]+--)?mirar-despacio\.netlify\.app|(www\.)?ottokols\.es|([a-z0-9-]+--)?stalwart-panda-3d94db\.netlify\.app)$/;
const cab = (o) => ({
  'Access-Control-Allow-Origin': ORIGENES.test(o || '') ? o : 'https://mirardespacio.es',
  'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Content-Type': 'application/json', 'Cache-Control': 'no-store', Vary: 'Origin',
});
const limpio = (s, n) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);
const emailValido = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
const ms = (t) => (t && t.toMillis ? t.toMillis() : (t instanceof Date ? t.getTime() : 0));
const ID_OK = /^[A-Za-z0-9_-]{16,40}$/;
const ACCIONES_ADMIN = new Set(['crear', 'listar', 'ver', 'revocar', 'borrar']);
// Un PNG de firma en blanco pesa muy poco; una firma real, bastante más
const FIRMA_MIN = 1200;
const FIRMA_MAX = 400 * 1024;

function resumen(id, d) {
  const caducada = d.estado === 'pendiente' && ms(d.caduca) && ms(d.caduca) < Date.now();
  return {
    id, tipo: d.tipo, marca: d.marca || 'md', estado: caducada ? 'caducada' : d.estado,
    contexto: d.contexto || {}, nombre: (d.firmante && d.firmante.nombre) || d.nombrePrevisto || '',
    email: (d.firmante && d.firmante.email) || d.emailPrevisto || '',
    creada: ms(d.creada), caduca: ms(d.caduca), firmadaEn: ms(d.firmadaEn), revocadaEn: ms(d.revocadaEn),
  };
}

// ---- Copia para quien firma (y aviso para Otto) ----
function correoCopia(d, texto, firmadaEn, hash) {
  const fecha = new Date(firmadaEn).toLocaleString('es-ES', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Europe/Madrid' });
  const lista = (a) => a.map((x) => `<li style="margin:0 0 6px;">${esc(x)}</li>`).join('');
  const html = `<!doctype html><html lang="es"><body style="margin:0;background:#f4f2ee;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:28px 14px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:580px;background:#ffffff;border-radius:6px;">
<tr><td style="padding:30px 30px 10px;font:15px/1.6 'Helvetica Neue',Arial,sans-serif;color:#1a1814;">
<p style="margin:0 0 6px;font:12px/1 'Courier New',monospace;letter-spacing:2px;color:#e8821a;text-transform:uppercase;">${esc(texto.marca || 'Mirar Despacio')}</p>
<h1 style="margin:0 0 16px;font:400 24px/1.25 Georgia,serif;">Copia de tu autorización</h1>
<p style="margin:0 0 14px;">Hola, ${esc(d.nombre)}. Gracias por firmar. Aquí tienes una copia de lo que has leído y aceptado.</p>
<p style="margin:0 0 14px;color:#4a463e;">${esc(texto.intro)}</p>
<p style="margin:0 0 6px;"><b>Has autorizado:</b></p><ul style="margin:0 0 14px;padding-left:20px;">${lista(texto.usosAceptados)}</ul>
${texto.usosNoAceptados.length ? `<p style="margin:0 0 6px;"><b>No has autorizado:</b></p><ul style="margin:0 0 14px;padding-left:20px;">${lista(texto.usosNoAceptados)}</ul>` : ''}
<p style="margin:0 0 6px;"><b>Condiciones:</b></p><ul style="margin:0 0 18px;padding-left:20px;color:#4a463e;">${lista(texto.clausulas)}</ul>
<p style="margin:0 0 4px;">Firmado por <b>${esc(d.nombre)}</b> el ${esc(fecha)}.</p>
<p style="margin:0 0 20px;font:12px/1.4 'Courier New',monospace;color:#8a8378;">Referencia ${esc(hash.slice(0, 12))} · versión ${esc(texto.version)}</p>
<p style="margin:0 0 6px;">Si quieres retirar tu autorización, responde a este correo o escribe a ${esc(T.CONTACTO)}.</p>
<p style="margin:0 0 24px;">Otto</p>
</td></tr></table></td></tr></table></body></html>`;
  return { para: d.email, asunto: 'Copia de tu autorización · ' + (texto.marca || 'Mirar Despacio'), html, texto: aTexto(html) };
}

function avisoOtto(d, tipoNombre, contexto) {
  const filas = [['Tipo', tipoNombre], ['Firmante', d.nombre], ['Email', d.email], ['Usos aceptados', d.usos.join(', ')], ...Object.entries(contexto || {}).filter(([, v]) => v).map(([k, v]) => [k, v])];
  const html = `<!doctype html><html><body style="font:15px/1.5 system-ui,sans-serif;color:#1a1814;">
<table style="border-collapse:collapse;">${filas.map(([k, v]) => `<tr><td style="padding:4px 12px 4px 0;color:#6b655a;">${esc(k)}</td><td style="padding:4px 0;">${esc(v)}</td></tr>`).join('')}</table>
<p><a href="https://ottokols.es/crm/#autorizaciones">Ver en el CRM</a></p></body></html>`;
  return enviar({ para: process.env.AVISO_A || remitente(), asunto: `Autorización firmada: ${d.nombre}`, html, texto: aTexto(html) });
}

async function comprobarAdmin(event) {
  const token = ((event.headers || {}).authorization || '').replace(/^Bearer\s+/i, '');
  let quien;
  try { quien = await verificarToken(token); } catch (e) { return 401; }
  return (quien.email || '').toLowerCase() === ADMIN() ? 0 : 403;
}

exports.handler = async (event) => {
  const h = cab((event.headers || {}).origin);
  const res = (code, obj) => ({ statusCode: code, headers: h, body: JSON.stringify(obj) });
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers: h, body: '' };
  if (event.httpMethod !== 'POST') return res(405, { error: 'metodo' });
  let b; try { b = JSON.parse(event.body || '{}'); } catch { b = {}; }
  const accion = String(b.accion || '');

  try {
    const fs = db();
    const col = fs.collection('autorizaciones');

    // ---------------- Solo Otto ----------------
    if (ACCIONES_ADMIN.has(accion)) {
      const fallo = await comprobarAdmin(event);
      if (fallo) return res(fallo, { error: fallo === 401 ? 'sesion' : 'no-admin' });

      if (accion === 'crear') {
        const tipo = String(b.tipo || '');
        const def = T.TIPOS[tipo];
        if (!def) return res(400, { error: 'tipo' });
        const contexto = {};
        def.contexto.forEach((c) => { const v = limpio((b.contexto || {})[c.id], 120); if (v) contexto[c.id] = v; });
        const id = crypto.randomBytes(12).toString('base64url'); // 16 caracteres, imposible de adivinar
        const horas = Math.min(Math.max(Number(b.horas) || (tipo === 'calle' ? 24 : 24 * 14), 1), 24 * 60);
        await col.doc(id).set({
          tipo, marca: T.MARCAS[b.marca] ? b.marca : 'md', estado: 'pendiente', contexto,
          nombrePrevisto: limpio(b.nombre, 80), emailPrevisto: limpio(b.email, 120).toLowerCase(),
          creada: FieldValue.serverTimestamp(), caduca: new Date(Date.now() + horas * 3600e3),
        });
        return res(200, { ok: true, id, url: BASE + id, horas });
      }

      if (accion === 'listar') {
        const q = await col.orderBy('creada', 'desc').limit(300).get();
        return res(200, { lista: q.docs.map((d) => resumen(d.id, d.data())) });
      }

      if (!ID_OK.test(String(b.id || ''))) return res(400, { error: 'id' });
      const ref = col.doc(b.id);
      const s = await ref.get();
      if (!s.exists) return res(404, { error: 'no-existe' });
      const d = s.data();

      if (accion === 'ver') {
        return res(200, {
          ...resumen(s.id, d), url: BASE + s.id, usos: d.usosAceptados || [], version: d.version || '',
          texto: d.textoFirmado || null, firma: d.firmaPng || null, hash: d.hash || '', copiaEnviada: d.copiaEnviada !== false,
          motivoRevocacion: d.motivoRevocacion || '',
        });
      }
      if (accion === 'revocar') {
        if (d.estado !== 'firmada') return res(400, { error: 'no-firmada' });
        await ref.update({ estado: 'revocada', revocadaEn: FieldValue.serverTimestamp(), motivoRevocacion: limpio(b.motivo, 300) });
        return res(200, { ok: true });
      }
      if (accion === 'borrar') {
        // Las firmadas y revocadas se conservan: son el justificante
        if (d.estado !== 'pendiente') return res(400, { error: 'solo-pendientes' });
        await ref.delete();
        return res(200, { ok: true });
      }
    }

    // ---------------- Públicas (con el enlace) ----------------
    if (accion !== 'leer' && accion !== 'firmar') return res(400, { error: 'accion' });
    if (b.web) return res(200, { ok: true }); // campo trampa para robots
    if (!(await permitir(fs, event, 'autorizacion', 40))) return res(429, { error: 'limite' });
    if (!ID_OK.test(String(b.id || ''))) return res(404, { error: 'no-existe' });

    const ref = col.doc(b.id);
    const s = await ref.get();
    if (!s.exists) return res(404, { error: 'no-existe' });
    const d = s.data();
    const caducada = ms(d.caduca) && ms(d.caduca) < Date.now();

    if (accion === 'leer') {
      if (d.estado === 'firmada') return res(200, { estado: 'firmada' });
      if (d.estado === 'revocada') return res(200, { estado: 'revocada' });
      if (caducada) return res(200, { estado: 'caducada' });
      return res(200, { estado: 'pendiente', ...T.paraPagina(d.tipo, d.contexto, d.marca), nombre: d.nombrePrevisto || '', email: d.emailPrevisto || '' });
    }

    // firmar
    if (d.estado !== 'pendiente') return res(409, { error: 'ya-firmada' });
    if (caducada) return res(410, { error: 'caducada' });
    const pagina = T.paraPagina(d.tipo, d.contexto, d.marca);
    const nombre = limpio(b.nombre, 80);
    const email = limpio(b.email, 120).toLowerCase();
    if (nombre.length < 3) return res(400, { error: 'nombre' });
    if (!emailValido(email)) return res(400, { error: 'email' });
    if (b.mayor !== true) return res(400, { error: 'mayor' });
    const conocidos = pagina.usos.map((u) => u.id);
    const usos = Array.isArray(b.usos) ? [...new Set(b.usos.map(String))] : [];
    if (usos.some((u) => !conocidos.includes(u))) return res(400, { error: 'usos' });
    if (pagina.usos.some((u) => u.obligatorio && !usos.includes(u.id))) return res(400, { error: 'obligatorios' });
    const firma = String(b.firma || '');
    const m = /^data:image\/png;base64,([A-Za-z0-9+/=]+)$/.exec(firma);
    if (!m || firma.length > FIRMA_MAX || m[1].length < FIRMA_MIN) return res(400, { error: 'firma' });
    if (Buffer.from(m[1].slice(0, 16), 'base64').slice(1, 4).toString('latin1') !== 'PNG') return res(400, { error: 'firma' });

    const texto = T.textoFirmado(d.tipo, d.contexto, usos, d.marca);
    const ahora = Date.now();
    const hash = crypto.createHash('sha256').update(JSON.stringify({ id: s.id, texto, nombre, email, ahora })).digest('hex');
    const hd = event.headers || {};
    const ip = hd['x-nf-client-connection-ip'] || String(hd['x-forwarded-for'] || '').split(',')[0].trim();
    const huellaIp = ip ? crypto.createHash('sha256').update(ip + '|' + (process.env.AVISOS_SECRET || process.env.FIREBASE_CLIENT_EMAIL || 'md')).digest('hex').slice(0, 24) : '';

    // Transacción: dos personas (o dos toques) no pueden firmar el mismo enlace a la vez
    await fs.runTransaction(async (t) => {
      const cur = await t.get(ref);
      if (!cur.exists || cur.data().estado !== 'pendiente') throw new Error('ya-firmada');
      t.update(ref, {
        estado: 'firmada', firmadaEn: new Date(ahora), firmante: { nombre, email },
        usosAceptados: usos, version: T.VERSION, textoFirmado: texto, hash, firmaPng: firma,
        huellaIp, navegador: limpio(hd['user-agent'], 200),
      });
    });

    let copia = true;
    try { await enviar(correoCopia({ nombre, email }, texto, ahora, hash)); } catch (e) { copia = false; console.error('autorizacion copia', e.message); }
    try { await avisoOtto({ nombre, email, usos }, pagina.nombreTipo, d.contexto); } catch (e) { console.error('autorizacion aviso', e.message); }
    if (!copia) await ref.update({ copiaEnviada: false }).catch(() => {});
    return res(200, { ok: true, copia });
  } catch (e) {
    if (e.message === 'ya-firmada') return res(409, { error: 'ya-firmada' });
    console.error('autorizacion', e.message);
    return res(500, { error: 'servidor' });
  }
};
