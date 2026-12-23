// Visionados: una hora al mes por videollamada para ver juntos las fotos de la última salida
// (y las del reto). Los programa Otto en mirardespacio.es/socios/visionado/.
//
// Firestore visionados/{id} = { inicio (ISO), enlace, salidaId, retoId, abierto, creado }
//   abierto: true -> se puede apuntar cualquiera (el primero); false -> MD+ y sus invitados
//   apuntados/{huella del email} = { email, nombre, invitadoPor, creado, enlaceEn, recordadoEn }
//   invitaciones/{clave}         = { email, nombre (de quien invita), usadaPor, creada }  (una por socio y visionado)
// Quien se apunta como invitado se borra 30 días después (limpiar).
const crypto = require('crypto');
const { enviar, esc } = require('./correo');
const { tarjeta, aTexto, enlacesCalendario } = require('./plantillas-salida');

const DURA = 60; // minutos
const PAGINA = 'https://mirardespacio.es/visionado/';
const huella = (email) => crypto.createHash('sha256').update(String(email).trim().toLowerCase()).digest('hex').slice(0, 24);
const diaMadrid = (d) => new Date(d).toLocaleString('sv-SE', { timeZone: 'Europe/Madrid' }).slice(0, 10);

function cuando(iso) {
  const d = new Date(iso);
  const f = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Madrid' }).format(d).replace(',', '');
  const h = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Madrid' }).format(d);
  return { fecha: f, hora: h };
}

// El siguiente (o el que está en marcha: hasta media hora después de acabar)
async function proximo(fs) {
  const desde = new Date(Date.now() - (DURA + 30) * 60e3).toISOString();
  const q = await fs.collection('visionados').where('inicio', '>=', desde).orderBy('inicio').limit(1).get();
  return q.empty ? null : { id: q.docs[0].id, ref: q.docs[0].ref, ...q.docs[0].data() };
}

function correo(tipo, v, a) {
  const c = cuando(v.inicio);
  const fin = new Date(new Date(v.inicio).getTime() + DURA * 60e3).toISOString();
  const T = {
    apuntado: { asunto: `Apuntado al visionado del ${c.fecha}`, intro: ['Te he guardado sitio. Vemos juntos las fotos de la última salida y hablamos de ellas entre todos. No hay que preparar nada: si te apetece opinar, opinas, y si no, miras.'] },
    enlace: { asunto: `El enlace para el visionado del ${c.fecha}`, intro: ['Ya tengo el enlace de la videollamada. Guárdate este correo.'] },
    hoy: { asunto: `Hoy a las ${c.hora} vemos las fotos juntos`, intro: ['Hoy es el visionado. Entra un par de minutos antes por si el micro se pone tonto.'] },
    cambio: { asunto: `El visionado cambia: ahora es el ${c.fecha}, a las ${c.hora}`, intro: ['He tenido que mover el visionado. Tu sitio sigue guardado y esta es la fecha buena.'] },
  }[tipo];
  const html = tarjeta({
    titulo: T.asunto, nombre: String(a.nombre || '').split(' ')[0], intro: T.intro,
    filas: [['📅', esc(c.fecha.charAt(0).toUpperCase() + c.fecha.slice(1))], ['🕢', `${c.hora}, una hora`], ['💻', 'Por videollamada, desde el móvil o el ordenador']],
    calendario: tipo === 'hoy' ? null : enlacesCalendario({ iso: v.inicio, finISO: fin, zona: '', tituloCal: 'Visionado de Mirar Despacio', detallesCal: v.enlace ? 'Entra por aquí: ' + v.enlace : 'Te mando el enlace por correo.' }),
    boton: v.enlace ? { url: v.enlace, texto: 'Entrar en la videollamada', antes: '' } : null,
    cuerpo: [v.enlace ? 'El enlace es para ti, no lo publiques.' : 'El enlace para entrar te lo mando por correo unos días antes.', 'Si al final no puedes, contesta a este correo y listo.'],
  });
  return { asunto: T.asunto, html, texto: aTexto(html) };
}

async function mandar(tipo, v, a) {
  const m = correo(tipo, v, a);
  return enviar({ para: a.email, asunto: m.asunto, html: m.html, texto: m.texto }).catch((e) => { console.error('visionado', tipo, e.message); return false; });
}

// A todos los apuntados, de 5 en 5
async function mandarATodos(tipo, v, FieldValue) {
  const q = await v.ref.collection('apuntados').get();
  const campo = tipo === 'hoy' ? 'recordadoEn' : 'enlaceEn';
  let ok = 0;
  for (let i = 0; i < q.docs.length; i += 5) {
    await Promise.all(q.docs.slice(i, i + 5).map(async (d) => {
      if (tipo === 'hoy' && d.data().recordadoEn) return;
      if (await mandar(tipo, v, d.data())) { ok++; if (v.enlace) await d.ref.update({ [campo]: FieldValue.serverTimestamp() }); }
    }));
  }
  return ok;
}

// Tarea de cada mañana: recordatorio del mismo día y borrado de invitados antiguos
async function cadaDia(fs, FieldValue) {
  const partes = [];
  const v = await proximo(fs);
  const hoy = diaMadrid(Date.now());
  if (v && diaMadrid(v.inicio) === hoy) {
    if (v.enlace) partes.push(`Visionado de hoy: recordatorio a ${await mandarATodos('hoy', v, FieldValue)} personas`);
    else partes.push('OJO: hoy hay visionado y no has puesto el enlace de la videollamada. Ponlo en https://mirardespacio.es/socios/visionado/ y le llegará a todos.');
  } else if (v && !v.enlace && diaMadrid(new Date(v.inicio).getTime() - 2 * 864e5) === hoy) {
    partes.push('En dos días hay visionado y falta el enlace de la videollamada: https://mirardespacio.es/socios/visionado/');
  }
  const viejos = await fs.collection('visionados').where('inicio', '<', new Date(Date.now() - 30 * 864e5).toISOString()).get();
  for (const d of viejos.docs.filter((x) => !x.data().limpio)) {
    for (const sub of ['apuntados', 'invitaciones']) {
      const s = await d.ref.collection(sub).get();
      await Promise.all(s.docs.map((x) => x.ref.delete()));
    }
    await d.ref.update({ limpio: true });
  }
  return partes;
}

module.exports = { DURA, PAGINA, huella, cuando, proximo, mandar, mandarATodos, cadaDia };
