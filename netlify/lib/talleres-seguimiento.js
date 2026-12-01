// Seguimiento diario de los talleres (lo llama tareas-diarias.js cada mañana).
//
//  1. Dos días antes del taller, a cada persona con plaza (pagada, regalo o invitado):
//     - un mes de Mirar Despacio+ (sin salidas) que empieza ese día
//     - acceso al manual de su taller
//     - un solo correo que explica cómo entrar y qué puede hacer dentro
//     Se hace una vez por plaza (marca accesoTallerEn en el signup).
//  2. Recordatorio de la ficha previa a quien no la ha rellenado:
//     - una vez por semana mientras quede más de una semana
//     - cada día durante la última semana (hasta la víspera)
//     Nunca el mismo día que se apuntó (ese día ya tiene el correo de plaza).
//
// Si falla algo con una persona, se sigue con las demás y Otto lo ve en el resumen.
const { FieldValue } = require('./firestore');
const { enviar, esc } = require('./correo');
const { tarjeta, fechaLarga, aTexto } = require('./plantillas-salida');
const T = require('./talleres');
const cuentas = require('./cuentas');
const { MANUALES } = require('./manuales');

const WEB = 'https://mirardespacio.es';
const DIAS_ANTES_ACCESO = 2;
const NIVEL_PLUS = 'sin-salidas'; // el mes incluido en el taller es sin salidas (las salidas solo con MD+ de pago)
const ACTIVAS = ['confirmado', 'pendiente'];

const hoyMadrid = () => new Date().toLocaleString('sv-SE', { timeZone: 'Europe/Madrid' }).slice(0, 10);
const diasEntre = (a, b) => Math.round((Date.UTC(...b.split('-').map((n, i) => (i === 1 ? n - 1 : +n))) - Date.UTC(...a.split('-').map((n, i) => (i === 1 ? n - 1 : +n)))) / 864e5);
const diaDe = (t) => (t && t.toDate ? t.toDate() : t ? new Date(t) : null);
const diaMadrid = (t) => { const x = diaDe(t); return x ? x.toLocaleString('sv-SE', { timeZone: 'Europe/Madrid' }).slice(0, 10) : null; };

// ---------- Correos ----------
function correoAcceso({ nombre, email, t, ed, hasta, tallerId, diasHasta = 2, ficha }) {
  const cuando = diasHasta <= 0 ? 'Hoy es el taller' : diasHasta === 1 ? 'Mañana es el taller' : `Faltan ${diasHasta} días para el taller`;
  const url = `${WEB}/acceso/?e=${encodeURIComponent(email)}&a=${encodeURIComponent('manual-' + tallerId)}`;
  const html = tarjeta({
    titulo: 'Ya puedes entrar · Taller ' + esc(t.titulo || ''),
    nombre: esc(nombre || ''),
    intro: [
      `${cuando} y ya tienes abierto todo lo que va con él: el manual y un mes de Mirar Despacio+, hasta el <strong>${esc(hasta)}</strong>.`,
    ],
    filas: [
      ['📧', 'Entras siempre con este email: ' + esc(email)],
      ['🔑', 'Sin contraseñas: pulsa el botón, te mando un enlace al correo y con él entras.'],
    ],
    calendario: null,
    boton: { url, texto: 'Entrar al manual del taller', antes: '' },
    cuerpo: [
      '<strong>Qué tienes dentro</strong>',
      `📖 <strong>El manual del taller</strong> «${esc(t.titulo || '')}»: lo que vamos a ver, para leerlo antes o repasarlo después. Al final tiene unos retos para casa: subes una foto de cada uno desde el propio manual y te la comento yo. El manual no caduca: se queda en tu cuenta aunque acabe el mes.`,
      '📸 <strong>El reto del mes</strong>: un tema nuevo cada mes. Cuando cierra, ves las fotos de los demás con mis comentarios.',
      '💬 <strong>Feedback de tus fotos</strong>: las que subas al reto y a tu cuaderno te las comento una a una, sin halagos de compromiso. Las mejores van al muro.',
      '🧰 <strong>Herramientas y guías</strong>: calculadora de profundidad de campo, simulador, generador de retos, mapas de luz de Madrid y guías de una página para llevar encima (también la de noche y la de luz difícil).',
      '👥 <strong>Grupo privado de WhatsApp</strong>: si quieres entrar, pídemelo en el taller y te añado.',
      'Todo está en tu zona de socios: <a href="' + WEB + '/socios/">mirardespacio.es/socios</a>. No se te cobra nada ni tienes que dar ninguna tarjeta: cuando acabe el mes, si quieres seguir, ya te contaré cómo.',
      ...(ficha ? [`✍️ Y si aún no lo has hecho, <a href="${ficha}">rellena tu ficha del taller</a>: dos minutos para contarme qué cámara llevas y qué te gustaría llevarte.`] : []),
      'Nos vemos el ' + esc(fechaLarga(ed.fechaISO, ed.fecha).toLowerCase()) + '.',
    ],
  });
  return { asunto: `Ya puedes entrar: manual del taller y un mes de Mirar Despacio+`, html, texto: aTexto(html) };
}

function correoRecordatorioFicha({ nombre, t, ed, ficha, diasHasta }) {
  const cuando = diasHasta === 1 ? 'mañana' : `en ${diasHasta} días`;
  const html = tarjeta({
    titulo: 'Tu ficha del taller · ' + esc(t.titulo || ''),
    nombre: esc(nombre || ''),
    intro: [
      `El taller es ${cuando} (${esc(fechaLarga(ed.fechaISO, ed.fecha).toLowerCase())}) y aún no me has contado nada de ti.`,
      'Son dos minutos: qué cámara llevas, tu nivel y qué te gustaría llevarte. Con eso preparo el taller pensando en el grupo que viene de verdad.',
    ],
    filas: [],
    calendario: null,
    boton: { url: ficha, texto: '✍️ Rellenar mi ficha', antes: '' },
    cuerpo: [
      'En cuanto la rellenes, dejo de mandarte este recordatorio.',
      'Si al final no puedes venir, contéstame a este correo y lo vemos.',
    ],
  });
  return { asunto: `Tu ficha para el taller ${t.titulo || ''} (${cuando})`, html, texto: aTexto(html) };
}

// ---------- Tarea diaria ----------
async function seguimiento(context, fs, { soloProbar = false } = {}) {
  const d = await T.datos();
  const hoy = hoyMadrid();
  const informe = { accesos: [], recordatorios: [], errores: [] };

  for (const ed of d.ediciones || []) {
    if (!ed.fechaISO) continue;
    const diaTaller = ed.fechaISO.slice(0, 10);
    const diasHasta = diasEntre(hoy, diaTaller);
    if (diasHasta < 0) continue;
    const t = T.taller(d, ed.taller) || {};
    const q = await fs.collection('signups').where('eventId', '==', T.eventoId(ed.id)).get();

    for (const doc of q.docs) {
      const su = doc.data();
      if (!ACTIVAS.includes(su.status)) continue;
      const pSnap = su.personId ? await fs.collection('people').doc(su.personId).get() : null;
      if (!pSnap || !pSnap.exists) continue;
      const p = pSnap.data();
      const email = String(p.email || '').trim().toLowerCase();
      if (!email) continue;
      const nombre = p.name || '';
      const quien = `${nombre || email} · ${t.titulo || ed.taller}`;

      // 1. Acceso: MD+ un mes + manual + correo (una vez, desde dos días antes)
      if (diasHasta <= DIAS_ANTES_ACCESO && !su.accesoTallerEn) {
        try {
          if (soloProbar) { informe.accesos.push(quien + ' (prueba)'); }
          else {
            const hasta = await T.darPlus(fs, { ref: pSnap.ref, ...p }, { meses: 1, nivel: NIVEL_PLUS, origen: 'taller' });
            const acceso = await cuentas.darAccesoTaller(context, email, ed.taller);
            let fichaUrl = null;
            if (!su.ficha && diasHasta >= 1) {
              if (!su.fichaToken) { su.fichaToken = T.fichaToken(); await doc.ref.update({ fichaToken: su.fichaToken }); }
              fichaUrl = T.urlFicha(doc.id, su.fichaToken);
            }
            const c = correoAcceso({ nombre, email, t, ed, hasta: T.fechaCorta(hasta), tallerId: ed.taller, diasHasta, ficha: fichaUrl });
            const ok = MANUALES[ed.taller] ? await enviar({ para: email, asunto: c.asunto, html: c.html, texto: c.texto }) : false;
            // Si el correo lleva el enlace de la ficha, cuenta como el recordatorio de hoy (un solo correo ese día)
            await doc.ref.update({ accesoTallerEn: FieldValue.serverTimestamp(), accesoTallerEstado: acceso, accesoTallerCorreo: !!ok, ...(ok && fichaUrl ? { ultimoRecordatorioFicha: hoy } : {}) });
            if (ok && fichaUrl) su.ultimoRecordatorioFicha = hoy;
            informe.accesos.push(`${quien} · MD+ hasta ${T.fechaCorta(hasta)} · cuenta: ${acceso}${ok ? '' : ' · OJO: correo no enviado'}`);
          }
        } catch (e) { informe.errores.push(`Acceso ${quien}: ${e.message}`); }
      }

      // 2. Recordatorio de la ficha
      if (su.ficha || diasHasta < 1) continue;
      const apuntado = diaMadrid(su.createdAt);
      if (apuntado === hoy) continue;
      const ultimo = su.ultimoRecordatorioFicha || null;
      const toca = diasHasta <= 7 ? ultimo !== hoy : (!ultimo || diasEntre(ultimo, hoy) >= 7);
      if (!toca) continue;
      try {
        let token = su.fichaToken;
        if (!token) { token = T.fichaToken(); if (!soloProbar) await doc.ref.update({ fichaToken: token }); }
        if (soloProbar) { informe.recordatorios.push(quien + ` (prueba, faltan ${diasHasta} días)`); continue; }
        const c = correoRecordatorioFicha({ nombre, t, ed, ficha: T.urlFicha(doc.id, token), diasHasta });
        const ok = await enviar({ para: email, asunto: c.asunto, html: c.html, texto: c.texto });
        if (ok) {
          await doc.ref.update({ ultimoRecordatorioFicha: hoy, recordatoriosFicha: FieldValue.increment(1) });
          informe.recordatorios.push(`${quien} (faltan ${diasHasta} días)`);
        } else informe.errores.push(`Recordatorio ${quien}: correo no enviado`);
      } catch (e) { informe.errores.push(`Recordatorio ${quien}: ${e.message}`); }
    }
  }
  return informe;
}

module.exports = { seguimiento, correoAcceso, correoRecordatorioFicha, diasEntre, DIAS_ANTES_ACCESO };
