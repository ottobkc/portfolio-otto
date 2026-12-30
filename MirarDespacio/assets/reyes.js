/* Carta fotográfica a los Reyes: /reyes/ (escribir la carta) y /reyes/<codigo>/ (la carta de alguien).
 * Quien escribe una carta recibe una clave; se guarda en su navegador y va en el enlace de sus correos (#clave=…).
 * Con clave ve su carrete; sin ella, la página para dejar deseos. Datos: netlify/functions/reyes.js (ottokols.es). */
(function () {
  var API = 'https://ottokols.es/.netlify/functions/reyes', LS = 'md_reyes', WEB = 'mirardespacio.es/reyes/';
  var $ = function (i) { return document.getElementById('ry-' + i); };
  var codigo = (location.pathname.match(/^\/reyes\/([a-z0-9-]{3,24})\/?$/) || [])[1] || '';
  var q = new URLSearchParams(location.search);
  var hash = {}; location.hash.slice(1).split('&').forEach(function (x) { var p = x.split('='); if (p[1]) hash[p[0]] = decodeURIComponent(p[1]); });
  var yo = {}; try { yo = JSON.parse(localStorage.getItem(LS)) || {}; } catch (e) {}
  var guardar = function () { try { localStorage.setItem(LS, JSON.stringify(yo)); } catch (e) {} };
  var evento = function (n) { try { window.umami && window.umami.track(n); } catch (e) {} };
  var mia = null, carta = null;
  var ERR = {
    faltan: 'Falta algo por escribir.', email: 'Revisa el correo, parece que falta algo.', palabra: 'Hay una palabra que no pasa el filtro. Prueba a decirlo de otra forma.',
    enlace: 'Sin enlaces, correos ni teléfonos, por favor.', lento: 'Demasiados intentos seguidos. Prueba dentro de un rato.', lleno: 'Su carrete ya está lleno: no caben más propuestas.',
    clave: 'No encuentro ninguna carta con esa clave.', cerrado: 'Los Reyes ya han pasado. El año que viene, más.', 'no-existe': 'Esta carta ya no está.'
  };
  function pedir(datos) {
    // Sin cabecera de JSON a propósito: así el navegador no hace una petición previa y va más rápido
    return fetch(typeof datos === 'string' ? API + '?c=' + encodeURIComponent(datos) : API, typeof datos === 'string' ? {} : { method: 'POST', body: JSON.stringify(datos) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw { codigo: j.error, st: r.status }; return j; }); });
  }
  var texto = function (e) { return ERR[e && e.codigo] || 'No ha salido. Mira la conexión y prueba otra vez.'; };
  var plural = function (n) { return n === 1 ? '1 propuesta' : n + ' propuestas'; };
  var hueco = function (n) { return n < 12 ? 12 : n < 24 ? 24 : 36; };
  function fotogramas(el, n, antes) {
    el.innerHTML = '';
    for (var i = 0; i < hueco(n); i++) {
      var d = document.createElement('div'); d.textContent = i + 1;
      if (i < n) d.className = i >= antes ? 'on nuevo' : 'on';
      el.appendChild(d);
    }
  }
  function tarjeta(id, titulo, t) {
    var a = document.createElement('b'), d = document.createElement('span'); a.textContent = titulo; d.textContent = t;
    $(id).innerHTML = ''; $(id).appendChild(a); $(id).appendChild(d);
  }
  function vista(v) {
    ['cargando', 'inicio', 'mio', 'amigo', 'seis', 'nada', 'mod'].forEach(function (x) { $(x).hidden = x !== v; });
  }
  function enviando(form, si) { var b = form.querySelector('[type=submit]'); b.disabled = si; }
  function contador(campo, el, max) { var f = function () { $(el).textContent = max - $(campo).value.length; }; $(campo).addEventListener('input', f); f(); }
  contador('texto', 'q', 180); contador('d', 'dq', 110);

  // ---------------------------------------------------------------- Escribir la carta
  if (yo.codigo) { $('volver').hidden = false; $('volver').href = '/reyes/' + yo.codigo + '/'; }
  $('crear').addEventListener('submit', function (e) {
    e.preventDefault(); $('e1').textContent = ''; enviando(this, true); var f = this;
    pedir({ a: 'crear', nombre: $('nombre').value, texto: $('texto').value, email: $('email').value, web: $('web').value }).then(function (r) {
      yo = { codigo: r.codigo, clave: r.clave, n: 0 }; guardar(); evento('reyes-carta');
      codigo = r.codigo; try { history.pushState(null, '', '/reyes/' + codigo + '/'); } catch (x) {}
      return abrirMia();
    }).catch(function (x) { $('e1').textContent = texto(x); }).then(function () { enviando(f, false); });
  });
  $('entrar').addEventListener('submit', function (e) {
    e.preventDefault(); $('e2').textContent = ''; enviando(this, true); var f = this;
    pedir({ a: 'mia', clave: $('clave').value }).then(function (r) {
      yo = { codigo: r.codigo, clave: r.clave, n: 0 }; guardar(); location.href = '/reyes/' + r.codigo + '/';
    }).catch(function (x) { $('e2').textContent = texto(x); enviando(f, false); });
  });

  // ---------------------------------------------------------------- Mi carrete
  function abrirMia() {
    return pedir({ a: 'mia', clave: yo.clave }).then(function (r) { mia = r; yo.codigo = r.codigo; pintarMia(); scrollTo(0, 0); });
  }
  function pintarMia() {
    var n = mia.n, antes = Math.min(yo.n || 0, n), nuevos = n - antes;
    if (mia.revelado) return pintarSeis();
    $('t').textContent = 'El carrete de ' + mia.nombre;
    $('p').textContent = !n ? 'Todavía está vacío. Comparte tu carta para que te propongan fotos.'
      : (nuevos && antes ? (nuevos === 1 ? 'Tienes una propuesta nueva. ' : 'Tienes ' + nuevos + ' propuestas nuevas. ') : '') + 'Llevas ' + plural(n) + ' sin revelar. Qué dicen, el 6 de enero.';
    fotogramas($('fr1'), n, antes);
    var hoy = new Date(), d = Math.round((new Date(2027, 0, 6) - new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate())) / 864e5);
    $('dias').textContent = d > 1 ? 'Quedan ' + d + ' días para revelarlo.' : d === 1 ? 'Se revela mañana.' : 'Se revela hoy.';
    tarjeta('c1', 'Mi propósito fotográfico para 2027', mia.texto);
    $('k').textContent = mia.clave;
    $('story').textContent = n ? 'Actualizar mi story' : 'Compartir en stories';
    $('wa').href = 'https://wa.me/?text=' + encodeURIComponent('Este es mi propósito fotográfico para 2027. ¿Qué foto te gustaría ver mía? Propónmela aquí: https://' + WEB + mia.codigo);
    $('ver').href = '/reyes/' + mia.codigo + '/?amigo=1';
    $('avisos').hidden = mia.avisos; $('avisos-si').hidden = !mia.avisos;
    yo.n = n; guardar(); vista('mio');
    lienzoStory().then(function (b) { listo.story = b; }).catch(function () {});
  }
  // Al volver a la pestaña, mira si hay deseos nuevos
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState !== 'visible' || !mia || $('dlg').open || ($('mio').hidden && $('seis').hidden)) return;
    pedir({ a: 'mia', clave: yo.clave }).then(function (r) { if (r.n !== mia.n || r.revelado !== mia.revelado) { mia = r; pintarMia(); } }).catch(function () {});
  });
  function copiar() {
    var u = 'https://' + WEB + (mia || {}).codigo;
    try { return navigator.clipboard.writeText(u).then(function () { return true; }, function () { return aMano(u); }); } catch (e) { return Promise.resolve(aMano(u)); }
  }
  function aMano(u) {
    var t = document.createElement('textarea'); t.value = u; t.style.cssText = 'position:fixed;left:0;top:0;opacity:0';
    ($('dlg').open ? $('dlg') : document.body).appendChild(t); t.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (e) {} t.remove(); return ok;
  }
  $('copiar').addEventListener('click', function () {
    copiar().then(function (ok) { $('e3').textContent = ok ? 'Enlace copiado.' : 'Tu enlace: ' + WEB + mia.codigo; evento('reyes-copiar'); });
  });
  $('wa').addEventListener('click', function () { evento('reyes-whatsapp'); });
  function avisos(email) {
    $('e4').textContent = '';
    pedir({ a: 'avisos', clave: yo.clave, email: email }).then(function (r) { mia = r; pintarMia(); $('e4').textContent = email ? 'Hecho.' : 'Hecho, no te escribo más.'; }).catch(function (x) { $('e4').textContent = texto(x); });
  }
  $('avisos').addEventListener('submit', function (e) { e.preventDefault(); if ($('email2').value) avisos($('email2').value); });
  $('sin').addEventListener('click', function () { avisos(''); });
  [$('borrar'), $('borrar2')].forEach(function (b) {
    b.addEventListener('click', function () {
      if (!b.dataset.si) { b.dataset.si = 1; b.textContent = '¿Seguro? Se borran la carta y las propuestas. Toca otra vez para borrar'; return; }
      pedir({ a: 'borrar', clave: yo.clave }).then(function () { yo = {}; try { localStorage.removeItem(LS); } catch (e) {} location.href = '/reyes/'; })
        .catch(function (x) { b.textContent = texto(x); });
    });
  });

  // ---------------------------------------------------------------- Dejar un deseo
  function pintarAmigo() {
    var n = carta.n, lleno = n >= carta.max;
    $('at').textContent = '¿Qué foto te gustaría ver de ' + carta.nombre + '?';
    tarjeta('c2', 'Su propósito fotográfico para 2027', carta.texto);
    $('al').textContent = 'Tu propuesta';
    $('deseo').hidden = lleno; $('lleno').hidden = !lleno;
    if (yo.codigo) { $('yt').textContent = 'Tu carrete'; $('yp').textContent = 'Mira si te han dejado algo nuevo.'; $('mia').textContent = 'Volver a mi carrete'; $('mia').href = '/reyes/' + yo.codigo + '/'; }
    else if (!carta.abierto) { $('yp').textContent = 'Ven un día a una salida y lo hacemos en la calle.'; $('mia').textContent = 'Ver las salidas'; $('mia').href = '/salidas/'; }
    fotogramas($('fr2'), n, n); vista('amigo');
  }
  $('chips').addEventListener('click', function (e) {
    if (e.target.tagName !== 'BUTTON') return;
    $('d').value = e.target.textContent; $('d').dispatchEvent(new Event('input')); $('d').focus();
  });
  $('deseo').addEventListener('submit', function (e) {
    e.preventDefault(); $('e5').textContent = ''; enviando(this, true); var f = this;
    pedir({ a: 'deseo', c: codigo, texto: $('d').value, firma: $('f').value, web: $('web2').value }).then(function (r) {
      carta.n = r.n; evento('reyes-deseo'); $('d').value = ''; $('d').dispatchEvent(new Event('input'));
      $('ap').textContent = 'Tu propuesta está en el fotograma ' + r.n + '. ' + (carta.revelado ? carta.nombre + ' ya puede leerla.' : carta.nombre + ' no podrá leerla hasta el 6 de enero.');
      $('a1').hidden = true; $('a2').hidden = false; $('otro').hidden = r.n >= carta.max; $('denuncia').hidden = true;
      fotogramas($('fr2'), r.n, r.n - 1); scrollTo(0, 0);
    }).catch(function (x) { $('e5').textContent = texto(x); }).then(function () { enviando(f, false); });
  });
  $('otro').addEventListener('click', function () { $('a1').hidden = false; $('a2').hidden = true; $('otro').hidden = true; scrollTo(0, 0); });
  $('denuncia').addEventListener('click', function () {
    var b = this; b.disabled = true;
    pedir({ a: 'denunciar', c: codigo }).then(function () { b.hidden = true; $('e6').textContent = 'Gracias. La reviso.'; }).catch(function (x) { b.disabled = false; $('e6').textContent = texto(x); });
  });

  // ---------------------------------------------------------------- Día 6
  function pintarSeis(anim) {
    var l = mia.deseos || [], n = l.length;
    $('sp').textContent = n ? 'Es 6 de enero y tienes ' + plural(n) + ' esperando.' : 'Esta vez nadie te ha propuesto fotos, pero el propósito sigue siendo tuyo: ' + mia.texto;
    if (new Date().getDate() !== 6) $('sp').textContent = n ? 'Tienes ' + plural(n) + ' esperando.' : $('sp').textContent;
    fotogramas($('fr3'), n, n); $('rev').hidden = !n; $('s1').hidden = !!yo.rev && n > 0; $('s2').hidden = !(yo.rev && n);
    var h = $('hoja'); h.innerHTML = '';
    l.forEach(function (x, i) {
      var c = document.createElement('div'); c.className = 'ry-f'; c.style.animationDelay = (anim ? i * 0.3 : -9) + 's';
      var t = document.createElement('span'); t.textContent = x.t; var f = document.createElement('i'); f.textContent = x.f || 'En secreto';
      c.appendChild(t); c.appendChild(f);
      if (x.ok) c.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M8 10C35-1 78 0 96 9c6 25 4 62-1 84C70 101 28 101 5 94 0 66 0 30 12 5"/></svg>');
      var d = document.createElement('button'); d.className = 'd'; d.textContent = x.ok ? 'Hecha' : 'Marcar hecha'; d.setAttribute('aria-pressed', !!x.ok);
      d.onclick = function () { cambiar({ a: 'hecha', id: x.id, ok: !x.ok }); };
      var b = document.createElement('button'); b.className = 'x'; b.textContent = 'Borrar';
      b.onclick = function () { if (b.dataset.si) cambiar({ a: 'quitar', id: x.id }); else { b.dataset.si = 1; b.textContent = '¿Seguro?'; } };
      c.appendChild(d); c.appendChild(b); h.appendChild(c);
    });
    var ok = l.filter(function (x) { return x.ok; }).length;
    $('sn').textContent = ok ? 'Llevas ' + ok + ' de ' + n + '.' : n === 1 ? '1 foto por hacer en 2027.' : n + ' fotos por hacer en 2027.';
    vista('seis');
    if (n) lienzoHoja().then(function (b) { listo.hoja = b; }).catch(function () {});
  }
  function cambiar(o) { o.clave = yo.clave; pedir(o).then(function (r) { mia = r; pintarSeis(); }).catch(function (x) { $('sn').textContent = texto(x); }); }
  $('rev').addEventListener('click', function () { yo.rev = 1; guardar(); evento('reyes-revelar'); pintarSeis(true); scrollTo(0, 0); });

  // ---------------------------------------------------------------- Imágenes para stories (1080 × 1920, hechas en el móvil)
  var NAR = '#f0701d', FILM = '#1c1715', TIT = '"MD Titulo", Verdana, sans-serif', TXT = '"MD Texto", Verdana, sans-serif', listo = {};
  function lineas(g, t, w) {
    var o = [], l = '';
    t.split(/\s+/).forEach(function (p) {
      while (g.measureText(p).width > w) { var k = p.length; while (k > 1 && g.measureText(p.slice(0, k)).width > w) k--; if (l) { o.push(l); l = ''; } o.push(p.slice(0, k)); p = p.slice(k); }
      var x = l ? l + ' ' + p : p;
      if (g.measureText(x).width > w) { o.push(l); l = p; } else l = x;
    });
    if (l) o.push(l); return o;
  }
  function encajar(g, t, w, h, max, min, peso, fuente) {
    for (var s = max; ; s -= 2) { g.font = peso + ' ' + s + 'px ' + fuente; var L = lineas(g, t, w); if (L.length * s * 1.28 <= h || s <= min) return { L: L, s: s, alto: L.length * s * 1.28 }; }
  }
  function poner(g, r, x, y) { r.L.forEach(function (l, i) { g.fillText(l, x, y + r.s + i * r.s * 1.28); }); }
  function lienzo(color, logo) {
    var k = document.createElement('canvas'); k.width = 1080; k.height = 1920; var g = k.getContext('2d');
    var f = document.fonts ? Promise.all(['700 60px "MD Titulo"', '400 60px "MD Titulo"', '600 40px "MD Texto"', '400 40px "MD Texto"'].map(function (x) { return document.fonts.load(x, 'aé1'); })).catch(function () {}) : Promise.resolve();
    var im = new Promise(function (ok) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { ok(null); }; i.src = logo; });
    return Promise.all([f, im]).then(function (r) {
      g.fillStyle = color; g.fillRect(0, 0, 1080, 1920); g.textAlign = 'center';
      if (r[1]) { var a = 88 * r[1].naturalWidth / r[1].naturalHeight; g.drawImage(r[1], 540 - a / 2, 1652, a, 88); }
      return [k, g];
    });
  }
  function aImagen(k) { return new Promise(function (ok, ko) { k.toBlob(function (b) { b ? ok(b) : ko(); }, 'image/jpeg', 0.93); }); }
  function lienzoStory() {
    var c = mia, n = c.n, total = hueco(n), rollo = Math.floor((total - 12) / 12), ini = rollo * 12;
    return lienzo(NAR, '/assets/logo-md-blanco.png').then(function (r) {
      var k = r[0], g = r[1];
      g.fillStyle = FILM; g.font = '700 78px ' + TIT; g.fillText('Mi propósito fotográfico', 540, 320); g.fillText('para 2027', 540, 410);
      g.save(); g.translate(540, 680); g.rotate(-0.022);
      g.fillStyle = '#b14a0a'; g.fillRect(-433, -192, 890, 412); g.fillStyle = '#fbfbfa'; g.fillRect(-445, -205, 890, 412);
      g.fillStyle = FILM; g.font = '600 35px ' + TXT; g.textAlign = 'left'; g.fillText('Queridos Reyes:', -395, -140); g.textAlign = 'right'; g.fillText(c.nombre, 395, 172, 700); g.textAlign = 'center';
      var b = encajar(g, c.texto, 790, 230, 62, 30, 400, TIT); poner(g, b, 0, -112 + (230 - b.alto) / 2); g.restore();
      // Dos tiras de seis fotogramas: se van encendiendo con cada deseo
      for (var f = 0; f < 2; f++) {
        var y = 948 + f * 218; g.fillStyle = FILM; g.fillRect(0, y, 1080, 206);
        g.fillStyle = NAR; for (var x = 12; x < 1080; x += 48) { g.fillRect(x, y + 11, 24, 24); g.fillRect(x, y + 171, 24, 24); }
        for (var i = 0; i < 6; i++) {
          var m = ini + f * 6 + i, on = m < n; g.fillStyle = on ? '#fbfbfa' : '#4a2c1c'; g.fillRect(9 + i * 179, y + 46, 167, 114);
          g.fillStyle = on ? FILM : '#c9a48e'; g.font = '700 ' + (on ? 60 : 34) + 'px ' + TIT; g.fillText(on ? '?' : String(m + 1), 92 + i * 179, y + (on ? 124 : 115));
        }
      }
      g.fillStyle = FILM; g.font = '700 60px ' + TIT; g.fillText(n >= c.max ? 'Mi carrete está lleno' : '¿Qué foto te gustaría ver mía?', 540, 1456);
      g.font = '400 36px ' + TXT; g.fillText(!n ? 'Las propuestas se revelan el 6 de enero' : 'Ya tengo ' + plural(n) + '. Se revela' + (n === 1 ? '' : 'n') + ' el 6 de enero', 540, 1508);
      g.font = '600 34px ' + TXT; g.fillText(WEB + c.codigo, 540, 1590);   // la pegatina del enlace va aquí encima
      return aImagen(k);
    });
  }
  function lienzoHoja() {
    var l = mia.deseos, n = l.length, co = n < 7 ? 2 : n < 25 ? 3 : 4, cw = 1032 / co, fw = cw - 12, filas = Math.ceil(n / co), H = Math.min([0, 0, 380, 300, 250][co], Math.floor(1120 / filas)), y0 = 470 + (1120 - filas * H) / 2;
    return lienzo(FILM, '/assets/logo-md-blanco.png').then(function (r) {
      var k = r[0], g = r[1]; g.fillStyle = '#fbfbfa';
      poner(g, encajar(g, 'Las fotos que quieren ver mías en 2027', 900, 180, 72, 40, 700, TIT), 540, 262); g.textAlign = 'left';
      l.forEach(function (x, i) {
        var X = 30 + (i % co) * cw, Y = y0 + Math.floor(i / co) * H, h = H - 14;
        g.fillStyle = ['#ece9e4', '#d8d4ce', '#f8f6f2'][(i * 2 + Math.floor(i / co)) % 3]; g.fillRect(X, Y, fw, h); g.fillStyle = FILM;
        poner(g, encajar(g, x.t, fw - 32, h - 56, co === 2 ? 42 : 30, 15, 400, TIT), X + 16, Y + 8);
        g.fillStyle = '#55504b'; g.font = '600 ' + (co === 2 ? 24 : 19) + 'px ' + TXT; g.fillText(x.f || 'En secreto', X + 16, Y + h - 15, fw - 32);
        if (x.ok) { g.strokeStyle = '#d8321f'; g.lineWidth = 8; g.lineJoin = 'round'; g.beginPath(); g.moveTo(X + 20, Y - 2); g.lineTo(X + fw - 22, Y - 7); g.quadraticCurveTo(X + fw + 6, Y - 4, X + fw + 3, Y + 26); g.lineTo(X + fw + 5, Y + h - 24); g.quadraticCurveTo(X + fw, Y + h + 6, X + fw - 30, Y + h + 3); g.lineTo(X + 24, Y + h + 6); g.quadraticCurveTo(X - 5, Y + h + 3, X - 4, Y + h - 26); g.lineTo(X - 6, Y + 22); g.quadraticCurveTo(X - 3, Y - 8, X + 40, Y - 11); g.stroke(); }
      });
      return aImagen(k);
    });
  }
  var DENTRO = /Instagram|FBAN|FBAV|TikTok|musical_ly|BytedanceWebview/i.test(navigator.userAgent), tipo = 'story', url = null;
  function archivo() { return new File([listo[tipo]], tipo === 'story' ? 'mi-carta-reyes.jpg' : 'mi-hoja-de-contactos.jpg', { type: 'image/jpeg' }); }
  function puede() { try { return !DENTRO && !!navigator.canShare && navigator.canShare({ files: [archivo()] }); } catch (e) { return false; } }
  function dialogo(t) {
    tipo = t; $('e7').textContent = '';
    Promise.resolve(listo[t] || (t === 'story' ? lienzoStory() : lienzoHoja())).then(function (b) {
      listo[t] = b; if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(b); $('img').src = url;
      var s = t === 'story', p = puede(), pega = 'Toca pegatinas, elige «Enlace» y pega. Ponla encima de la dirección.';
      var pasos = p ? ['Toca el botón. ' + (s ? 'Tu enlace se copia solo.' : ''), 'Elige Instagram y luego Historia.']
        : DENTRO ? ['Toca «Ver grande» y haz una captura de pantalla.', s ? 'Vuelve, copia el enlace y sube la captura a tu story.' : 'Sube la captura a tu story.']
        : ['Guarda la imagen' + (s ? '. Tu enlace se copia solo.' : '.'), 'Súbela a tu story.'];
      if (s) pasos.push(pega);
      $('pasos').innerHTML = ''; pasos.forEach(function (x) { var li = document.createElement('li'); li.textContent = x.trim(); $('pasos').appendChild(li); });
      $('va').textContent = p ? (s ? 'Copiar enlace y abrir Instagram' : 'Abrir Instagram') : DENTRO ? 'Copiar mi enlace' : s ? 'Copiar enlace y guardar imagen' : 'Guardar imagen';
      $('va').hidden = DENTRO && !s; $('dlg').classList.remove('sola'); if (!$('dlg').open) $('dlg').showModal(); $('dlg').scrollTop = 0;
    }).catch(function () { var m = t === 'story' ? 'e3' : 'sn'; $(m).textContent = 'No se ha podido hacer la imagen. Puedes hacer una captura de esta pantalla.'; });
  }
  $('story').addEventListener('click', function () { dialogo('story'); });
  $('hs').addEventListener('click', function () { dialogo('hoja'); });
  $('va').addEventListener('click', function () {
    var s = tipo === 'story', f = archivo(), p = puede(); evento(s ? 'reyes-story' : 'reyes-hoja');
    // El orden importa en iPhone: copiar y compartir tienen que salir del mismo toque, sin esperas
    var c = s ? copiar() : Promise.resolve(false);
    if (p) navigator.share({ files: [f], title: '' }).catch(function (e) { if (e && e.name !== 'AbortError') $('e7').textContent = 'No se ha abierto. Toca «Ver grande» y haz una captura.'; });
    else if (!DENTRO) { var a = document.createElement('a'); a.href = url; a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); }
    c.then(function (ok) { if (s) $('e7').textContent = ok ? 'Enlace copiado.' : 'Tu enlace: ' + WEB + mia.codigo; });
  });
  $('grande').addEventListener('click', function () { $('dlg').classList.add('sola'); });
  $('img').addEventListener('click', function () { $('dlg').classList.toggle('sola'); });
  $('cerrar').addEventListener('click', function () { $('dlg').close(); });

  // ---------------------------------------------------------------- Revisar una carta (enlace firmado del correo de Otto)
  function moderar(oculta) {
    pedir({ a: 'moderar', c: codigo, t: hash.moderar, oculta: oculta }).then(function (r) {
      $('mc').textContent = r.nombre + ': ' + r.texto; $('me').textContent = r.oculta ? 'Ahora está oculta.' : 'Ahora está publicada.'; vista('mod');
    }).catch(function () { vista('nada'); });
  }
  $('m1').addEventListener('click', function () { moderar(true); }); $('m0').addEventListener('click', function () { moderar(false); });

  // ---------------------------------------------------------------- Arranque
  addEventListener('popstate', function () { location.reload(); });
  function amigo() { return pedir(codigo).then(function (r) { carta = r; pintarAmigo(); }); }
  function fallo(x) {
    if (!(x && x.st === 404)) { $('nt').textContent = 'No se ha podido abrir'; $('np').textContent = 'Mira la conexión y recarga la página.'; }
    vista('nada');
  }
  if (!codigo) { vista('inicio'); return; }
  vista('cargando');
  if (hash.moderar) { moderar(); return; }
  if (hash.clave) {
    if (hash.clave !== yo.clave) yo = { codigo: codigo, clave: hash.clave, n: 0 };
    guardar(); try { history.replaceState(null, '', location.pathname); } catch (e) {}
  }
  if (yo.clave && yo.codigo === codigo && !q.has('amigo')) {
    abrirMia().catch(function (x) { if (x && x.st === 404) { yo = {}; guardar(); return amigo(); } throw x; }).catch(fallo);
  } else amigo().catch(fallo);
})();
