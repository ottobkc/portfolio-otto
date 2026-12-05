// Reservas de sesiones de ottokols.es (actores y retrato personal) — configuración.
//
// HORARIO: huecos fijos de cada semana. Cambia las horas aquí y en el siguiente despliegue
// el calendario de la web se actualiza solo. Lunes y miércoles por la tarde no hay (clase en PIC.A).
// Se quitan solos los huecos que coinciden con:
//   · salidas y talleres de Mirar Despacio (los lee de la agenda),
//   · sesiones de Navidad ya pedidas,
//   · sesiones ya reservadas aquí,
//   · los días de BLOQUEOS (vacaciones, festivos, encargos… "AAAA-MM-DD" o "AAAA-MM-DD mañana|tarde").
//
// SEÑAL: 20 € al reservar, que se descuentan del precio de la sesión.
// Para cobrarla hace falta un enlace de pago de Stripe de 20 € («Señal sesión de fotos»).
// Créalo en Stripe → Enlaces de pago y pega su URL (https://buy.stripe.com/…) en SENAL_URL,
// o en la variable de entorno SESION_SENAL_URL de Netlify.
// Mientras esté vacío, la reserva queda como solicitud y te llega un correo para que mandes tú el enlace.

const HORARIO = {
  1: ['10:30'],          // lunes
  2: ['10:30', '16:00'], // martes
  3: ['10:30'],          // miércoles
  4: ['10:30', '16:00'], // jueves
  5: ['10:30', '16:00'], // viernes
  6: ['10:30'],          // sábado
  0: [],                 // domingo
};

const BLOQUEOS = [
  '2026-12-24', '2026-12-25', '2026-12-31', '2027-01-01', '2027-01-06',
];

const SEMANAS = 6;      // hasta cuándo se puede reservar
const MARGEN_H = 48;    // antelación mínima
const RETENER_MIN = 45; // cuánto se guarda el hueco mientras se paga la señal
const SENAL = 20;
const SENAL_URL = process.env.SESION_SENAL_URL || '';

const TIPOS = {
  'actores-natural': { nombre: 'Actores · Natural', precio: 80, detalle: '1 h · 1 look · 8 fotos editadas' },
  'actores-doble': { nombre: 'Actores · Doble', precio: 120, detalle: '1 h 30 · 2 looks · 12 fotos editadas' },
  'actores-completo': { nombre: 'Actores · Completo', precio: 220, detalle: '2 h · 3 looks · 20 fotos editadas' },
  'retrato': { nombre: 'Retrato personal', precio: 90, desde: true, detalle: 'de 90 a 140 € según duración y número de fotos' },
};

// Hora de Madrid -> instante real (tiene en cuenta el cambio de hora)
function madrid(dia, hora) {
  const guess = new Date(`${dia}T${hora}:00Z`);
  const f = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
  const p = Object.fromEntries(f.formatToParts(guess).map((x) => [x.type, x.value]));
  const comoMadrid = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute);
  return new Date(guess.getTime() - (comoMadrid - guess.getTime()));
}

// Día (AAAA-MM-DD) y hora (HH:MM) en Madrid de un instante
function enMadrid(fecha) {
  const f = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short' });
  const p = Object.fromEntries(f.formatToParts(fecha).map((x) => [x.type, x.value]));
  return { dia: `${p.year}-${p.month}-${p.day}`, hora: `${p.hour}:${p.minute}` };
}

const franja = (hora) => (hora < '14:00' ? 'manana' : 'tarde');
const clave = (dia, hora) => `${dia}_${franja(hora)}`;

module.exports = { HORARIO, BLOQUEOS, SEMANAS, MARGEN_H, RETENER_MIN, SENAL, SENAL_URL, TIPOS, madrid, enMadrid, franja, clave };
