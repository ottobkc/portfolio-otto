"""Genera los ajustes preestablecidos (.xmp) de las guías de edición de los manuales de talleres.

Uso:  python3 herramientas/ajustes-edicion.py
Escribe MirarDespacio/manuales/<taller>/ajustes/<archivo>.xmp

Sirven en Lightroom (ordenador y móvil, también el gratuito) y en Camera Raw.
A propósito NO tocan exposición ni balance de blancos: eso depende de cada foto.
El UUID sale del nombre del archivo, así que regenerarlos no crea duplicados en Lightroom.
"""
import os
import re
import uuid

RAIZ = os.path.join(os.path.dirname(__file__), '..', 'MirarDespacio', 'manuales')
GRUPO = 'Mirar Despacio'

# Valores comunes a todos: sin máscaras ni herramientas de pago de Lightroom móvil
BASE = {
    'Sharpness': 40, 'SharpenRadius': '+1.0', 'SharpenDetail': 25, 'SharpenEdgeMasking': 50,
    'LuminanceSmoothing': 0, 'ColorNoiseReduction': 25,
}

AJUSTES = {
    'nocturna': [
        # Uno por situación. Los de exposición sí tocan la exposición: para eso son.
        # Más vistoso que el de Mirar Despacio sin perder naturalidad: negros algo levantados (curva),
        # sombras verdiazuladas y luces cálidas, halo suave alrededor de las luces (claridad y neblina negativas) y grano.
        ('md-noche-de-pelicula', 'MD · Noche de película',
         'La noche de cine: el Automático ajusta la luz y encima sombras verdiazuladas, luces cálidas, un halo suave alrededor de las farolas y grano.',
         dict(AutoTone=True, Clarity2012=-8, Texture=5, Dehaze=-5,
              HueAdjustmentBlue=-15, SaturationAdjustmentBlue=10, SaturationAdjustmentAqua=10,
              SaturationAdjustmentGreen=-40, HueAdjustmentGreen=20, SaturationAdjustmentOrange=-5,
              LuminanceAdjustmentOrange=5, SaturationAdjustmentMagenta=5,
              ColorGradeShadowHue=195, ColorGradeShadowSat=18, ColorGradeHighlightHue=35, ColorGradeHighlightSat=18,
              ColorGradeBlending=60,
              LuminanceSmoothing=25, ColorNoiseReduction=30, SharpenEdgeMasking=60,
              GrainAmount=20, GrainSize=30, GrainFrequency=45, PostCropVignetteAmount=-12,
              _curva=[(0, 16), (64, 60), (128, 130), (192, 198), (255, 250)])),
        ('md-noche-oscura', 'MD · Noche oscura',
         'Para las que salieron oscuras: sube la exposición, abre sombras y limpia el ruido que aparece al aclarar.',
         # calibrado con lo que hace el Automático de Camera Raw en una foto de noche de Otto
         # (exp. +0,93, altas −78, sombras +64, negros −21, intensidad +15), algo más contenido y con el color de MD
         dict(Exposure2012=0.8, Contrast2012=8, Highlights2012=-65, Shadows2012=50, Whites2012=5, Blacks2012=-18,
              Vibrance=12, Saturation=-5, SaturationAdjustmentGreen=-25, SaturationAdjustmentYellow=-10,
              ColorGradeShadowHue=220, ColorGradeShadowSat=6, ColorGradeHighlightHue=40, ColorGradeHighlightSat=8,
              LuminanceSmoothing=35, ColorNoiseReduction=30, SharpenEdgeMasking=70)),
        # AutoTone: el Automático de Camera Raw calcula la luz de cada foto (exposición, contraste, altas, sombras,
        # blancos, negros, intensidad y saturación). Por eso este no lleva esos controles: solo el color de MD.
        ('md-noche-mirar-despacio', 'MD · Noche Mirar Despacio',
         'El de empezar: el Automático de Adobe ajusta la luz de cada foto y encima va la noche de Mirar Despacio, con algo de grano.',
         dict(AutoTone=True, Clarity2012=6, Texture=5,
              SaturationAdjustmentGreen=-30, HueAdjustmentGreen=15, SaturationAdjustmentYellow=-10,
              SaturationAdjustmentOrange=-5,
              ColorGradeShadowHue=220, ColorGradeShadowSat=8, ColorGradeHighlightHue=40, ColorGradeHighlightSat=10,
              LuminanceSmoothing=20, ColorNoiseReduction=30, SharpenEdgeMasking=60,
              GrainAmount=15, GrainSize=25, GrainFrequency=50, PostCropVignetteAmount=-8)),
        ('md-noche-quemada', 'MD · Luces quemadas',
         'Para las que salieron claras o con escaparates y farolas reventadas: baja la exposición y recupera las luces.',
         dict(Exposure2012=-0.5, Contrast2012=10, Highlights2012=-70, Shadows2012=10, Whites2012=-20, Blacks2012=-10,
              Vibrance=5, SaturationAdjustmentGreen=-25, LuminanceSmoothing=20, SharpenEdgeMasking=60)),
        ('md-noche-neones', 'MD · Neones',
         'Letreros y luces de color: las saturaciones bajo control, los verdes fuera y las sombras con un punto frío.',
         dict(Contrast2012=10, Highlights2012=-50, Shadows2012=15, Whites2012=-10, Blacks2012=-10, Dehaze=5,
              Vibrance=15, Saturation=-10,
              SaturationAdjustmentGreen=-40, SaturationAdjustmentMagenta=5, SaturationAdjustmentPurple=5,
              LuminanceAdjustmentBlue=-10, SaturationAdjustmentOrange=-10,
              ColorGradeShadowHue=200, ColorGradeShadowSat=10, ColorGradeHighlightHue=330, ColorGradeHighlightSat=5,
              DefringePurpleAmount=3, LuminanceSmoothing=25, SharpenEdgeMasking=60)),
        ('md-noche-calida', 'MD · Noche cálida',
         'Calles con farolas de sodio y bares: dorados que no chillan, sombras algo azules y verdes apagados.',
         dict(Contrast2012=5, Highlights2012=-35, Shadows2012=20, Whites2012=10, Blacks2012=-8,
              Vibrance=10, Saturation=-5,
              SaturationAdjustmentOrange=-10, SaturationAdjustmentYellow=-15, SaturationAdjustmentGreen=-30, HueAdjustmentGreen=15,
              ColorGradeShadowHue=220, ColorGradeShadowSat=8, ColorGradeHighlightHue=40, ColorGradeHighlightSat=12,
              LuminanceSmoothing=25, SharpenEdgeMasking=60, PostCropVignetteAmount=-5)),
        ('md-noche-bn', 'MD · Noche en blanco y negro',
         'Contraste y grano sin miedo. Para cuando el color de las luces se pelea y la foto va de formas.',
         dict(ConvertToGrayscale=True, Contrast2012=20, Highlights2012=-35, Shadows2012=10, Whites2012=15,
              Blacks2012=-15, Clarity2012=10, LuminanceSmoothing=10,
              GrainAmount=30, GrainSize=30, GrainFrequency=50, PostCropVignetteAmount=-10)),
    ],
    'atardecer': [
        ('md-atardecer-mirar-despacio', 'MD · Atardecer Mirar Despacio',
         'El de empezar: el Automático ajusta la luz de cada foto y encima va la tarde de Mirar Despacio: luces doradas, sombras frías y un poco de grano.',
         dict(AutoTone=True, Clarity2012=5, Texture=5, Dehaze=-3,
              SaturationAdjustmentOrange=-10, SaturationAdjustmentRed=-5, LuminanceAdjustmentOrange=5,
              ColorGradeHighlightHue=40, ColorGradeHighlightSat=14, ColorGradeShadowHue=215, ColorGradeShadowSat=6,
              GrainAmount=10, GrainSize=25, GrainFrequency=50, PostCropVignetteAmount=-8)),
        ('md-atardecer-de-pelicula', 'MD · Atardecer de película',
         'La tarde de cine: el Automático ajusta la luz y encima luces doradas, sombras verdiazuladas, un halo suave y grano.',
         dict(AutoTone=True, Clarity2012=-6, Texture=5, Dehaze=-6,
              HueAdjustmentBlue=-10, SaturationAdjustmentGreen=-20, HueAdjustmentGreen=15,
              SaturationAdjustmentOrange=-5, LuminanceAdjustmentOrange=5,
              ColorGradeShadowHue=200, ColorGradeShadowSat=14, ColorGradeHighlightHue=40, ColorGradeHighlightSat=20,
              ColorGradeBlending=60,
              GrainAmount=15, GrainSize=30, GrainFrequency=45, PostCropVignetteAmount=-10,
              _curva=[(0, 14), (64, 60), (128, 130), (192, 198), (255, 250)])),
        ('md-hora-dorada', 'MD · Hora dorada',
         'Luz cálida sin pasarse: cielo recuperado, sombras abiertas y pieles que no parecen naranjas.',
         dict(Contrast2012=10, Highlights2012=-50, Shadows2012=15, Blacks2012=-10, Texture=5,
              Vibrance=10, Saturation=-5,
              SaturationAdjustmentOrange=-10, SaturationAdjustmentRed=-10, LuminanceAdjustmentOrange=5,
              ColorGradeHighlightHue=40, ColorGradeHighlightSat=14, ColorGradeShadowHue=215, ColorGradeShadowSat=6)),
        ('md-contraluz-silueta', 'MD · Contraluz y silueta',
         'Negros limpios y cielo con color. Para siluetas y figuras recortadas contra el sol.',
         dict(Contrast2012=20, Highlights2012=-70, Shadows2012=-10, Whites2012=10, Blacks2012=-35,
              Clarity2012=10, Dehaze=5, Vibrance=10, Saturation=-5,
              ColorGradeHighlightHue=35, ColorGradeHighlightSat=12, PostCropVignetteAmount=-10)),
        ('md-hora-azul', 'MD · Hora azul',
         'El cielo azul con las primeras luces encendidas: azules profundos y farolas cálidas sin chillar.',
         dict(Contrast2012=10, Highlights2012=-40, Shadows2012=10, Blacks2012=-15, Vibrance=10, Saturation=-5,
              SaturationAdjustmentBlue=10, LuminanceAdjustmentBlue=-10, SaturationAdjustmentOrange=-15,
              SaturationAdjustmentGreen=-30,
              ColorGradeShadowHue=220, ColorGradeShadowSat=12, ColorGradeHighlightHue=45, ColorGradeHighlightSat=8,
              LuminanceSmoothing=15)),
    ],
    'composicion': [
        ('md-composicion-mirar-despacio', 'MD · Composición Mirar Despacio',
         'El de empezar: el Automático ajusta la luz y encima colores calmados, líneas marcadas y bordes algo más oscuros.',
         dict(AutoTone=True, Clarity2012=10, Texture=5,
              SaturationAdjustmentRed=-10, SaturationAdjustmentYellow=-10, SaturationAdjustmentGreen=-15,
              SaturationAdjustmentBlue=-5,
              GrainAmount=10, GrainSize=25, GrainFrequency=50, PostCropVignetteAmount=-12)),
        ('md-composicion-de-pelicula', 'MD · Composición de película',
         'El Automático ajusta la luz y encima un aire de fotograma: negros algo lavados, sombras frías, luces cálidas y grano, sin perder las líneas.',
         dict(AutoTone=True, Clarity2012=4, Texture=5, Dehaze=-3,
              SaturationAdjustmentRed=-10, SaturationAdjustmentYellow=-10, SaturationAdjustmentGreen=-25, HueAdjustmentBlue=-10,
              ColorGradeShadowHue=200, ColorGradeShadowSat=12, ColorGradeHighlightHue=38, ColorGradeHighlightSat=12,
              ColorGradeBlending=60,
              GrainAmount=15, GrainSize=30, GrainFrequency=45, PostCropVignetteAmount=-12,
              _curva=[(0, 12), (64, 61), (128, 130), (192, 197), (255, 250)])),
        ('md-composicion-neutra', 'MD · Composición neutra',
         'Un punto de partida limpio: un poco de contraste, colores calmados y bordes algo más oscuros para que la mirada vaya al centro.',
         dict(Contrast2012=10, Highlights2012=-30, Shadows2012=5, Blacks2012=-10, Clarity2012=5, Texture=5,
              Vibrance=5, Saturation=-10, PostCropVignetteAmount=-12)),
        ('md-forma-bn', 'MD · Forma en blanco y negro',
         'Quita el color para ver solo líneas, capas y luces. Úsalo también para comprobar si la composición se sostiene.',
         dict(ConvertToGrayscale=True, Contrast2012=20, Highlights2012=-30, Shadows2012=-10, Whites2012=10,
              Blacks2012=-20, Clarity2012=12, PostCropVignetteAmount=-12)),
    ],
    'iniciacion': [
        ('md-calle-mirar-despacio', 'MD · Calle Mirar Despacio',
         'El de empezar: el Automático ajusta la luz de cada foto y encima un poco de nitidez, color natural y algo de grano.',
         dict(AutoTone=True, Clarity2012=6, Texture=5, SaturationAdjustmentGreen=-10,
              GrainAmount=8, GrainSize=25, GrainFrequency=50, PostCropVignetteAmount=-5)),
        ('md-calle-de-pelicula', 'MD · Calle de película',
         'El Automático ajusta la luz y encima un aire de cine: negros algo lavados, sombras frías, luces cálidas, un halo suave y grano.',
         dict(AutoTone=True, Clarity2012=-4, Texture=5, Dehaze=-3,
              SaturationAdjustmentGreen=-20, HueAdjustmentBlue=-10,
              ColorGradeShadowHue=200, ColorGradeShadowSat=12, ColorGradeHighlightHue=38, ColorGradeHighlightSat=12,
              ColorGradeBlending=60,
              GrainAmount=15, GrainSize=30, GrainFrequency=45, PostCropVignetteAmount=-8,
              _curva=[(0, 12), (64, 61), (128, 130), (192, 197), (255, 250)])),
        ('md-punto-de-partida', 'MD · Punto de partida',
         'Lo justo para que una foto sin editar gane: algo de contraste, cielo recuperado y color natural.',
         dict(Contrast2012=10, Highlights2012=-35, Shadows2012=15, Whites2012=5, Blacks2012=-10,
              Clarity2012=5, Vibrance=10)),
        ('md-bn-suave', 'MD · Blanco y negro suave',
         'Un blanco y negro con grises, sin dramatismo. Bueno para retratos y escenas tranquilas.',
         dict(ConvertToGrayscale=True, Contrast2012=10, Highlights2012=-30, Shadows2012=10, Whites2012=5,
              Blacks2012=-15, Clarity2012=5, GrainAmount=10, GrainSize=25, GrainFrequency=50)),
    ],
}


# Los deslizadores que van de -100 a +100 se escriben con signo, como los guarda Adobe; el resto, sin él
CON_SIGNO = ('2012', 'Adjustment', 'Vibrance', 'Saturation', 'Texture', 'Dehaze', 'PostCropVignetteAmount',
             'PostCropVignetteRoundness', 'PostCropVignetteHighlightContrast', 'SharpenRadius')


def valor(k, v):
    if isinstance(v, bool):
        return 'True' if v else 'False'
    if isinstance(v, float):
        return '%+.2f' % v if v else '0.00'
    if isinstance(v, int) and v > 0 and not k.startswith('SplitToning') and any(c in k for c in CON_SIGNO):
        return '+%d' % v
    return str(v)


PLANTILLA = os.path.join(os.path.dirname(__file__), 'plantilla-camera-raw.xmp')
# Atributos que vienen de la plantilla (preset exportado por el Camera Raw de Otto, versión 19.0.1)
# y que no copiamos: los de cada foto (balance, exposición) y los de identificación del preset.
FUERA = {'UUID', 'WhiteBalance', 'Exposure2012', 'HasSettings'}


def plantilla():
    txt = open(PLANTILLA, encoding='utf-8').read()
    cab = txt[txt.index('crs:PresetType'):txt.index('crs:HasSettings')]
    pares = re.findall(r'crs:(\w+)="([^"]*)"', cab)
    cola = txt[txt.index('<crs:ToneCurvePV2012>'):txt.index('<crs:Look>')]
    return [(k, v) for k, v in pares if k not in FUERA], cola


def seq_curva(curva):
    if not curva:
        return ''
    li = ''.join('     <rdf:li>%d, %d</rdf:li>\n' % p for p in curva)
    return '   <crs:ToneCurvePV2012>\n    <rdf:Seq>\n%s    </rdf:Seq>\n   </crs:ToneCurvePV2012>\n' % li


def xmp(nombre, desc, ajustes, archivo):
    pares, cola = plantilla()
    s = dict(BASE)
    s.update(ajustes)
    curva = s.pop('_curva', None)  # curva de tonos: lista de puntos (entrada, salida) de 0 a 255
    if curva:
        s['ToneCurveName2012'] = 'Custom'
    if 'PostCropVignetteAmount' in s and s['PostCropVignetteAmount']:
        s.update(PostCropVignetteStyle=1, PostCropVignetteMidpoint=50, PostCropVignetteFeather=50,
                 PostCropVignetteRoundness=0, PostCropVignetteHighlightContrast=0)
    if 'ColorGradeShadowHue' in s or 'ColorGradeHighlightHue' in s:
        s.setdefault('ColorGradeShadowHue', 0); s.setdefault('ColorGradeShadowSat', 0)
        s.setdefault('ColorGradeHighlightHue', 0); s.setdefault('ColorGradeHighlightSat', 0)
        # los mismos valores en el «virado parcial» antiguo, como hace Camera Raw
        s.update(SplitToningShadowHue=s['ColorGradeShadowHue'], SplitToningShadowSaturation=s['ColorGradeShadowSat'],
                 SplitToningHighlightHue=s['ColorGradeHighlightHue'], SplitToningHighlightSaturation=s['ColorGradeHighlightSat'])
    uid = uuid.uuid5(uuid.NAMESPACE_URL, 'https://mirardespacio.es/ajustes/' + archivo).hex.upper()
    lineas, vistos = [], set()
    # De la plantilla solo la cabecera (hasta ProcessVersion): si el preset llevara todos los deslizadores,
    # pondría a cero lo que la persona ya hubiera tocado (sombras, curvas, color…) y la foto cambiaría de más.
    corte = [k for k, _ in pares].index('ProcessVersion') + 1
    for k, v in pares[:corte]:
        if k == 'Cluster':
            lineas.append(('Cluster', '')); lineas.append(('UUID', uid)); vistos.add('UUID'); continue
        lineas.append((k, valor(k, s[k]) if k in s else v)); vistos.add(k)
    for k, v in s.items():
        if k not in vistos:
            lineas.append((k, valor(k, v)))
    attrs = ''.join('\n   crs:%s="%s"' % kv for kv in lineas)

    def alt(etiqueta, texto):
        li = '<rdf:li xml:lang="x-default">%s</rdf:li>' % texto if texto else '<rdf:li xml:lang="x-default"/>'
        return '   <crs:%s>\n    <rdf:Alt>\n     %s\n    </rdf:Alt>\n   </crs:%s>\n' % (etiqueta, li, etiqueta)

    return ('<x:xmpmeta xmlns:x="adobe:ns:meta/" x:xmptk="Adobe XMP Core 7.0-c000 1.000000, 0000/00/00-00:00:00        ">\n'
            ' <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">\n'
            '  <rdf:Description rdf:about=""\n'
            '    xmlns:crs="http://ns.adobe.com/camera-raw-settings/1.0/"%s\n'
            '   crs:HasSettings="True">\n'
            '%s%s%s%s%s%s'
            '  </rdf:Description>\n'
            ' </rdf:RDF>\n'
            '</x:xmpmeta>\n') % (attrs, alt('Name', nombre), alt('ShortName', ''), alt('SortName', ''),
                                 alt('Group', GRUPO), alt('Description', desc), seq_curva(curva))


if __name__ == '__main__':
    for taller, lista in AJUSTES.items():
        carpeta = os.path.join(RAIZ, taller, 'ajustes')
        os.makedirs(carpeta, exist_ok=True)
        for archivo, nombre, desc, ajustes in lista:
            ruta = os.path.join(carpeta, archivo + '.xmp')
            with open(ruta, 'w', encoding='utf-8') as f:
                f.write(xmp(nombre, desc, ajustes, archivo))
            print(ruta)
