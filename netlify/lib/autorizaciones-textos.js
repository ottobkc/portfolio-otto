// Textos de las autorizaciones de uso de imagen y voz (página mirardespacio.es/autorizacion/).
// Los textos viven aquí, en el servidor: la página los pide y la firma guarda una copia exacta
// de lo que la persona leyó y aceptó (junto con la versión), así que cambiar un texto aquí no
// altera las autorizaciones ya firmadas.
//
// Para cambiar una cláusula: edita el texto y SUBE la VERSION (p. ej. '2026-12-b').
// Para añadir un tipo nuevo (salidas, clientes…): añade una entrada en TIPOS.

const VERSION = '2026-12-b';
const CONTACTO = 'info@mirardespacio.es';

// Para quién es la autorización: cambia el nombre que sale en el texto y la web citada
const MARCAS = {
  md: { nombre: 'Mirar Despacio', web: 'mirardespacio.es' },
  ok: { nombre: 'Otto Kols', web: 'ottokols.es' },
};
const marcaDe = (m) => MARCAS[m] || MARCAS.md;

// Cláusulas comunes: van en todos los tipos, después de las específicas
const COMUNES = [
  'Esta autorización es gratuita y no supone ningún pago para ninguna de las partes. {marca} no cederá el material a terceros, y no usará tu imagen o tu voz para publicidad de marcas ni para ningún otro fin comercial distinto de los usos que marques arriba.',
  'Ninguna de las partes podrá vender las fotografías objeto de esta autorización, salvo acuerdo previo entre ambas.',
  `Puedes retirar esta autorización cuando quieras escribiendo a ${CONTACTO}. Se retirará el contenido de las plataformas propias de {marca} en un máximo de 15 días. La retirada no afecta a los usos ya realizados ni a las copias que terceros hayan descargado o compartido antes.`,
  `Tu imagen y tu voz son datos personales. El responsable de su tratamiento es Otto Kolschinske Castro y la finalidad es la que describe este documento, con base en tu consentimiento. Puedes ejercer tus derechos de acceso, rectificación, supresión, oposición, limitación y portabilidad escribiendo a ${CONTACTO}, y reclamar ante la Agencia Española de Protección de Datos. Se guardan tu nombre, tu correo, tu firma y la fecha de la firma como justificante de este consentimiento.`,
];

const TIPOS = {
  podcast: {
    nombre: 'Aparición en el pódcast',
    titulo: 'Autorización de uso de imagen y voz · {marca}',
    contexto: [
      { id: 'episodio', etiqueta: 'Episodio o fecha de la grabación', ejemplo: 'Episodio 3 · 30 de noviembre de 2026' },
    ],
    intro: (c) => `Has participado en una entrevista grabada para el pódcast Mirar Despacio${c.episodio ? ' (' + c.episodio + ')' : ''}. Con este documento autorizas la grabación y el uso de tu imagen, tu voz, tu nombre y tus palabras, tanto en la grabación de audio y vídeo como en las fotografías que se hicieron durante la sesión.`,
    usos: [
      { id: 'podcast', obligatorio: true, texto: 'El pódcast, en Spotify y en el resto de plataformas de audio donde esté disponible.' },
      { id: 'web', obligatorio: true, texto: 'La web {web}.' },
      { id: 'redes', obligatorio: true, texto: 'Instagram y cualquier otra red social o plataforma de {marca}, en formatos como reels, stories, carruseles y fragmentos del episodio, incluida la mención de los negocios o perfiles que hayas citado.' },
    ],
    especificas: [
      '{marca} podrá editar, recortar y montar el material para adaptarlo a cada formato, sin alterar el sentido de lo dicho ni sacarlo de contexto.',
      'La autorización vale para todas las plataformas citadas, sin límite territorial, y se mantiene mientras el contenido siga publicado o hasta que la retires. Antes de publicar, Otto te enviará el episodio para que lo revises: podrás pedir ajustes razonables o la retirada de algún fragmento.',
    ],
  },

  calle: {
    nombre: 'Fotografía callejera',
    titulo: 'Autorización de uso de imagen · fotografía callejera',
    contexto: [
      { id: 'lugar', etiqueta: 'Dónde se hizo la foto', ejemplo: 'Malasaña, Madrid' },
      { id: 'fecha', etiqueta: 'Cuándo', ejemplo: '2 de diciembre de 2026' },
    ],
    intro: (c) => `Otto Kolschinske Castro te ha hecho una o varias fotografías${c.lugar ? ' en ' + c.lugar : ''}${c.fecha ? ' el ' + c.fecha : ''}. Con este documento autorizas el uso de tu imagen en ellas, solo para lo que marques abajo.`,
    usos: [
      { id: 'web-redes', obligatorio: true, texto: 'Mostrar la fotografía en la web y en las redes sociales de {marca}.' },
      { id: 'concursos', obligatorio: false, texto: 'Presentarla a exposiciones, concursos y publicaciones (en papel o en pantalla).' },
    ],
    especificas: [
      'Si quieres ver la fotografía antes de que se publique, pídesela a Otto por correo y te la enviará. No se publicará con tu nombre salvo que lo pidas tú.',
      'La autorización vale solo para las fotografías hechas en el momento indicado y mientras sigan publicadas, o hasta que la retires.',
    ],
  },
};

// Sustituye {marca} y {web} por los de la marca elegida
const poner = (txt, m) => String(txt).replace(/\{marca\}/g, m.nombre).replace(/\{web\}/g, m.web);

// Lo que ve la página (sin nada interno)
function paraPagina(tipo, contexto, marca) {
  const t = TIPOS[tipo];
  if (!t) return null;
  const m = marcaDe(marca);
  return {
    version: VERSION,
    tipo,
    marca: m.nombre,
    nombreTipo: t.nombre,
    titulo: poner(t.titulo, m),
    intro: poner(t.intro(contexto || {}), m),
    usos: t.usos.map((u) => ({ id: u.id, obligatorio: !!u.obligatorio, texto: poner(u.texto, m) })),
    clausulas: [...t.especificas, ...COMUNES].map((c) => poner(c, m)),
  };
}

// Copia exacta del texto que la persona aceptó (se guarda con la firma)
function textoFirmado(tipo, contexto, usosAceptados, marca) {
  const p = paraPagina(tipo, contexto, marca);
  return {
    version: p.version,
    marca: p.marca,
    titulo: p.titulo,
    intro: p.intro,
    usosAceptados: p.usos.filter((u) => usosAceptados.includes(u.id)).map((u) => u.texto),
    usosNoAceptados: p.usos.filter((u) => !usosAceptados.includes(u.id)).map((u) => u.texto),
    clausulas: p.clausulas,
  };
}

module.exports = { VERSION, CONTACTO, MARCAS, TIPOS, paraPagina, textoFirmado };
