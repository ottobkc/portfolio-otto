/* Portada de la zona de socios (/socios/): próximo visionado, último comentario, reto e invitación. */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var pruebas = !/mirar/.test(location.hostname);
  var Z = { timeZone: 'Europe/Madrid' };
  var vis = null, arrancado = false;
  function op(o) { return Object.assign({}, o, Z); }
  function hora(d) { return d.toLocaleTimeString('es-ES', op({ hour: '2-digit', minute: '2-digit' })); }
  function dia(d) { return d.toLocaleDateString('es-ES', op({ weekday: 'long', day: 'numeric', month: 'long' })).replace(',', ''); }
  function pedir(ruta, cuerpo) {
    return netlifyIdentity.currentUser().jwt().then(function (t) {
      return fetch('/api/f/' + ruta, { method: cuerpo ? 'POST' : 'GET', headers: Object.assign({ Authorization: 'Bearer ' + t }, cuerpo ? { 'Content-Type': 'application/json' } : {}),
        body: cuerpo ? JSON.stringify(cuerpo) : undefined });
    }).then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || 'error'); return j; }); });
  }

  function pintarVisionado() {
    if (!vis || !vis.visionado) return;
    var i = new Date(vis.visionado.inicio), falta = i - Date.now();
    var enMarcha = falta < 20 * 60e3;
    $('visCuando').textContent = dia(i) + ', ' + hora(i);
    $('visAcc').hidden = false;
    $('visVoy').hidden = !!vis.voy;
    $('visEntrar').hidden = !(vis.voy && vis.enlace && falta < 24 * 3600e3);
    if (vis.enlace) $('visEntrar').href = vis.enlace;
    $('visNoVoy').hidden = !vis.voy || enMarcha;
    $('visNota').textContent = !vis.voy ? 'Si no puedes venir, hablamos de tu foto igual y luego te cuento.' :
      vis.enlace ? 'Tienes sitio. El enlace está en tu correo y ese día lo verás también aquí.' : 'Tienes sitio. Te mando el enlace por correo unos días antes.';
    $('invita').hidden = enMarcha;
    if (vis.mia && vis.mia.usadaPor) {
      $('invTxt').textContent = vis.mia.usadaPor + ' ya tiene sitio, viene de tu parte.';
      $('invBoton').hidden = true;
    }
  }

  function voy(valor) {
    $('visVoy').disabled = true;
    pedir('visionado', { accion: 'voy', valor: valor }).then(function (j) { vis.voy = j.voy; vis.enlace = j.enlace || ''; pintarVisionado(); if (window.umami) umami.track('visionado-voy', { valor: valor }); })
      .catch(function () { $('visNota').textContent = 'No se ha podido guardar. Prueba otra vez.'; })
      .then(function () { $('visVoy').disabled = false; });
  }
  $('visVoy').addEventListener('click', function () { voy(true); });
  $('visNoVoy').querySelector('button').addEventListener('click', function () { voy(false); });

  // Invitación: se crea antes de que haga falta, porque el móvil solo deja compartir justo al pulsar
  var enlaceInv = '';
  function prepararInvitacion() {
    if (!vis.visionado || (vis.mia && vis.mia.usadaPor)) return;
    if (vis.mia) enlaceInv = location.origin + '/visionado/?i=' + vis.mia.clave;
  }
  function compartir() {
    var t = 'El ' + dia(new Date(vis.visionado.inicio)) + ' a las ' + hora(new Date(vis.visionado.inicio)) +
      ' nos juntamos por videollamada a ver y comentar las fotos que hemos hecho por Madrid. Puedo llevar a una persona y he pensado en ti:';
    if (navigator.share) return navigator.share({ text: t, url: enlaceInv }).catch(function (e) { if (e.name !== 'AbortError') copiar(t); });
    copiar(t);
  }
  function copiar(t) {
    var todo = t + ' ' + enlaceInv;
    (navigator.clipboard ? navigator.clipboard.writeText(todo) : Promise.reject()).then(function () { $('invNota').textContent = 'Copiado. Pégalo donde quieras mandarlo. Vale para una persona.'; })
      .catch(function () { $('invNota').textContent = enlaceInv; });
  }
  $('invBoton').addEventListener('click', function () {
    if (enlaceInv) return compartir();
    var b = this; b.disabled = true;
    pedir('visionado', { accion: 'invitar' }).then(function (j) { vis.mia = j; prepararInvitacion(); b.textContent = 'Mandar la invitación'; b.disabled = false; compartir(); })
      .catch(function () { b.disabled = false; $('invNota').textContent = 'No se ha podido crear. Prueba otra vez.'; });
  });

  function pintarFotos(d) {
    var com = d.mias.filter(function (f) { return f.comentario; }).sort(function (a, b) { return (b.comentadaEn || 0) - (a.comentadaEn || 0); });
    if (com[0]) {
      var f = com[0], c = f.comentario.trim(), largo = c.length > 220;
      $('ultFoto').src = f.url;
      $('ultTexto').textContent = '«' + (largo ? c.slice(0, 220).replace(/\s+\S*$/, '') + '…' : c) + '»';
      var ir = (f.tipo === 'reto' ? '/retos/' : '/cuaderno/') + '#foto-' + f.id;
      $('ultIr').href = ir; $('ultFotoA').href = ir;
      if (!largo) $('ultIr').textContent = 'Contestar';
      $('ultima').hidden = f.tipo === 'taller';
    }
    // Salida de las dos últimas semanas a la que vino y de la que aún no ha subido nada
    var hace = new Date(Date.now() - 15 * 864e5).toISOString().slice(0, 10);
    var s = d.salidas.filter(function (x) { return x.fecha >= hace && !d.mias.some(function (f) { return f.refId === x.id; }); })[0];
    if (s) {
      $('subTxt').textContent = 'Todavía no tengo ninguna tuya de la del ' + new Date(s.fecha + 'T12:00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'long' }) + '. Hasta ' + d.limites.porSalida + ', las que más te gusten.';
      $('subir').hidden = false;
    }
    if (d.reto && !d.reto.bloqueado) {
      var mia = d.mias.some(function (f) { return f.tipo === 'reto' && f.refId === d.reto.id; });
      $('retoCuando').textContent = 'el reto' + (d.reto.cierre ? ', hasta el ' + new Date(d.reto.cierre + 'T12:00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'long' }) : '');
      $('retoTit').textContent = d.reto.titulo;
      var e = d.reto.enunciado || '';
      $('retoTxt').textContent = mia ? 'Ya tengo tu foto.' : e.length > 150 ? e.slice(0, 150).replace(/\s+\S*$/, '') + '…' : e;
      $('reto').hidden = false;
    }
    if (d.total) $('retosTxt').textContent = 'Llevas ' + d.total + (d.total === 1 ? ' hecho' : ' hechos');
  }

  // Salida que todavía no se ha anunciado en público: los de MD+ se apuntan antes
  function anticipada(eventos, u) {
    var s = (eventos || []).filter(function (e) { return e.anticipada; })[0], caja = $('anticipada');
    if (!s) return;
    var esc = function (t) { var e = document.createElement('i'); e.textContent = t || ''; return e.innerHTML.replace(/"/g, '&quot;'); };
    var i = new Date(s.inicio), n = ((u.user_metadata && u.user_metadata.full_name) || '').split(' ');
    caja.innerHTML = '<h2>' + esc(s.titulo) + '</h2><p>El ' + esc(dia(i)) + ' a las ' + hora(i) + '. No lo anuncio hasta el ' +
      new Date(s.publicaDesde).toLocaleDateString('es-ES', op({ day: 'numeric', month: 'long' })) + ', así que tienes sitio antes que nadie.</p>' +
      '<form class="formulario"><div class="z-dos"><div><label for="anN">Nombre</label><input type="text" id="anN" name="nombre" required value="' + esc(n[0]) + '"></div>' +
      '<div><label for="anA">Apellidos</label><input type="text" id="anA" name="apellidos" required value="' + esc(n.slice(1).join(' ')) + '"></div></div>' +
      '<div><label for="anT">Teléfono (opcional)</label><input type="tel" id="anT" name="telefono"></div>' +
      '<label class="check"><input type="checkbox" name="acepta_imagen" value="si" required> <span>Acepto que las fotos del grupo puedan usarse para dar a conocer Mirar Despacio en la web y en redes.</span></label>' +
      '<label class="check"><input type="checkbox" name="acepta_novedades" value="si"> <span>Quiero recibir por email novedades de Mirar Despacio (talleres y actividades nuevas). Opcional.</span></label>' +
      '<label class="check"><input type="checkbox" name="acepta_datos" value="si" required> <span>Acepto que se usen mis datos para gestionar la inscripción (<a href="/privacidad/" target="_blank">privacidad</a>).</span></label>' +
      '<p><button class="z-boton" type="submit">Reservar mi plaza</button></p><p class="aviso" role="status"></p></form>';
    caja.hidden = false;
    caja.querySelector('form').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var datos = Object.fromEntries(new FormData(this)), m = this.querySelector('.aviso'), b = this.querySelector('button'), f = this;
      datos.anticipada = 'si'; b.disabled = true; m.textContent = 'Reservando…';
      pedir('inscripcion', datos).then(function (j) {
        f.outerHTML = '<p><strong>' + (j.yaEstaba ? 'Ya estabas en la lista.' : 'Plaza reservada.') + '</strong> Te llega un correo con los detalles.</p>';
      }).catch(function () { m.textContent = 'No se ha podido reservar. Prueba otra vez o escríbeme.'; b.disabled = false; });
    });
  }

  function empezar(u) {
    if (arrancado) return; arrancado = true;
    var n = ((u.user_metadata && u.user_metadata.full_name) || '').trim().split(' ')[0];
    $('hola').textContent = n ? 'Hola, ' + n + '.' : 'Hola.';
    pedir('visionado').then(function (d) { vis = d; pintarVisionado(); prepararInvitacion(); }).catch(function () {});
    // La foto de la tarjeta: una de las que se van a ver
    pedir('visionado?fotos=1').then(function (d) {
      var f = d.fotos[0];
      if (!f) { $('visVer').hidden = true; return; }
      $('visFoto').src = f.grande.replace('w_2000', 'w_1200'); $('visFoto').alt = 'Foto de ' + f.nombre; $('visFoto').hidden = false;
    }).catch(function () { $('visVer').hidden = true; });
    pedir('fotos').catch(function () { return null; }).then(function (d) {
      if (d) pintarFotos(d);
      var extra = d && d.reto && !d.reto.bloqueado && d.reto.cierre ? [{ tipo: 'reto', titulo: 'Cierra el reto: ' + d.reto.titulo, inicio: new Date(d.reto.cierre + 'T20:00:00').toISOString(), url: '/retos/' }] : [];
      return MDAgenda.pintar($('agenda'), { extra: extra, anticipadas: true });
    }).then(function (ev) { anticipada(ev, u); }).catch(function (e) { console.warn(e); });
  }
  netlifyIdentity.on('init', function (u) { if (u) empezar(u); else if (!pruebas) location.replace('/acceso/'); });
  netlifyIdentity.on('login', empezar);
  netlifyIdentity.init();
  $('salir').addEventListener('click', function () { netlifyIdentity.logout(); location.replace('/acceso/'); });
})();
