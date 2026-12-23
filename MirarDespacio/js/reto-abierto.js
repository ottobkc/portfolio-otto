/* Reto del mes abierto a todos (/reto/): se manda una foto sin cuenta. */
(function () {
  var API = '/api/f/fotos', CLOUD = 'https://api.cloudinary.com/v1_1/dybxateci/image/upload', PRESET = 'cuaderno_fotos', LADO = 2000;
  var $ = function (id) { return document.getElementById(id); };
  var reto = null, foto = null;
  var dia = function (iso) { return new Date(iso + 'T12:00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'long' }); };

  fetch(API + '?reto=1').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
    reto = d.reto;
    if (!reto) {
      $('retoTitulo').textContent = 'Ahora no hay ningún reto abierto';
      $('retoTexto').textContent = 'El siguiente sale después de la próxima salida.';
      return;
    }
    $('retoFecha').textContent = reto.cierre ? 'El reto · hasta el ' + dia(reto.cierre) : 'El reto';
    $('retoTitulo').textContent = reto.titulo;
    $('retoTexto').textContent = reto.enunciado;
    $('retoTexto').style.whiteSpace = 'pre-line';
    if (reto.pista) { $('retoPista').textContent = reto.pista; $('retoPista').hidden = false; }
    $('retoManda').hidden = false;
  }).catch(function () { $('retoTitulo').textContent = 'El reto del mes'; $('retoTexto').textContent = 'Ahora mismo no se puede cargar. Prueba otra vez en un rato.'; });

  fetch('/api/f/visionado').then(function (r) { return r.json(); }).then(function (d) {
    if (!d.visionado) return;
    var i = new Date(d.visionado.inicio), z = { timeZone: 'Europe/Madrid' };
    $('retoVisionado').textContent = 'El ' + i.toLocaleDateString('es-ES', Object.assign({ weekday: 'long', day: 'numeric', month: 'long' }, z)).replace(',', '') + ' a las ' +
      i.toLocaleTimeString('es-ES', Object.assign({ hour: '2-digit', minute: '2-digit' }, z)) + ' nos conectamos una hora y hablamos entre todos de las fotos de la última salida y de las del reto.' +
      (d.visionado.abierto ? ' Esta vez puede venir quien quiera.' : ' Es para la gente de Mirar Despacio+ y sus invitados.');
    if (d.visionado.abierto) $('retoIr').textContent = 'Apuntarme';
    else { $('retoIr').textContent = 'Qué es Mirar Despacio+'; $('retoIr').href = '/mirar-despacio-plus/'; }
  }).catch(function () {});

  function reducir(file) {
    return new Promise(function (ok, ko) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var k = Math.min(1, LADO / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
        c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(function (b) { b ? ok(b) : ko(new Error('formato')); }, 'image/jpeg', 0.86);
      };
      img.onerror = function () { URL.revokeObjectURL(url); ko(new Error('formato')); };
      img.src = url;
    });
  }
  function msg(t, mal) { $('retoMsg').textContent = t; $('retoMsg').className = 'aviso' + (mal ? ' md-mal' : ''); }

  $('retoArchivo').addEventListener('change', function () {
    var f = this.files[0]; if (!f) return;
    reducir(f).then(function (b) {
      foto = b; $('retoVista').src = URL.createObjectURL(b); $('retoVista').hidden = false; $('retoElegir').textContent = 'Cambiar la foto'; msg('');
    }).catch(function () { msg('Esa foto no se ha podido abrir. Prueba con otra.', true); });
  });

  $('retoForm').addEventListener('submit', function (ev) {
    ev.preventDefault();
    if (!foto) { msg('Te falta elegir la foto.', true); return; }
    var f = this, b = f.querySelector('button[type=submit]');
    b.disabled = true; msg('Enviando…');
    var fd = new FormData(); fd.append('file', foto, 'foto.jpg'); fd.append('upload_preset', PRESET);
    fetch(CLOUD, { method: 'POST', body: fd }).then(function (r) { return r.json(); }).then(function (c) {
      if (!c.secure_url) throw new Error('subida');
      return fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ accion: 'reto-abierto', refId: reto.id,
        url: c.secure_url, ancho: c.width, alto: c.height, nombre: f.nombre.value, email: f.email.value, texto: f.texto.value, web: f.web.value, publicable: f.publicable.checked }) });
    }).then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error); }); })
      .then(function () { f.hidden = true; $('retoHecho').hidden = false; $('retoHecho').scrollIntoView({ block: 'center' }); if (window.umami) umami.track('reto-abierto'); })
      .catch(function (e) {
        b.disabled = false;
        msg({ 'ya-tengo': 'Ya tengo una foto tuya de este reto, y va una por persona.', 'reto-cerrado': 'El reto acaba de cerrar.', datos: 'Revisa el nombre y el correo.',
          demasiadas: 'Demasiados intentos seguidos. Prueba en un rato.' }[e.message] || 'No se ha podido enviar. Prueba otra vez o mándamela a info@mirardespacio.es.', true);
      });
  });
})();
