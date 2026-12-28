"""Desenho dos músculos: contornos com fibras, pintados na textura do corpo.

Metros, corpo de origem sem escala: +X = esquerda, -Y = frente, +Z = cima. Só o lado esquerdo.
Cada mapa ("chart") leva um ponto da pele a 2D: F e B olham de frente e de costas (x, z); T desenrola
o tronco (graus, z); os de membro usam (t ao longo do osso, graus): 0 = frente, 90 = lado de fora.
"""
import numpy as np

# Índice de cada grupo na textura; a mesma ordem está em src/lib/muscles.ts.
GROUPS = ["none", "pectorals", "deltoids", "biceps", "triceps", "forearms", "abs", "lowerAbs", "obliques", "serratus",
          "trapezius", "lats", "upperBack", "erectors", "glutes", "gluteMedius", "quads", "adductors", "hamstrings",
          "calves", "shins", "hipFlexors", "neck"]

BONES = {
    "arm": ((0.141, 0.010, 1.351), (0.291, 0.006, 1.088), 0.047),
    "fore": ((0.291, 0.006, 1.088), (0.375, -0.063, 0.878), 0.040),
    "thigh": ((0.096, -0.005, 0.894), (0.136, 0.022, 0.446), 0.080),
    "shank": ((0.136, 0.022, 0.446), (0.177, 0.053, 0.080), 0.053),
}
TRUNK_R = 0.135

# (grupo, mapa, contorno, polos): as fibras são arcos que convergem nos polos (tendões).
M = [
    ("neck", "F", [(.008, 1.385), (.03, 1.385), (.052, 1.42), (.066, 1.462), (.050, 1.462), (.03, 1.42)], [(.01, 1.36), (.08, 1.53)]),
    ("trapezius", "F", [(.05, 1.43), (.09, 1.40), (.15, 1.378), (.13, 1.372), (.06, 1.375), (.045, 1.40)], [(.18, 1.36)]),
    ("lats", "T", [(178, 1.10), (150, 1.17), (125, 1.225), (103, 1.265), (96, 1.21), (101, 1.12), (113, 1.04), (135, .985), (160, .96), (177, .97)], [(92, 1.36)]),
    ("trapezius", "B", [(.004, 1.49), (.035, 1.46), (.06, 1.41), (.12, 1.40), (.17, 1.38), (.155, 1.345), (.10, 1.325), (.062, 1.25), (.03, 1.17), (.004, 1.09)], [(.20, 1.36)]),
    ("upperBack", "B", [(.10, 1.225), (.15, 1.255), (.18, 1.28), (.18, 1.25), (.13, 1.205)], [(.24, 1.31)]),
    ("upperBack", "B", [(.075, 1.31), (.12, 1.338), (.17, 1.335), (.175, 1.30), (.15, 1.265), (.11, 1.235), (.08, 1.25)], [(.21, 1.335)]),
    ("erectors", "B", [(.008, 1.10), (.032, 1.09), (.052, 1.03), (.050, .965), (.022, .925), (.008, .96)], [(.03, 1.6), (.02, .5)]),
    ("obliques", "T", [(34, 1.15), (60, 1.17), (90, 1.155), (106, 1.11), (110, 1.04), (103, .985), (75, .962), (48, .92), (27, .90), (27, 1.05)], [(330, 1.95)]),
    *[("serratus", "T", [(a, z), (a - 18, z + .010), (a - 40, z - .012), (a - 44, z - .024), (a - 22, z - .020), (a, z - .024)], [(a + 60, z + .04)])
      for a, z in ((97, 1.262), (100, 1.228), (103, 1.193), (106, 1.158))],
    ("lowerAbs", "F", [(.006, .998), (.045, .998), (.057, .985), (.055, .92), (.035, .84), (.012, .80), (.005, .80)], [(.03, 1.9), (.012, .4)]),
    *[("abs", "F", [(.005, a), (.05, a + .004), (w, a - .008), (w, b + .008), (.05, b), (.005, b)], [(.03, 2.2), (.03, 0)])
      for a, b, w in ((1.168, 1.118, .068), (1.112, 1.062, .064), (1.056, 1.005, .060))],
    ("pectorals", "F", [(.008, 1.315), (.10, 1.30), (.172, 1.29), (.182, 1.27), (.155, 1.225), (.12, 1.19), (.075, 1.172), (.03, 1.178), (.008, 1.205)], [(.235, 1.30)]),
    ("pectorals", "F", [(.008, 1.372), (.07, 1.374), (.125, 1.355), (.17, 1.315), (.175, 1.294), (.10, 1.304), (.008, 1.319)], [(.235, 1.27)]),
    ("glutes", "B", [(.006, .93), (.055, .965), (.11, .94), (.155, .87), (.172, .80), (.13, .762), (.07, .752), (.02, .765), (.005, .83)], [(.21, .74)]),
    ("gluteMedius", "T", [(148, .955), (120, .99), (90, .98), (72, .95), (84, .88), (100, .84), (122, .88)], [(95, .79)]),
    # coxa
    ("hipFlexors", "F", [(.03, .86), (.10, .94), (.125, .90), (.09, .84), (.05, .80)], [(.13, 1.1), (.05, .72)]),
    ("adductors", "thigh", [(.05, -40), (.2, -36), (.4, -54), (.58, -76), (.5, -104), (.3, -128), (.08, -132)], [(-.1, -80), (.9, -95)]),
    ("hamstrings", "thigh", [(.16, 166), (.3, 130), (.5, 116), (.75, 121), (.95, 108), (1.02, 124), (.85, 150), (.6, 170), (.35, 177)], [(0, 180), (1.15, 105)]),
    ("hamstrings", "thigh", [(.16, 184), (.4, 181), (.65, 177), (.85, 200), (1.02, 246), (.9, 252), (.65, 240), (.4, 240), (.2, 226)], [(0, 185), (1.2, 255)]),
    ("quads", "thigh", [(.12, 60), (.3, 32), (.5, 36), (.7, 32), (.88, 20), (.93, 42), (.82, 74), (.6, 96), (.35, 100)], [(-.1, 85), (1.05, 10)]),
    ("quads", "thigh", [(.42, -26), (.65, -21), (.82, -9), (.95, -20), (.96, -50), (.85, -74), (.68, -64), (.5, -44)], [(.2, -40), (1.05, -5)]),
    ("quads", "thigh", [(.08, 22), (.25, -10), (.45, -20), (.65, -16), (.82, -4), (.84, 10), (.65, 28), (.45, 33), (.25, 30)], [(-.1, 30), (1.0, 2)]),
    ("hipFlexors", "thigh", [(-.12, 74), (-.05, 58), (.1, 55), (.22, 64), (.2, 80), (.05, 88)], [(-.3, 70), (.5, 90)]),
    ("hipFlexors", "thigh", [(-.10, 58), (.08, 36), (.3, -14), (.5, -44), (.75, -86), (1.02, -94), (1.02, -112), (.75, -110), (.5, -70), (.3, -40), (.08, 10), (-.08, 44)], [(-.4, 90), (1.5, -110)]),
    # perna
    ("calves", "shank", [(.2, 104), (.4, 130), (.5, 156), (.72, 174), (.74, 160), (.5, 118), (.3, 97)], [(0, 100), (1.0, 178)]),
    ("calves", "shank", [(.25, 262), (.42, 254), (.55, 222), (.74, 196), (.75, 212), (.55, 256), (.35, 278)], [(0, 268), (1.0, 188)]),
    ("calves", "shank", [(-.07, 186), (.1, 181), (.3, 182), (.48, 190), (.52, 215), (.42, 250), (.2, 262), (.02, 238)], [(-.25, 200), (.75, 195)]),
    ("calves", "shank", [(-.07, 176), (.1, 178), (.3, 178), (.45, 170), (.44, 140), (.25, 112), (.08, 112), (0, 138)], [(-.25, 155), (.7, 170)]),
    ("shins", "shank", [(.08, 74), (.3, 50), (.6, 46), (.88, 92), (.75, 97), (.5, 82), (.25, 95)], [(-.1, 80), (1.0, 100)]),
    ("shins", "shank", [(.06, 28), (.2, 8), (.4, 5), (.65, -2), (.88, -14), (.85, 6), (.6, 28), (.35, 40), (.15, 44)], [(-.1, 40), (1.05, -15)]),
    # braço
    ("triceps", "arm", [(.68, 246), (.8, 224), (.97, 214), (.95, 250), (.8, 278), (.58, 272)], [(.4, 260), (1.1, 200)]),
    ("triceps", "arm", [(.10, 186), (.25, 169), (.5, 166), (.7, 186), (.82, 214), (.72, 246), (.5, 264), (.3, 258), (.12, 236)], [(-.1, 210), (1.0, 190)]),
    ("triceps", "arm", [(.16, 134), (.3, 98), (.5, 86), (.66, 94), (.80, 126), (.74, 156), (.5, 162), (.3, 165)], [(0, 140), (1.0, 175)]),
    ("biceps", "arm", [(.42, 50), (.6, 80), (.8, 84), (.98, 50), (.86, 28), (.7, 45)], [(.2, 65), (1.15, 20)]),
    ("biceps", "arm", [(.22, -25), (.35, 16), (.5, 40), (.7, 43), (.86, 24), (.98, -2), (.86, -36), (.7, -58), (.5, -62), (.35, -50)], [(.05, -10), (1.1, -5)]),
    ("forearms", "fore", [(0, 190), (.2, 182), (.5, 180), (.78, 190), (.5, 222), (.2, 236)], [(-.2, 210), (1.1, 190)]),
    ("forearms", "fore", [(0, 142), (.2, 131), (.5, 124), (.76, 130), (.55, 166), (.3, 177), (.1, 177)], [(-.2, 140), (1.1, 140)]),
    ("forearms", "fore", [(-.02, 102), (.2, 76), (.45, 72), (.74, 85), (.55, 117), (.3, 126), (.1, 131)], [(-.2, 110), (1.1, 95)]),
    ("forearms", "fore", [(0, -72), (.2, -54), (.5, -36), (.72, -22), (.74, -50), (.5, -88), (.2, -112)], [(-.2, -90), (1.1, -30)]),
    ("forearms", "fore", [(-.02, -58), (.1, 0), (.3, 17), (.6, 14), (.76, -4), (.5, -31), (.2, -49)], [(-.2, -70), (1.1, 0)]),
    ("forearms", "fore", [(-.2, 72), (0, 34), (.25, 22), (.5, 24), (.66, 42), (.4, 66), (.1, 92)], [(-.5, 80), (1.0, 40)]),
    ("deltoids", "F", [(.128, 1.384), (.17, 1.388), (.215, 1.345), (.240, 1.28), (.243, 1.215), (.210, 1.258), (.183, 1.298), (.152, 1.345)], [(.262, 1.19)]),
    ("deltoids", "B", [(.110, 1.352), (.165, 1.388), (.215, 1.345), (.245, 1.27), (.248, 1.21), (.205, 1.262), (.17, 1.305)], [(.265, 1.18)]),
    # visto do lado, no eixo do braço (y, distância até o ombro)
    ("deltoids", "D", [(-.020, -.082), (.024, -.082), (.036, 0), (.024, .08), (.006, .150), (-.008, .150), (-.018, .08), (-.030, 0)], [(0, .19)]),
]


def smoothstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def chart(name, p, n):
    """2D em metros, e onde o mapa vale."""
    x, y, z = p.T
    is_arm = np.where(z > 1.267, x > 0.180, x > 0.178 + (1.267 - z) * 0.25)
    if name in "FB":
        return np.stack([x, z], 1), (n[:, 1] < 0.35 if name == "F" else n[:, 1] > -0.35) & (~is_arm | (z > 1.2)), lambda q: np.array(q, float)
    if name == "T":
        a = np.degrees(np.arctan2(x, -(y - 0.01)))
        k = np.radians(1) * TRUNK_R
        return np.stack([a * k, z], 1), ~is_arm & (z > 0.75) & (z < 1.3), lambda q: np.array([(u * k, v) for u, v in q])
    if name == "D":
        s, e = np.array(BONES["arm"][0]), np.array(BONES["arm"][1])
        axis = (e - s) / np.linalg.norm(e - s)
        out = np.array([-axis[2], 0, axis[0]])
        along = (p - s) @ axis
        return np.stack([y - 0.01, along], 1), (n @ out > -0.25) & (along < 0.17) & (x > 0.12) & (z > 1.1), lambda q: np.array(q, float)
    a, b, r = BONES[name]
    a, b = np.array(a), np.array(b)
    size = np.linalg.norm(b - a)
    axis = (b - a) / size
    front = np.array([0, -1.0, 0]) - axis * -axis[1]
    front /= np.linalg.norm(front)
    side = np.cross(axis, front)
    side *= np.sign(side[0])
    d = p - a
    deg = np.degrees(np.arctan2(d @ side, d @ front))
    k = np.radians(1) * r
    arm = name in ("arm", "fore")
    ok = (is_arm if arm else ~is_arm & (z < 1.0)) & (d @ axis > -0.25 * size) & (d @ axis < 1.1 * size)
    return np.stack([d @ axis, deg * k], 1), ok, lambda q: np.array([(t * size, g * k) for t, g in q]), 360 * k


def chaikin(q, times=3):
    for _ in range(times):
        nxt = np.roll(q, -1, 0)
        q = np.stack([q * 0.75 + nxt * 0.25, q * 0.25 + nxt * 0.75], 1).reshape(-1, 2)
    return q


def inside_distance(uv, q):
    """Distância até o contorno: positiva dentro."""
    best, odd = np.full(len(uv), 9.0), np.zeros(len(uv), bool)
    for a, b in zip(q, np.roll(q, -1, 0)):
        ab, ap = b - a, uv - a
        t = np.clip(ap @ ab / (ab @ ab), 0, 1)
        best = np.minimum(best, np.hypot(*(ap - t[:, None] * ab).T))
        cross = (a[1] > uv[:, 1]) != (b[1] > uv[:, 1])
        with np.errstate(divide="ignore", invalid="ignore"):
            odd ^= cross & (uv[:, 0] < ab[0] * (uv[:, 1] - a[1]) / ab[1] + a[0])
    return np.where(odd, best, -best)


def noise(x, seed):
    r = np.random.default_rng(seed).random(4096)
    i = np.floor(x).astype(int)
    f = x - i
    f = f * f * (3 - 2 * f)
    return r[i % 4096] * (1 - f) + r[(i + 1) % 4096] * f


GROW = 0.015  # o músculo cresce até encostar no vizinho, ou até isto sobre tendão e osso


def paint(p, n):
    """Sombra (0 a 1) e grupo de cada ponto da pele."""
    count = len(p)
    owner, own, edge = np.full(count, -1), np.full(count, -9.0), np.zeros(count)
    across, size = np.zeros(count), np.ones(count)
    for i, (_, where, outline, poles) in enumerate(M):
        uv, ok, conv, *turn = chart(where, p, n)
        q = chaikin(conv(outline))
        if turn:  # membro: o ângulo dá a volta, usa a mais próxima do músculo
            c = q[:, 1].mean()
            uv[:, 1] = c + (uv[:, 1] - c + turn[0] / 2) % turn[0] - turn[0] / 2
        k = np.flatnonzero(ok & (uv > q.min(0) - 0.03).all(1) & (uv < q.max(0) + 0.03).all(1))
        u, d, was = uv[k], inside_distance(uv[k], q), own[k]
        win = (d > 0) | ((d > was) & (d > -GROW))
        half = (d - was) / 2
        edge[k] = np.where(win, np.where(was > 0, d, np.where(was > -GROW, half, d + GROW)),
                           np.minimum(edge[k], np.where(was > 0, -d, -half)))
        k, d, u = k[win], d[win], u[win]
        # Fibras: arcos que passam pelos polos têm ângulo constante.
        ang, span = np.zeros(len(u)), 0
        for sign, pole in zip((1, -1), conv(poles)):
            c = q.mean(0) - pole
            v = u - pole
            ang += sign * np.arctan2(v[:, 1] * c[0] - v[:, 0] * c[1], v @ c)
            span += 1 / np.hypot(*c)
        owner[k], own[k], across[k], size[k] = i, d, ang / span, max(d.max(), 0.004) + 0.004
    x = p[:, 0]
    trunk = (p[:, 2] > 0.8) & (x < 0.1)
    edge = np.where(trunk, np.minimum(edge, x), edge)  # linha do meio do corpo
    on = owner >= 0
    fibre = 0.55 * noise(across / 0.0040 + 500, 1) + 0.45 * noise(across / 0.0016 + 900 + 7.3 * owner, 2)
    belly = smoothstep(-0.002, np.minimum(0.022, size), edge) ** 0.8
    tone = 0.50 + 0.47 * belly - 0.62 * np.clip(0.66 - fibre, 0, 1) * (1 - 0.45 * belly)
    line = 1 - 0.5 * np.exp(-((edge / 0.0013) ** 2))
    shade = np.where(on, tone * line, 0.93)
    group = np.array([GROUPS.index(m[0]) for m in M] + [0])[owner]
    return np.clip(shade, 0, 1), group


def rasterize(size, uv, tris, attrs):
    """Espalha os atributos dos vértices pela textura. Devolve (size, size, n) e a máscara."""
    uv = uv * size - 0.5
    out, mask = np.zeros((size, size, attrs.shape[1]), np.float32), np.zeros((size, size), bool)
    a, b, c = uv[:, 0], uv[:, 1], uv[:, 2]
    lo = np.floor(uv.min(1)).astype(int)
    det = (b[:, 1] - c[:, 1]) * (a[:, 0] - c[:, 0]) + (c[:, 0] - b[:, 0]) * (a[:, 1] - c[:, 1])
    det = np.where(np.abs(det) < 1e-9, 1e-9, det)
    span = int((np.ceil(uv.max(1)).astype(int) - lo).max()) + 1
    for dy in range(span):
        for dx in range(span):
            x, y = lo[:, 0] + dx, lo[:, 1] + dy
            u = ((b[:, 1] - c[:, 1]) * (x - c[:, 0]) + (c[:, 0] - b[:, 0]) * (y - c[:, 1])) / det
            v = ((c[:, 1] - a[:, 1]) * (x - c[:, 0]) + (a[:, 0] - c[:, 0]) * (y - c[:, 1])) / det
            w = 1 - u - v
            k = (np.minimum(np.minimum(u, v), w) > -1e-3) & (x >= 0) & (y >= 0) & (x < size) & (y < size)
            out[y[k], x[k]] = sum(t[k, None] * attrs[tris[k, i]] for i, t in enumerate((u, v, w)))
            mask[y[k], x[k]] = True
    return out, mask


def cavity(co, no, edges):
    """Curvatura da pele em cada vértice: negativa nas dobras do relevo esculpido."""
    lap, deg = np.zeros_like(co), np.zeros(len(co))
    pairs = (edges[:, 0], edges[:, 1]), (edges[:, 1], edges[:, 0])
    for a, b in pairs:
        np.add.at(lap, a, co[b] - co[a])
        np.add.at(deg, a, 1)
    c = -(lap / deg[:, None] * no).sum(1)
    for _ in range(3):
        near = np.zeros(len(co))
        for a, b in pairs:
            np.add.at(near, a, c[b])
        c = (c + near / deg) / 2
    return c


def texture(size, co, no, edges, tris, uv):
    """Sombra (0 a 1) e grupo por texel, a partir da malha detalhada do corpo."""
    left = co[tris].mean(1)[:, 0] > 0
    data, mask = rasterize(size, uv[left], tris[left], np.column_stack([co, no, cavity(co, no, edges)]))
    q = data[mask].astype(float)
    n = q[:, 3:6] / np.linalg.norm(q[:, 3:6], axis=1)[:, None]
    tone, kind = paint(q[:, :3], n)
    shade, group = np.zeros((size, size)), np.zeros((size, size), int)
    shade[mask] = np.clip(tone * (1 + np.clip(q[:, 6] * 900, -0.35, 0.12)), 0, 1)
    group[mask] = kind
    for _ in range(6):  # sangra para fora das ilhas, para a emenda não aparecer
        for axis, step in ((0, 1), (0, -1), (1, 1), (1, -1)):
            fill = ~mask & np.roll(mask, step, axis)
            shade[fill], group[fill] = np.roll(shade, step, axis)[fill], np.roll(group, step, axis)[fill]
            mask = mask | fill
    return shade, group
