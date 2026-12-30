import re
# Contenido de cada página de mirardespacio.es. Lo llama generar.py.
import json, html
from episodios import ruta_ep, construir_episodios
from spotify import reproductor

EPISODIOS_T1 = [
    (1, "Qué es para mí la fotografía callejera (y por qué nos da miedo mirar)", ""),
    (2, "Por qué no por muchas fotos que haga soy mejor fotógrafo", "Y lo que aprendí observando."),
    (3, "Qué pasa si me pillan haciendo fotos en la calle", "Legalidad y ética de fotografiar a desconocidos."),
    (4, "Cómo empezar en fotografía callejera", "Sin sentirte perdido."),
    (5, "Cómo vencer la vergüenza al hacer fotos a desconocidos", ""),
    (6, "La foto con la que alguien te recordará", ""),
    (7, "Ver no es mirar", ""),
    (8, "Hay fotos que te hacen parar", ""),
    (9, "Lo que encontré esperando", ""),
    (10, "Diez episodios mirando despacio", ""),
    (11, "¿Qué harías si te pidieran borrar una foto?", ""),
    (12, "¿Robas la foto o buscas el encuentro?", ""),
    (13, "¿Y si lo dejo todo?", ""),
    (14, "El archivo", ""),
    (15, "Publicar en el vacío del algoritmo", "Para quién fotografías cuando el alcance cae."),
    (16, "El segundo antes de publicar", "El miedo a que te juzguen y el perfeccionismo como forma de no enseñar nada."),
    (17, "Los más cercanos y el apoyo que no llega", "Por qué tu entorno no siempre apoya tus proyectos creativos, y qué esperar de él."),
    (18, "El estilo no es el género, es la mirada", "Encontrar tu mirada sin obsesionarte con buscarla."),
    (19, "El proyecto que no termina de llegar", "Tener una idea que dé sentido a las fotos."),
    (20, "Lo que ha sido este camino", "Cierre de la primera temporada."),
]


# Plataformas del podcast: pon aquí el enlace de cada una. Las vacías no se muestran.
PLATAFORMAS = [
    ("Spotify", "https://open.spotify.com/show/6G7RStaXJqr4S39eUei6BB"),
    ("Podimo", "https://podimo.com/s/mirar-despacio"),
    ("Apple Podcasts", "https://podcasts.apple.com/us/podcast/mirar-despacio/id1882729734?l=es-MX"),
    ("YouTube", "https://www.youtube.com/@mirardespaciopodcast"),
]
# Fotos del zine (URLs de Cloudinary). Vacío = no se muestra ninguna.
ZINE_FOTOS = []
# Enlace de cada episodio (número: url). Los que falten se muestran sin enlace.
EPISODIO_URL = {
    1: "https://open.spotify.com/episode/1uNhbeNInYusHKHv8UpA0m",
    2: "https://open.spotify.com/episode/2CH64lE0SJuzkxm1XlHL93",
    3: "https://open.spotify.com/episode/1UVwJrMT36Fkkt5V82HKAc",
    4: "https://open.spotify.com/episode/3SqYv22SUftMZEjgszvzgU",
    5: "https://open.spotify.com/episode/6sfCGR69gHTRT1LiVskIs9",
    6: "https://open.spotify.com/episode/4DHK43bChWQp2P8ffuNckB",
    7: "https://open.spotify.com/episode/5wPPJfgcNY0tpnj7I72eCa",
    8: "https://open.spotify.com/episode/15zKtP1OGF2US5f0lNBpit",
    9: "https://open.spotify.com/episode/0VqheFTo3sppnbsN9b6Uip",
    10: "https://open.spotify.com/episode/6G2pfpKWoQ9LITtfxhdPMj",
    11: "https://open.spotify.com/episode/4Dy4knhw0uoMzkIG7CwQlV",
    12: "https://open.spotify.com/episode/2LKIisPRNpFxsQD6hn2ocL",
    13: "https://open.spotify.com/episode/0THlIGzRWx8BQtK8vqe8XJ",
    14: "https://open.spotify.com/episode/2x4yIOTBRijfSxbwbwAP3S",
    15: "https://open.spotify.com/episode/1QFhZfkddMEEeKkMEKX77g",
    16: "https://open.spotify.com/episode/6bZwKw8zFhnyERTeXNgsgr",
    17: "https://open.spotify.com/episode/5g84DOsgXEaOfNzqbwUpsN",
    18: "https://open.spotify.com/episode/64qQonkRCmIWDb6WnWO3t3",
    19: "https://open.spotify.com/episode/4GQgEUw5NBYEB2YscmeoGi",
    20: "https://open.spotify.com/episode/2ylSTymYhY323W6Vn3Rxje",
}


# Dibujo de la carta a los Reyes: un carrete con la película asomando
REYES_SVG = '''<svg viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Un carrete de 35 milímetros con la película asomando">
<path d="M-900 196h2800v24H-900z" fill="#c9540f"/><ellipse cx="112" cy="198" rx="78" ry="9" fill="#8f3706"/><path d="M160 184h1700v14H150z" fill="#a84307"/>
<g><path d="M150 62h1700v122H150z" fill="#1c1715"/><g fill="#f0701d"><path d="M174 68h7v10h-7zM174 168h7v10h-7z"/><path d="M187 68h7v10h-7zM187 168h7v10h-7z"/><path d="M200 68h7v10h-7zM200 168h7v10h-7z"/><path d="M213 68h7v10h-7zM213 168h7v10h-7z"/><path d="M226 68h7v10h-7zM226 168h7v10h-7z"/><path d="M239 68h7v10h-7zM239 168h7v10h-7z"/><path d="M252 68h7v10h-7zM252 168h7v10h-7z"/><path d="M265 68h7v10h-7zM265 168h7v10h-7z"/><path d="M278 68h7v10h-7zM278 168h7v10h-7z"/><path d="M291 68h7v10h-7zM291 168h7v10h-7z"/><path d="M304 68h7v10h-7zM304 168h7v10h-7z"/><path d="M317 68h7v10h-7zM317 168h7v10h-7z"/><path d="M330 68h7v10h-7zM330 168h7v10h-7z"/><path d="M343 68h7v10h-7zM343 168h7v10h-7z"/><path d="M356 68h7v10h-7zM356 168h7v10h-7z"/><path d="M369 68h7v10h-7zM369 168h7v10h-7z"/><path d="M382 68h7v10h-7zM382 168h7v10h-7z"/><path d="M395 68h7v10h-7zM395 168h7v10h-7z"/><path d="M408 68h7v10h-7zM408 168h7v10h-7z"/><path d="M421 68h7v10h-7zM421 168h7v10h-7z"/><path d="M434 68h7v10h-7zM434 168h7v10h-7z"/><path d="M447 68h7v10h-7zM447 168h7v10h-7z"/><path d="M460 68h7v10h-7zM460 168h7v10h-7z"/><path d="M473 68h7v10h-7zM473 168h7v10h-7z"/><path d="M486 68h7v10h-7zM486 168h7v10h-7z"/><path d="M499 68h7v10h-7zM499 168h7v10h-7z"/><path d="M512 68h7v10h-7zM512 168h7v10h-7z"/><path d="M525 68h7v10h-7zM525 168h7v10h-7z"/><path d="M538 68h7v10h-7zM538 168h7v10h-7z"/><path d="M551 68h7v10h-7zM551 168h7v10h-7z"/><path d="M564 68h7v10h-7zM564 168h7v10h-7z"/><path d="M577 68h7v10h-7zM577 168h7v10h-7z"/><path d="M590 68h7v10h-7zM590 168h7v10h-7z"/><path d="M603 68h7v10h-7zM603 168h7v10h-7z"/><path d="M616 68h7v10h-7zM616 168h7v10h-7z"/><path d="M629 68h7v10h-7zM629 168h7v10h-7z"/><path d="M642 68h7v10h-7zM642 168h7v10h-7z"/><path d="M655 68h7v10h-7zM655 168h7v10h-7z"/><path d="M668 68h7v10h-7zM668 168h7v10h-7z"/><path d="M681 68h7v10h-7zM681 168h7v10h-7z"/><path d="M694 68h7v10h-7zM694 168h7v10h-7z"/><path d="M707 68h7v10h-7zM707 168h7v10h-7z"/><path d="M720 68h7v10h-7zM720 168h7v10h-7z"/><path d="M733 68h7v10h-7zM733 168h7v10h-7z"/><path d="M746 68h7v10h-7zM746 168h7v10h-7z"/><path d="M759 68h7v10h-7zM759 168h7v10h-7z"/><path d="M772 68h7v10h-7zM772 168h7v10h-7z"/><path d="M785 68h7v10h-7zM785 168h7v10h-7z"/><path d="M798 68h7v10h-7zM798 168h7v10h-7z"/><path d="M811 68h7v10h-7zM811 168h7v10h-7z"/><path d="M824 68h7v10h-7zM824 168h7v10h-7z"/><path d="M837 68h7v10h-7zM837 168h7v10h-7z"/><path d="M850 68h7v10h-7zM850 168h7v10h-7z"/><path d="M863 68h7v10h-7zM863 168h7v10h-7z"/><path d="M876 68h7v10h-7zM876 168h7v10h-7z"/><path d="M889 68h7v10h-7zM889 168h7v10h-7z"/><path d="M902 68h7v10h-7zM902 168h7v10h-7z"/><path d="M915 68h7v10h-7zM915 168h7v10h-7z"/><path d="M928 68h7v10h-7zM928 168h7v10h-7z"/><path d="M941 68h7v10h-7zM941 168h7v10h-7z"/><path d="M954 68h7v10h-7zM954 168h7v10h-7z"/><path d="M967 68h7v10h-7zM967 168h7v10h-7z"/><path d="M980 68h7v10h-7zM980 168h7v10h-7z"/><path d="M993 68h7v10h-7zM993 168h7v10h-7z"/><path d="M1006 68h7v10h-7zM1006 168h7v10h-7z"/><path d="M1019 68h7v10h-7zM1019 168h7v10h-7z"/><path d="M1032 68h7v10h-7zM1032 168h7v10h-7z"/><path d="M1045 68h7v10h-7zM1045 168h7v10h-7z"/><path d="M1058 68h7v10h-7zM1058 168h7v10h-7z"/><path d="M1071 68h7v10h-7zM1071 168h7v10h-7z"/><path d="M1084 68h7v10h-7zM1084 168h7v10h-7z"/><path d="M1097 68h7v10h-7zM1097 168h7v10h-7z"/><path d="M1110 68h7v10h-7zM1110 168h7v10h-7z"/><path d="M1123 68h7v10h-7zM1123 168h7v10h-7z"/><path d="M1136 68h7v10h-7zM1136 168h7v10h-7z"/><path d="M1149 68h7v10h-7zM1149 168h7v10h-7z"/><path d="M1162 68h7v10h-7zM1162 168h7v10h-7z"/><path d="M1175 68h7v10h-7zM1175 168h7v10h-7z"/><path d="M1188 68h7v10h-7zM1188 168h7v10h-7z"/><path d="M1201 68h7v10h-7zM1201 168h7v10h-7z"/><path d="M1214 68h7v10h-7zM1214 168h7v10h-7z"/><path d="M1227 68h7v10h-7zM1227 168h7v10h-7z"/><path d="M1240 68h7v10h-7zM1240 168h7v10h-7z"/><path d="M1253 68h7v10h-7zM1253 168h7v10h-7z"/><path d="M1266 68h7v10h-7zM1266 168h7v10h-7z"/><path d="M1279 68h7v10h-7zM1279 168h7v10h-7z"/><path d="M1292 68h7v10h-7zM1292 168h7v10h-7z"/><path d="M1305 68h7v10h-7zM1305 168h7v10h-7z"/><path d="M1318 68h7v10h-7zM1318 168h7v10h-7z"/><path d="M1331 68h7v10h-7zM1331 168h7v10h-7z"/><path d="M1344 68h7v10h-7zM1344 168h7v10h-7z"/><path d="M1357 68h7v10h-7zM1357 168h7v10h-7z"/><path d="M1370 68h7v10h-7zM1370 168h7v10h-7z"/><path d="M1383 68h7v10h-7zM1383 168h7v10h-7z"/><path d="M1396 68h7v10h-7zM1396 168h7v10h-7z"/><path d="M1409 68h7v10h-7zM1409 168h7v10h-7z"/><path d="M1422 68h7v10h-7zM1422 168h7v10h-7z"/><path d="M1435 68h7v10h-7zM1435 168h7v10h-7z"/><path d="M1448 68h7v10h-7zM1448 168h7v10h-7z"/><path d="M1461 68h7v10h-7zM1461 168h7v10h-7z"/></g><g fill="#4a2c1c"><path d="M186 86h92v74h-92z"/><path d="M290 86h92v74h-92z"/><path d="M394 86h92v74h-92z"/><path d="M498 86h92v74h-92z"/><path d="M602 86h92v74h-92z"/><path d="M706 86h92v74h-92z"/><path d="M810 86h92v74h-92z"/><path d="M914 86h92v74h-92z"/><path d="M1018 86h92v74h-92z"/><path d="M1122 86h92v74h-92z"/><path d="M1226 86h92v74h-92z"/></g><g fill="#6e3f22"><path d="M186 160l34-38 22 22 14-12 22 28z"/><circle cx="256" cy="104" r="8"/><path d="M290 160v-26h18v-16h20v22h16v-30h22v18h16v32z"/></g></g>
<path d="M96 22h32v18H96z" fill="#2a2320"/><path d="M96 22h9v18h-9z" fill="#5a4d46"/>
<path d="M58 44h108v148H58z" fill="#f7f5f1"/><path d="M142 44h24v148h-24z" fill="#d5cfc6"/><path d="M58 44h12v148H58z" fill="#fff"/>
<path d="M58 118h108v44H58z" fill="#1c1715"/><path d="M142 118h24v44h-24z" fill="#0f0c0b"/>
<path d="M50 36h124v12H50zM50 186h124v12H50z" fill="#2a2320"/><path d="M50 36h124v3H50zM50 186h124v3H50z" fill="#6b5d55"/>
<path d="M150 56h16v132h-16z" fill="#1c1715"/>
<text x="68" y="78" font-family="MD Texto,Arial" font-weight="700" font-size="19" fill="#1c1715">Reyes</text><text x="68" y="100" font-family="MD Texto,Arial" font-weight="500" font-size="13" fill="#1c1715">12 fotos</text>
<text x="68" y="146" font-family="MD Texto,Arial" font-weight="700" font-size="14" fill="#fff">6 enero</text>
</svg>'''


def construir(g):
    pagina, escribir, cld, datos = g['pagina'], g['escribir'], g['cld'], g['datos']
    DOM, SPOTIFY, INSTAGRAM, EMAIL = g['DOM'], g['SPOTIFY'], g['INSTAGRAM'], g['EMAIL']
    FORMSPREE, ACCESO, PORTADA, PROXIMA_JS = g['FORMSPREE'], g['ACCESO'], g['PORTADA'], g['PROXIMA_JS']
    fotos = [cld(f['src']) for f in datos['galeria']]
    salida_fotos = datos.get('ultimaSalida', {}).get('fotos', [])

    # ------------------------------------------------------------ PORTADA
    fotos_salidas_portada = '''
    <section class="seccion oscura">
      <div class="envoltura">
        <p class="antetitulo">Desde las salidas</p>
        <h2 class="revelar">Así son las <em>mañanas.</em></h2>
        <div class="carrusel" data-visor data-galeria-salidas style="margin-top:28px;"></div>
        <p class="revelar" style="margin-top:14px;">Fotos de todas las salidas, desliza para ver más. <a href="/salidas/">Cada salida, con su barrio →</a></p>
      </div>
    </section>
'''
    cuerpo = f'''
    <section class="portada">
      <div class="envoltura rejilla">
        <div class="revelar">
          <p class="antetitulo">Fotografía callejera · Madrid</p>
          <h1>Mirar <em>despacio.</em></h1>
          <p class="entradilla">Un podcast, unas salidas fotográficas por Madrid y una pequeña comunidad para gente que hace fotos y quiere volver a <span class="subrayado">mirar antes de disparar</span>.</p>
          <div class="botones">
            <a class="boton" href="/salidas/">Próxima salida</a>
            <a class="boton claro" href="/podcast/">Escuchar el podcast</a>
          </div>
        </div>
        <figure class="revelar">
          <img src="{PORTADA}" alt="Fotografía de calle en Madrid" width="880" height="1100" fetchpriority="high">
        </figure>
      </div>
    </section>

    <!-- Carta a los Reyes: se enseña sola hasta el 6 de enero incluido -->
    <section id="reyes-portada" hidden style="background:#f0701d;color:#17191c;">
      <div class="envoltura estrecho" style="padding-top:44px;padding-bottom:44px;">
        <h2 style="color:inherit;">¿Cuál es tu propósito fotográfico para 2027?</h2>
        <p style="font-size:1.1rem;margin:12px 0 22px;">Escríbeselo a los Reyes, comparte tu carta y que tus amigos te propongan las fotos que les gustaría ver tuyas. Se revelan el 6 de enero.</p>
        <a href="/reyes/" style="display:inline-block;background:#17191c;color:#fff;font-weight:600;padding:15px 22px;border-radius:4px;text-decoration:none;">Escribir mi carta</a>
      </div>
    </section>
    <script>if (Date.now() < Date.parse('2027-01-06T23:00:00Z')) document.getElementById('reyes-portada').hidden = false;</script>

    <section class="seccion oscura">
      <div class="envoltura estrecho" style="text-align:center;">
        <span class="nota">¿por dónde empiezo?</span>
        <h2 class="revelar" style="margin-top:10px;">Ven a una <em>salida.</em></h2>
        <p class="entradilla revelar" style="margin-left:auto;margin-right:auto;">Es la forma más fácil de entender de qué va esto. Una mañana en grupo por un barrio de Madrid, con cualquier cámara, y al final cada uno pone lo que considere.</p>
        <div class="botones" style="justify-content:center;"><a class="boton color" href="/salidas/#apuntarse">Quiero apuntarme</a></div>
      </div>
      <div class="envoltura estrecho" id="agenda-portada" style="margin-top:44px;">
        <p class="antetitulo">Próximas fechas: salidas y talleres</p>
        <div id="agenda" style="margin-top:14px;"></div>
        <div class="botones"><a class="boton claro" href="/agenda/">Ver el calendario completo</a></div>
      </div>
    </section>

{resenas_seccion(clase='seccion papel')}
{fotos_salidas_portada}
    <section class="seccion">
      <div class="envoltura">
        <p class="antetitulo">Qué es</p>
        <h2 class="revelar">No es una escuela.<br><em>Es una forma de mirar.</em></h2>
        <p class="entradilla revelar">Mirar Despacio empezó como un podcast sobre fotografía callejera y lo que pasa cuando vas por la ciudad con un poco más de calma. Luego llegaron las salidas, el zine y la comunidad. La idea de fondo no ha cambiado: hacer menos fotos y mirar mejor.</p>
        <div class="rejilla-2" style="margin-top:40px;">
          <a class="tarjeta revelar" href="/podcast/"><span class="num">01</span><h3>El podcast</h3><p>Episodios cortos sobre fotografía de calle, miedo a mirar, publicar, el estilo propio. Para escuchar paseando.</p><span class="mas">20 episodios en la primera temporada →</span></a>
          <a class="tarjeta revelar" href="/salidas/"><span class="num">02</span><h3>Salidas fotográficas</h3><p>Mañanas de fotografía en grupo por barrios de Madrid, con tarjetas de misión y visionado al final. Contribución libre.</p><span class="mas" data-proxima>Ver próxima salida →</span></a>
          <a class="tarjeta revelar" href="/talleres/"><span class="num">03</span><h3>Talleres de fotografía callejera y tutorías</h3><p>Talleres en grupos pequeños por Madrid (nocturna, atardecer, composición, primeros pasos) o una tutoría a solas conmigo, presencial u online.</p><span class="mas">Aprender disparando →</span></a>
          <a class="tarjeta revelar" href="/mirar-despacio-plus/"><span class="num">04</span><h3>Mirar Despacio+</h3><p>La comunidad: salidas incluidas, retos y guías cada mes, feedback de tus fotos y grupo privado.</p><span class="mas">Cómo funciona →</span></a>
        </div>
        <p class="revelar" style="margin-top:32px;"><span class="nota" style="font-size:1.4rem;">¿y quién está detrás?</span> Yo, Otto: fotógrafo en Madrid de retrato, paisaje y, sobre todo, fotografía callejera. <a href="/sobre-mi/">Te cuento cómo empezó esto →</a></p>
      </div>
    </section>'''
    escribir('/', pagina('/', 'Mirar Despacio · Fotografía callejera en Madrid',
        'Fotografía callejera en Madrid: salidas en grupo, talleres, tutorías, podcast y una comunidad para aprender a mirar antes de disparar.',
        cuerpo, schema=[{"@type": "WebSite", "@id": DOM + "/#web", "url": DOM + "/", "name": "Mirar Despacio", "inLanguage": "es-ES", "publisher": {"@id": DOM + "/#org"}}],
        extra_pie=PROXIMA_JS + AGENDA_PORTADA_JS + RESENAS_JS + GALERIA_JS))

    # ------------------------------------------------------------ MAPA DE PEGATINAS (antes en la portada)
    cuerpo = '''
    <section class="seccion" id="mapa-pegatinas" style="padding-top:clamp(32px,5vw,64px);">
      <div class="envoltura">
        <p class="antetitulo">Mapa de pegatinas</p>
        <h1>¿Has visto una <em>pegatina?</em></h1>
        <p>Si te has cruzado con una pegatina de Mirar Despacio, hazle una foto y márcala en el mapa.</p>
        <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css">
        <div id="stickerMap" style="height:420px;border-radius:6px;overflow:hidden;margin:20px 0;"></div>
        <form id="stickerForm" class="formulario" style="max-width:520px;">
          <div class="botones" style="margin-top:0"><button type="button" class="boton claro" id="stickerGeo">📍 Usar mi ubicación</button></div>
          <p id="stickerCoordsHint" class="aviso" style="margin:0">O toca en el mapa el sitio donde la has visto.</p>
          <input type="hidden" id="stickerLat"><input type="hidden" id="stickerLng">
          <div><label for="stickerName">Tu nombre o @ de Instagram *</label><input type="text" id="stickerName" maxlength="60" required autocomplete="nickname"></div>
          <div><label for="stickerFoto">Foto de la pegatina *</label><input type="file" id="stickerFoto" accept="image/*" required>
            <p class="aviso" style="margin:6px 0 0">La foto aparecerá en el mapa cuando la revise.</p>
            <img id="stickerPreview" alt="" style="display:none;max-width:160px;margin-top:10px;border-radius:4px;"></div>
          <div><button class="boton" type="submit">Marcar en el mapa</button></div>
          <p id="stickerMsg" class="aviso" style="margin:0"></p>
          <p class="aviso" style="margin:0">¿La viste pero no le hiciste foto? Escríbeme por <a href="{INSTAGRAM}">Instagram</a> diciéndome dónde está y la añado yo.</p>
        </form>
      </div>
    </section>
'''
    escribir('/pegatinas/', pagina('/pegatinas/', 'Mapa de pegatinas · Mirar Despacio',
        'Si te has cruzado con una pegatina de Mirar Despacio, hazle una foto y márcala en el mapa.',
        cuerpo, extra_head='<meta name="robots" content="noindex">', extra_pie=MAPA_JS))

    # ------------------------------------------------------------ PODCAST
    lista = '\n'.join(
        f'''          <li class="episodio"><span class="n">{n}</span><div><h3>{f'<a href="{ruta_ep(n, t)}">{t}</a>' if EPISODIO_URL.get(n) else t}</h3>{f"<p>{d}</p>" if d else ""}{f'<p class="etiqueta"><a href="{ruta_ep(n, t)}">Ver episodio</a> · <a href="{EPISODIO_URL[n]}">Spotify</a></p>' if EPISODIO_URL.get(n) else ""}</div></li>'''
        for n, t, d in EPISODIOS_T1)
    plataformas = ''.join(f'<a class="boton{" color" if i == 0 else " claro"}" href="{u}" data-umami-event="podcast-{nombre.lower().split()[0]}">{nombre}</a>'
                          for i, (nombre, u) in enumerate([x for x in PLATAFORMAS if x[1]]))
    cuerpo = f'''
    <section class="portada">
      <div class="envoltura estrecho">
        <p class="antetitulo">Podcast</p>
        <h1>El podcast de <em>Mirar Despacio.</em></h1>
        <p class="entradilla">Un podcast en español sobre fotografía callejera, atención y esas cosas pequeñas que se nos escapan cuando vamos con prisa. Episodios cortos, para escuchar paseando o en el metro. No hace falta saber de fotografía.</p>
        <div class="botones">{plataformas}</div>
        {reproductor('1uNhbeNInYusHKHv8UpA0m', 1, estilo='margin-top:36px;')}
      </div>
    </section>

    <section class="seccion papel">
      <div class="envoltura estrecho">
        <p class="antetitulo">Temporada 2 · en marcha</p>
        <h2>Técnica, análisis <em>y conversaciones.</em></h2>
        <p>La segunda temporada son 15 episodios, uno cada dos semanas, que rotan entre tres formatos: un episodio técnico, uno de análisis de la obra de un fotógrafo y una conversación con alguien que mira el mundo desde otro sitio. El formato lo decidisteis vosotros en una encuesta que acabó en empate perfecto a tres bandas.</p>
        <p>El primer bloque va de fotografía analógica: la disciplina de tener solo 36 fotos, el análisis de un autor japonés y una entrevista que seguro que os parece muy interesante.</p>
      </div>
    </section>

    <section class="seccion">
      <div class="envoltura estrecho">
        <p class="antetitulo">Temporada 1 · 20 episodios</p>
        <h2>Todos los <em>episodios.</em></h2>
        <p>Veinte episodios sobre empezar en la fotografía de calle, el miedo a mirar, la ética de fotografiar a desconocidos y lo que pasa después: publicar, el algoritmo, el estilo y el proyecto.</p>
        <ol class="episodios">
{lista}
        </ol>
        <p style="margin-top:28px;">La temporada terminó convertida en <a href="/tienda/">un zine impreso</a> con las fotos y las ideas que más resonaron.</p>
      </div>
    </section>'''
    podcast_schema = {
        "@type": "PodcastSeries", "@id": DOM + "/podcast/#podcast", "name": "Mirar Despacio",
        "url": DOM + "/podcast/", "inLanguage": "es",
        "description": "Podcast en español sobre fotografía callejera, atención y mirar la ciudad con calma.",
        "webFeed": SPOTIFY, "author": {"@type": "Person", "name": "Otto Kols"},
        "publisher": {"@id": DOM + "/#org"}, "sameAs": [u for _, u in PLATAFORMAS if u],
        "hasPart": [dict({"@type": "PodcastEpisode", "episodeNumber": n, "name": t,
                     "partOfSeason": {"@type": "PodcastSeason", "seasonNumber": 1}}, **({"url": DOM + ruta_ep(n, t)} if EPISODIO_URL.get(n) else {})) for n, t, _ in EPISODIOS_T1],
    }
    podcast_schema.pop("webFeed")  # sin RSS público conocido todavía
    escribir('/podcast/', pagina('/podcast/', 'Podcast de fotografía callejera · Mirar Despacio',
        'Mirar Despacio, el podcast en español sobre fotografía callejera: miedo a mirar, ética en la calle, publicar, estilo propio. Episodios cortos para escuchar paseando.',
        cuerpo, schema=[podcast_schema]))

    construir_episodios(g, EPISODIOS_T1, EPISODIO_URL, PLATAFORMAS)

    # ------------------------------------------------------------ SALIDAS
    cuerpo = f'''
    <section class="portada">
      <div class="envoltura">
        <p class="antetitulo">Salidas fotográficas · Madrid</p>
        <h1>Salidas fotográficas <em>en Madrid.</em></h1>
        <p class="entradilla">Una mañana recorriendo un barrio de Madrid en grupo, con la cámara, sin prisa y sin clases. Al final nos sentamos a ver las fotos juntos. Un grupo de fotografía callejera abierto a cualquiera, con aportación libre.</p>
        <p style="font-size:1.1rem;"><strong>Próxima salida:</strong> <span data-proxima>cargando…</span></p>
        <div class="botones"><a class="boton color" href="#apuntarse">Apuntarme</a><a class="boton claro" href="#como-funciona">Cómo funciona</a></div>
        <div class="carrusel" data-visor data-galeria-salidas style="margin-top:40px;"></div>
      </div>
    </section>

    <section class="seccion papel" id="apuntarse">
      <div class="envoltura rejilla-2" style="gap:48px;">
        <div>
          <p class="antetitulo">Inscripción</p>
          <h2>Apúntate a la <em>próxima salida.</em></h2>
          <p style="font-size:1.1rem;"><strong data-proxima>Cargando fecha…</strong></p>
          <p>Las plazas son limitadas para que el grupo no sea enorme. Van por orden de inscripción y al momento te llega un email diciéndote si tienes plaza o estás en lista de espera.</p>
          <p>Si eres de <a href="/mirar-despacio-plus/">Mirar Despacio+</a>, la salida está incluida y tienes plaza reservada.</p>
          <p class="aviso">Durante las salidas se hacen fotos del grupo. Al apuntarte aceptas que puedan usarse para documentar y dar a conocer Mirar Despacio en la web y en redes, nunca para uso comercial de terceros. Puedes retirar el consentimiento cuando quieras escribiendo a <a href="mailto:{EMAIL}">{EMAIL}</a>.</p>
        </div>
        <div>
          <form class="formulario" action="{FORMSPREE}" method="POST" data-formspree data-inscripcion="https://ottokols.es/.netlify/functions/inscripcion" data-ok="okSalida" data-evento="salida-inscripcion">
            <div aria-hidden="true" style="position:absolute;left:-9999px;"><label>No rellenes esto <input type="text" name="web" tabindex="-1" autocomplete="off"></label></div>
            <input type="hidden" name="_subject" value="Inscripción salida · mirardespacio.es">
            <input type="hidden" name="origen" value="mirardespacio.es/salidas">
            <div class="rejilla-2" style="gap:16px;">
              <div><label for="nombre">Nombre *</label><input type="text" id="nombre" name="nombre" required autocomplete="given-name"></div>
              <div><label for="apellidos">Apellidos *</label><input type="text" id="apellidos" name="apellidos" required autocomplete="family-name"></div>
            </div>
            <div><label for="email">Email *</label><input type="email" id="email" name="email" required autocomplete="email"></div>
            <div><label for="telefono">Teléfono</label><input type="tel" id="telefono" name="telefono" autocomplete="tel" inputmode="tel">
              <p class="aviso" style="margin:6px 0 0">Para añadirte a la comunidad de WhatsApp de Mirar Despacio, donde aviso de las salidas y compartimos fotos.</p></div>
            <div><label for="instagram">Instagram</label><input type="text" id="instagram" name="instagram" placeholder="@tu_usuario"></div>
            <div><label for="camara">¿Con qué haces fotos?</label>
              <select id="camara" name="camara"><option value="">Elige…</option><option>Réflex o mirrorless</option><option>Compacta o analógica</option><option>Móvil</option><option>Lo que tenga a mano</option></select></div>
            <div><label for="mensaje">¿Algo que quieras contarme?</label><textarea id="mensaje" name="mensaje" rows="3"></textarea></div>
            <label class="check"><input type="checkbox" name="acepta_imagen" value="si" required> Acepto el uso de imagen descrito a la izquierda.</label>
            <label class="check"><input type="checkbox" name="acepta_datos" value="si" required> Acepto que uses mis datos para gestionar la inscripción, avisarme de las salidas, mandarme después el enlace para subir mis fotos de la salida y, si he dejado mi teléfono, añadirme a la comunidad. No se ceden a nadie. <a href="/privacidad/">Privacidad</a></label>
            <label class="check"><input type="checkbox" name="acepta_novedades" value="si"> <span>Quiero recibir por email novedades de Mirar Despacio (talleres y actividades nuevas). <em>Opcional; puedes darte de baja cuando quieras.</em></span></label>
            <div><button class="boton" type="submit">Quiero apuntarme</button></div>
          </form>
          <div class="ok" id="okSalida"><strong>¡Hecho!</strong> <span data-ok-texto>Te escribo para confirmarte la plaza y el punto de encuentro.</span></div>
        </div>
      </div>
    </section>

    <section class="seccion">
      <div class="envoltura estrecho">
        <span class="nota">para quién es</span>
        <p class="cita" style="margin-top:12px;">Para cualquiera que tenga ganas de salir a mirar.</p>
        <p style="margin-top:24px;">Da igual si llevas años disparando o si es la primera vez que sales a hacer fotos, y da igual con qué: réflex, compacta, analógica o el móvil. Las tarjetas de misión se adaptan a cada nivel, y lo importante no es la técnica sino pararse a mirar.</p>
        <div class="rejilla-2" style="margin-top:28px;">
          <div><h3>Encontrarás</h3><ul class="lista"><li>Hacer fotos en grupo, cada uno a su ritmo</li><li>Tarjetas de misión que te sacan de tus costumbres</li><li>Gente con la que compartir lo que has visto</li><li>Perder el miedo a la calle y a la cámara</li></ul></div>
          <div><h3>No encontrarás</h3><ul class="lista no"><li>Un examen ni un nivel mínimo</li><li>Un precio cerrado</li><li>Prisa</li></ul></div>
        </div>
      </div>
    </section>

    <section class="seccion papel" id="como-funciona">
      <div class="envoltura">
        <p class="antetitulo">Cómo funciona</p>
        <h2>Una mañana, <em>de 10 a 13.</em></h2>
        <p class="entradilla">Unas tres horas en total. Al terminar solemos tomar algo mientras vemos las fotos.</p>
        <div class="rejilla-2" style="margin-top:32px;">
          <div class="tarjeta"><span class="num">01</span><h3>Quedada y paseo</h3><p>Nos vemos en un punto del barrio y caminamos sin prisa y sin guion, parando donde algo nos llame.</p></div>
          <div class="tarjeta"><span class="num">02</span><h3>Tarjetas de misión</h3><p>Al empezar, cada persona recibe una tarjeta con una propuesta: un concepto, una restricción, una forma de mirar. Puedes seguirla, ignorarla o usarla de excusa. Nadie sabe la misión de los demás.</p></div>
          <div class="tarjeta"><span class="num">03</span><h3>Visionado</h3><p>Al terminar nos sentamos en una terraza a ver las fotos. Cada uno enseña las suyas y revela su misión. Aquí es donde pasa lo interesante: el mismo barrio, la misma luz, y miradas muy distintas.</p></div>
          <div class="tarjeta"><span class="num">04</span><h3>Contribución libre</h3><p>No hay precio. Si la mañana te ha aportado algo, pones lo que consideres. Si eres de Mirar Despacio+, ya está incluida.</p></div>
        </div>
        <h3 style="margin-top:44px;">Ejemplos de misión</h3>
        <p class="aviso">Las tarjetas van por colores según la dificultad, igual que las que reparto en papel.</p>
        <div class="rejilla-3" style="margin-top:16px;">
          <div class="tarjeta mision verde"><span class="nivel">Fácil</span><h3>La sombra, no el objeto</h3><p>Fotografía sombras sin que aparezca lo que las proyecta.</p></div>
          <div class="tarjeta mision amarilla"><span class="nivel">Medio</span><h3>Espera, no busques</h3><p>Quédate al menos cinco minutos en un encuadre. Fotografía lo que pase dentro.</p></div>
          <div class="tarjeta mision roja"><span class="nivel">Difícil</span><h3>Una historia en tres fotos</h3><p>Una secuencia de exactamente tres imágenes que se entienda en orden.</p></div>
        </div>
      </div>
    </section>

    <section class="seccion">
      <div class="envoltura">
        <p class="antetitulo">Salidas anteriores</p>
        <h2>Lo que hemos <em>mirado ya.</em></h2>
        <div class="rejilla-2" style="margin-top:32px;">
          <a class="tarjeta" href="/salidas/opera-plaza-mayor/"><span style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:16px;"><img src="https://res.cloudinary.com/dybxateci/image/upload/c_fill,g_auto,w_480,h_480,q_auto,f_auto/v1797526753/y5dlmivmj1bj7hylh5xk.jpg" alt="Silueta a contraluz en los soportales de la Plaza Mayor" loading="lazy" width="480" height="480" style="width:100%;height:auto;display:block;"><img src="https://res.cloudinary.com/dybxateci/image/upload/c_fill,g_auto,w_480,h_480,q_auto,f_auto/v1797526755/qkcrltvha8xjcklvaszj.jpg" alt="Un candado rojo en una farola de la Plaza Mayor" loading="lazy" width="480" height="480" style="width:100%;height:auto;display:block;"></span><span class="num">06</span><h3>Ópera y Plaza Mayor</h3><p>Diciembre de 2026. Navidad, retratos a desconocidos y Santos Yubero.</p><span class="mas">Ver la salida →</span></a>
          <a class="tarjeta" href="/salidas/gran-via/"><span style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:16px;"><img src="https://res.cloudinary.com/dybxateci/image/upload/c_fill,g_auto,w_480,h_480,q_auto,f_auto/v1795032944/cjbuyjrck1yyp9yqdnpv.jpg" alt="Piernas de gente cruzando la Gran Vía" loading="lazy" width="480" height="480" style="width:100%;height:auto;display:block;"><img src="https://res.cloudinary.com/dybxateci/image/upload/c_fill,g_auto,w_480,h_480,q_auto,f_auto/v1794857557/mnu8mj91iwnuq3tlrcur.jpg" alt="La Diana cazadora en lo alto de un edificio de la Gran Vía" loading="lazy" width="480" height="480" style="width:100%;height:auto;display:block;"></span><span class="num">05</span><h3>Gran Vía</h3><p>Noviembre de 2026. Una sola calle, Català-Roca y fotos de época.</p><span class="mas">Ver la salida →</span></a>
          <a class="tarjeta" href="/salidas/huertas/"><span style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:16px;"><img src="https://res.cloudinary.com/dybxateci/image/upload/c_fill,g_east,w_480,h_480,q_auto,f_auto/v1792669117/_OKC2324114_kdnnu4.jpg" alt="Una persona del grupo subida a un banco para hacer una foto en Huertas" loading="lazy" width="480" height="480" style="width:100%;height:auto;display:block;"><img src="https://res.cloudinary.com/dybxateci/image/upload/c_fill,g_auto,w_480,h_480,q_auto,f_auto/v1792669118/_OKC2320112_kjc0fm.jpg" alt="Una persona del grupo agachada haciendo una foto en Huertas" loading="lazy" width="480" height="480" style="width:100%;height:auto;display:block;"></span><span class="num">04</span><h3>Huertas</h3><p>Octubre de 2026. Winogrand, Weegee, Vivian Maier y cámaras de llavero.</p><span class="mas">Ver la salida →</span></a>
          <a class="tarjeta" href="/salidas/tribunal-chueca/"><span style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:16px;"><img src="https://res.cloudinary.com/dybxateci/image/upload/c_fill,g_auto,w_480,h_480,q_auto,f_auto/v1790700522/salida-3_1_ubvsvl.jpg" alt="El grupo reunido en una plaza al empezar la salida" loading="lazy" width="480" height="480" style="width:100%;height:auto;display:block;"><img src="https://res.cloudinary.com/dybxateci/image/upload/c_fill,g_auto,w_480,h_480,q_auto,f_auto/v1790700523/salida-3_4_tltonl.jpg" alt="Un retrato en la calle durante la salida por Tribunal y Chueca" loading="lazy" width="480" height="480" style="width:100%;height:auto;display:block;"></span><span class="num">03</span><h3>Tribunal y Chueca</h3><p>Septiembre de 2026. Joel Meyerowitz de referencia y una historia construida entre todos.</p><span class="mas">Ver la salida →</span></a>
          <a class="tarjeta" href="/salidas/malasana/"><span style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:16px;"><img src="https://res.cloudinary.com/dybxateci/image/upload/c_fill,g_auto,w_480,h_480,q_auto,f_auto/v1785693565/copy_of_img_8238_uij5ju.jpg" alt="Cámaras y tarjetas de misión sobre la mesa" loading="lazy" width="480" height="480" style="width:100%;height:auto;display:block;"><img src="https://res.cloudinary.com/dybxateci/image/upload/c_fill,g_auto,w_480,h_480,q_auto,f_auto/v1785693102/IMG_8225_xel6j5.jpg" alt="Una persona del grupo haciendo una foto en Malasaña" loading="lazy" width="480" height="480" style="width:100%;height:auto;display:block;"></span><span class="num">02</span><h3>Malasaña</h3><p>Agosto de 2026. El juego del ladrón, con Gilden y diCorcia de fondo.</p><span class="mas">Ver la salida →</span></a>
          <a class="tarjeta" href="/salidas/barrio-de-las-letras/"><span style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:16px;"><img src="https://res.cloudinary.com/dybxateci/image/upload/c_fill,g_auto,w_480,h_480,q_auto,f_auto/v1782743913/salida7_iqxnwb.jpg" alt="El grupo buscando fotos por el Barrio de las Letras" loading="lazy" width="480" height="480" style="width:100%;height:auto;display:block;"><img src="https://res.cloudinary.com/dybxateci/image/upload/c_fill,g_auto,w_480,h_480,q_auto,f_auto/v1782743936/salida2_ocrfcg.jpg" alt="Tres personas del grupo y sus sombras sobre los adoquines" loading="lazy" width="480" height="480" style="width:100%;height:auto;display:block;"></span><span class="num">01</span><h3>Barrio de las Letras</h3><p>Junio de 2026. La primera, con Cartier-Bresson y Saul Leiter.</p><span class="mas">Ver la salida →</span></a>
        </div>
        <p style="margin-top:24px;">¿Buscas ideas para salir por tu cuenta? Lee la guía de <a href="/fotografia-callejera-madrid/">fotografía callejera en Madrid</a>.</p>
      </div>
    </section>


    <section class="seccion">
      <div class="envoltura estrecho">
        <p class="antetitulo">Preguntas</p>
        <h2>Lo que <em>me preguntáis.</em></h2>
        {''.join(f'<h3 style="margin-top:28px;">{q}</h3><p>{a}</p>' for q, a in FAQ_SALIDAS)}
      </div>
    </section>'''
    faq_schema = {"@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": re.sub(r'<[^>]+>', '', a)}} for q, a in FAQ_SALIDAS]}
    escribir('/salidas/', pagina('/salidas/', 'Salidas fotográficas en Madrid · Grupo de fotografía callejera',
        'Salidas fotográficas en grupo por barrios de Madrid: paseo con retos y fotos comentadas al final. Aportación libre, grupos pequeños y vale cualquier cámara, también el móvil.',
        cuerpo, schema=[faq_schema], og_img=cld(datos['galeria'][1]['src'], 'f_auto,q_auto,w_1200'),
        extra_pie=g['PROXIMA_JS'] + EVENTO_JS + GALERIA_JS))

    # ------------------------------------------------------------ TUTORÍAS
    cuerpo = f'''
    <section class="portada">
      <div class="envoltura estrecho">
        <p class="antetitulo">Tutorías · Madrid y online</p>
        <h1>Tutorías de <em>fotografía.</em></h1>
        <p class="entradilla">Una sesión a solas conmigo para resolver lo que te frena: entender tu cámara, la luz, la composición o qué hacer con tus fotos. No es una clase con temario. Partimos de lo que tú necesitas.</p>
        <div class="botones"><a class="boton color" href="#reservar">Pedir una tutoría</a><a class="boton claro" href="/talleres/">¿En grupo? Ver talleres</a></div>
      </div>
    </section>

    <section class="seccion papel">
      <div class="envoltura">
        <div class="rejilla-2">
          <div class="tarjeta">
            <span class="antetitulo" style="margin:0">Una hora</span>
            <p class="precio">40 €</p>
            <p>Para una duda concreta: dominar tu cámara, un problema de luz, una revisión rápida de tus fotos.</p>
            <ul class="datos"><li><span>Presencial en Madrid</span><span>40 €</span></li><li><span>Online</span><span>30 €</span></li></ul>
          </div>
          <div class="tarjeta" style="border-color:var(--tinta);">
            <span class="antetitulo" style="margin:0">Dos horas · la más pedida</span>
            <p class="precio">70 €</p>
            <p>Tiempo para la teoría y para practicarla. En presencial, la segunda hora la hacemos en la calle disparando.</p>
            <ul class="datos"><li><span>Presencial en Madrid</span><span>70 €</span></li><li><span>Online</span><span>50 €</span></li></ul>
          </div>
        </div>
        <p style="margin-top:22px;"><span class="nota" style="font-size:1.35rem;">incluye</span> un mes de acceso a <a href="/mirar-despacio-plus/">Mirar Despacio+</a>, para que sigas practicando después.</p>
      </div>
    </section>

    <section class="seccion">
      <div class="envoltura rejilla-2" style="gap:48px;">
        <div>
          <p class="antetitulo">Qué podemos ver</p>
          <h2>Lo que tú <em>necesites.</em></h2>
          <ul class="lista">
            <li>Tu cámara, de verdad: modos, enfoque, medición y los ajustes que importan</li>
            <li>El triángulo de exposición sin fórmulas de memoria</li>
            <li>Leer la luz: dura, suave, contraluz, noche</li>
            <li>Composición y cómo romperla con intención</li>
            <li>Fotografía de calle: perder la vergüenza y acercarte</li>
            <li>Revisión de tus fotos y de tu selección</li>
          </ul>
        </div>
        <div>
          <p class="antetitulo">Cómo funciona</p>
          <h2>Tres <em>pasos.</em></h2>
          <ol class="lista" style="counter-reset:none;">
            <li><strong>Me escribes</strong> con qué cámara usas y qué te gustaría trabajar.</li>
            <li><strong>Te propongo día y lugar</strong>, o enlace si es online. Si hace falta, me estudio antes tu modelo de cámara.</li>
            <li><strong>Hacemos la sesión</strong> y te llevas deberes y un mes de Mirar Despacio+.</li>
          </ol>
        </div>
      </div>
    </section>

    <!-- TESTIMONIO: cuando tengas permiso de la alumna para publicar su reseña, descomenta este bloque.
    <section class="seccion papel">
      <div class="envoltura estrecho">
        <p class="cita">«Texto de la reseña»</p>
        <p class="cita-autor">— Nombre, tutoría de 2 horas</p>
      </div>
    </section>
    -->

    <section class="seccion" id="reservar">
      <div class="envoltura estrecho">
        <p class="antetitulo">Reservar</p>
        <h2>Pide tu <em>tutoría.</em></h2>
        <form class="formulario" action="{FORMSPREE}" method="POST" data-formspree data-ok="okTutoria" data-evento="tutoria-solicitud">
          <input type="hidden" name="_subject" value="Solicitud de tutoría · mirardespacio.es">
          <input type="hidden" name="origen" value="mirardespacio.es/tutorias">
          <div><label for="t-nombre">Nombre *</label><input type="text" id="t-nombre" name="nombre" required autocomplete="name"></div>
          <div><label for="t-email">Email *</label><input type="email" id="t-email" name="email" required autocomplete="email"></div>
          <div><label for="t-formato">Formato</label><select id="t-formato" name="formato"><option>Presencial en Madrid</option><option>Online</option><option>Me da igual</option></select></div>
          <div><label for="t-duracion">Duración</label><select id="t-duracion" name="duracion"><option>2 horas</option><option>1 hora</option></select></div>
          <div><label for="t-camara">¿Qué cámara usas?</label><input type="text" id="t-camara" name="camara" placeholder="Modelo, o móvil"></div>
          <div><label for="t-mensaje">¿Qué te gustaría trabajar? *</label><textarea id="t-mensaje" name="mensaje" rows="4" required></textarea></div>
          <label class="check"><input type="checkbox" name="acepta_datos" value="si" required> Acepto que uses mis datos solo para responder a esta solicitud. <a href="/privacidad/">Privacidad</a></label>
          <div><button class="boton" type="submit">Enviar solicitud</button></div>
        </form>
        <div class="ok" id="okTutoria"><strong>Recibido.</strong> Te contesto en un par de días con propuesta de fecha.</div>
      </div>
    </section>'''
    tut_schema = {
        "@type": "Service", "name": "Tutorías de fotografía", "serviceType": "Tutoría de fotografía individual",
        "provider": {"@id": DOM + "/#org"}, "areaServed": ["Madrid", "Online"], "url": DOM + "/tutorias/",
        "offers": [
            {"@type": "Offer", "name": "Tutoría presencial de 1 hora", "price": "40", "priceCurrency": "EUR"},
            {"@type": "Offer", "name": "Tutoría presencial de 2 horas", "price": "70", "priceCurrency": "EUR"},
            {"@type": "Offer", "name": "Tutoría online de 1 hora", "price": "30", "priceCurrency": "EUR"},
            {"@type": "Offer", "name": "Tutoría online de 2 horas", "price": "50", "priceCurrency": "EUR"},
        ],
    }
    escribir('/tutorias/', pagina('/tutorias/', 'Tutorías de fotografía en Madrid y online · Mirar Despacio',
        'Tutorías de fotografía individuales, presenciales en Madrid u online: tu cámara, la luz, composición y fotografía de calle. Presencial desde 40 €, online desde 30 €.',
        cuerpo, schema=[tut_schema]))

    # ------------------------------------------------------------ TALLERES
    import json as _json, os as _os
    td = _json.load(open(_os.path.join(_os.path.dirname(__file__), '..', 'MirarDespacio', 'talleres-data.json')))
    def precio_html(x):
        # Precio actual y, si hay oferta, el normal tachado delante (lo mismo pinta talleres.js)
        n = x.get('precioNormal')
        return (f'<s class="antes">{n} €</s> ' if n and n > x['precio'] else '') + f"{x['precio']} €"
    def tarjeta_taller(i, t):
        temas = ''.join(f'<li>{html.escape(x)}</li>' for x in t['temas'])
        incluye = ''.join(f'<li>{html.escape(x)}</li>' for x in t['incluye'])
        return f"""
          <article class="tarjeta taller" id="{t['id']}">
            <span class="num">0{i}</span>
            <h3><a href="/talleres/{t['id']}/" style="color:inherit;text-decoration:none;">{html.escape(t['titulo'])}</a></h3>
            <p class="sub">{html.escape(t['subtitulo'])}</p>
            <p class="precio" data-taller-precio="{t['id']}">{precio_html(t)}</p>{f'<p class="oferta">{html.escape(td["ofertas"]["talleres"])}</p>' if t.get('precioNormal') and td.get('ofertas', {}).get('talleres') else ''}
            <ul class="datos"><li><span>Duración</span><span>{html.escape(t['duracion'])}</span></li><li><span>Grupo</span><span>{t['plazas']} personas como mucho</span></li></ul>
            <p style="margin-top:14px;">{html.escape(t['descripcion'])}</p>
            <p class="aviso">{html.escape(t['nivel'])}.</p>
            <details><summary>Qué vemos</summary><ul class="lista">{temas}</ul></details>
            <details><summary>Qué incluye</summary><ul class="lista">{incluye}</ul></details>
            <p class="antetitulo" style="margin:18px 0 8px;">Próximas fechas</p>
            <div data-ediciones="{t['id']}"><p class="aviso" style="margin:0">Cargando fechas…</p></div>
            <div class="botones" style="margin-top:14px;"><a class="boton claro" href="/talleres/{t['id']}/">Ver el taller</a><a class="boton claro" data-bono="{t['id']}" href="mailto:{EMAIL}?subject=Quiero%20regalar%20el%20taller%20{html.escape(t['titulo'])}">🎁 Regalar</a></div>
          </article>"""
    cuerpo = f"""
    <section class="portada">
      <div class="envoltura estrecho">
        <p class="antetitulo">Aprender disparando</p>
        <h1>Talleres de fotografía callejera <em>en Madrid.</em></h1>
        <p class="entradilla">Talleres de fotografía de calle de 3 a 4 horas por Madrid, en grupos de {max(t['plazas'] for t in td['talleres'])} personas como mucho. Mucha práctica, poca teoría y alguien al lado para resolver dudas en el momento.</p>
        <p><span class="nota" style="font-size:1.35rem;">te llevas</span> el manual del taller en la web, una chuleta de bolsillo, pegatinas y un mes de <a href="/mirar-despacio-plus/">Mirar Despacio+</a> para seguir practicando.</p>
        <div class="botones"><a class="boton" href="#talleres">Ver talleres</a><a class="boton claro" href="/regalo/">🎁 Regalar un taller</a></div>
      </div>
    </section>

    <section class="seccion papel" id="talleres">
      <div class="envoltura">
        <div class="rejilla-3 talleres">{''.join(tarjeta_taller(i + 1, t) for i, t in enumerate(td['talleres']))}
        </div>
        <p class="acepta-condiciones">Al reservar aceptas las <a href="/condiciones/">condiciones de venta</a>: cambios, devoluciones y qué pasa si no se llega al mínimo de personas.</p>
      </div>
    </section>

    <section class="seccion">
      <div class="envoltura rejilla-2" style="gap:48px;align-items:center;">
        <div>
          <p class="antetitulo">¿Prefieres a solas?</p>
          <h2>Tutorías de <em>fotografía.</em></h2>
          <p>Una sesión contigo y tu cámara, presencial en Madrid u online, para lo que te esté frenando: ajustes, luz, composición o qué hacer con tus fotos. Sin temario: partimos de lo que necesitas.</p>
        </div>
        <div><p class="precio" style="margin:0 0 6px;">desde 30 €</p><p class="aviso">Una hora online · 40 € presencial · dos horas desde 50 €</p>
          <div class="botones"><a class="boton" href="/tutorias/">Ver tutorías</a></div></div>
      </div>
    </section>

    <section class="seccion">
      <div class="envoltura rejilla-2" style="gap:48px;">
        <div>
          <p class="antetitulo">Para regalar</p>
          <h2>Un regalo que se <em>usa.</em></h2>
          <p>Cualquier taller se puede regalar. Te llega al momento una tarjeta regalo con un código para imprimir o reenviar, y quien la recibe elige la fecha que le venga bien. El código vale un año.</p>
          <div class="botones"><a class="boton color" href="/regalo/">Ver regalos</a></div>
        </div>
        <div>
          <p class="antetitulo">¿Te han regalado un taller?</p>
          <h2>Canjea tu <em>código.</em></h2>
          <form class="formulario" action="/regalo/" method="get">
            <div><label for="c">Código del regalo</label><input type="text" id="c" name="c" placeholder="MD-XXXX-XXXX" required autocomplete="off"></div>
            <div><button class="boton" type="submit">Canjear</button></div>
          </form>
        </div>
      </div>
    </section>

{resenas_seccion()}

    <section class="seccion">
      <div class="envoltura estrecho">
        <p class="antetitulo">Preguntas</p>
        <h2>Antes de <em>reservar.</em></h2>
        <details class="faq"><summary>¿Qué se aprende en un taller de fotografía callejera?</summary><p>A moverte por la calle con la cámara lista: leer la luz, anticipar lo que va a pasar, componer rápido y acercarte a la gente con respeto. Es la fotografía de calle (o <i>street photography</i>) de toda la vida, pero con alguien al lado que te corrige en el momento. Cada taller se centra en una cosa: la noche, la hora dorada, la composición o los primeros pasos con tu cámara.</p></details>
        <details class="faq"><summary>¿Es un curso de fotografía?</summary><p>Es un curso corto: una mañana o una tarde, de 3 a 4 horas, centrado en un solo tema y casi todo en la calle. Si buscas un curso de fotografía para principiantes en Madrid, empieza por <a href="/talleres/iniciacion/">Primeros pasos</a>; si ya disparas, elige el de <a href="/talleres/nocturna/">noche</a>, el de <a href="/talleres/atardecer/">atardecer</a> o el de <a href="/talleres/composicion/">composición</a>. Y si prefieres algo a tu medida, están las <a href="/tutorias/">tutorías</a>.</p></details>
        <details class="faq"><summary>¿Necesito una cámara buena?</summary><p>No. Vale cualquier cámara que te deje cambiar ajustes, y en los talleres nocturno y de atardecer también el móvil si lo usas en modo manual. Para el de primeros pasos, trae la cámara que quieras aprender a usar: réflex, mirrorless o compacta. Y para el de composición vale cualquier cosa, también el móvil.</p></details>
        <details class="faq"><summary>¿Cómo se paga?</summary><p>Al reservar, con tarjeta, en la página de pago segura de Stripe. Los precios llevan el IVA incluido. Te llega al momento un email con la confirmación y, unos días antes, otro con el punto de encuentro.</p></details>
        <details class="faq"><summary>¿Y si al final no puedo ir?</summary><p>Escríbeme cuanto antes a <a href="mailto:{EMAIL}">{EMAIL}</a>. Si avisas con al menos 7 días de antelación, te devuelvo el importe entero o te paso la plaza a otra fecha, lo que prefieras. Con menos de 7 días ya tengo el material y el sitio preparados para ti, así que no hay devolución, pero puedes pasar la plaza a otra fecha o regalársela a otra persona. Todo el detalle está en las <a href="/condiciones/">condiciones de venta</a>.</p></details>
        <details class="faq"><summary>¿Y si no se apunta suficiente gente?</summary><p>Cada taller necesita un mínimo de {min(t.get('minimo', 4) for t in td['talleres'])} personas para que funcione como grupo. Si 72 horas antes no se llega, te escribo y eliges: pasar tu plaza a la siguiente fecha de ese taller o la devolución íntegra de lo que pagaste.</p></details>
        <details class="faq"><summary>¿En qué se diferencian de las salidas?</summary><p>Las salidas son paseos en grupo con retos, gratuitos y con contribución libre al final. Los talleres son más cortos de grupo, con un tema concreto, explicación y práctica guiada, y te llevas material.</p></details>
      </div>
    </section>"""
    taller_schema = {
        "@type": "Service", "name": "Talleres de fotografía callejera", "serviceType": "Taller de fotografía",
        "provider": {"@id": DOM + "/#org"}, "areaServed": "Madrid", "url": DOM + "/talleres/",
        "offers": [{"@type": "Offer", "name": "Taller " + t['titulo'], "price": str(t['precio']), "priceCurrency": "EUR"} for t in td['talleres']],
    }
    # Cada fecha abierta como evento (resultados enriquecidos de Google para «taller de fotografía Madrid»)
    import datetime as _dt
    ahora = _dt.datetime.now(_dt.timezone.utc)
    eventos_taller = []
    for ed in td.get('ediciones', []):
        t = next((x for x in td['talleres'] if x['id'] == ed['taller']), None)
        if not t or not ed.get('activa') or not ed.get('fechaISO') or _dt.datetime.fromisoformat(ed['fechaISO']) < ahora:
            continue
        ev = {
            "@type": "Event", "name": f"Taller de fotografía callejera: {t['titulo']} · Mirar Despacio",
            "description": t['descripcion'], "startDate": ed['fechaISO'],
            "eventStatus": "https://schema.org/EventScheduled", "eventAttendanceMode": "https://schema.org/OfflineEventAttendanceMode",
            "location": {"@type": "Place", "name": f"{ed.get('zona') or 'Centro'} de Madrid", "address": {"@type": "PostalAddress", "addressLocality": "Madrid", "addressRegion": "Madrid", "addressCountry": "ES"}},
            "image": [DOM + f"/assets/talleres/{t['id']}.jpg" if _os.path.exists(_os.path.join(_os.path.dirname(__file__), '..', 'MirarDespacio', 'assets', 'talleres', t['id'] + '.jpg')) else PORTADA], "organizer": {"@id": DOM + "/#org"},
            "performer": {"@type": "Person", "name": "Otto Kols", "url": "https://ottokols.es/"},
            "offers": {"@type": "Offer", "url": DOM + "/talleres/#" + t['id'], "price": t['precio'], "priceCurrency": "EUR", "availability": "https://schema.org/InStock",
                       # desde cuándo se vende: la fecha que diga la edición o, si no, 60 días antes del taller
                       "validFrom": ed.get('ventaDesdeISO') or (_dt.datetime.fromisoformat(ed['fechaISO']) - _dt.timedelta(days=60)).isoformat()},
            "url": DOM + "/talleres/#" + t['id'],
        }
        if ed.get('fechaFinISO'): ev["endDate"] = ed['fechaFinISO']
        if ed.get('fechaAnteriorISO'):
            # edición aplazada (p. ej. por mal tiempo): Google lo muestra como cambio de fecha, no como evento nuevo
            ev["eventStatus"] = "https://schema.org/EventRescheduled"
            ev["previousStartDate"] = ed['fechaAnteriorISO']
        eventos_taller.append(ev)
    # ------------------------------------------------------------ UNA PÁGINA POR TALLER
    # Para anuncios, tarjetas y Google: cada taller con su promesa, para quién es, qué aprendes y sus fechas.
    LANDING = {
        'nocturna': {
            'h1': 'Fotografía de calle <em>de noche.</em>',
            'promesa': 'Vuelve a casa con fotos nocturnas que te gusten, y sabiendo cómo las hiciste.',
            'para': ['Ya haces fotos, pero de noche te salen movidas, oscuras o con ruido.', 'Te gustan los escaparates, los neones y las siluetas, y no sabes cómo sacarles partido.', 'Quieres practicar con alguien al lado que te resuelva las dudas en el momento.'],
            'dia': ['Empezamos sentados en un café, entre 30 y 45 minutos de teoría con la consumición incluida, y dejamos cada cámara preparada.', 'Después, calle: el resto del taller es práctica.', 'Terminamos viendo las fotos juntos. Si nos quedamos a tomar algo, eso ya va por cuenta de cada uno.'],
            'foto_alt': 'Una farmacia de guardia y una pareja paseando de noche por el centro de Madrid',
            'title': 'Taller de fotografía nocturna en Madrid · Curso corto · Mirar Despacio',
            'desc': 'Taller de fotografía callejera nocturna en Madrid, {precio} €: luz artificial, ISO y velocidad sin miedo, siluetas y reflejos. Grupos de {plazas} y una consumición incluida.',
        },
        'nocturna-analogica': {
            'h1': 'La noche, <em>en carrete.</em>',
            'promesa': 'Una Navidad a través del objetivo: aprende a fotografiar las luces de Madrid en analógico.',
            'para': ['Tienes una cámara analógica y de noche no te atreves a usarla.', 'Te apetece experimentar con luces de Navidad, escaparates y neones.', 'Quieres entender el grano, los colores raros y las exposiciones imperfectas, y sacarles partido.'],
            'dia': ['Comenzamos con una breve introducción a la exposición nocturna y a lo particular de la película.', 'Salimos a fotografiar las luces de Navidad de Madrid con ejercicios y propuestas creativas.', 'Resolvemos dudas y revisamos los ajustes de cada cámara por el camino.', 'Dejamos el carrete para revelarlo y escanearlo, y te llegan las fotos después.'],
            'con': {
                'nombre': 'Beatriz Tamarit Carabias',
                'ig': 'the.golden.hour.girl',
                'foto': '/assets/talleres/beatriz.jpg',  # vacío = círculo con iniciales
                'titulo': 'Con Beatriz, que <em>vive la analógica</em> a diario.',
                'bio': 'Beatriz estudió Bellas Artes en TAI y hace fotografía de calle en analógico. Trabaja en una tienda y laboratorio de fotografía analógica, donde da talleres de film soup y de retrato analógico.',
                'galeria': [
                    ('/assets/talleres/nocturna-analogica-bea-1.jpg', 'Un tiovivo de dos pisos con miles de bombillas, fotografiado de noche en analógico'),
                    ('/assets/talleres/nocturna-analogica-bea-2.jpg', 'Un puesto de Navidad iluminado con neones rojos y siluetas en primer plano'),
                    ('/assets/talleres/nocturna-analogica-bea-3.jpg', 'Un cartel luminoso amarillo bajo un neón rojo, con colores saturados de película'),
                    ('/assets/talleres/nocturna-analogica-bea-4.jpg', 'Gente en una pista de hielo de noche, con luces desenfocadas y reflejos de colores'),
                ],
                'galeria_pie': 'Fotos de Beatriz con el mismo carrete que usaremos en el taller, hechas en enero por esta misma zona.',
            },
            'ponentes': 'Lo dan <strong>Beatriz Tamarit</strong>, especialista en analógico, y <a href="/sobre-mi/">Otto Kols</a>, fotógrafo en Madrid y autor del podcast Mirar Despacio.',
            'cierre': 'El objetivo no es conseguir fotos técnicamente perfectas, sino aprender a mirar la noche y descubrir todo lo que la analógica puede hacer con ella.',
            'title': 'Taller de fotografía nocturna analógica en Madrid · Luces de Navidad · Mirar Despacio',
            'desc': 'Taller de fotografía nocturna en analógico en Madrid, {precio} €: luces de Navidad, exposición y medición de luz, con carrete ISO 800, revelado y escaneado incluidos. Grupos de {plazas}.',
        },
        'atardecer': {
            'h1': 'La calle <em>a la hora dorada.</em>',
            'promesa': 'Aprovecha la mejor luz del día sin que se te escape: del sol rasante a la hora azul.',
            'para': ['Ya disparas y quieres sacar partido a la luz de la tarde.', 'Te gustan las sombras largas, los contraluces y las siluetas.', 'Quieres entender por qué unas fotos de atardecer funcionan y otras no.'],
            'dia': ['Empezamos sentados en un café, unos 20 minutos de teoría con la consumición incluida, para entender qué va a pasar con la luz.', 'Después, calle: perseguimos la luz mientras baja, hasta que se encienden las farolas.', 'Terminamos viendo las fotos juntos. Si nos quedamos a tomar algo, eso ya va por cuenta de cada uno.'],
            'title': 'Taller de fotografía al atardecer en Madrid · Curso corto · Mirar Despacio',
            'desc': 'Taller de fotografía callejera al atardecer en Madrid, {precio} €: luz rasante, contraluces, sombras largas y hora azul. Grupos de {plazas} y una consumición incluida.',
        },
        'iniciacion': {
            'h1': 'Sal del <em>modo automático.</em>',
            'promesa': 'En una mañana entiendes tu cámara y empiezas a decidir tú, no ella.',
            'para': ['Tienes una cámara y casi siempre disparas en automático.', 'ISO, diafragma y velocidad te suenan, pero no sabes cuándo tocar cada uno.', 'Prefieres aprender en la calle, disparando, y no con diapositivas.'],
            'title': 'Curso de iniciación a la fotografía en Madrid · Taller de una mañana',
            'desc': 'Curso de fotografía para principiantes en Madrid, {precio} €: sal del modo automático y entiende ISO, diafragma y velocidad disparando por la calle. Grupos de {plazas}.',
        },
        'composicion': {
            'h1': 'Deja de hacer fotos <em>por inercia.</em>',
            'promesa': 'Aprende a decidir el encuadre antes de disparar. Con la cámara que tengas, también con el móvil.',
            'para': ['Haces muchas fotos y casi todas se parecen.', 'Sientes que el problema no es tu cámara, sino dónde pones el marco.', 'Quieres ejercicios concretos para mirar de otra manera.'],
            'title': 'Taller de composición fotográfica en Madrid · Curso corto · Mirar Despacio',
            'desc': 'Taller de composición fotográfica en Madrid, {precio} €: encuadre, líneas, capas y espacio negativo con ejercicios en la calle. Vale el móvil. Grupos de {plazas}.',
        },
    }
    for t in td['talleres']:
        L = LANDING.get(t['id'])
        if not L:
            continue
        ruta = f"/talleres/{t['id']}/"
        para = ''.join(f'<li>{html.escape(x)}</li>' for x in L['para'])
        temas = ''.join(f'<li>{html.escape(x)}</li>' for x in t['temas'])
        incluye = ''.join(f'<li>{html.escape(x)}</li>' for x in t['incluye'])
        con_html = ''
        if L.get('con'):
            C = L['con']
            ini = ''.join(w[0] for w in C['nombre'].split()[:2]).upper()
            foto_c = (f'<img src="{C["foto"]}" alt="{html.escape(C["nombre"])}" width="76" height="76" style="width:76px;height:76px;border-radius:50%;object-fit:cover;display:block;">' if C.get('foto')
                      else f'<span style="width:76px;height:76px;border-radius:50%;background:#e9e4da;color:#555;display:flex;align-items:center;justify-content:center;font-size:1.5rem;">{ini}</span>')
            con_html = f"""
    <section style="padding:0 0 clamp(28px,4vw,44px);">
      <div class="envoltura estrecho">
        <div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap;margin:0 0 22px;">
          <img src="/assets/logo-md-cabecera.webp" alt="Mirar Despacio" width="120" height="40" style="height:44px;width:auto;">
          <span style="font-size:2rem;line-height:1;opacity:.55;">+</span>
          {foto_c}
          <span style="line-height:1.3;"><strong>{html.escape(C['nombre'])}</strong><br><a href="https://www.instagram.com/{C['ig']}/" rel="noopener" style="opacity:.75;">@{C['ig']}</a></span>
        </div>
        <p class="antetitulo">Con quién</p>
        <h2>{C['titulo']}</h2>
        <p>{html.escape(C['bio'])}</p>
      </div>
    </section>"""
            if C.get('galeria'):
                figs = ''.join(f'<img src="{src}" alt="{html.escape(alt)}" width="700" height="700" loading="lazy" style="width:100%;height:auto;display:block;border-radius:4px;padding:0;background:none;border:0;box-shadow:none;margin:0;">' for src, alt in C['galeria'])
                con_html += f"""
    <section style="padding:0 0 48px;">
      <div class="envoltura">
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;">{figs}</div>
        <p class="aviso" style="margin-top:10px;">{html.escape(C.get('galeria_pie', ''))}</p>
      </div>
    </section>"""
        trae_html = ('<p class="antetitulo" style="margin-top:20px;">Qué traer</p><ul class="lista">' + ''.join(f'<li>{html.escape(x)}</li>' for x in t['trae']) + '</ul>') if t.get('trae') else ''
        cierre_html = f"<p class=\"aviso\">{html.escape(L['cierre'])}</p>" if L.get('cierre') else ''
        dia_html = ''.join(f'<li>{html.escape(x)}</li>' for x in L['dia']) if L.get('dia') else (
            "<li>Un rato de explicación y, sobre todo, calle: practicamos desde el primer minuto.</li>\n            "
            f"<li>Terminamos viendo las fotos juntos{', tomando algo' if 'consumici' in ' '.join(t['incluye']).lower() else ''}.</li>")
        otros = ''.join(f'<li><a href="/talleres/{o["id"]}/">{html.escape(o["titulo"])}</a> · {html.escape(o["subtitulo"])}</li>' for o in td['talleres'] if o['id'] != t['id'])
        cuerpo_t = f"""
    <section class="portada"{' style="padding-bottom:clamp(28px,4vw,44px);"' if L.get('con') else ''}>
      <div class="envoltura estrecho">
        <p class="antetitulo">Taller · {html.escape(t['titulo'])} · Madrid</p>
        <h1>{L['h1']}</h1>
        <p class="entradilla">{html.escape(L['promesa'])}</p>{(f'<p style="margin:-6px 0 18px;">Con <strong>{html.escape(L["con"]["nombre"])}</strong> (<a href="https://www.instagram.com/{L["con"]["ig"]}/" rel="noopener">@{L["con"]["ig"]}</a>), especialista en analógico.</p>') if L.get('con') else ''}
        <ul class="datos" style="max-width:520px;"><li><span>Precio</span><span data-taller-precio="{t['id']}">{precio_html(t)}</span></li><li><span>Duración</span><span>{html.escape(t['duracion'])}</span></li><li><span>Grupo</span><span>{t['plazas']} personas como mucho</span></li></ul>{f'<p class="oferta">{html.escape(td["ofertas"]["talleres"])}</p>' if t.get('precioNormal') and td.get('ofertas', {}).get('talleres') else ''}
        <p class="antetitulo" style="margin:24px 0 8px;">Próximas fechas</p>
        <div data-ediciones="{t['id']}" style="max-width:560px;"><p class="aviso" style="margin:0">Cargando fechas…</p></div>
        <div class="botones"><a class="boton claro" data-bono="{t['id']}" href="mailto:{EMAIL}?subject=Quiero%20regalar%20el%20taller%20{html.escape(t['titulo'])}">🎁 Regalar este taller</a></div>
      </div>
    </section>{con_html}
{f'''
    <section style="padding:0 0 56px;"><div class="envoltura"><figure style="margin:0;"><img src="/assets/talleres/{t['id']}.jpg" alt="{html.escape(L['foto_alt'])}" style="width:100%;height:auto;display:block;border-radius:6px;" loading="lazy" width="1456" height="971"><figcaption class="aviso" style="margin-top:8px;">{html.escape(L['foto_alt'])}. Foto de Otto Kols.</figcaption></figure></div></section>''' if L.get('foto_alt') else ''}
    <section class="seccion papel">
      <div class="envoltura rejilla-2" style="gap:48px;">
        <div>
          <p class="antetitulo">Para quién es</p>
          <h2>Este taller es <em>para ti si…</em></h2>
          <ul class="lista">{para}</ul>
          <p class="aviso">{html.escape(t['nivel'])}.</p>
        </div>
        <div>
          <p class="antetitulo">Qué hacemos</p>
          <h2>{html.escape(t['subtitulo'])}.</h2>
          <p>{html.escape(t['descripcion'])}</p>
          <ul class="lista">{temas}</ul>
        </div>
      </div>
    </section>

    <section class="seccion">
      <div class="envoltura rejilla-2" style="gap:48px;">
        <div>
          <p class="antetitulo">Cómo funciona</p>
          <h2>Así es <em>el día.</em></h2>
          <ol class="lista">
            <li>Reservas tu plaza con tarjeta; te llega al momento la confirmación.</li>
            <li>Te pido en una ficha corta qué cámara llevas y qué esperas, para preparar el taller pensando en el grupo.</li>
            <li>Unos días antes te mando el punto de encuentro, en el centro de Madrid.</li>
            {dia_html}
          </ol>
        </div>
        <div>
          <p class="antetitulo">Qué te llevas</p>
          <h2>Y después, <em>a seguir.</em></h2>
          <ul class="lista">{incluye}</ul>{trae_html}
          <p>{L.get('ponentes') or 'Lo da <a href="/sobre-mi/">Otto Kols</a>, fotógrafo en Madrid y autor del podcast Mirar Despacio.'}</p>{cierre_html}
        </div>
      </div>
    </section>

{resenas_seccion()}

    <section class="seccion">
      <div class="envoltura estrecho">
        <p class="antetitulo">Preguntas</p>
        <h2>Antes de <em>reservar.</em></h2>
        <details class="faq"><summary>¿Cómo se paga?</summary><p>Al reservar, con tarjeta, en la página de pago segura de Stripe. El precio lleva el IVA incluido.</p></details>
        <details class="faq"><summary>¿Y si al final no puedo ir?</summary><p>Si avisas con al menos 7 días, te devuelvo el importe o te paso la plaza a otra fecha. Con menos, puedes pasarla a otra fecha o regalársela a alguien. Todo el detalle, en las <a href="/condiciones/">condiciones de venta</a>.</p></details>
        <details class="faq"><summary>¿Y si no se apunta suficiente gente?</summary><p>Hace falta un mínimo de {t.get('minimo', 4)} personas. Si 72 horas antes no se llega, eliges: pasar tu plaza a otra fecha o la devolución íntegra.</p></details>
        <details class="faq"><summary>¿En qué se diferencia de las salidas?</summary><p>Las <a href="/salidas/">salidas</a> son paseos en grupo con retos, con aportación libre. Los talleres tienen un tema concreto, explicación y práctica guiada, y te llevas material.</p></details>
{'        <p style="margin-top:28px;">¿Quieres ver cómo es? <a href="/talleres/nocturna/12-diciembre-2026/">Así fue la nocturna del 12 de diciembre</a>.</p>' + chr(10) if t['id'] == 'nocturna' else ''}        <p class="antetitulo" style="margin-top:36px;">Otros talleres</p>
        <ul class="lista">{otros}</ul>
      </div>
    </section>"""
        evs = [e for e in eventos_taller if e['url'].endswith('#' + t['id'])]
        for e in evs:
            if L.get('con'):
                e['performer'] = [e.get('performer'), {"@type": "Person", "name": L['con']['nombre'], "url": f"https://www.instagram.com/{L['con']['ig']}/"}]
            e['url'] = DOM + ruta
            e['offers']['url'] = DOM + ruta
        escribir(ruta, pagina(ruta, L['title'], L['desc'].format(precio=t['precio'], plazas=t['plazas']), cuerpo_t,
            schema=[{"@type": "Course", "name": f"Taller {t['titulo']}", "description": t['descripcion'], "provider": {"@id": DOM + "/#org"}, "url": DOM + ruta}] + evs,
            extra_pie=TALLERES_JS + RESENAS_JS))

    escribir('/talleres/', pagina('/talleres/', 'Taller y curso de fotografía callejera en Madrid · Mirar Despacio',
        f"Taller de fotografía callejera en Madrid desde {min(t['precio'] for t in td['talleres'])} €: nocturna, atardecer, composición e iniciación. Grupos de {max(t['plazas'] for t in td['talleres'])} y mucha calle. También para regalar.",
        cuerpo, schema=[taller_schema], extra_pie=TALLERES_JS + RESENAS_JS))

    # ------------------------------------------------------------ REGALO
    regalos_t = ''.join(f"""<li><span>Taller {html.escape(t['titulo'])}</span><span><span data-taller-precio="{t['id']}">{precio_html(t)}</span> · <a data-bono="{t['id']}" href="mailto:{EMAIL}?subject=Quiero%20regalar%20el%20taller%20{html.escape(t['titulo'])}">Regalar</a></span></li>""" for t in td['talleres'])
    regalos_p = ''.join(f"""<li><span>Mirar Despacio+ · {r['meses']} {'mes' if r['meses'] == 1 else 'meses'}{' con salidas' if r['nivel'] == 'con-salidas' else ' online (sin salidas)'}</span><span><span data-regalo-plus-precio="{r['id']}">{precio_html(r)}</span> · <a data-regalo-plus="{r['id']}" href="mailto:{EMAIL}?subject=Quiero%20regalar%20Mirar%20Despacio%2B">Regalar</a></span></li>""" for r in td['regalosPlus'])
    cuerpo_regalo = f"""
    <section class="portada" id="regalo">
      <div class="envoltura estrecho">
        <div id="sinCodigo">
          <p class="antetitulo">Tarjeta regalo · Madrid</p>
          <h1>Regala <em>mirar despacio.</em></h1>
          <p class="entradilla">Un regalo original para quien hace fotos: un taller de fotografía callejera por Madrid o unos meses de Mirar Despacio+. Al pagar te llega al momento una tarjeta regalo con un código, para imprimir o reenviar. Quien la recibe la canjea aquí y elige fecha. Vale un año.</p>
          <ul class="datos" style="margin-top:28px;">{regalos_t}{regalos_p}</ul>
          <p class="acepta-condiciones">Al comprar aceptas las <a href="/condiciones/">condiciones de venta</a>.</p>
          <div style="margin-top:48px;">
            <p class="antetitulo">¿Cuál regalo?</p>
            <h2>Un regalo para <em>quien hace fotos.</em></h2>
            <ul class="lista">
              <li><strong>Si acaba de estrenar cámara</strong> o siempre dispara en automático: <a href="/talleres/iniciacion/">Primeros pasos</a>, un curso de fotografía de una mañana para principiantes.</li>
              <li><strong>Si ya hace fotos y le gusta salir de noche:</strong> el <a href="/talleres/nocturna/">taller de fotografía nocturna</a> por el centro de Madrid.</li>
              <li><strong>Si le gusta la luz de la tarde:</strong> el <a href="/talleres/atardecer/">taller de fotografía al atardecer</a>.</li>
              <li><strong>Si hace fotos con el móvil:</strong> el de <a href="/talleres/composicion/">composición en la calle</a>, donde vale cualquier cámara.</li>
              <li><strong>Si prefieres algo que dure:</strong> unos meses de <a href="/mirar-despacio-plus/">Mirar Despacio+</a>, con retos, manuales y las <a href="/salidas/">salidas fotográficas</a>.</li>
            </ul>
            <p>Una experiencia en Madrid para regalar en Navidad, en Reyes o por un cumpleaños, sin tener que acertar con la fecha: la elige quien lo recibe.</p>
          </div>
          <div style="margin-top:56px;">
            <p class="antetitulo">¿Te han regalado algo?</p>
            <h2>Canjea tu <em>código.</em></h2>
            <form class="formulario" id="verCodigo" style="max-width:420px;">
              <div><label for="codigoInput">Código del regalo</label><input type="text" id="codigoInput" placeholder="MD-XXXX-XXXX" required autocomplete="off"></div>
              <p class="aviso" id="codigoError" hidden style="margin:0">No encuentro ese código. Revisa que esté bien escrito.</p>
              <div><button class="boton" type="submit">Ver mi regalo</button></div>
            </form>
          </div>
        </div>
        <script>if (new URLSearchParams(location.search).get('c')) document.getElementById('sinCodigo').hidden = true;</script>

        <div id="conCodigo" hidden>
          <div class="tarjeta-regalo">
            <img src="{cld(g['LOGO'], 'w_200')}" alt="Mirar Despacio" width="96" height="96">
            <p class="nota">un regalo para</p>
            <input class="campo-regalo para" type="text" placeholder="Nombre" maxlength="80" aria-label="Para">
            <p class="r-titulo" id="rTitulo">Un regalo</p>
            <textarea class="campo-regalo dedicatoria" rows="2" placeholder="Escribe aquí una dedicatoria (opcional)" maxlength="400" aria-label="Dedicatoria"></textarea>
            <p class="r-de">de <input class="campo-regalo de" type="text" placeholder="tu nombre" maxlength="80" aria-label="De"></p>
            <p class="r-codigo">Código <strong id="rCodigo"></strong></p>
            <p class="r-pie"><span id="rCaduca"></span> · Canjéalo en mirardespacio.es/regalo</p>
          </div>
          <div id="dedicatoriaCaja" class="no-imprimir" style="text-align:center;margin-top:20px;" hidden>
            <div class="botones" style="justify-content:center;"><button class="boton color" type="button" id="guardarDedicatoria">Guardar la dedicatoria</button></div>
            <button type="button" id="cambiarDedicatoria" style="background:none;border:0;font:inherit;font-size:.9rem;color:inherit;text-decoration:underline;cursor:pointer;" hidden>¿Lo regalas tú? Cambiar la dedicatoria</button>
            <p id="dedicatoriaMsg" role="status" style="margin:12px 0 0;"></p>
          </div>
          <div class="botones no-imprimir" style="justify-content:center;"><button class="boton claro" type="button" id="imprimir">Imprimir o guardar en PDF</button></div>

          <div id="canje" class="no-imprimir" style="margin-top:56px;">
            <p class="antetitulo">Canjear</p>
            <h2>Tus <em>datos.</em></h2>
            <form class="formulario" id="canjeForm" hidden>
              <div aria-hidden="true" style="position:absolute;left:-9999px;"><label>No rellenes esto <input type="text" name="web" tabindex="-1" autocomplete="off"></label></div>
              <div id="rEdicionCampo" hidden><label for="rEdicion">Elige fecha *</label><select id="rEdicion" name="edicion"></select></div>
              <div class="rejilla-2" style="gap:16px;">
                <div><label for="rNombre">Nombre *</label><input type="text" id="rNombre" name="nombre" required autocomplete="given-name"></div>
                <div><label for="rApellidos">Apellidos *</label><input type="text" id="rApellidos" name="apellidos" required autocomplete="family-name"></div>
              </div>
              <div><label for="rEmail">Email *</label><input type="email" id="rEmail" name="email" required autocomplete="email"></div>
              <div><label for="rTel">Teléfono</label><input type="tel" id="rTel" name="telefono" autocomplete="tel"></div>
              <label class="check"><input type="checkbox" name="acepta_datos" value="si" required> Acepto que uses mis datos solo para gestionar el regalo y avisarme de lo relacionado con él.</label>
              <div><button class="boton color" type="submit">Canjear mi regalo</button></div>
            </form>
            <div class="ok" id="regaloMsg" hidden></div>
          </div>
        </div>
      </div>
    </section>"""
    # ------------------------------------------------------------ GUÍA GRATIS (enlace de la bio de Instagram)
    cuerpo = """
    <section class="portada">
      <div class="envoltura rejilla-2" style="gap:48px;align-items:center;">
        <div>
          <p class="antetitulo">Guía gratis</p>
          <h1>10 ejercicios para volver a <em>disfrutar haciendo fotos.</em></h1>
          <p class="entradilla">Una guía corta para salir a la calle a mirar distinto: una hora con una sola focal, doce disparos y ni uno más, fotografiar solo la luz… Vale cualquier cámara, también el móvil.</p>
          <form class="formulario" data-guia-form style="max-width:440px;">
            <div><label for="gEmail">Tu correo</label><input type="email" id="gEmail" name="email" required autocomplete="email"></div>
            <input type="text" name="web" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px">
            <label style="display:flex;gap:8px;align-items:flex-start;font-weight:400;font-size:.9rem;"><input type="checkbox" name="avisos" style="width:auto;margin-top:4px;"> Quiero recibir también avisos de salidas y talleres (pocos, lo prometo).</label>
            <div><button class="boton" type="submit">Mándamela</button></div>
            <p class="aviso">Te la mando por correo. Tus datos solo los uso para eso y, si lo marcas, para los avisos. <a href="/privacidad/">Privacidad</a>.</p>
          </form>
        </div>
        <div><img src="/assets/guia-portada.jpg" alt="Portada de la guía: una pareja mayor cruzando una calle de noche, en blanco y negro" style="width:100%;max-width:380px;height:auto;display:block;margin:0 auto;box-shadow:0 10px 30px rgba(23,25,28,.18);" width="760" height="1077"></div>
      </div>
    </section>"""
    escribir('/guia/', pagina('/guia/', '10 ejercicios para volver a disfrutar haciendo fotos · Mirar Despacio',
        'Guía gratis de Mirar Despacio: 10 ejercicios de fotografía callejera para salir a la calle a mirar distinto, con cualquier cámara o con el móvil.', cuerpo))

    # ------------------------------------------------------------ FICHA PREVIA DEL TALLER
    # Enlace privado que llega en el correo de plaza (?i=inscripción&t=token). No se indexa.
    cuerpo = """
    <section class="portada">
      <div class="envoltura estrecho">
        <p class="antetitulo" id="fichaTaller">Tu taller</p>
        <h1>Cuéntame un poco <em>de ti.</em></h1>
        <p class="entradilla" id="fichaIntro">Dos minutos y preparo el taller pensando en quien viene. Todo es opcional.</p>
      </div>
    </section>
    <section class="seccion" style="padding-top:0;">
      <div class="envoltura estrecho">
        <p id="fichaError" class="aviso" hidden>Este enlace no es válido o ha caducado. Si te ha llegado en el correo de tu plaza, contesta a ese correo y te ayudo.</p>
        <form id="ficha" class="formulario" hidden>
          <div><label for="fInstagram">Tu Instagram</label><input type="text" id="fInstagram" name="instagram" placeholder="@tuusuario" autocomplete="off"></div>
          <div><label for="fRedes">Otra web o red donde enseñes fotos <span class="nota-campo">(opcional)</span></label><input type="text" id="fRedes" name="otrasRedes" placeholder="Flickr, web, Glass…"></div>
          <div><label for="fCamara">¿Con qué vas a hacer fotos?</label>
            <select id="fCamara" name="camara"><option value="">Elige una opción</option><option value="movil">Con el móvil</option><option value="compacta">Cámara compacta</option><option value="sin-espejo">Cámara sin espejo</option><option value="reflex">Réflex</option><option value="analogica">Cámara de carrete</option><option value="otra">Otra</option></select></div>
          <div><label for="fModelo">Modelo y objetivo, si lo sabes <span class="nota-campo">(opcional)</span></label><input type="text" id="fModelo" name="modelo" placeholder="Fujifilm X100V, Sony A7 III con 35 mm…"></div>
          <div><label for="fNivel">¿Cómo te manejas con la cámara?</label>
            <select id="fNivel" name="nivel"><option value="">Elige una opción</option><option value="empiezo">Estoy empezando</option><option value="automatico">Disparo casi siempre en automático</option><option value="manual-a-veces">Toco algo de manual (diafragma, velocidad…)</option><option value="manual">Disparo en manual sin problema</option></select></div>
          <div><label for="fEspera">¿Qué te gustaría llevarte del taller?</label><textarea id="fEspera" name="espera" rows="4" placeholder="Perder el miedo a fotografiar a gente, entender la luz de noche, salir con fotos que me gusten…"></textarea></div>
          <div><label for="fConocio">¿Cómo has conocido Mirar Despacio?</label>
            <select id="fConocio" name="conocio"><option value="">Elige una opción</option><option value="instagram">Instagram</option><option value="google">Buscando en Google</option><option value="timeout">Time Out</option><option value="hoymadrid">Hoy Madrid</option><option value="amigo">Me lo contó alguien</option><option value="salida">Ya he venido a una salida</option><option value="otro">Otro</option></select></div>
          <div id="fConocioOtroCaja" hidden><label for="fConocioOtro">¿Dónde?</label><input type="text" id="fConocioOtro" name="conocioOtro"></div>
          <div><label for="fTelefono">Teléfono para avisos de última hora <span class="nota-campo">(si cambia el punto de encuentro o llueve)</span></label><input type="tel" id="fTelefono" name="telefono" autocomplete="tel"></div>
          <fieldset class="opciones-si-no"><legend>¿Te importa salir en alguna foto del taller que publique en redes?</legend>
            <label><input type="radio" name="fotos" value="si"> Puedes publicarla</label>
            <label><input type="radio" name="fotos" value="no"> Prefiero no salir</label></fieldset>
          <div><label for="fSaber">¿Algo que deba saber para el recorrido? <span class="nota-campo">(opcional: si te cuesta andar mucho rato, vienes con alguien…)</span></label><textarea id="fSaber" name="saber" rows="2"></textarea></div>
          <button class="boton" type="submit">Enviar</button>
          <p id="fichaFallo" class="nota-campo" hidden style="color:var(--rosa);">No se ha podido enviar. Prueba otra vez en un momento.</p>
          <p class="nota-campo">Lo uso solo para preparar el taller y lo guardo con tu plaza. Puedes cambiarlo cuando quieras desde este mismo enlace.</p>
        </form>
        <div id="fichaOk" hidden><h2>¡Gracias!</h2><p>Ya lo tengo. Unos días antes te mando el punto de encuentro y lo que conviene llevar. Si quieres cambiar algo, vuelve a abrir el enlace del correo.</p></div>
      </div>
    </section>"""
    FICHA_JS = """
  <script>
  (function () {
    var q = new URLSearchParams(location.search), i = q.get('i'), t = q.get('t');
    var f = document.getElementById('ficha'), err = document.getElementById('fichaError');
    var API = '/api/f/talleres';
    var conocio = document.getElementById('fConocio');
    conocio.addEventListener('change', function () { document.getElementById('fConocioOtroCaja').hidden = conocio.value !== 'otro'; });
    if (!i || !t) { err.hidden = false; return; }
    fetch(API + '?ficha=' + encodeURIComponent(i) + '&t=' + encodeURIComponent(t)).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
      document.getElementById('fichaTaller').textContent = 'Taller ' + d.taller + (d.fecha ? ' · ' + d.fecha.toLowerCase() : '');
      if (d.nombre) document.getElementById('fichaIntro').textContent = 'Hola, ' + d.nombre.split(' ')[0] + '. Dos minutos y preparo el taller pensando en quien viene. Todo es opcional.';
      var v = d.ficha || {};
      if (!v.telefono && d.telefono) v.telefono = d.telefono;
      Object.keys(v).forEach(function (k) {
        var campos = f.querySelectorAll('[name="' + k + '"]');
        campos.forEach(function (c) { if (c.type === 'radio') c.checked = c.value === v[k]; else c.value = v[k]; });
      });
      conocio.dispatchEvent(new Event('change'));
      f.hidden = false;
    }).catch(function () { err.hidden = false; });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var b = f.querySelector('button'); b.disabled = true; b.textContent = 'Enviando…';
      var datos = { accion: 'ficha', i: i, t: t };
      new FormData(f).forEach(function (val, k) { datos[k] = val; });
      fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(datos) }).then(function (r) { if (!r.ok) throw 0;
        f.hidden = true; document.getElementById('fichaOk').hidden = false; window.scrollTo(0, 0);
      }).catch(function () { b.disabled = false; b.textContent = 'Enviar'; document.getElementById('fichaFallo').hidden = false; });
    });
  })();
  </script>"""
    escribir('/talleres/ficha/', pagina('/talleres/ficha/', 'Tu ficha del taller · Mirar Despacio',
        'Cuéntame qué cámara llevas, tu nivel y qué esperas del taller.',
        cuerpo, extra_head='<meta name="robots" content="noindex">', extra_pie=FICHA_JS))

    escribir('/regalo/', pagina('/regalo/', 'Regalo para fotógrafos en Madrid: taller de fotografía · Mirar Despacio',
        f"Regalo original para quien hace fotos: taller de fotografía callejera en Madrid desde {min(t['precio'] for t in td['talleres'])} € o meses de Mirar Despacio+. Tarjeta regalo al momento.",
        cuerpo_regalo, extra_pie=TALLERES_JS))

    # ------------------------------------------------------------ TIENDA
    # Los productos salen del CRM (sección Tienda) a través de /api/tienda: cada producto nuevo
    # aparece solo. Mientras no haya ninguno a la venta se ve el bloque fijo del zine.
    cuerpo = f'''
    <section class="portada">
      <div class="envoltura estrecho">
        <p class="antetitulo">Tienda</p>
        <h1>Cosas para <em>mirar despacio.</em></h1>
        <p class="entradilla">El zine, la baraja de retos y lo que vaya saliendo de las salidas y el podcast. Hecho despacio, en Madrid.</p>
      </div>
    </section>
    <section class="seccion" style="padding-top:0;">
      <div class="envoltura">
        <div id="tienda-productos" class="productos" data-email="{EMAIL}" hidden></div>
        <div id="tienda-fijo" class="estrecho" style="margin:0 auto;">
          <p class="antetitulo">Zine · Temporada 1</p>
          <h2>El <em>zine.</em></h2>
          <p>La primera temporada del podcast, en papel. Un zine A5 de 36 páginas, grapado, con fotos de calle y las ideas que más resonaron en los 20 episodios.</p>
          <ul class="datos" style="max-width:460px;">
            <li><span>Formato</span><span>A5 · 36 páginas · grapado</span></li>
            <li><span>Disponibilidad</span><span>Quedan ejemplares</span></li>
            <li><span>Precio</span><span>12 € en mano en las salidas</span></li>
          </ul>
          <p style="margin-top:24px;">Si vienes a una salida te lo llevo en mano y te ahorras el envío. Si no, escríbeme y vemos cómo hacértelo llegar.</p>
          {''.join(f'<img src="{cld(u, "f_auto,q_auto,w_1000")}" alt="Páginas del zine de Mirar Despacio" loading="lazy" style="margin-top:20px;width:100%;">' for u in ZINE_FOTOS)}
          <div class="botones"><a class="boton" href="mailto:{EMAIL}?subject=Quiero%20un%20zine">Quiero uno</a><a class="boton claro" href="/salidas/">Próxima salida</a></div>
        </div>
      </div>
    </section>'''
    escribir('/tienda/', pagina('/tienda/', 'Tienda · Zine y baraja de fotografía callejera · Mirar Despacio',
        'Tienda de Mirar Despacio: el zine impreso de fotografía callejera, la baraja de retos y otras cosas para mirar despacio. Hecho en Madrid.', cuerpo,
        extra_pie=f'\n  <script type="module" src="{g["v"]("tienda.js")}"></script>'))

    # ------------------------------------------------------------ MIRAR DESPACIO+
    cuerpo = f'''
    <section class="portada">
      <div class="envoltura estrecho">
        <p class="antetitulo">Comunidad</p>
        <h1>Mirar Despacio<em>+</em></h1>
        <p class="entradilla">Para quien quiere seguir mirando entre salida y salida. Una comunidad pequeña, con retos cada mes y alguien que mira tus fotos de verdad.</p>
        <div class="botones">
          <a class="boton color" href="#niveles">Ver precios</a>
          <a class="boton claro" href="{ACCESO}">Ya soy miembro · Entrar</a>
        </div>
      </div>
    </section>

    <section class="seccion" id="niveles">
      <div class="envoltura">
        <div class="rejilla-2">
          <div class="tarjeta"><h3>Mirar Despacio+</h3><p class="precio"><span data-plus-precio="sinSalidas">{precio_html(td['plus']['sinSalidas'])}</span><small> /mes</small></p>
            <ul class="lista" style="margin-top:14px;"><li>Retos y guías cada mes</li><li>Feedback de tus fotos</li><li>Grupo privado</li><li>Herramientas, guías y agenda</li></ul>
            <a class="boton" data-plus-url="sinSalidas" data-umami-event="plus-interes" href="mailto:{EMAIL}?subject=Me%20interesa%20Mirar%20Despacio%2B">Me interesa</a></div>
          <div class="tarjeta"><h3>Mirar Despacio+ <em>con salidas</em></h3><p class="precio"><span data-plus-precio="conSalidas">{precio_html(td['plus']['conSalidas'])}</span><small> /mes</small></p>
            <ul class="lista" style="margin-top:14px;"><li>Todo lo anterior</li><li><strong>Plaza asegurada en todas las salidas</strong>, sin aportación</li><li>Te enteras de las fechas antes que nadie</li></ul>
            <a class="boton color" data-plus-url="conSalidas" data-umami-event="plus-interes" href="mailto:{EMAIL}?subject=Me%20interesa%20Mirar%20Despacio%2B%20con%20salidas">Me interesa</a></div>
        </div>
        {f'<p class="oferta" style="margin-top:22px;">{html.escape(td["ofertas"]["plus"])}</p>' if td.get('ofertas', {}).get('plus') and td['plus']['sinSalidas'].get('precioNormal') else ''}
        <p style="margin-top:22px;">Sin permanencia: te das de baja cuando quieras<a data-plus-portal hidden href="#">, tú mismo desde tu área de pagos</a>. ¿Es para otra persona? <a href="/regalo/">Regala Mirar Despacio+</a>.</p>
        <p class="acepta-condiciones">Al suscribirte aceptas las <a href="/condiciones/">condiciones de venta</a>. Se cobra cada mes hasta que te des de baja.</p>
      </div>
    </section>

    <section class="seccion papel">
      <div class="envoltura">
        <div class="rejilla-3">
          <div class="tarjeta"><span class="num">01</span><h3>Un reto cada mes</h3><p>Un tema nuevo cada mes que puedes hacer vivas donde vivas. Cuando cierra, ves las fotos de los demás con mis comentarios, y vas ganando medallas por constancia.</p></div>
          <div class="tarjeta"><span class="num">02</span><h3>Salidas incluidas</h3><p>Te enteras de cada salida antes de que se anuncie en público y reservas tu plaza el primero, sin pagar nada en ellas.</p></div>
          <div class="tarjeta"><span class="num">03</span><h3>Feedback de tus fotos</h3><p>Subes tus fotos del reto y de las salidas y te comento cada una, sin halagos de compromiso. Las mejores van al <a href="/muro/">muro</a>.</p></div>
          <div class="tarjeta"><span class="num">04</span><h3>Grupo privado</h3><p>Una comunidad de WhatsApp para compartir fotos y quedar. También si no vives en Madrid.</p></div>
          <div class="tarjeta"><span class="num">05</span><h3>Herramientas</h3><p>Calculadora de profundidad de campo, simulador visual, generador de retos, banco de ejercicios y mapas de luz de Madrid.</p></div>
          <div class="tarjeta"><span class="num">06</span><h3>Guías para imprimir</h3><p>Una página por tema para llevar encima: calle, noche, retrato urbano, luz difícil, composición y más.</p></div>
        </div>
      </div>
    </section>'''
    escribir('/mirar-despacio-plus/', pagina('/mirar-despacio-plus/', 'Mirar Despacio+ · Comunidad de fotografía callejera',
        'La comunidad de fotografía callejera de Mirar Despacio: un reto cada mes, feedback de tus fotos, salidas por Madrid antes que nadie y grupo privado.', cuerpo + resenas_seccion(), extra_pie=TALLERES_JS + RESENAS_JS))

    # ------------------------------------------------------------ PRIVACIDAD, CONDICIONES Y AVISO LEGAL
    from legales import construir_legales
    construir_legales(g, escribir, pagina)

    # ------------------------------------------------------------ QUIÉN SOY
    cuerpo = f"""
    <section class="portada">
      <div class="envoltura rejilla" style="align-items:center;">
        <div>
          <p class="antetitulo">Quién está detrás</p>
          <h1>Hola, soy <em>Otto.</em></h1>
          <p class="entradilla">Fotógrafo en Madrid. Hago retratos y fotos para marcas y, sobre todo, salgo a la calle a mirar. Mirar Despacio es lo que pasa cuando esas salidas dejan de ser solo mías.</p>
        </div>
        <figure style="margin:0;">
          <img src="/assets/otto-kols.jpg" alt="Otto Kols con su cámara" width="667" height="1000" style="width:100%;max-width:420px;height:auto;display:block;margin-left:auto;">
        </figure>
      </div>
    </section>

    <section class="seccion papel">
      <div class="envoltura estrecho texto-largo">
        <p class="antetitulo">De dónde viene esto</p>
        <h2>Menos fotos, <em>mejor mirada.</em></h2>
        <p>Llevo muchos años haciendo fotos, buena parte de ellos por mi cuenta, aprendiendo a base de salir y equivocarme. Con el tiempo descubrí que lo mío es la fotografía de calle. Pero no la de disparar sin ton ni son a todo lo que se mueve, sino la de sentir la calle: pararme, observar cómo se mueven la luz y la gente, y adivinar lo que está a punto de pasar antes de que pase.</p>
        <p>El podcast de Mirar Despacio nació como proyecto final de un curso de producción de podcast de RTVE: un podcast sobre fotografía de calle y sobre esa forma de mirar. Salieron veinte episodios sobre la vergüenza de fotografiar a desconocidos, publicar sin que nadie te vea o encontrar tu estilo sin buscarlo. Y del podcast salieron las salidas: mañanas en grupo por barrios de Madrid, con retos para obligarnos a mirar distinto y un rato al final para ver las fotos juntos.</p>
        <p>Hoy Mirar Despacio son salidas, talleres, tutorías y una pequeña comunidad que hace un reto cada mes, viva donde viva.</p>
      </div>
    </section>

    <section class="seccion">
      <div class="envoltura">
        <p class="antetitulo">Lo que hay detrás</p>
        <div class="rejilla-3" style="margin-top:20px;">
          <div class="tarjeta"><h3>Formación</h3><p>Muchos años de autodidacta y después escuela: iniciación, intermedio y superior en Halos (Alcalá de Henares), el curso universitario de Fotografía Digital de la Universidad Nebrija y, ahora, tercer curso en PIC.A Escuela de Fotografía (PhotoEspaña). Antes, dos FP de grado superior: Comercio y Marketing, y Administración de Sistemas Informáticos.</p></div>
          <div class="tarjeta"><h3>Oficio</h3><p>Como <a href="https://ottokols.es/">Otto Kols</a> hago sesiones de retrato (actores, retrato personal, parejas y mascotas) y fotografía para marcas y negocios, de producto a coches. Lo que aprendo con la gente y las cosas delante de la cámara lo llevo a la calle, y al revés.</p></div>
          <div class="tarjeta"><h3>Cómo enseño</h3><p>Grupos pequeños, mucha práctica y poca teoría. No me interesa que salgas con la foto perfecta, sino con la costumbre de mirar antes de disparar.</p></div>
        </div>
      </div>
    </section>

    <section class="seccion papel">
      <div class="envoltura estrecho" style="text-align:center;">
        <span class="nota">¿te vienes?</span>
        <h2 style="margin-top:10px;">La forma más fácil de conocerme es <em>en una salida.</em></h2>
        <div class="botones" style="justify-content:center;"><a class="boton color" href="/salidas/">Ver la próxima salida</a><a class="boton claro" href="/talleres/">Talleres y tutorías</a></div>
        <p class="aviso" style="margin-top:18px;">O escríbeme a <a href="mailto:{EMAIL}">{EMAIL}</a> o por <a href="{INSTAGRAM}">Instagram</a>.</p>
      </div>
    </section>"""
    escribir('/sobre-mi/', pagina('/sobre-mi/', 'Quién soy · Otto Kols, fotógrafo en Madrid · Mirar Despacio',
        'Soy Otto Kols, fotógrafo en Madrid. Hago retratos y fotografía para marcas y, con Mirar Despacio, organizo salidas, talleres y tutorías de fotografía callejera.',
        cuerpo, schema=[{"@type": "Person", "@id": DOM + "/sobre-mi/#otto", "name": "Otto Kols", "jobTitle": "Fotógrafo", "url": DOM + "/sobre-mi/",
                         "image": DOM + "/assets/otto-kols.jpg", "sameAs": ["https://ottokols.es/", INSTAGRAM], "worksFor": {"@id": DOM + "/#org"}}]))

    # ------------------------------------------------------------ AGENDA
    cuerpo = """
    <section class="portada">
      <div class="envoltura">
        <p class="antetitulo">Próximas fechas</p>
        <h1>La <em>agenda.</em></h1>
        <p class="entradilla">Salidas y talleres de fotografía callejera por Madrid. Suscríbete al calendario y las fechas nuevas te aparecerán solas en el móvil.</p>
      </div>
    </section>
    <section class="seccion">
      <div class="envoltura">
        <div id="agenda"></div>
      </div>
    </section>"""
    escribir('/agenda/', pagina('/agenda/', 'Agenda de salidas y talleres en Madrid · Mirar Despacio',
        'Calendario de las próximas salidas y talleres de fotografía callejera de Mirar Despacio en Madrid. Suscríbete y las fechas nuevas aparecen solas en tu calendario.',
        cuerpo, extra_pie=AGENDA_JS))

    # ------------------------------------------------------------ MURO
    cuerpo = """
    <section class="portada portada-muro">
      <div class="envoltura">
        <p class="antetitulo">Fotos de la comunidad</p>
        <h1>El <em>muro.</em></h1>
        <p class="entradilla">Fotos de la gente que viene a las salidas por Madrid y de los retos mensuales de Mirar Despacio+, que se hacen desde cualquier sitio. Cada una con lo que vi en ella.</p>
      </div>
    </section>
    <section class="seccion seccion-muro">
      <div class="envoltura">
        <div class="muro-filtros" id="muroFiltros" hidden>
          <button type="button" data-f="" aria-pressed="true">Todas</button><button type="button" data-f="salida" aria-pressed="false">Salidas</button><button type="button" data-f="reto" aria-pressed="false">Retos del mes</button>
        </div>
        <div class="muro-destacadas" id="muroDestacadas" hidden>
          <p class="antetitulo">Destacadas</p>
          <div class="muro-grid"></div>
        </div>
        <div class="muro-grid" id="muro"><p class="aviso">Cargando…</p></div>
      </div>
    </section>
    <section class="seccion papel">
      <div class="envoltura estrecho">
        <h2>¿Quieres que <em>comente las tuyas?</em></h2>
        <p>Si vienes a una salida, después te mando un enlace para subir tus fotos favoritas y te digo lo que veo en cada una. Y si no vives en Madrid, con Mirar Despacio+ tienes un reto cada mes que puedes hacer desde donde estés.</p>
        <div class="botones"><a class="boton color" href="/salidas/">Apuntarme a una salida</a><a class="boton claro" href="/mirar-despacio-plus/">Mirar Despacio+</a></div>
      </div>
    </section>"""
    escribir('/muro/', pagina('/muro/', 'El muro · Fotos de la comunidad de Mirar Despacio',
        'Fotos de calle de la gente que viene a las salidas de Mirar Despacio en Madrid y de los miembros de Mirar Despacio+, con los comentarios de Otto.',
        cuerpo, extra_pie=MURO_JS,
        extra_head='<link rel="preconnect" href="https://ottokols.es">\n  <link rel="preconnect" href="https://res.cloudinary.com">'))

    # ------------------------------------------------------------ JUEGO
    cuerpo = """
    <section class="portada">
      <div class="envoltura">
        <p class="antetitulo">Un descanso</p>
        <h1>El juego del <em>fotógrafo.</em></h1>
        <p class="entradilla">Vas por la calle y no paran de pasar cosas. Hazles la foto cuando entren en el visor o te arrollarán. Cada 15 segundos, un nivel más.</p>
        <div class="jugador">
          <label for="jugadorNombre">Tu nombre o tu @ de Instagram</label>
          <input type="text" id="jugadorNombre" maxlength="24" placeholder="@tu_usuario" autocomplete="nickname" autocapitalize="none" spellcheck="false">
          <span class="aviso" id="jugadorAviso" hidden>Escríbelo para poder jugar: tu puntuación se guarda sola al terminar.</span>
        </div>
""" + concurso_html() + """
        <p class="nota sorpresa">Cada 5 niveles, una sorpresa… hay 20 por descubrir</p>
        <canvas id="juego" class="juego" aria-label="Juego: haz fotos a lo que pasa por la calle"></canvas>
        <p class="aviso" style="margin-top:10px;">Espacio o clic para disparar · En el móvil, toca la pantalla · Foto centrada en el visor = puntos dobles · Varias cosas en la misma foto = bonus composición · Foto al carrete = +1 vida · Disparar sin mirar bloquea la cámara</p>
        <div class="rejilla-2" style="gap:40px;margin-top:20px;align-items:start;">
          <div>
            <p id="juegoResumen" style="min-height:1.6em;margin-top:0;"></p>
            <button class="boton" type="button" id="juegoCompartir" hidden style="margin-top:12px;">Retar a alguien</button>
          </div>
          <div>
            <p class="antetitulo" id="rankingTitulo">Top 10</p>
            <ol class="ranking" id="rankingLista"><li class="aviso">Cargando…</li></ol>
          </div>
        </div>
        <div class="botones"><a class="boton color" href="/salidas/">Ahora, en la calle de verdad</a><a class="boton claro" href="/">Volver al inicio</a></div>
      </div>
    </section>"""
    escribir('/juego/', pagina('/juego/', 'El juego del fotógrafo · Mirar Despacio',
        'Un pequeño juego de Mirar Despacio: un fotógrafo camina por la calle y tiene que fotografiar todo lo que pasa antes de que le arrolle.',
        cuerpo, extra_pie=JUEGO_JS))


    cuerpo = '''
    <section class="portada test-portada">
      <div class="envoltura estrecho">
        <p class="antetitulo">Un test de 2 minutos</p>
        <h1>¿Qué fotógrafo de calle <em>eres?</em></h1>
        <p class="entradilla">Diez preguntas sobre cómo miras la calle. Al final te digo a qué gran fotógrafo se parece tu forma de mirar, entre más de 40 autores, y te dejo un reto para tu próxima salida.</p>
        <div id="test-fotografo" class="test-caja" style="scroll-margin-top:84px;" aria-live="polite"><noscript>Este test necesita JavaScript.</noscript></div>
      </div>
    </section>
    <section class="seccion papel">
      <div class="envoltura estrecho">
        <h2>Cómo <em>funciona.</em></h2>
        <p>Cada respuesta suma en diez rasgos: blanco y negro o color, distancia, humor, geometría, paciencia, gente, intimidad, crudeza, poesía y mirada social. El resultado es el autor con el perfil más parecido al tuyo. Es un juego para descubrir autores, no un examen: muchos de ellos cambiaron de estilo a lo largo de su vida.</p>
        <p>No se guarda nada de lo que contestas.</p>
      </div>
    </section>'''
    escribir('/juegos/que-fotografo-eres/', pagina('/juegos/que-fotografo-eres/', '¿Qué fotógrafo de calle eres? · Test de Mirar Despacio',
        'Test de fotografía callejera: diez preguntas para descubrir a qué gran fotógrafo de calle se parece tu forma de mirar, entre más de 40 autores, con un reto para tu próxima salida.',
        cuerpo, extra_pie=f'''
  <script defer src="{g['v']('test-fotografo.js')}"></script>'''))


    cuerpo = '''
    <section class="portada">
      <div class="envoltura estrecho">
        <p class="antetitulo">Luz de Madrid</p>
        <h1>Hora dorada hoy <em>en Madrid.</em></h1>
        <p class="entradilla">A qué hora empieza y termina hoy la hora dorada y la hora azul en Madrid, calculado con la salida y la puesta de sol de cada día.</p>
        <div id="hd-hoy" class="hd-hoy" aria-live="polite"><noscript>Esta página calcula las horas en tu navegador: necesita JavaScript.</noscript></div>
      </div>
    </section>
    <section class="seccion papel">
      <div class="envoltura estrecho">
        <h2>Los próximos <em>siete días.</em></h2>
        <div id="hd-semana" style="overflow-x:auto;"></div>
        <p class="aviso" style="margin-top:14px;">Horas de Madrid. Calculadas para el centro de la ciudad: con edificios altos o montañas delante, el sol se va antes.</p>
      </div>
    </section>
    <section class="seccion">
      <div class="envoltura estrecho">
        <h2>Qué es la <em>hora dorada.</em></h2>
        <p>Es el rato en que el sol está muy bajo, justo después de salir o justo antes de ponerse. La luz llega de lado, es cálida y suave, y las sombras se alargan. Las fachadas se encienden de naranja y la gente se recorta a contraluz.</p>
        <p>La <b>hora azul</b> llega después de la puesta (o antes del amanecer): el sol ya no se ve, el cielo se queda azul intenso y se encienden las farolas y los escaparates. Es el mejor momento para fotos de noche que todavía tienen algo de cielo.</p>
        <h3 style="margin-top:32px;">Para empezar con la cámara</h3>
        <p><b>Hora dorada:</b> f/5.6 · 1/250 · ISO 400. <b>Hora azul:</b> f/2.8 · 1/60 · ISO 1600. Son puntos de partida: dispara, mira la foto y corrige. En contraluz, baja la exposición para no quemar el cielo.</p>
        <h3 style="margin-top:32px;">Dónde mirarla en Madrid</h3>
        <p>Calles largas orientadas al oeste, donde el sol entra al final de la tarde: la Gran Vía, la calle de Alcalá o la de Atocha. Miradores como el Templo de Debod o las Vistillas para siluetas. Y Madrid Río para el reflejo en el agua.</p>
        <p style="margin-top:28px;"><span class="nota" style="font-size:1.35rem;">y si quieres aprenderla en la calle,</span> está el taller <a href="/talleres/atardecer/">Callejera al atardecer</a>.</p>
      </div>
    </section>'''
    escribir('/hora-dorada-madrid/', pagina('/hora-dorada-madrid/', 'Hora dorada hoy en Madrid · Horario de la hora dorada y la hora azul',
        'A qué hora es hoy la hora dorada y la hora azul en Madrid, y los próximos siete días. Con ajustes de cámara para empezar y sitios donde verla.',
        cuerpo, extra_pie=f'''
  <script defer src="{g['v']('hora-dorada.js')}"></script>'''))


    # ------------------------------------------------------------ CARTA A LOS REYES (dic. 2026)
    # /reyes/ y /reyes/<codigo>/ son la misma página: assets/reyes.js decide qué enseña.
    # Los datos los guarda netlify/functions/reyes.js (ottokols.es).
    cuerpo = '''
    <div class="ry" id="ry">
      <noscript><p class="ry-caja">Esta página necesita JavaScript.</p></noscript>
      <div class="ry-caja" id="ry-cargando" hidden><p>Abriendo la carta…</p></div>

      <div id="ry-inicio">
        <div class="ry-hero">SVG</div>
        <div class="ry-caja">
          <h1>¿Cuál es tu propósito fotográfico para 2027?</h1>
          <p>Escríbeselo a los Reyes y comparte tu carta. Tus amigos te proponen las fotos que les gustaría ver tuyas y el día 6 revelas el carrete.</p>
          <a class="ry-b" id="ry-volver" href="#" hidden>Volver a mi carrete</a>
          <form id="ry-crear" autocomplete="off">
            <label for="ry-nombre">Tu nombre</label>
            <input id="ry-nombre" maxlength="24" required placeholder="Como te llaman tus amigos">
            <label for="ry-texto">Queridos Reyes, mi propósito es… <span class="ry-cont" id="ry-q">180</span></label>
            <textarea id="ry-texto" maxlength="180" required placeholder="Hacer más fotos a mi familia y menos a mi café"></textarea>
            <label for="ry-email">Tu correo, para avisarte de cada propuesta</label>
            <input id="ry-email" type="email" maxlength="120" autocomplete="email" inputmode="email" placeholder="Si quieres. No se enseña a nadie">
            <input class="ry-trampa" id="ry-web" tabindex="-1" autocomplete="off" aria-hidden="true">
            <p class="ry-m" id="ry-e1" role="alert"></p>
            <button class="ry-b si" type="submit">Escribir mi carta</button>
          </form>
          <p style="margin-top:16px"><small>No hace falta cámara, ni registrarse, ni hacer fotos buenas. Tu nombre y tu carta los ve quien tenga el enlace. El correo solo es para los avisos y se borra después del día 6. <a href="/privacidad/">Privacidad</a>.</small></p>
          <hr class="ry-sep">
          <form id="ry-entrar" autocomplete="off">
            <h2>¿Ya la escribiste?</h2>
            <label for="ry-clave">Tu clave</label>
            <input id="ry-clave" maxlength="40" autocapitalize="none" placeholder="niebla-farola-1234">
            <p class="ry-m" id="ry-e2" role="alert"></p>
            <button class="ry-b" type="submit">Abrir mi carrete</button>
          </form>
        </div>
      </div>

      <div class="ry-caja" id="ry-mio" hidden>
        <h1 id="ry-t"></h1><p id="ry-p"></p>
        <div class="ry-tira"><div class="ry-fr" id="ry-fr1"></div></div>
        <p id="ry-dias" style="font-weight:600"></p>
        <button class="ry-b si" id="ry-story">Compartir en stories</button>
        <a class="ry-b" id="ry-wa" target="_blank" rel="noopener">Mandar por WhatsApp</a>
        <button class="ry-b" id="ry-copiar">Copiar mi enlace</button>
        <p style="margin:10px 0 0"><a class="ry-l" id="ry-ver" style="display:inline-block">Ver lo que ven mis amigos</a></p>
        <p class="ry-m" id="ry-e3" role="status"></p>
        <div class="ry-carta" id="ry-c1"></div>
        <hr class="ry-sep">
        <h2>Para volver</h2>
        <p>En este móvil se abre solo. En otro, entra en mirardespacio.es/reyes con tu clave:</p>
        <p class="ry-clave" id="ry-k"></p>
        <form id="ry-avisos" autocomplete="off">
          <label for="ry-email2">¿Te aviso cuando te propongan una foto?</label>
          <input id="ry-email2" type="email" maxlength="120" autocomplete="email" inputmode="email" placeholder="Tu correo">
          <button class="ry-b" type="submit">Avisarme</button>
        </form>
        <div id="ry-avisos-si"><p style="margin-top:22px">Te aviso por correo cuando te propongan fotos y el día 6.</p><button class="ry-l" id="ry-sin">No me avises más</button></div>
        <p class="ry-m" id="ry-e4" role="status"></p>
        <hr class="ry-sep">
        <button class="ry-l" id="ry-borrar">Borrar mi carta</button>
      </div>

      <div class="ry-caja" id="ry-amigo" hidden>
        <div id="ry-a1">
          <h1 id="ry-at"></h1>
          <div class="ry-carta" id="ry-c2"></div>
          <form id="ry-deseo" autocomplete="off">
            <label for="ry-d"><span id="ry-al"></span> <span class="ry-cont" id="ry-dq">110</span></label>
            <textarea id="ry-d" maxlength="110" required placeholder="La foto que te gustaría ver"></textarea>
            <p style="margin:10px 0 0"><small>¿No se te ocurre nada? Prueba con una de estas:</small></p>
            <div class="ry-chips" id="ry-chips"><button type="button">Una foto de alguien a quien quieres, sin que pose</button><button type="button">Un sitio que vaya a desaparecer pronto</button><button type="button">La misma ventana en verano y en invierno</button><button type="button">Algo pequeño que nadie mire</button></div>
            <label for="ry-f">Tu nombre, si quieres</label>
            <input id="ry-f" maxlength="24" placeholder="O déjalo en secreto">
            <input class="ry-trampa" id="ry-web2" tabindex="-1" autocomplete="off" aria-hidden="true">
            <p class="ry-m" id="ry-e5" role="alert"></p>
            <button class="ry-b si" type="submit">Proponer esta foto</button>
          </form>
          <p id="ry-lleno" hidden>Su carrete ya está lleno: no caben más propuestas.</p>
        </div>
        <div id="ry-a2" hidden><h1>Ya está en el carrete</h1><p id="ry-ap"></p></div>
        <div class="ry-tira"><div class="ry-fr" id="ry-fr2"></div></div>
        <h2 id="ry-yt">¿Y cuál es tu propósito?</h2>
        <p id="ry-yp">Escribe tu carta y que te propongan fotos a ti.</p>
        <a class="ry-b si" id="ry-mia" href="/reyes/">Escribir la mía</a>
        <button class="ry-b" id="ry-otro" hidden>Proponer otra foto</button>
        <p style="margin-top:24px"><button class="ry-l" id="ry-denuncia">Avisar de que esta carta es ofensiva</button></p>
        <p class="ry-m" id="ry-e6" role="status"></p>
      </div>

      <div class="ry-caja" id="ry-seis" hidden>
        <div id="ry-s1"><h1>Hoy se revela</h1><p id="ry-sp"></p>
          <div class="ry-tira"><div class="ry-fr" id="ry-fr3"></div></div>
          <button class="ry-b si" id="ry-rev">Revelar mi carrete</button></div>
        <div id="ry-s2" hidden><h1>Tu hoja de contactos</h1><p>Estas son las fotos que les gustaría ver tuyas. Cuando hagas una, márcala.</p>
          <div class="ry-hoja" id="ry-hoja"></div>
          <p class="ry-m" id="ry-sn" role="status"></p>
          <button class="ry-b si" id="ry-hs">Compartir la hoja en stories</button></div>
        <hr class="ry-sep">
        <h2>¿Empiezas por una?</h2>
        <p>En las salidas de Mirar Despacio se camina, se mira y se hacen pocas fotos. Trae una de tus propuestas.</p>
        <a class="ry-b" href="/salidas/">Ver las próximas salidas</a>
        <p style="margin-top:24px"><button class="ry-l" id="ry-borrar2">Borrar mi carta</button></p>
      </div>

      <div class="ry-caja" id="ry-nada" hidden><h1 id="ry-nt">Esta carta ya no está</h1><p id="ry-np">Puede que la hayan borrado o que falte algo en el enlace.</p><a class="ry-b si" href="/reyes/">Escribir la mía</a></div>
      <div class="ry-caja" id="ry-mod" hidden><h1>Revisar carta</h1><div class="ry-carta" id="ry-mc"></div><p id="ry-me"></p><button class="ry-b si" id="ry-m1">Ocultarla</button><button class="ry-b" id="ry-m0">Dejarla publicada</button></div>
    </div>
    <dialog class="ry-d" id="ry-dlg" aria-label="Compartir en stories">
      <img id="ry-img" alt="Tu imagen para stories" width="1080" height="1920">
      <ol id="ry-pasos"></ol>
      <p class="ry-m" id="ry-e7" role="status"></p>
      <button class="ry-b si" id="ry-va">Copiar enlace y abrir Instagram</button>
      <button class="ry-b" id="ry-grande">Ver grande para hacer captura</button>
      <button class="ry-b" id="ry-cerrar">Cerrar</button>
    </dialog>'''.replace('SVG', REYES_SVG)
    escribir('/reyes/', pagina('/reyes/', '¿Cuál es tu propósito fotográfico para 2027? · Mirar Despacio',
        'Escribe tu propósito, comparte tu carta a los Reyes y que tus amigos te propongan las fotos que les gustaría ver tuyas. Se revelan el 6 de enero.',
        cuerpo, og_img=DOM + '/assets/reyes-compartir.jpg',
        extra_head=f'''
  <link rel="stylesheet" href="{g['v']('reyes.css')}">''', extra_pie=f'''
  <script defer src="{g['v']('reyes.js')}"></script>''').replace('\n  <script defer src="/js/guia.js"></script>', ''))



    cuerpo = '''
    <section class="portada">
      <div class="envoltura estrecho">
        <span class="nota">vaya</span>
        <h1>Esta página <em>no existe.</em></h1>
        <p class="entradilla">A veces lo interesante está fuera del encuadre. Prueba por aquí:</p>
        <div class="botones"><a class="boton" href="/">Inicio</a><a class="boton claro" href="/salidas/">Salidas</a><a class="boton claro" href="/podcast/">Podcast</a></div>
        <p style="margin-top:28px;"><span class="nota" style="font-size:1.35rem;">o, ya que estás,</span> <a href="/juego/">echa una partida al juego del fotógrafo</a>.</p>
      </div>
    </section>'''
    escribir('/404', pagina('/404', 'Página no encontrada · Mirar Despacio', 'Esta página no existe.', cuerpo))


TALLERES_JS = '''
  <script src="/assets/talleres.js"></script>'''
# Opiniones de Google: la sección está oculta y solo aparece si hay opiniones (ver js/resenas.js)
def resenas_seccion(antetitulo='Quien ya ha venido', titulo='Lo que <em>dicen.</em>', clase='seccion'):
    return f'''
    <section class="{clase}" data-resenas-seccion hidden>
      <div class="envoltura">
        <p class="antetitulo">{antetitulo}</p>
        <h2>{titulo}</h2>
        <div data-resenas="md" style="margin-top:24px;"></div>
      </div>
    </section>'''
RESENAS_JS = '''
  <script src="/js/resenas.js" defer></script>'''
AGENDA_PORTADA_JS = '''
  <script src="/js/agenda.js"></script>
  <script>MDAgenda.pintar(document.getElementById('agenda'), { max: 3, soloLista: true });</script>'''
AGENDA_JS = '''
  <script src="/js/agenda.js"></script>
  <script>MDAgenda.pintar(document.getElementById('agenda'), { max: 8, pasadas: true });</script>'''
MURO_JS = '''
  <script src="/assets/muro.js"></script>'''
# Concurso del juego del fotógrafo. Se enseña solo hasta «quitar» y después desaparece sin tocar nada.
# Para otro concurso, cambia estos datos (o pon CONCURSO = None) y regenera.
CONCURSO = {
    'mes': '2026-11', 'nombreMes': 'noviembre',
    'hasta': '2026-11-30T23:59:59+01:00',   # cierre (hora de Madrid)
    'quitar': '2026-12-07T23:59:59+01:00',  # hasta aquí se ve el aviso de «concurso cerrado»
    'premio': 'un zine de Mirar Despacio',
    'bases': [
        'Participa cualquiera que juegue en esta página entre el 1 y el 30 de noviembre de 2026 (hasta las 23:59, hora de Madrid). Es gratis y no hace falta comprar nada.',
        'Cuenta tu mejor puntuación conseguida en noviembre. Gana quien esté primero en el top 10 de noviembre al cierre; si hay empate, quien llegó antes a esa puntuación.',
        'Juega con tu @ de Instagram: es la forma de contactar contigo. Si el primero jugó sin @ y no hay manera de localizarle, el premio pasa al siguiente.',
        'Premio: un zine de Mirar Despacio, con envío gratis dentro de España o en mano en una salida.',
        'El ganador se anuncia a principios de diciembre en el Instagram de Mirar Despacio y le escribo por mensaje. Si en 7 días no contesta, el premio pasa al siguiente.',
        'Las puntuaciones imposibles o conseguidas con trampas se anulan.',
        'Tu nombre o @ solo se usa para el ranking del juego y para contactar con el ganador.',
    ],
}

def concurso_html():
    c = CONCURSO
    if not c:
        return ''
    bases = ''.join(f'<li>{b}</li>' for b in c['bases'])
    return f'''
        <div class="concurso" id="concurso" data-mes="{c['mes']}" data-nombre-mes="{c['nombreMes']}" data-hasta="{c['hasta']}" data-quitar="{c['quitar']}" hidden>
          <p class="antetitulo">Concurso de {c['nombreMes']}</p>
          <p class="concurso-abierto"><strong>La mejor puntuación de {c['nombreMes']} gana {c['premio']}.</strong> Hasta el {int(c['hasta'][8:10])} de {c['nombreMes']} a las 23:59. Juega con tu @ de Instagram para que pueda escribirte si ganas.</p>
          <p class="concurso-cerrado" hidden><strong>Concurso de {c['nombreMes']} cerrado.</strong> Gracias por jugar. El ganador se anuncia en el Instagram de Mirar Despacio.</p>
          <details><summary>Bases del concurso</summary><ol>{bases}</ol></details>
        </div>
'''

JUEGO_JS = '''
  <script src="/assets/monturas.js"></script>
  <script src="/assets/juego.js"></script>'''

MAPA_JS = '''
  <script src="https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js"></script>
  <script type="module" src="/assets/pegatinas.js"></script>'''
GALERIA_JS = '''
  <script src="/assets/galerias.js"></script>'''

FAQ_SALIDAS = [
    ("¿Cuánto cuesta una salida?", "No tiene precio fijo. Funciona como un free tour: al final cada persona contribuye lo que considere, y si ese día no puedes, no pasa nada. Si eres de Mirar Despacio+, la salida está incluida."),
    ("Voy a ir solo y no conozco a nadie, ¿es raro?", "Para nada: casi todo el mundo viene solo la primera vez. Empezamos con una ronda rápida de presentaciones y, en cuanto sacas tu primera tarjeta de misión, ya estás comentando con alguien. Y si eres de pocas palabras, tampoco pasa nada: aquí se viene a mirar."),
    ("Me da vergüenza hacer fotos a desconocidos", "Es lo más normal, y de eso va un <a href=\"/podcast/05-como-vencer-la-verguenza-al-hacer-fotos/\">episodio entero del podcast</a>. Nadie te obliga a nada: las tarjetas van de menos a más y puedes empezar por sombras, reflejos o detalles. Antes de salir hablamos de lo que conviene evitar y de cómo fotografiar a la gente con respeto."),
    ("¿Y si mis fotos son malas? Me da corte enseñarlas", "En el visionado nadie juzga. Cada uno enseña las que quiere, o ninguna, y hablamos de lo que vemos, no de si está bien o mal. Muchas veces la foto que más gusta es la que su autor iba a borrar."),
    ("¿Necesito saber de fotografía o una cámara buena?", "No. Vienen personas con réflex, con compactas, con analógicas y con el móvil. Las tarjetas de misión se adaptan a cada nivel."),
    ("¿Cuánto dura?", "Unas tres horas, normalmente de 10:00 a 13:00: paseo y después visionado de fotos en una terraza. Al final solemos tomar algo; las consumiciones las paga cada uno."),
    ("¿Dónde son las salidas?", "Cada salida es en un barrio distinto de Madrid: hasta ahora <a href=\"/salidas/barrio-de-las-letras/\">Barrio de las Letras</a>, <a href=\"/salidas/malasana/\">Malasaña</a>, <a href=\"/salidas/tribunal-chueca/\">Tribunal y Chueca</a>, <a href=\"/salidas/huertas/\">Huertas</a>, la <a href=\"/salidas/gran-via/\">Gran Vía</a> y <a href=\"/salidas/opera-plaza-mayor/\">Ópera y la Plaza Mayor</a>. El punto de encuentro lo confirmo por email a quien se apunta."),
    ("¿Cuántas personas vienen?", "Somos grupos pequeños, de hasta unas diez personas, para que el ritmo sea tranquilo y dé tiempo a ver las fotos de todos."),
    ("¿Es un grupo de fotografía? ¿Cómo me uno?", "Sí: Mirar Despacio es un grupo de fotografía callejera en Madrid abierto a cualquiera. Para unirte basta con apuntarte a una salida; si dejas tu teléfono te añado a la comunidad de WhatsApp, donde aviso de las próximas fechas y compartimos fotos. Y si quieres aprender algo concreto, están los <a href=\"/talleres/\">talleres de fotografía callejera</a>."),
]

EVENTO_JS = '''
  <script>
    // Datos estructurados del próximo evento, generados desde salidas-data.json
    fetch('/salidas-data.json').then(function (r) { return r.json(); }).then(function (d) {
      // Solo si hay fecha real y todavía no ha pasado
      var pendiente = function (v) { return !v || /^por (determinar|confirmar|anunciar)/i.test(String(v).trim()); };
      var s = (d.proximas || []).filter(function (x) {
        var oculta = x.publicaDesde && Date.now() < new Date(x.publicaDesde).getTime();
        return x.activa && x.fechaISO && !pendiente(x.fecha) && !oculta && new Date(x.fechaISO).getTime() > Date.now();
      })[0];
      if (!s) return;
      // Fin: fechaFinISO si existe; si no, 3 horas después del inicio, manteniendo la zona horaria (+02:00)
      function sumarHoras(iso, h) {
        var m = iso.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::\d{2})?(.*)$/);
        if (!m) return iso;
        var dt = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4] + h, +m[5]));
        var p = function (n) { return String(n).padStart(2, '0'); };
        return dt.getUTCFullYear() + '-' + p(dt.getUTCMonth() + 1) + '-' + p(dt.getUTCDate()) + 'T' + p(dt.getUTCHours()) + ':' + p(dt.getUTCMinutes()) + ':00' + (m[6] || '');
      }
      // Apertura de inscripciones: inscripcionDesdeISO si existe; si no, 30 días antes de la salida
      function restarDias(iso, n) {
        var m = iso.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::\d{2})?(.*)$/);
        if (!m) return iso;
        var dt = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3] - n, 0, 0));
        var p = function (k) { return String(k).padStart(2, '0'); };
        return dt.getUTCFullYear() + '-' + p(dt.getUTCMonth() + 1) + '-' + p(dt.getUTCDate()) + 'T00:00:00' + (m[6] || '');
      }
      var zona = s.zona || 'Madrid';
      var foto = (d.galeria && d.galeria[0] && d.galeria[0].src) || 'https://res.cloudinary.com/dybxateci/image/upload/v1785276700/logoMD_gizjap.png';
      var ev = {
        "@context": "https://schema.org", "@type": "Event",
        "name": "Salida fotográfica Mirar Despacio · " + zona,
        "startDate": s.fechaISO,
        "endDate": s.fechaFinISO || sumarHoras(s.fechaISO, 3),
        "eventStatus": "https://schema.org/EventScheduled",
        "eventAttendanceMode": "https://schema.org/OfflineEventAttendanceMode",
        "location": { "@type": "Place", "name": zona + ", Madrid",
          "address": { "@type": "PostalAddress", "addressLocality": "Madrid", "addressRegion": "Madrid", "addressCountry": "ES" } },
        "image": [foto.replace('/upload/', '/upload/f_auto,q_auto,w_1200/')],
        "description": "Salida de fotografía callejera en grupo por " + zona + ": paseo, tarjetas de misión y visionado de fotos. Contribución libre.",
        "offers": { "@type": "Offer", "price": "0", "priceCurrency": "EUR",
          "validFrom": s.inscripcionDesdeISO || restarDias(s.fechaISO, 30),
          "availability": "https://schema.org/InStock", "url": "https://mirardespacio.es/salidas/#apuntarse",
          "description": "Contribución libre al final de la salida" },
        "performer": { "@type": "Person", "name": "Otto Kols", "url": "https://ottokols.es/" },
        "organizer": { "@type": "Organization", "name": "Mirar Despacio", "url": "https://mirardespacio.es/" },
        "isAccessibleForFree": true, "url": "https://mirardespacio.es/salidas/"
      };
      var t = document.createElement('script');
      t.type = 'application/ld+json';
      t.textContent = JSON.stringify(ev);
      document.head.appendChild(t);
    }).catch(function () {});
  </script>'''
