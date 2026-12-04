"""Piezas propias del foso de ceniza (G20), de los pueblos (G23) y de los caminos (G26), con las texturas de Luthadel
(make_luthadel_kit.py): madera, hierro, lona y ceniza. Reemplazan a las de Quaternius en ash_pit.gd y south_village.gd.

Uso (desde la carpeta del proyecto, con las texturas ya generadas en assets/luthadel/tex):
  blender -b --factory-startup -P tools/blender/make_luthadel_props.py -- assets/luthadel [carpeta para las fotos]

Deja assets/luthadel/campo/*.gltf (1 unidad = 1 m, apoyadas en z = 0, el frente hacia -Y de Blender = +Z del juego).
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import make_luthadel_kit as kit  # noqa: E402
from make_luthadel_kit import Piece  # noqa: E402

R = random.Random(20)


def _ladder(p, x, y, z0, z1, w=0.5):
    for s in (-1, 1):
        p.box((0.07, 0.07, z1 - z0), (x + s * w / 2.0, y, (z0 + z1) / 2.0), "madera")
    k = 0
    z = z0 + 0.3
    while z < z1 - 0.1:
        p.box((w, 0.05, 0.05), (x, y, z), "madera_clara", rx=0.02 * (k % 3))
        z += 0.32
        k += 1


# ---------------------------------------------------------------- Foso (G20)

def andamio():
    """Andamio de troncos atados para las paredes del foso: dos pisos de tablones, crucetas y una escalera."""
    p = Piece("Andamio")
    w, d, h = 3.2, 1.6, 6.0
    for sx in (-1, 1):
        for sy in (-1, 1):
            p.cyl(0.08, 0.07, h, (sx * w / 2.0, sy * d / 2.0, 0), "madera", segs=6, rz=R.random())
    for z in (2.9, 5.8):
        for k in range(5):
            p.box((w + 0.4, 0.3, 0.06), (0, -d / 2.0 + 0.2 + k * 0.32, z), "madera_clara", rz=R.uniform(-0.03, 0.03))
        for sy in (-1, 1):
            p.box((w + 0.2, 0.07, 0.07), (0, sy * d / 2.0, z - 0.06), "madera")
    for sy in (-1, 1):  # crucetas
        for z0, s in ((0.2, 1), (3.0, -1)):
            p.box((0.06, 0.06, 3.7), (0, sy * d / 2.0, z0 + 1.35), "madera", ry=s * 0.86)
    for z in (1.0, 3.9):  # ataduras
        for sx in (-1, 1):
            p.cyl(0.11, 0.11, 0.12, (sx * w / 2.0, -d / 2.0, z), "cuerda", segs=6)
    _ladder(p, w / 2.0 + 0.4, -0.2, 0.0, 6.1)
    p.box((0.6, 0.45, 0.4), (-0.8, 0.1, 3.15), "lona_gris", rz=0.4)  # una bolsa de ceniza arriba
    return p.finish()


def grua():
    """Grúa de foso: mástil con tornapuntas, pluma, polea, soga y el balde colgando; cabrestante abajo."""
    p = Piece("Grua")
    p.box((2.0, 2.0, 0.3), (0, 0, 0.15), "madera")
    p.cyl(0.18, 0.15, 6.5, (0, 0, 0.3), "madera", segs=8)
    for a in range(4):
        ang = a * math.pi / 2.0
        p.box((0.1, 0.1, 2.6), (math.cos(ang) * 0.7, math.sin(ang) * 0.7, 1.4), "madera",
              rx=-math.sin(ang) * 0.5, ry=math.cos(ang) * 0.5)
    p.box((0.2, 5.4, 0.22), (0, -2.2, 6.4), "madera", rx=-0.12)  # la pluma, hacia el frente (el foso)
    p.box((0.08, 3.0, 0.08), (0, -1.0, 5.4), "cuerda", rx=0.7)  # el tensor
    p.cyl(0.22, 0.22, 0.14, (0, -4.7, 6.75), "hierro", segs=8, axis="x")  # la polea
    p.box((0.04, 0.04, 3.6), (0, -4.7, 4.9), "cuerda")
    p.cyl(0.34, 0.28, 0.5, (0, -4.7, 2.6), "madera_clara", segs=8)  # el balde
    p.cyl(0.36, 0.36, 0.05, (0, -4.7, 2.8), "hierro", segs=8)
    p.box((0.02, 0.6, 0.02), (0, -4.7, 3.2), "hierro")
    p.cyl(0.3, 0.3, 1.0, (0, 0.9, 0.85), "madera_clara", segs=8, axis="x")  # cabrestante
    for sx in (-1, 1):
        p.box((0.12, 0.3, 0.9), (sx * 0.6, 0.9, 0.75), "madera")
        p.box((0.06, 0.06, 0.7), (sx * 0.72, 0.9, 1.2), "madera", rx=0.6)
    return p.finish()


def carretilla():
    """Carretilla de ceniza: cajón de tablas con una rueda adelante, dos varas y la ceniza encima."""
    p = Piece("Carretilla")
    p.box((0.75, 1.0, 0.08), (0, 0, 0.55), "madera_clara", rx=0.08)
    for sx in (-1, 1):
        p.box((0.06, 1.0, 0.35), (sx * 0.4, 0, 0.72), "madera", rx=0.08)
        p.box((0.06, 1.8, 0.06), (sx * 0.28, 0.35, 0.5), "madera", rx=0.12)  # varas
        p.box((0.06, 0.06, 0.5), (sx * 0.3, 0.5, 0.25), "madera")  # patas
    p.box((0.75, 0.06, 0.35), (0, -0.5, 0.75), "madera", rx=0.08)
    p.cyl(0.26, 0.26, 0.08, (0, -0.75, 0.28), "madera", segs=10, axis="x")
    p.cyl(0.07, 0.07, 0.12, (0, -0.75, 0.28), "hierro", segs=6, axis="x")
    p.cyl(0.34, 0.05, 0.28, (0, 0.0, 0.78), "ceniza", segs=7)
    return p.finish()


def jaula_presos():
    """Jaula de presos: piso de tablas, barrotes de hierro, techo de tablones y la puerta con cadena."""
    p = Piece("JaulaPresos")
    w, d, h = 3.0, 2.4, 2.3
    p.box((w + 0.3, d + 0.3, 0.25), (0, 0, 0.12), "madera")
    p.box((w + 0.4, d + 0.4, 0.12), (0, 0, h + 0.3), "madera")
    for sx in (-1, 1):
        for sy in (-1, 1):
            p.box((0.16, 0.16, h + 0.2), (sx * w / 2.0, sy * d / 2.0, h / 2.0 + 0.2), "madera")
    n = 8
    for k in range(n):
        x = -w / 2.0 + w * (k + 0.5) / n
        for sy in (-1, 1):
            if not (sy < 0 and 2 <= k <= 4):  # la puerta va aparte
                p.box((0.04, 0.04, h), (x, sy * d / 2.0, h / 2.0 + 0.25), "hierro")
    for k in range(6):
        y = -d / 2.0 + d * (k + 0.5) / 6
        for sx in (-1, 1):
            p.box((0.04, 0.04, h), (sx * w / 2.0, y, h / 2.0 + 0.25), "hierro")
    for k in range(3):  # la puerta, entornada
        p.box((0.04, 0.04, h - 0.1), (-0.3 + k * 0.38, -d / 2.0 - 0.12 - k * 0.1, h / 2.0 + 0.25), "hierro")
    for z in (0.5, h - 0.1):
        p.box((w, 0.05, 0.05), (0, d / 2.0, z), "hierro")
    p.box((0.5, 0.4, 0.12), (0.6, 0.4, 0.31), "lona_gris", rz=0.5)  # un trapo en el piso
    return p.finish()


def grilletes():
    """Poste de los grilletes: tronco clavado con argolla, cadenas que caen al piso y dos grilletes abiertos."""
    p = Piece("Grilletes")
    p.cyl(0.16, 0.14, 2.2, (0, 0, 0), "madera", segs=7)
    p.box((0.8, 0.14, 0.14), (0, 0, 1.9), "madera")
    for sx in (-1, 1):
        p.cyl(0.09, 0.09, 0.03, (sx * 0.32, -0.08, 1.88), "hierro", segs=8, axis="y")
        for k in range(7):  # eslabones bajando y después por el piso
            t = k / 6.0
            z = max(1.8 - t * 2.0, 0.04)
            y = -0.1 - max(0.0, t - 0.8) * 2.5
            p.box((0.05, 0.09, 0.13), (sx * (0.32 + t * 0.15), y, z), "hierro", rx=0.8 * (k % 2))
        p.cyl(0.11, 0.11, 0.05, (sx * 0.5, -0.45, 0.04), "hierro", segs=8)
    return p.finish()


def torre_capataz():
    """Torre del capataz: cuatro patas de tronco, plataforma con baranda, techo a dos aguas y escalera."""
    p = Piece("TorreCapataz")
    h = 6.5
    for sx in (-1, 1):
        for sy in (-1, 1):
            p.cyl(0.13, 0.11, h + 2.2, (sx * 1.2, sy * 1.2, 0), "madera", segs=6, rz=R.random())
    p.box((3.0, 3.0, 0.15), (0, 0, h), "madera_clara")
    for sy in (-1, 1):
        p.box((2.6, 0.08, 0.08), (0, sy * 1.2, h + 1.0), "madera")
        p.box((0.08, 2.6, 0.08), (sy * 1.2, 0, h + 1.0), "madera")
        for z0, s in ((0.4, 1), (3.4, -1)):
            p.box((0.07, 0.07, 3.6), (0, sy * 1.2, z0 + 1.5), "madera", ry=s * 0.65)
    p.box((2.6, 0.06, 0.8), (0, 1.2, h + 0.5), "madera")  # pared del fondo, baja
    p.gable(2.8, 2.8, 1.0, (0, 0, h + 2.2), "madera_clara", over=0.3)
    p.box((0.2, 0.2, 0.3), (0.9, 0.9, h + 0.25), "luz")  # el farol
    _ladder(p, 0.0, -1.55, 0.0, h + 0.1, w=0.55)
    return p.finish()


def empalizada():
    """Tramo de empalizada de troncos (4 m), con punta, desparejos y dos travesaños atrás."""
    p = Piece("Empalizada")
    n = 13
    for k in range(n):
        x = -2.0 + 4.0 * (k + 0.5) / n
        h = R.uniform(2.4, 3.1)
        r = R.uniform(0.13, 0.16)
        p.cyl(r, r, h, (x, R.uniform(-0.04, 0.04), 0), "madera", segs=6, rz=R.random())
        p.cyl(r, 0.02, 0.35, (x, 0, h), "madera", segs=6)
    for z in (0.8, 2.0):
        p.box((4.0, 0.1, 0.14), (0, 0.2, z), "madera_clara")
    return p.finish()


def montana_ceniza():
    """Montaña de ceniza (unos 9 m de ancho y 4 de alto): conos ladeados de ceniza con alguna piedra asomando."""
    p = Piece("MontanaCeniza")
    p.cyl(4.6, 1.2, 2.6, (0, 0, 0), "ceniza", segs=11, rz=R.random())  # la base, ancha y baja
    for k in range(7):  # lomos encimados y corridos: que no se lea como un cono
        a = k * 2.3
        d = R.uniform(1.0, 2.6)
        r = R.uniform(1.4, 2.6)
        p.cyl(r, r * R.uniform(0.15, 0.4), R.uniform(1.6, 3.6), (math.cos(a) * d, math.sin(a) * d, R.uniform(0.6, 1.6)), "ceniza", segs=8, rz=R.random())
    for k in range(4):
        a = R.uniform(0, math.tau)
        p.box((0.7, 0.5, 0.45), (math.cos(a) * 3.0, math.sin(a) * 3.0, 0.7), "piedra_oscura", rz=a, rx=0.4)
    return p.finish()


# ---------------------------------------------------------------- Pueblos (G23)

def cultivo_ceniza():
    """Parcela de cultivo de ceniza (8 x 6 m): surcos de tierra gris con matas pardas y ralas."""
    p = Piece("CultivoCeniza")
    rows = 7
    for k in range(rows):
        y = -3.0 + 6.0 * (k + 0.5) / rows
        p.box((8.0, 0.45, 0.22), (0, y, 0.1), "ceniza", rz=R.uniform(-0.01, 0.01))
        for i in range(9):
            if R.random() < 0.75:
                x = -3.7 + i * 0.92 + R.uniform(-0.15, 0.15)
                h = R.uniform(0.3, 0.6)
                p.cyl(0.14, 0.02, h, (x, y, 0.2), "madera_clara" if R.random() < 0.6 else "cuerda", segs=5, rz=R.random())
    return p.finish()


def espantapajaros():
    """Espantapájaros: palo y travesaño, camisa de arpillera, sombrero de ala ancha y una bolsa por cabeza."""
    p = Piece("Espantapajaros")
    p.cyl(0.05, 0.05, 2.3, (0, 0, 0), "madera", segs=6)
    p.box((1.6, 0.06, 0.06), (0, 0, 1.75), "madera", ry=0.06)
    p.box((0.55, 0.3, 0.75), (0, 0, 1.45), "lona_gris", rz=0.1)
    for sx in (-1, 1):
        p.box((0.55, 0.22, 0.18), (sx * 0.5, 0, 1.72), "lona_gris", ry=sx * 0.15)
        p.box((0.06, 0.04, 0.25), (sx * 0.78, 0, 1.58), "cuerda")  # paja que cuelga
    p.cyl(0.18, 0.15, 0.32, (0, 0, 1.95), "papel", segs=7)  # la cabeza
    p.cyl(0.36, 0.36, 0.03, (0, 0, 2.25), "madera_clara", segs=10)
    p.cyl(0.15, 0.12, 0.18, (0, 0, 2.27), "madera_clara", segs=8)
    return p.finish()


def secadero():
    """Secadero: dos caballetes con varas, manojos colgando y una lona tendida."""
    p = Piece("Secadero")
    for sx in (-1, 1):
        for sy in (-1, 1):
            p.box((0.07, 0.07, 2.1), (sx * 1.6, sy * 0.35, 0.95), "madera", rx=-sy * 0.3)
    for z in (1.6, 1.15):
        p.box((3.6, 0.06, 0.06), (0, 0, z), "madera")
    for k in range(9):
        x = -1.4 + k * 0.35
        p.cyl(0.1, 0.05, 0.5, (x, 0, 1.08 - (k % 2) * 0.45), "madera_clara" if k % 3 else "cuerda", segs=5)
    p.box((1.2, 0.03, 0.8), (0.9, 0.05, 1.2), "lona_gris", rx=0.05)
    return p.finish()


def bebedero():
    """Bebedero: artesa de tablas sobre dos caballetes, con agua turbia y un balde al lado."""
    p = Piece("Bebedero")
    p.box((2.4, 0.6, 0.08), (0, 0, 0.45), "madera")
    for sy in (-1, 1):
        p.box((2.4, 0.06, 0.32), (0, sy * 0.3, 0.6), "madera_clara", rx=sy * 0.2)
    for sx in (-1, 1):
        p.box((0.06, 0.66, 0.35), (sx * 1.2, 0, 0.6), "madera")
        for sy in (-1, 1):
            p.box((0.07, 0.07, 0.5), (sx * 0.95, sy * 0.25, 0.22), "madera", rx=sy * 0.25)
    p.box((2.3, 0.5, 0.04), (0, 0, 0.66), "agua")
    p.cyl(0.18, 0.15, 0.35, (1.6, 0.3, 0), "madera_clara", segs=8)
    return p.finish()


# ---------------------------------------------------------------- Caminos (G26)

def _wheel(p, x, y, r, m="madera"):
    p.cyl(r, r, 0.1, (x, y, r), m, segs=12, axis="x")
    p.cyl(r * 0.22, r * 0.22, 0.18, (x, y, r), "hierro", segs=6, axis="x")
    p.cyl(r + 0.02, r + 0.02, 0.06, (x + (0.03 if x > 0 else -0.03), y, r), "hierro", segs=12, axis="x")


def carreta_carga():
    """Carreta de carga de cuatro ruedas, con arcos y lona gris; las varas adelante (el caballo va en -Y)."""
    p = Piece("CarretaCarga")
    p.box((1.8, 3.8, 0.14), (0, 0, 1.05), "madera_clara")
    for sx in (-1, 1):
        p.box((0.08, 3.8, 0.55), (sx * 0.9, 0, 1.38), "madera")
        for y in (-1.25, 1.25):
            _wheel(p, sx * 1.02, y, 0.62 if y < 0 else 0.72)
        p.box((0.08, 2.4, 0.08), (sx * 0.45, -3.0, 0.9), "madera", rx=0.06)  # varas
    for y in (-1.7, 1.9):
        p.box((1.8, 0.08, 0.55), (0, y, 1.38), "madera")
    for k in range(4):  # los arcos y la lona
        y = -1.5 + k * 1.0
        p.box((1.9, 0.06, 0.06), (0, y, 2.6), "madera")
    p.gable(1.8, 3.4, 0.6, (0, 0.1, 2.0), "lona_gris", over=0.08)
    for sx in (-1, 1):
        p.box((0.04, 3.4, 0.95), (sx * 0.95, 0.1, 1.95), "lona_gris")
    p.box((1.9, 0.12, 0.12), (0, -1.25, 0.62), "hierro")
    p.box((1.9, 0.12, 0.12), (0, 1.25, 0.72), "hierro")
    p.box((1.0, 0.5, 0.12), (0, -1.75, 1.75), "madera")  # el pescante
    return p.finish()


def carruaje():
    """Carruaje noble: caja negra con molduras doradas, ventanillas iluminadas, faroles, techo curvo y cuatro ruedas."""
    p = Piece("Carruaje")
    p.box((1.6, 2.4, 1.4), (0, 0.3, 1.55), "pizarra")
    p.box((1.72, 2.52, 0.12), (0, 0.3, 2.3), "hierro")
    p.box((1.5, 2.3, 0.2), (0, 0.3, 2.45), "pizarra")
    p.box((1.3, 2.0, 0.12), (0, 0.3, 2.6), "pizarra")
    for sx in (-1, 1):
        p.box((0.06, 0.7, 0.6), (sx * 0.81, 0.3, 1.75), "luz")
        p.box((0.07, 0.86, 0.06), (sx * 0.82, 0.3, 2.1), "papel")  # moldura dorada
        p.box((0.07, 0.86, 0.06), (sx * 0.82, 0.3, 1.43), "papel")
        p.box((0.07, 0.06, 1.2), (sx * 0.82, -0.85, 1.55), "papel")
        p.box((0.07, 0.06, 1.2), (sx * 0.82, 1.45, 1.55), "papel")
        _wheel(p, sx * 0.95, -0.9, 0.55)
        _wheel(p, sx * 0.95, 1.45, 0.75)
        p.box((0.07, 0.07, 0.5), (sx * 0.85, -1.05, 1.95), "hierro")  # faroles
        p.box((0.16, 0.16, 0.22), (sx * 0.85, -1.05, 2.25), "luz")
        p.box((0.07, 2.2, 0.07), (sx * 0.4, -2.5, 0.85), "madera", rx=0.05)  # varas
    p.box((1.3, 0.7, 0.12), (0, -1.25, 1.55), "pizarra")  # el pescante
    p.box((1.2, 0.08, 0.5), (0, -1.6, 1.85), "pizarra")
    p.box((1.8, 0.12, 0.12), (0, -0.9, 0.55), "hierro")
    p.box((1.8, 0.12, 0.12), (0, 1.45, 0.75), "hierro")
    p.box((0.6, 0.05, 0.8), (0, -0.92, 1.45), "papel")  # el escudo de la casa
    return p.finish()


def main():
    args = sys.argv[sys.argv.index("--") + 1:]
    base = os.path.abspath(args[0])
    kit.TEX_DIR = os.path.join(base, "tex")
    out_dir = os.path.join(base, "campo")
    os.makedirs(out_dir, exist_ok=True)
    for ob in list(kit.bpy.data.objects):
        kit.bpy.data.objects.remove(ob)
    pit = [andamio(), grua(), carretilla(), jaula_presos(), grilletes(), torre_capataz(), empalizada(), montana_ceniza()]
    farm = [cultivo_ceniza(), espantapajaros(), secadero(), bebedero()]
    road = [carreta_carga(), carruaje()]
    for ob in pit + farm + road:
        kit.export(ob, out_dir)
    if len(args) > 1:
        os.makedirs(args[1], exist_ok=True)
        kit.stage()
        kit.photo(pit, [6, 9, 3, 5, 3, 5, 6, 11], (22, -44, 20), (0, 0, 3.0), os.path.join(args[1], "foso.png"), 52)
        kit.photo(farm + road, [10, 4, 6, 4, 5, 5], (16, -30, 14), (0, 0, 1.2), os.path.join(args[1], "campo.png"), 36)


if __name__ == "__main__":
    main()
