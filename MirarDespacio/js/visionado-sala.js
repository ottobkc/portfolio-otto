/* /socios/visionado/: las fotos del visionado. Los socios las ven antes; Otto, además, pone la fecha y las enseña en grande. */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var pruebas = !/mirar/.test(location.hostname), fotos = [], n = 0, admin = false, actual = null, arrancado = false;
  function pedir(ruta, cuerpo) {
    return netlifyIdentity.currentUser().jwt().then(function (t) {
      return fetch('/api/f/visionado' + (ruta || ''), { method: cuerpo ? 'POST' : 'GET', headers: Object.assign({ Authorization: 'Bearer ' + t }, cuerpo ? { 'Content-Type': 'application/json' } : {}),
        body: cuerpo ? JSON.stringify(cuerpo) : undefined });
    }).then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || 'error'); return j; }); });
  }
  function el(t, x) { var e = document.createElement(t); if (x != null) e.textContent = x; return e; }

  // ---------- Fotos ----------
  var todas = [];
  function cargar() {
    return pedir('?fotos=' + (admin ? 'todas' : '1')).then(function (d) {
      todas = d.fotos;
      var ocultas = todas.filter(function (f) { return f.publicable === false; }).length;
      $('pvTodas').hidden = !ocultas;
      $('pvTodas').querySelector('span').textContent = 'Incluir ' + (ocultas === 1 ? 'la foto' : 'las ' + ocultas + ' fotos') + ' de quien no la quiere en el muro (pregúntale antes)';
      pintar(d.inicio);
    }).catch(function () { $('pvSub').textContent = 'No he podido cargar las fotos. Recarga la página.'; });
  }
  function pintar(inicio) {
    var con = $('pvTodas').querySelector('input').checked;
    fotos = todas.filter(function (f) { return con || f.publicable !== false; });
    if (inicio !== undefined) pintar.inicio = inicio;
    $('pvSub').textContent = !pintar.inicio ? 'Todavía no hay fecha para el próximo.' : !fotos.length ? 'Aún no hay fotos comentadas de esa salida.' :
      (fotos.length === 1 ? 'Una foto' : fotos.length + ' fotos') + '. ' + (admin ? 'En una hora caben unas 20 hablando de ellas con calma.' : 'Échales un ojo si quieres, y piensa con cuál te quedarías.');
    $('pvAcc').hidden = !fotos.length;
    $('fotos').replaceChildren.apply($('fotos'), fotos.map(function (f, i) {
      var b = el('button'), im = el('img'); b.type = 'button'; im.src = f.url; im.alt = 'Foto de ' + f.nombre; im.loading = 'lazy';
      b.append(im, el('span', f.nombre)); b.addEventListener('click', function () { abrir(i); }); return b;
    }));
  }
  $('pvTodas').querySelector('input').addEventListener('change', function () { pintar(); });

  function abrir(i) {
    n = i; $('sala').hidden = false; document.documentElement.style.overflow = 'hidden'; ver();
    $('saSig').focus();
  }
  function cerrar() { $('sala').hidden = true; document.documentElement.style.overflow = ''; if (document.fullscreenElement) document.exitFullscreen(); var b = $('fotos').children[n]; if (b) b.focus(); }
  function ver() {
    var f = fotos[n];
    $('saFoto').src = f.grande; $('saFoto').alt = 'Foto de ' + f.nombre;
    $('saNombre').textContent = f.nombre; $('saDonde').textContent = f.donde;
    $('saTexto').textContent = f.texto ? '“' + f.texto + '”' : '';
    $('saComentario').textContent = f.comentario;
    destapar(false);
    $('saN').textContent = 'Foto ' + (n + 1) + ' de ' + fotos.length;
    $('saAnt').disabled = n === 0; $('saSig').disabled = n === fotos.length - 1;
    $('saAnt').style.opacity = n === 0 ? .4 : 1; $('saSig').style.opacity = n === fotos.length - 1 ? .4 : 1;
    if (fotos[n + 1]) new Image().src = fotos[n + 1].grande;
  }
  function destapar(si) {
    $('saComentario').hidden = !si; $('saTexto').hidden = !si || !fotos[n].texto;
    $('saVer').textContent = si ? 'Esconder lo que escribió Otto' : 'Ver lo que escribió Otto';
  }
  function mover(k) { if (fotos[n + k]) { n += k; ver(); } }
  $('saVer').addEventListener('click', function () { destapar($('saComentario').hidden); });
  $('saAnt').addEventListener('click', function () { mover(-1); });
  $('saSig').addEventListener('click', function () { mover(1); });
  $('saCerrar').addEventListener('click', cerrar);
  $('pvEmpezar').addEventListener('click', function () {
    abrir(0); if (admin && $('sala').requestFullscreen) $('sala').requestFullscreen().catch(function () {});
  });
  document.addEventListener('keydown', function (e) {
    if ($('sala').hidden) return;
    if (e.key === 'ArrowRight') mover(1); else if (e.key === 'ArrowLeft') mover(-1); else if (e.key === 'Escape') cerrar();
  });

  // ---------- Ajustes (solo Otto) ----------
  // Fecha y hora de Madrid -> ISO, sea cual sea la zona del ordenador
  function deMadrid(dia, hora) {
    var u = new Date(dia + 'T' + hora + ':00Z');
    var m = new Date(u.toLocaleString('sv-SE', { timeZone: 'Europe/Madrid' }).replace(' ', 'T') + 'Z');
    return new Date(u - (m - u)).toISOString();
  }
  function opciones(sel, lista, valor, nada) {
    sel.replaceChildren.apply(sel, [{ id: '', nombre: nada }].concat(lista).map(function (x) { var o = el('option', x.nombre); o.value = x.id; o.selected = x.id === valor; return o; }));
  }
  function ajustes() {
    return pedir('?ajustes=1').then(function (d) {
      var v = actual = d.visionado;
      $('ajustes').hidden = false;
      $('ajTit').textContent = v ? 'El próximo visionado' : 'Poner fecha';
      if (v) { var l = new Date(v.inicio).toLocaleString('sv-SE', { timeZone: 'Europe/Madrid' }); $('ajDia').value = l.slice(0, 10); $('ajHora').value = l.slice(11, 16); }
      $('ajEnlace').value = v ? v.enlace : '';
      opciones($('ajSalida'), d.salidas, v && v.salidaId, 'Elegir más tarde'); opciones($('ajReto'), d.retos, v && v.retoId, 'Sin reto');
      $('ajAbierto').checked = !!(v && v.abierto); $('ajAnular').hidden = !v;
      $('ajGente').hidden = !d.apuntados.length;
      $('ajGente').querySelector('summary').textContent = d.apuntados.length === 1 ? 'Una persona apuntada' : d.apuntados.length + ' personas apuntadas';
      $('ajGente').querySelector('ul').replaceChildren.apply($('ajGente').querySelector('ul'), d.apuntados.map(function (a) {
        return el('li', (a.nombre || a.email) + (a.nombre ? ' · ' + a.email : '') + (a.invitadoPor ? ' · viene con ' + a.invitadoPor : a.socio ? '' : ' · no es socio'));
      }));
    });
  }
  $('ajForm').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var m = $('ajMsg'), b = this.querySelector('[type=submit]'), inicio = deMadrid($('ajDia').value, $('ajHora').value);
    var gente = $('ajGente').hidden ? 0 : $('ajGente').querySelectorAll('li').length;
    var avisa = actual && gente && (actual.inicio !== inicio || ($('ajEnlace').value.trim() && actual.enlace !== $('ajEnlace').value.trim()));
    if (avisa && !confirm('Se avisará por correo a ' + (gente === 1 ? 'la persona apuntada' : 'las ' + gente + ' personas apuntadas') + '. ¿Guardar?')) return;
    b.disabled = true; m.textContent = 'Guardando…';
    pedir('', { accion: 'guardar', inicio: inicio, enlace: $('ajEnlace').value, salidaId: $('ajSalida').value, retoId: $('ajReto').value, abierto: $('ajAbierto').checked })
      .then(function (j) { m.textContent = 'Guardado.' + (j.avisados ? ' Correos enviados: ' + j.avisados + '.' : ''); return ajustes().then(cargar); })
      .catch(function (e) { m.textContent = { fecha: 'Esa fecha ya ha pasado.', enlace: 'El enlace tiene que empezar por https://' }[e.message] || 'No se ha podido guardar.'; })
      .then(function () { b.disabled = false; });
  });
  $('ajAnular').addEventListener('click', function () {
    if (!confirm('¿Anular el visionado? Se borra la lista de apuntados y no se avisa a nadie.')) return;
    pedir('', { accion: 'anular' }).then(function () { location.reload(); }).catch(function () { $('ajMsg').textContent = 'No se ha podido anular.'; });
  });

  function empezar(u) {
    if (arrancado) return; arrancado = true;
    admin = ((u.app_metadata && u.app_metadata.roles) || []).indexOf('admin') >= 0;
    (admin ? ajustes().catch(function () { $('pvSub').textContent = 'No he podido cargar los ajustes.'; }) : Promise.resolve()).then(cargar);
  }
  netlifyIdentity.on('init', function (u) { if (u) empezar(u); else if (!pruebas) location.replace('/acceso/'); });
  netlifyIdentity.on('login', empezar);
  netlifyIdentity.init();
})();
