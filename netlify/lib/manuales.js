// Manuales web de los talleres (viven en mirardespacio.es/manuales/<id>/).
// Solo los ve quien tiene el rol "taller-<id>" en su cuenta (o el admin):
//   - automáticamente, dos días antes del taller, quien tiene plaza (pagada, bono o invitado): lib/talleres-seguimiento.js
//   - a mano, a quien Otto le dé acceso desde el CRM (Accesos → Manuales de talleres)
// La protección está en la función edge «socios» de mirardespacio.es (no hay que tocarla). Al añadir un manual nuevo:
//   1. su carpeta en MirarDespacio/manuales/<id>/
//   2. 'listo: true' aquí y su nombre en MANUALES_CRM (PortfolioOtto/crm/index.html)
// 'durante': los ejercicios que se hacen en el taller (los «.ejercicio» del manual, mismos títulos, mismo orden).
// 'despues': los «Retos para casa» de cada manual (mismos títulos, mismo orden). De los dos, cada persona sube una
// foto por ejercicio desde el manual (fotos.js, tipo 'taller') y Otto la comenta desde el CRM, pestaña Fotos.
// refId: '<id>-<n>' para los retos para casa y '<id>-t<n>' para los del taller.
// El número de cada ejercicio es su posición (1, 2, 3…): si cambias el orden, cambian las fotos ya subidas.
const MANUALES = {
  atardecer: { titulo: 'Callejera al atardecer', listo: true,
    durante: ['Cara de lado', 'Solo sombras', 'Pesca de silueta', 'La misma esquina, tres veces', 'Luz contra luz'],
    despues: ['Tu esquina, tres luces', 'Una silueta con historia', 'Cruzar la luz'] },
  nocturna: { titulo: 'Callejera nocturna', listo: true,
    durante: ['Calle con cielo', 'Retrato de escaparate', 'Silueta contra la luz', 'El doble', 'Barrido'],
    despues: ['Tu calle, de noche', 'Retrato de escaparate', 'Movimiento a propósito'] },
  iniciacion: { titulo: 'Primeros pasos', listo: true,
    durante: ['f/2 contra f/11', 'Congela y mueve', 'Tres de la misma', 'Sol y sombra', 'Cinco sin caras'],
    despues: ['Tres diafragmas', 'Congelado o movido', 'Media hora sin automático'] },
  'nocturna-analogica': { titulo: 'Nocturna en analógico', listo: true,
    // sin retos para casa: cuando llegan los escaneos, cada uno sube sus 4 mejores y sus 2 peores fotos del carrete
    despues: ['Tu mejor foto', 'Otra buena (2)', 'Otra buena (3)', 'Otra buena (4)', 'Una que no salió', 'Otra que no salió'] },
  composicion: { titulo: 'Composición en la calle', listo: true,
    durante: ['Cinco encuadres, un sitio', 'Sigue la línea', 'Tres capas', 'Espacio negativo', 'La correcta y la otra'],
    despues: ['Un sitio, cinco encuadres', 'Tres capas', 'Rompe una regla'] },
};
const URL_BASE = 'https://mirardespacio.es';
const urlManual = (id) => `${URL_BASE}/manuales/${id}/`;
// Enlace que pasa por el acceso: si no ha iniciado sesión, primero entra y luego va al manual
const urlEntrada = (id) => `${URL_BASE}/acceso/?a=manual-${id}`;

module.exports = { MANUALES, urlManual, urlEntrada };
