"""Genera los ajustes preestablecidos (.xmp) de las guías de edición de los manuales de talleres.

Uso:  python3 herramientas/ajustes-edicion.py
Escribe MirarDespacio/manuales/<taller>/ajustes/<archivo>.xmp

Sirven en Lightroom (ordenador y móvil, también el gratuito) y en Camera Raw.
A propósito NO tocan exposición ni balance de blancos: eso depende de cada foto.
El UUID sale del nombre del archivo, así que regenerarlos no crea duplicados en Lightroom.
"""
import os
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
        ('md-noche-calida', 'MD · Noche cálida',
         'La noche como la recuerdas: farolas doradas, sombras profundas y verdes de fluorescente apagados.',
         dict(Contrast2012=10, Highlights2012=-60, Shadows2012=10, Whites2012=5, Blacks2012=-20,
              Clarity2012=5, Vibrance=10, Saturation=-5,
              SaturationAdjustmentOrange=-10, SaturationAdjustmentGreen=-30, HueAdjustmentGreen=15,
              ColorGradeShadowHue=220, ColorGradeShadowSat=6, ColorGradeHighlightHue=40, ColorGradeHighlightSat=12,
              LuminanceSmoothing=25, SharpenEdgeMasking=60, PostCropVignetteAmount=-10)),
        ('md-noche-limpia', 'MD · Noche limpia',
         'Más urbana y fría: menos naranja de sodio, sombras azuladas y luces blancas.',
         dict(Contrast2012=12, Highlights2012=-60, Shadows2012=5, Whites2012=5, Blacks2012=-25,
              Clarity2012=5, Vibrance=5, Saturation=-10,
              SaturationAdjustmentOrange=-25, LuminanceAdjustmentOrange=5, SaturationAdjustmentYellow=-15,
              SaturationAdjustmentGreen=-40, SaturationAdjustmentBlue=10, LuminanceAdjustmentBlue=-10,
              ColorGradeShadowHue=215, ColorGradeShadowSat=14, ColorGradeHighlightHue=45, ColorGradeHighlightSat=5,
              LuminanceSmoothing=25, SharpenEdgeMasking=60, PostCropVignetteAmount=-10)),
        ('md-noche-bn', 'MD · Noche en blanco y negro',
         'Contraste y grano sin miedo. Para cuando el color de las luces se pelea y la foto va de formas.',
         dict(ConvertToGrayscale=True, Contrast2012=25, Highlights2012=-50, Shadows2012=-5, Whites2012=15,
              Blacks2012=-30, Clarity2012=10, LuminanceSmoothing=10,
              GrainAmount=30, GrainSize=30, GrainFrequency=50, PostCropVignetteAmount=-15)),
    ],
    'atardecer': [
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
    if isinstance(v, int) and v > 0 and any(c in k for c in CON_SIGNO):
        return '+%d' % v
    return str(v)


def xmp(nombre, desc, ajustes, archivo):
    s = dict(BASE)
    s.update(ajustes)
    if 'PostCropVignetteAmount' in s:
        s.update(PostCropVignetteStyle=1, PostCropVignetteMidpoint=50, PostCropVignetteFeather=50,
                 PostCropVignetteRoundness=0, PostCropVignetteHighlightContrast=0)
    if 'ColorGradeShadowHue' in s or 'ColorGradeHighlightHue' in s:
        s.setdefault('ColorGradeBlending', 50)
        s.setdefault('ColorGradeMidtoneHue', 0)
        s.setdefault('ColorGradeMidtoneSat', 0)
    attrs = ''.join('\n   crs:%s="%s"' % (k, valor(k, v)) for k, v in s.items())
    uid = uuid.uuid5(uuid.NAMESPACE_URL, 'https://mirardespacio.es/ajustes/' + archivo).hex.upper()

    def alt(etiqueta, texto):
        return ('   <crs:%s>\n    <rdf:Alt>\n     <rdf:li xml:lang="x-default">%s</rdf:li>\n    </rdf:Alt>\n   </crs:%s>\n'
                % (etiqueta, texto, etiqueta))

    return ('<x:xmpmeta xmlns:x="adobe:ns:meta/" x:xmptk="Adobe XMP Core 7.0-c000 1.000000, 0000/00/00-00:00:00        ">\n'
            ' <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">\n'
            '  <rdf:Description rdf:about=""\n'
            '    xmlns:crs="http://ns.adobe.com/camera-raw-settings/1.0/"\n'
            '   crs:PresetType="Normal"\n'
            '   crs:Cluster=""\n'
            '   crs:UUID="%s"\n'
            '   crs:SupportsAmount="True"\n'
            '   crs:SupportsAmount2="True"\n'
            '   crs:SupportsColor="True"\n'
            '   crs:SupportsMonochrome="True"\n'
            '   crs:SupportsHighDynamicRange="True"\n'
            '   crs:SupportsNormalDynamicRange="True"\n'
            '   crs:SupportsSceneReferred="True"\n'
            '   crs:SupportsOutputReferred="True"\n'
            '   crs:RequiresRGBTables="False"\n'
            '   crs:ShowInPresets="True"\n'
            '   crs:ShowInQuickActions="False"\n'
            '   crs:CameraModelRestriction=""\n'
            '   crs:Copyright="Mirar Despacio · Otto Kols"\n'
            '   crs:ContactInfo="mirardespacio.es"\n'
            '   crs:Version="18.1"\n'
            '   crs:CompatibleVersion="285212672"\n'
            '   crs:ProcessVersion="15.4"%s\n'
            '   crs:HasSettings="True">\n'
            '%s%s%s%s'
            '  </rdf:Description>\n'
            ' </rdf:RDF>\n'
            '</x:xmpmeta>\n') % (uid, attrs,
                                 alt('Name', nombre), alt('ShortName', ''), alt('SortName', ''),
                                 alt('Group', GRUPO) + alt('Description', desc))


if __name__ == '__main__':
    for taller, lista in AJUSTES.items():
        carpeta = os.path.join(RAIZ, taller, 'ajustes')
        os.makedirs(carpeta, exist_ok=True)
        for archivo, nombre, desc, ajustes in lista:
            ruta = os.path.join(carpeta, archivo + '.xmp')
            with open(ruta, 'w', encoding='utf-8') as f:
                f.write(xmp(nombre, desc, ajustes, archivo))
            print(ruta)
