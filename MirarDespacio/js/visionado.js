/* Visionado del mes: la página de invitados (/visionado/) y lo que sale de él en /mirar-despacio-plus/. */
(function () {
  var API = '/api/f/visionado';
  var $ = function (id) { return document.getElementById(id); };
  var ZONA = 'Europe/Madrid';
  function cuando(iso) {
    var d = new Date(iso);
    return d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', timeZone: ZONA }).replace(',', '') + ' a las ' +
      d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', timeZone: ZONA });
  }
  var clave = (location.search.match(/[?&]i=([a-f0-9]{16})/) || [])[1] || '';
  var datos = fetch(API + (clave ? '?i=' + clave : '')).then(function (r) { if (!r.ok) throw 0; return r.json(); });

  // --- /mirar-despacio-plus/ ---
  if ($('mdProximo')) {
    datos.then(function (d) {
      if (!d.visionado) return;
      $('mdProximo').textContent = 'El próximo es el ' + cuando(d.visionado.inicio) + '.';
      $('mdProximo').hidden = false;
    }).catch(function () {});
    var botones = document.querySelectorAll('[data-nivel]');
    var elegir = function (n) {
      botones.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.nivel === n)); });
      document.querySelectorAll('[data-panel]').forEach(function (p) { p.hidden = p.dataset.panel !== n; });
    };
    botones.forEach(function (b) { b.addEventListener('click', function () { elegir(b.dataset.nivel); }); });
    elegir('con');
    // Una foto del muro con su comentario: siempre de las que su autor deja publicar
    fetch('https://ottokols.es/.netlify/functions/fotos?muro=1').then(function (r) { return r.json(); }).then(function (l) {
      var f = l.filter(function (x) { return /qkcrltvha8xjcklvaszj/.test(x.grande); })[0] ||
        l.filter(function (x) { return x.comentario && x.comentario.length > 80 && x.comentario.length < 420; })[0];
      if (!f) return;
      $('mdcFoto').src = f.grande.replace('w_1800', 'w_1100');
      $('mdcFoto').alt = 'Foto de ' + f.nombre;
      $('mdcTexto').textContent = '«' + f.comentario.trim() + '»';
      $('mdcAutor').textContent = 'Foto de ' + f.nombre + (f.donde ? ' · ' + f.donde : '');
      $('mdComentario').hidden = false;
    }).catch(function () {});
  }

  // --- /visionado/ ---
  if (!$('visForm')) return;
  function cerrar(motivo) { $('visMotivo').textContent = motivo; $('visCerrado').hidden = false; }
  datos.then(function (d) {
    if (!d.visionado) return cerrar('Todavía no hay fecha para el próximo. En cuanto la tenga, la pongo aquí.');
    var inv = d.invitacion;
    $('visCuando').textContent = 'El ' + cuando(d.visionado.inicio) + '. Una hora comentando las fotos que hemos hecho por Madrid.';
    if (inv && !inv.usada) { $('visDe').textContent = (inv.de || 'Alguien de dentro') + ' te guarda un sitio'; $('visDe').hidden = false; }
    if ((inv && !inv.usada) || d.visionado.abierto) { $('visForm').hidden = false; return; }
    cerrar(inv ? 'Esta invitación ya la ha usado otra persona. Pídele a quien te la mandó que me escriba y lo arreglamos.'
      : 'Es para la gente de Mirar Despacio+ y sus invitados. Si conoces a alguien de dentro, pídele que te invite.');
  }).catch(function () { cerrar('Ahora mismo no puedo cargar la fecha. Prueba otra vez en un rato.'); });

  $('visForm').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var f = this, b = f.querySelector('button'), m = $('visMsg');
    b.disabled = true; m.className = 'aviso'; m.textContent = 'Un segundo…';
    fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ accion: 'apuntarme', nombre: f.nombre.value, email: f.email.value, web: f.web.value, i: clave }) })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error); }); })
      .then(function () { f.hidden = true; $('visHecho').hidden = false; if (window.umami) umami.track('visionado-apuntado', { invitado: !!clave }); })
      .catch(function (e) {
        b.disabled = false; m.className = 'aviso md-mal';
        m.textContent = { 'invitacion-usada': 'Esta invitación ya la ha usado otra persona.', datos: 'Revisa el nombre y el correo.', demasiadas: 'Demasiados intentos seguidos. Prueba en un rato.' }[e.message] ||
          'No he podido apuntarte. Prueba otra vez o escríbeme a info@mirardespacio.es.';
      });
  });
})();
