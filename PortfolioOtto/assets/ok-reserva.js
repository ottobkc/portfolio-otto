/* Otto Kols · Reserva de sesión con señal (actores y retrato).
   Se monta en <div data-reserva="actores|retrato"></div>. Datos y reglas en netlify/lib/sesiones.js */
(function () {
  var cajas = document.querySelectorAll('[data-reserva]');
  if (!cajas.length) return;
  var API = '/.netlify/functions/sesiones';
  var WA = 'https://wa.me/34655146826?text=';
  var track = function (n, d) { try { window.umami && window.umami.track(n, d); } catch (e) {} };

  var css = '' +
    '.rv{display:grid;grid-template-columns:1fr 1fr;gap:clamp(24px,4vw,48px);align-items:start}.rv>*{min-width:0}' +
    '.rv-chips{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:18px}.rv-chips label{cursor:pointer}' +
    '.rv-chips input{position:absolute;opacity:0;pointer-events:none}' +
    '.rv-chips span{display:inline-block;font:13px var(--f-mono);padding:10px 14px;border:1px solid var(--linea);background:#f6f5f1}' +
    '.rv-chips input:checked+span{background:var(--tinta);color:var(--papel);border-color:var(--tinta)}' +
    '.rv-chips input:focus-visible+span{outline:2px solid var(--lapiz);outline-offset:2px}' +
    '.rv-mes{border:1px solid var(--linea);background:#f6f5f1;padding:16px;margin-bottom:12px}' +
    '.rv-mes h3{font-size:1.4rem;margin:0 0 10px}' +
    '.rv-rej{display:grid;grid-template-columns:repeat(7,1fr);gap:4px}' +
    '.rv-rej .ds{font:11px var(--f-mono);color:var(--gris);text-align:center;padding-bottom:4px}' +
    '.rv-rej button,.rv-rej .vacio{height:42px;font:14px var(--f-mono);border:1px solid transparent;background:none;color:#b5b1a8;padding:0}' +
    '.rv-rej button.libre{color:var(--tinta);border-color:var(--linea);background:var(--papel);cursor:pointer;position:relative}' +
    '.rv-rej button.libre::after{content:"";position:absolute;left:50%;bottom:5px;width:5px;height:5px;margin-left:-2.5px;border-radius:50%;background:var(--lapiz)}' +
    '.rv-rej button.libre:hover{border-color:var(--tinta)}.rv-rej button.elegido{background:var(--tinta);color:var(--papel);border-color:var(--tinta)}' +
    '.rv-horas{margin:0 0 14px;min-height:48px}.rv-horas p{font:13px var(--f-mono);color:var(--gris);margin:0 0 8px}' +
    '.rv-horas .lista{display:flex;flex-wrap:wrap;gap:8px}' +
    '.rv-horas button{font:14px var(--f-mono);padding:9px 14px;border:1px solid var(--tinta);background:var(--papel);cursor:pointer}' +
    '.rv-horas button.elegido{background:var(--tinta);color:var(--papel)}' +
    '.rv-resumen{border-left:3px solid var(--lapiz);padding:10px 14px;background:#f6f5f1;font-size:.95rem;margin-bottom:6px}' +
    '.rv-nota{font:12px/1.5 var(--f-mono);color:var(--gris);margin:10px 0 0}' +
    '.rv .check{display:flex;gap:8px;align-items:flex-start;font:13px/1.45 var(--f-cuerpo);color:var(--tinta-2)}.rv .check input{width:auto;margin-top:3px}' +
    '.rv-wa{display:inline-flex;align-items:center;gap:8px;font:13px var(--f-mono);color:var(--tinta);margin-top:16px}' +
    '.rv-wa svg{width:18px;height:18px}' +
    '@media(max-width:860px){.rv{grid-template-columns:1fr}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var DIAS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
  var fechaLarga = function (dia) { return new Date(dia + 'T12:00:00').toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }); };
  var icoWa = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.6.3-.2.2-.8.8-.8 2s.8 2.3.9 2.5c.1.2 1.6 2.5 4 3.5 1.5.6 2.1.7 2.8.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2l-.5-.3z"/></svg>';

  cajas.forEach(function (caja) {
    var pagina = caja.getAttribute('data-reserva');
    var sel = { tipo: null, dia: null, hora: null };
    var datos = null;
    var textoWa = encodeURIComponent(pagina === 'actores' ? 'Hola Otto, te escribo por una sesión de fotos para actores.' : 'Hola Otto, te escribo por una sesión de retrato.');

    caja.innerHTML =
      '<div class="rv">' +
        '<div>' +
          '<div class="rv-chips" role="radiogroup" aria-label="Sesión"></div>' +
          '<div class="rv-cal"><p class="rv-nota">Cargando huecos libres…</p></div>' +
          '<div class="rv-horas"></div>' +
        '</div>' +
        '<div>' +
          '<form class="form" novalidate>' +
            '<input type="text" name="web" tabindex="-1" autocomplete="off" class="oculto" aria-hidden="true">' +
            '<div class="rv-resumen" aria-live="polite"></div>' +
            '<div><label>Nombre *</label><input type="text" name="nombre" required autocomplete="name"></div>' +
            '<div><label>Email *</label><input type="email" name="email" required autocomplete="email"></div>' +
            '<div><label>Teléfono (para avisos de última hora)</label><input type="tel" name="telefono" autocomplete="tel"></div>' +
            '<div><label>' + (pagina === 'actores' ? '¿Para qué son las fotos? Papeles, agencia, algo que deba saber' : '¿Para qué son las fotos? Algo que deba saber') + '</label><textarea name="mensaje" rows="3"></textarea></div>' +
            '<label class="check"><input type="checkbox" name="acepta" required><span>Acepto que uses mis datos solo para gestionar esta reserva. <a href="/privacidad/">Privacidad</a></span></label>' +
            '<div><button class="btn lleno" type="submit">Reservar</button></div>' +
            '<p class="rv-nota rv-pie"></p>' +
          '</form>' +
          '<div class="ok"></div>' +
          '<a class="rv-wa" href="' + WA + textoWa + '" target="_blank" rel="noopener" data-wa>' + icoWa + '¿Prefieres hablarlo antes? Escríbeme por WhatsApp</a>' +
        '</div>' +
      '</div>';

    var chips = caja.querySelector('.rv-chips');
    var cal = caja.querySelector('.rv-cal');
    var horas = caja.querySelector('.rv-horas');
    var resumen = caja.querySelector('.rv-resumen');
    var form = caja.querySelector('form');
    var okBox = caja.querySelector('.ok');
    caja.querySelector('[data-wa]').addEventListener('click', function () { track('whatsapp', { pagina: pagina }); });

    function libres() { var m = {}; ((datos && datos.libres) || []).forEach(function (d) { m[d.dia] = d.horas; }); return m; }

    function pintarChips() {
      var tipos = Object.keys(datos.tipos).filter(function (k) { return k.indexOf(pagina) === 0; });
      if (!sel.tipo) sel.tipo = tipos[0];
      chips.innerHTML = tipos.map(function (k) {
        var t = datos.tipos[k];
        var nombre = t.nombre.replace(/^Actores · /, '');
        return '<label><input type="radio" name="rv-tipo-' + pagina + '" value="' + k + '"' + (k === sel.tipo ? ' checked' : '') + '><span>' + nombre + ' · ' + (t.desde ? 'desde ' : '') + t.precio + ' €</span></label>';
      }).join('');
      if (tipos.length < 2) chips.style.display = 'none';
    }

    function pintarCal() {
      var lib = libres();
      var dias = Object.keys(lib).sort();
      if (!dias.length) { cal.innerHTML = '<p class="rv-nota">Ahora mismo no me quedan huecos en el calendario. Escríbeme y buscamos fecha.</p>'; return; }
      var meses = {};
      dias.forEach(function (d) { meses[d.slice(0, 7)] = true; });
      cal.innerHTML = Object.keys(meses).sort().map(function (mes) {
        var p = new Date(mes + '-01T12:00:00');
        var titulo = p.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
        var html = '<div class="rv-mes" data-mes="' + mes + '"><h3>' + titulo.charAt(0).toUpperCase() + titulo.slice(1) + '</h3><div class="rv-rej">' +
          DIAS.map(function (d) { return '<span class="ds">' + d + '</span>'; }).join('');
        for (var i = 0; i < (p.getDay() + 6) % 7; i++) html += '<span class="vacio"></span>';
        var total = new Date(p.getFullYear(), p.getMonth() + 1, 0).getDate();
        for (var n = 1; n <= total; n++) {
          var dia = mes + '-' + (n < 10 ? '0' : '') + n;
          html += lib[dia]
            ? '<button type="button" class="libre' + (sel.dia === dia ? ' elegido' : '') + '" data-dia="' + dia + '" aria-label="' + fechaLarga(dia) + ', libre">' + n + '</button>'
            : '<button type="button" disabled aria-label="' + fechaLarga(dia) + ', sin huecos">' + n + '</button>';
        }
        return html + '</div></div>';
      }).join('');
    }

    function pintarHoras() {
      if (!sel.dia) { horas.innerHTML = '<p>Elige un día con punto naranja.</p>'; return; }
      horas.innerHTML = '<p>' + fechaLarga(sel.dia) + '</p><div class="lista">' + (libres()[sel.dia] || []).map(function (h) {
        return '<button type="button" data-hora="' + h + '" class="' + (sel.hora === h ? 'elegido' : '') + '">' + h + '</button>';
      }).join('') + '</div>';
    }

    function pintarResumen() {
      var t = datos.tipos[sel.tipo];
      resumen.innerHTML = '<strong>' + t.nombre + ' · ' + (t.desde ? 'desde ' : '') + t.precio + ' €</strong><br><span>' + t.detalle + '</span><br>' +
        (sel.dia && sel.hora ? fechaLarga(sel.dia) + ' a las ' + sel.hora : '<span class="mono">Falta elegir día y hora</span>');
      caja.querySelector('.rv-pie').textContent = datos.pagoDirecto
        ? 'Para guardar el hueco se pagan ' + datos.senal + ' € de señal con tarjeta, que se descuentan del precio. El resto, el día de la sesión.'
        : 'Te guardo el hueco y te escribo en menos de 24 horas para confirmarlo. La señal es de ' + datos.senal + ' € y se descuenta del precio.';
    }

    // Las horas salen justo debajo del mes del día elegido (si no, debajo de todo)
    function colocarHoras() {
      var m = sel.dia && cal.querySelector('[data-mes="' + sel.dia.slice(0, 7) + '"]');
      if (m) m.insertAdjacentElement('afterend', horas); else cal.insertAdjacentElement('afterend', horas);
    }
    function todo() { pintarCal(); colocarHoras(); pintarHoras(); pintarResumen(); }

    chips.addEventListener('change', function (e) { if (e.target.name) { sel.tipo = e.target.value; pintarResumen(); } });
    cal.addEventListener('click', function (e) {
      var b = e.target.closest('button.libre'); if (!b) return;
      sel.dia = b.dataset.dia; sel.hora = null; todo();
    });
    horas.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-hora]'); if (!b) return;
      sel.hora = b.dataset.hora; pintarHoras(); pintarResumen();
    });

    function cargar() {
      return fetch(API, { headers: { Accept: 'application/json' } })
        .then(function (r) { if (!r.ok) throw new Error(); return r.json(); })
        .then(function (d) { datos = d; pintarChips(); todo(); });
    }
    cargar().catch(function () {
      cal.innerHTML = '<p class="rv-nota">No he podido cargar el calendario. Escríbeme por WhatsApp o desde <a href="/contacto/?tipo=' + pagina + '">contacto</a> y buscamos fecha.</p>';
      form.style.display = 'none';
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = form.querySelector('button[type=submit]');
      if (!form.nombre.value.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.value.trim())) { alert('Pon tu nombre y un email válido.'); return; }
      if (!(sel.dia && sel.hora)) { alert('Elige un día y una hora en el calendario.'); return; }
      if (!form.acepta.checked) { alert('Marca la casilla de privacidad para poder reservar.'); return; }
      btn.disabled = true; btn.textContent = 'Un momento…';
      fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
        tipo: sel.tipo, dia: sel.dia, hora: sel.hora, nombre: form.nombre.value, email: form.email.value,
        telefono: form.telefono.value, mensaje: form.mensaje.value, acepta: true, web: form.web.value, pagina: location.pathname,
      }) }).then(function (r) {
        if (r.status === 409) {
          alert('Vaya, ese hueco acaba de ocuparse. Elige otro, porfa.');
          sel.dia = null; sel.hora = null; btn.disabled = false; btn.textContent = 'Reservar';
          return cargar();
        }
        if (!r.ok) throw new Error();
        return r.json().then(function (j) {
          track('reserva-solicitud', { tipo: sel.tipo });
          if (j.pago) { track('reserva-pago', { tipo: sel.tipo }); location.href = j.pago; return; }
          form.style.display = 'none';
          okBox.innerHTML = '<strong>¡Hueco guardado!</strong> ' + fechaLarga(sel.dia) + ' a las ' + sel.hora + '. Te escribo en menos de 24 horas para confirmarlo y mandarte el enlace de la señal.';
          okBox.style.display = 'block';
        });
      }).catch(function () {
        btn.disabled = false; btn.textContent = 'Reservar';
        alert('No se ha podido reservar. Escríbeme por WhatsApp o a ottobkc@gmail.com y lo cerramos.');
      });
    });
  });
})();
