/* Mirar Despacio · comportamiento común (menú, apariciones, visor de fotos) */
(function () {
  // Menú móvil
  var boton = document.querySelector('.nav-boton');
  var menu = document.querySelector('.nav ul');
  if (boton && menu) {
    var ponMenu = function (abrir) {
      if (abrir) {
        // El menú empieza justo debajo de la barra, esté donde esté (con la franja de Navidad arriba, la barra baja)
        var abajo = Math.max(0, Math.round(boton.closest('header, nav, .nav').getBoundingClientRect().bottom));
        menu.style.top = abajo + 'px'; menu.style.height = 'calc(100dvh - ' + abajo + 'px)';
      }
      menu.classList.toggle('abierto', abrir);
      boton.setAttribute('aria-expanded', abrir ? 'true' : 'false');
      document.documentElement.classList.toggle('menu-abierto', abrir);  // la página de detrás no se mueve
    };
    boton.addEventListener('click', function () { ponMenu(!menu.classList.contains('abierto')); });
    // Se cierra al elegir algo (también los enlaces a otra parte de la misma página),
    // al tocar fuera, con Escape, al volver atrás en el navegador y al girar a horizontal ancho.
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) ponMenu(false); });
    document.addEventListener('click', function (e) {
      if (menu.classList.contains('abierto') && !menu.contains(e.target) && !boton.contains(e.target)) ponMenu(false);
    });
    addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu.classList.contains('abierto')) { ponMenu(false); boton.focus(); } });
    addEventListener('pageshow', function () { ponMenu(false); });
    addEventListener('resize', function () { if (innerWidth > 820 && menu.classList.contains('abierto')) ponMenu(false); });
  }

  // Aparición suave al hacer scroll
  var revelar = document.querySelectorAll('.revelar');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('visible'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    revelar.forEach(function (el) { io.observe(el); });
  } else {
    revelar.forEach(function (el) { el.classList.add('visible'); });
  }

  // Reproductor de Spotify: solo se carga si la persona lo pide (Spotify usa sus propias cookies)
  document.querySelectorAll('.spotify-fachada').forEach(function (caja) {
    var btn = caja.querySelector('.spotify-cargar');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var f = document.createElement('iframe');
      f.src = caja.getAttribute('data-spotify');
      f.title = caja.getAttribute('data-titulo') || 'Reproductor de Spotify';
      f.height = caja.getAttribute('data-alto') || '352';
      f.setAttribute('allow', 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture');
      f.style.cssText = 'border:0;border-radius:12px;width:100%;display:block;';
      caja.innerHTML = '';
      caja.classList.add('cargado');
      caja.appendChild(f);
    });
  });

  // Visor de fotos: cualquier botón con data-foto dentro de [data-visor]
  var visor = document.createElement('div');
  visor.className = 'visor';
  visor.setAttribute('role', 'dialog');
  visor.setAttribute('aria-label', 'Foto ampliada');
  visor.innerHTML = '<button class="cerrar" aria-label="Cerrar">✕</button>' +
    '<button class="ant" aria-label="Anterior">‹</button><img alt="">' +
    '<button class="sig" aria-label="Siguiente">›</button>';
  document.body.appendChild(visor);
  var img = visor.querySelector('img');
  var lista = [], pos = 0, inicioX = null;

  function mostrar(i) {
    pos = (i + lista.length) % lista.length;
    img.src = lista[pos].dataset.foto;
    img.alt = lista[pos].querySelector('img') ? lista[pos].querySelector('img').alt : '';
  }
  function cerrar() { visor.classList.remove('abierto'); document.body.style.overflow = ''; }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-foto]');
    if (!b) return;
    var grupo = b.closest('[data-visor]');
    lista = grupo ? Array.prototype.slice.call(grupo.querySelectorAll('[data-foto]')) : [b];
    mostrar(lista.indexOf(b));
    visor.classList.add('abierto');
    document.body.style.overflow = 'hidden';
  });
  visor.querySelector('.cerrar').addEventListener('click', cerrar);
  visor.querySelector('.ant').addEventListener('click', function () { mostrar(pos - 1); });
  visor.querySelector('.sig').addEventListener('click', function () { mostrar(pos + 1); });
  visor.addEventListener('click', function (e) { if (e.target === visor) cerrar(); });
  document.addEventListener('keydown', function (e) {
    if (!visor.classList.contains('abierto')) return;
    if (e.key === 'Escape') cerrar();
    if (e.key === 'ArrowLeft') mostrar(pos - 1);
    if (e.key === 'ArrowRight') mostrar(pos + 1);
  });
  visor.addEventListener('touchstart', function (e) { inicioX = e.touches[0].clientX; }, { passive: true });
  visor.addEventListener('touchend', function (e) {
    if (inicioX === null) return;
    var dx = e.changedTouches[0].clientX - inicioX;
    if (Math.abs(dx) > 50) mostrar(pos + (dx < 0 ? 1 : -1));
    inicioX = null;
  });

  // «¿Sabes de alguien que se quiera venir contigo?»: el mensaje lo manda quien se apunta, desde su WhatsApp o su
  // correo. Así no guardamos ni escribimos a direcciones de gente que no nos ha dado permiso (LSSI, art. 21).
  function traerAlguien(caja, salida) {
    var t = 'Me he apuntado a una salida de fotos en grupo por Madrid' + (salida ? ', el ' + salida : '') + ', y me he acordado de ti. ¿Te vienes conmigo? Vale cualquier cámara, el móvil también. ' + location.origin + '/salidas/';
    var d = document.createElement('div');
    d.style.cssText = 'margin-top:26px;padding-top:22px;border-top:1px solid #dcdcd8';
    d.innerHTML = '<p style="margin:0 0 4px"><strong>¿Sabes de alguien que se quiera venir contigo?</strong></p><p style="margin:0 0 14px">Mándale el mensaje, ya está escrito.</p><p style="display:flex;flex-wrap:wrap;gap:10px 24px;margin:0"><a class="boton" target="_blank" rel="noopener">Por WhatsApp</a><a class="boton claro">Por correo</a></p>';
    var a = d.querySelectorAll('a');
    a[0].href = 'https://wa.me/?text=' + encodeURIComponent(t);
    a[1].href = 'mailto:?subject=' + encodeURIComponent('¿Te vienes a hacer fotos conmigo?') + '&body=' + encodeURIComponent(t);
    a.forEach(function (x, i) { x.addEventListener('click', function () { if (window.umami) window.umami.track('salida-traer', { via: i ? 'correo' : 'whatsapp' }); }); });
    caja.appendChild(d);
  }

  // Formularios Formspree sin salir de la página
  document.querySelectorAll('form[data-formspree]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = f.querySelector('button[type=submit]');
      var ok = document.getElementById(f.dataset.ok);
      btn.disabled = true;
      var hecho = function (texto) {
        f.style.display = 'none';
        if (ok) {
          var t = ok.querySelector('[data-ok-texto]');
          if (t && texto) t.textContent = texto;
          ok.style.display = 'block';
        }
        if (window.umami && f.dataset.evento) window.umami.track(f.dataset.evento);
      };
      var formspree = function () {
        return fetch(f.action, { method: 'POST', body: new FormData(f), headers: { Accept: 'application/json' } })
          .then(function (r) { if (!r.ok) throw new Error(); hecho(); });
      };
      // Inscripción a salidas: va directa al CRM y contesta con plaza / lista de espera.
      // Si el CRM falla, se manda por Formspree como siempre.
      var envio = !f.dataset.inscripcion ? formspree() : fetch(f.dataset.inscripcion, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(f))),
      }).then(function (r) {
        if (!r.ok) throw new Error();
        return r.json();
      }).then(function (d) {
        var mail = ' Te acabo de mandar un email con los detalles (mira en spam si no lo ves).';
        var txt = d.estado === 'espera'
          ? 'Esta salida ya está completa: estás en lista de espera' + (d.posicion ? ' (número ' + d.posicion + ')' : '') + '. Si se libera una plaza, te escribo.'
          : d.estado === 'sin-fecha'
            ? 'Tienes plaza en la próxima salida. En cuanto haya fecha te escribo con el día, la hora y el punto de encuentro.'
            : 'Tienes plaza' + (d.salida ? ' para la salida del ' + d.salida : '') + '. Unos días antes te mando el punto de encuentro.';
        if (d.yaEstaba) txt = 'Ya te habías apuntado. ' + txt;
        hecho(txt + (d.correo ? mail : ''));
        if (ok && d.estado !== 'espera') traerAlguien(ok, String(d.salida || '').split(' · ')[0]);
      }).catch(formspree);
      envio
        .catch(function () {
          btn.disabled = false;
          alert('No se ha podido enviar. Prueba otra vez o escríbeme a info@mirardespacio.es');
        });
    });
  });
})();
