// Carta fotográfica a los Reyes (mirardespacio.es/reyes/): lo que comparten la función «reyes»
// y la tarea «reyes-avisos». Las cartas están en la colección «reyes» (id = código del enlace público).
//
// Cada carta: { nombre, texto, clave, creada, deseos: [{ id, t, f, en, ok }], email, nuevos, pendiente, avisoEn, avisoReyes,
//               denuncias, oculta }
// Los deseos NO salen del servidor hasta el 6 de enero a las 00:00 (hora de Madrid); antes solo se dice cuántos hay.
const crypto = require('crypto');
const { enviar, esc } = require('./correo');
const { tarjeta, aTexto } = require('./plantillas-salida');

const WEB = 'https://mirardespacio.es/reyes/';
const REVELADO = Date.parse('2027-01-05T23:00:00Z');   // 6 de enero, 00:00 en Madrid
const CIERRE = Date.parse('2027-01-10T23:00:00Z');     // después ya no se escriben cartas nuevas
const MAX = 36;                                        // tres carretes de 12
const ESPERA = 60 * 60e3;                              // como mucho un correo por carta y hora
// Brevo gratis deja 300 correos al día para TODO (inscripciones, talleres…): aquí se gastan 200 como mucho.
const TOPE_DIA = 200;

const revelado = () => Date.now() >= REVELADO;
const abierto = () => Date.now() < CIERRE;
const enlacePrivado = (codigo, clave) => `${WEB}${codigo}/#clave=${clave}`;

const secreto = () => {
  const s = process.env.AVISOS_SECRET || process.env.FIREBASE_PRIVATE_KEY || '';
  if (!s) throw new Error('sin-secreto');
  return s;
};
const firma = (codigo) => crypto.createHmac('sha256', secreto()).update('reyes:' + codigo).digest('hex').slice(0, 32);
const firmaValida = (codigo, t) => {
  const a = Buffer.from(firma(codigo)), b = Buffer.from(String(t || ''));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};

// Pide permiso para mandar un correo más hoy
async function hayCupo(fs) {
  const dia = new Date().toLocaleString('sv-SE', { timeZone: 'Europe/Madrid' }).slice(0, 10);
  const ref = fs.collection('cache').doc('reyes-correos-' + dia);
  return fs.runTransaction(async (t) => {
    const s = await t.get(ref);
    const n = s.exists ? s.data().n : 0;
    if (n >= TOPE_DIA) return false;
    t.set(ref, { n: n + 1 });
    return true;
  });
}

const PIE = (url) => `<span style="font-size:13px;color:#8a8378;">Este enlace es solo tuyo: abre tu carrete. Si no quieres más avisos, los quitas <a href="${url}" style="color:#8a8378;">ahí mismo</a>.</span>`;

function correo(tipo, c, codigo) {
  const url = enlacePrivado(codigo, c.clave);
  const n = (c.deseos || []).length;
  const base = { nombre: c.nombre, filas: [[n ? '🎞️' : '✉️', n ? `${n} de ${Math.min(MAX, Math.max(12, Math.ceil(n / 12) * 12))} fotogramas llenos` : `Tu propósito: ${esc(c.texto)}`]], calendario: null };
  let asunto, html;
  if (tipo === 'creada') {
    asunto = 'Tu carta a los Reyes ya está en marcha';
    html = tarjeta({ ...base, titulo: 'Tu carta ya está en marcha',
      filas: [['🔑', `Tu clave: <strong>${esc(c.clave)}</strong>`]],
      intro: ['Guarda este correo: con el botón de abajo vuelves a tu carrete desde cualquier móvil.'],
      boton: { url, texto: 'Abrir mi carrete', antes: '' },
      cuerpo: ['Te escribiré cuando te propongan fotos y el 6 de enero, para revelarlo.', PIE(url)] });
  } else if (tipo === 'deseo') {
    const k = c.nuevos || 1;
    asunto = k === 1 ? 'Te han propuesto una foto' : `Te han propuesto ${k} fotos`;
    html = tarjeta({ ...base, titulo: k === 1 ? 'Tienes una propuesta nueva' : `Tienes ${k} propuestas nuevas`,
      intro: [revelado() ? 'Entra y mira qué foto te proponen.' : k === 1 ? 'Alguien quiere ver una foto tuya. Cuál, lo sabrás el día 6.' : 'Te han propuesto más fotos. Cuáles, lo sabrás el día 6.'],
      boton: { url, texto: revelado() ? 'Ver mis propuestas' : 'Actualizar mi story', antes: '' },
      cuerpo: revelado() ? [PIE(url)] : ['Tu imagen para stories ya sale con el carrete más lleno, por si quieres volver a subirla.', PIE(url)] });
  } else {
    asunto = 'Ya puedes revelar tu carrete';
    html = tarjeta({ ...base, titulo: 'Hoy se revela',
      intro: [n === 0 ? 'Han llegado los Reyes. Esta vez nadie te propuso fotos, pero el propósito sigue siendo tuyo.'
        : `Han llegado los Reyes y tienes ${n === 1 ? 'una propuesta' : n + ' propuestas'} esperando.`],
      boton: { url, texto: n ? 'Revelar mi carrete' : 'Ver mi carta', antes: '' },
      cuerpo: ['Y si te apetece hacer alguna de esas fotos en compañía, mira las <a href="https://mirardespacio.es/salidas/?utm_source=email&utm_campaign=reyes" style="color:#1a1814;">próximas salidas</a>.',
        '<span style="font-size:13px;color:#8a8378;">Es el último correo de tu carta. Tu dirección se borra ahora.</span>'] });
  }
  return { para: c.email, asunto, html, texto: aTexto(html) };
}

// Avisa de los deseos nuevos si toca. Se marca antes de enviar para que dos deseos a la vez no manden dos correos.
async function avisar(fs, ref) {
  const ahora = Date.now();
  const c = await fs.runTransaction(async (t) => {
    const s = await t.get(ref);
    const d = s.exists ? s.data() : null;
    if (!d || !d.email || d.oculta || !d.nuevos || ahora - (d.avisoEn || 0) < ESPERA) return null;
    t.update(ref, { nuevos: 0, pendiente: false, avisoEn: ahora });
    return d;
  });
  if (!c) return false;
  try {
    if (await hayCupo(fs) && await enviar(correo('deseo', c, ref.id))) return true;
  } catch (e) { console.error('reyes aviso', e.message); }
  // No ha salido: vuelve a la cola y lo intenta la tarea programada
  await fs.runTransaction(async (t) => {
    const s = await t.get(ref);
    if (s.exists) t.update(ref, { nuevos: (s.data().nuevos || 0) + c.nuevos, pendiente: true, avisoEn: c.avisoEn || 0 });
  });
  return false;
}

module.exports = { WEB, MAX, revelado, abierto, enlacePrivado, firma, firmaValida, hayCupo, correo, avisar };
