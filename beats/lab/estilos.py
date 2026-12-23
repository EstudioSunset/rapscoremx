# Loops de los estilos del Beat Lab: boom bap, G-funk, trapsoul y lo-fi. Sintetizados aquí, sin samples de nadie.
# python3 beats/lab/estilos.py <carpeta> [estilo]   -> <carpeta>/<estilo>/ con 9 WAV de 4 compases exactos cada uno
# Cada estilo tiene su tempo y su tonalidad; dentro de un estilo, cualquier batería, bajo y melodía van juntos.
import sys, os, wave
import numpy as np
from scipy.signal import butter, sosfilt, lfilter
SR = 44100
ESTILOS = {'boombap': (90, .18), 'gfunk': (96, .06), 'trapsoul': (70, 0), 'lofi': (80, .26)}   # BPM y swing (parte de un dieciseisavo)
f = lambda m: 440 * 2 ** ((m - 69) / 12)
T = lambda d: np.arange(int(d * SR)) / SR
filt = lambda x, k, fr, o=2: sosfilt(butter(o, np.array(fr) / (SR / 2), k, output='sos'), x)
noise = lambda d: rng.uniform(-1, 1, int(d * SR))

def ajusta(estilo):
    global L, S16, SW, rng, BPM
    BPM, SW = ESTILOS[estilo]; L = 960 * SR // BPM; assert 960 * SR % BPM == 0
    S16 = L / 64; rng = np.random.default_rng(sum(map(ord, estilo)))
def pos(bar, s):                   # s en dieciseisavos (acepta fracciones para redobles); con swing en los impares
    return int((bar * 16 + s + (SW if s % 2 == 1 else 0)) * S16)
def put(b, x, at, v=1, pan=0):     # la cola que se pasa del final vuelve al inicio: así el loop cierra sin corte
    i = (at + np.arange(len(x))) % L
    np.add.at(b[0], i, x * v * (1 - max(0, pan))); np.add.at(b[1], i, x * v * (1 + min(0, pan)))
nuevo = lambda: np.zeros((2, L))
def vuelta(b, fn):                 # aplica un filtro al loop como si ya viniera sonando: sin salto en la orilla
    return np.stack([fn(np.concatenate([c, c]))[L:] for c in b])
def eco(b, pasos, v, corte=2600):  # eco a tiempo, cruzado
    e = np.roll(b, int(pasos * S16), 1)[::-1] * v + np.roll(b, int(2 * pasos * S16), 1) * v * .45
    return b + vuelta(e, lambda x: filt(x, 'low', corte))
def cuarto(b, seg, v, corte=4200): # reverberación: ruido que se apaga, convolución circular
    n = min(int(seg * SR), L); t = np.arange(n) / SR; out = []
    for c in b:
        ir = np.zeros(L); ir[:n] = filt(rng.normal(0, 1, n) * np.exp(-t * 6.9 / seg), 'low', corte); ir /= np.sqrt((ir ** 2).sum())
        out.append(np.fft.irfft(np.fft.rfft(c) * np.fft.rfft(ir), L))
    return b + np.stack(out) * v
def cinta(b, hondo=.0012):         # sube y baja de afinación como casete; las vueltas son enteras para que cierre el loop
    x = np.arange(L); d = hondo * SR * (np.sin(2 * np.pi * 3 * x / L) + .35 * np.sin(2 * np.pi * 17 * x / L))
    return np.stack([np.interp((x + d) % L, np.arange(L + 1), np.append(c, c[0])) for c in b])
def grano(b, bits, cada):          # como sampler viejo
    q = 2 ** (bits - 1); p = np.abs(b).max(); i = (np.arange(L) // cada) * cada; return np.round(b[:, i] / p * q) / q * p
def guarda(b, n, dst, pico=.5, sat=1.0):
    b = b - b.mean(1, keepdims=True); b = np.tanh(b / np.abs(b).max() * sat); b *= pico / np.abs(b).max()
    with wave.open(os.path.join(dst, n + '.wav'), 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((b.T * 32767).astype('<i2').tobytes())

# ── golpes ──
def kick(d=.42, a=165, z=46, cae=.13, clic=.6):
    t = T(d); ph = 2 * np.pi * (z * t + (a - z) * .028 * (1 - np.exp(-t / .028)))
    x = np.sin(ph) * np.exp(-t / cae); x[:200] += filt(noise(200 / SR), 'low', 5000) * np.linspace(clic, 0, 200); return np.tanh(1.7 * x) * np.minimum((d - t) / .03, 1)
def snare(d=.28, tono=188, cola=.085, brillo=9000, cuerpo=.7):
    t = T(d); c = np.sin(2 * np.pi * (tono * t + 1.6 * (1 - np.exp(-t / .012)))) * np.exp(-t / .06)
    return np.tanh(1.5 * (cuerpo * c + 1.1 * filt(noise(d), 'band', [800, brillo]) * np.exp(-t / cola))) * np.minimum((d - t) / .03, 1)
def clap(cola=.07, banda=(900, 5200)):
    x = np.zeros(int(.34 * SR))
    for k, o in enumerate((0, .011, .021)): n = filt(noise(.3), 'band', banda) * np.exp(-T(.3) / (.008 if k < 2 else cola)); a = int(o * SR); x[a:a + len(n)] += n
    return x
def chasquido(): t = T(.16); return filt(noise(.16), 'band', [1700, 4200]) * np.exp(-t / .018) + .5 * np.sin(2 * np.pi * 1950 * t) * np.exp(-t / .009)
def aro(): t = T(.12); return (np.sin(2 * np.pi * 1720 * t) + .7 * np.sin(2 * np.pi * 480 * t)) * np.exp(-t / .014) + .3 * filt(noise(.12), 'high', 3000) * np.exp(-t / .008)
def hat(cola=.016, corte=7200): d = max(.05, cola * 5); return filt(noise(d), 'high', corte) * np.exp(-T(d) / cola)
def ride(): t = T(.7); return (sum(np.sin(2 * np.pi * h * t + h) for h in (3170, 4210, 5390, 6730, 8110)) * .16 + filt(noise(.7), 'high', 6000) * .5) * np.exp(-t / .16)
def cencerro(): t = T(.22); return filt(np.sign(np.sin(2 * np.pi * 562 * t)) + np.sign(np.sin(2 * np.pi * 845 * t)), 'band', [500, 4000]) * np.exp(-t / .055)
def shaker(): d = .1; t = T(d); return filt(noise(d), 'band', [4500, 11000]) * np.minimum(t / .025, 1) * np.exp(-np.maximum(t - .025, 0) / .02)
def pandero(): d = .2; t = T(d); return filt(noise(d), 'high', 6500) * np.exp(-t / .05) + .25 * sum(np.sin(2 * np.pi * h * t) for h in (6100, 7350, 8900)) * np.exp(-t / .04)
def pinta(b, x, donde, v=1, pan=0):   # donde = lista de pasos por compás, o de (paso, fuerza)
    for bar in range(4):
        for s in donde(bar) if callable(donde) else donde:
            s, w = s if isinstance(s, tuple) else (s, 1); put(b, x(), pos(bar, s), v * w * rng.uniform(.93, 1.07), pan)
corchea = [(s, 1 if s % 4 == 0 else .7) for s in range(0, 16, 2)]

# ── voces ──
def env(d, t, sube=.006, suelta=.012): return np.minimum(t / sube, 1) * np.where(t < d, 1, np.exp(-(t - d) / suelta))
def bajo_(m, n, tipo, viene=None):
    d = n * S16 / SR; t = T(d + .06); fr = f(m); e = env(d, t); F = lambda x, k, c: filt(x, k, c)
    ph = 2 * np.pi * (fr * t if viene is None else np.cumsum(fr * (f(viene) / fr) ** np.exp(-t / .05)) / SR)
    if tipo == 'contra':   # contrabajo pulsado
        x = np.sin(ph) + .5 * np.sin(2 * ph) * np.exp(-t / .3) + .28 * np.sin(3 * ph) * np.exp(-t / .16) + .12 * np.sin(4 * ph) * np.exp(-t / .08)
        x[:400] += F(noise(400 / SR), 'low', 1400) * np.linspace(.35, 0, 400); return x * np.exp(-t / .7) * e
    if tipo == 'redondo': return (np.sin(ph) + .25 * np.sin(2 * ph) * np.exp(-t / .4)) * np.exp(-t / 1.4) * e
    if tipo == 'moog':     # sierra con filtro que se cierra
        x = sum(np.sin(h * ph) / h * np.exp(-t * h * 1.7) * (1 if h < 4 else .75) for h in range(1, 15)); return np.tanh(1.5 * x) * np.exp(-t / 1.6) * e
    if tipo == '808': k = 2 * np.pi * fr * .9 * .03 * (1 - np.exp(-t / .03)) if viene is None else 0; return np.tanh(2.1 * np.sin(ph + k) * np.exp(-t / 1.3)) * env(d, t, .004, .03)
    return np.tanh(3.2 * np.sin(ph)) * np.exp(-t / .55) * e   # 'duro'
def rhodes(m, d=2.4, duro=1.0):
    t = T(d); fr = f(m); x = np.sin(2 * np.pi * fr * t + duro * np.exp(-t / .5) * np.sin(2 * np.pi * fr * t)) + .22 * np.sin(2 * np.pi * fr * 14 * t) * np.exp(-t / .05) * (fr < 700)
    return x * np.exp(-t / .95) * np.minimum(t / .004, 1) * np.minimum((d - t) / .15, 1)
def piano(m, d=2.2):
    t = T(d); fr = f(m); x = 0
    for h in range(1, 9): fh = fr * h * np.sqrt(1 + .0004 * h * h); x = x + np.sin(2 * np.pi * fh * t + h) * np.exp(-t * (1.1 + .55 * h) * (fr / 260) ** .5) / h ** 1.35
    x[:300] += filt(noise(300 / SR), 'low', 2500) * np.linspace(.25, 0, 300); return x * np.minimum(t / .003, 1) * np.minimum((d - t) / .1, 1)
def cuerda(m, d=2.0, corte=3800):
    n = int(round(SR / f(m) - .5)); N = int(d * SR); ex = np.zeros(N); ex[:n] = filt(rng.uniform(-1, 1, n), 'low', corte, 1)
    a = np.zeros(n + 2); a[0] = 1; a[n] = -.4985; a[n + 1] = -.4985; return filt(lfilter([1], a, ex), 'high', 90) * np.minimum((d - T(d)[:N]) / .15, 1) * 1.6
def vibra(m, d=1.8): t = T(d); fr = f(m); return (np.sin(2 * np.pi * fr * t) + .3 * np.sin(2 * np.pi * fr * 3.98 * t) * np.exp(-t / .12)) * np.exp(-t / .6) * (1 + .22 * np.sin(2 * np.pi * 5.4 * t)) * np.minimum(t / .003, 1) * np.minimum((d - t) / .1, 1)
def metal(m, d):          # sección de metales: tres sierras apenas desafinadas, el brillo entra después del ataque
    t = T(d + .1); x = 0
    for det in (-.004, 0, .005):
        for h in range(1, 13): x = x + np.sin(2 * np.pi * f(m) * (1 + det) * h * t + h * 1.7) / h * np.minimum(t / (.012 + .006 * h), 1)
    return filt(x, 'low', 3000) * env(d, t, .02, .04) * (.75 + .25 * np.exp(-t / .1)) * .4
def sierras(m, d, corte, sube=.18, suelta=.3):
    t = T(d + suelta); return [(filt(sum(np.sin(2 * np.pi * f(m) * (1 + det) * h * t + m + h) / h for h in range(1, 16)), 'low', corte) * np.minimum(t / sube, 1) * np.minimum((d + suelta - t) / suelta, 1), pan) for det, pan in ((-.005, -.6), (.005, .6))]
def voces(m, d):          # coro «uh»: armónicos con dos formantes
    t = T(d + .35); out = []
    for det, pan in ((-.006, -.55), (.0, .0), (.006, .55)):
        fr = f(m) * (1 + det); vib = .004 * fr / 5.1 * np.sin(2 * np.pi * 5.1 * t + pan * 3) * np.minimum(t / .8, 1) * 2 * np.pi
        x = sum(np.sin(h * (2 * np.pi * fr * t + vib) + h) * (np.exp(-((h * fr - 420) / 190) ** 2) + .45 * np.exp(-((h * fr - 900) / 200) ** 2) + .06 / h) for h in range(1, int(2600 / fr) + 1))
        out.append(((x + .05 * filt(noise(len(t) / SR + .001)[:len(t)], 'band', [700, 2500])) * np.minimum(t / .22, 1) * np.minimum((d + .35 - t) / .35, 1), pan))
    return out
def silbido(notas):       # el lead agudo del G-funk: una sola voz que se desliza de nota a nota. notas = (compás, paso, largo, midi)
    alto = np.zeros(2 * L); vol = np.zeros(2 * L); ini = [int((b * 16 + s) * S16) for b, s, _, _ in notas]
    for v in (0, L):
        for i, (b, s, n, m) in enumerate(notas):
            a = v + ini[i]; z = v + (ini[i + 1] if i + 1 < len(notas) else L + ini[0]); alto[a:z] = m; vol[a:min(a + int(n * S16), 2 * L)] = 1
    alto[:ini[0]] = notas[-1][3]; un = lambda x, seg: lfilter([1 - np.exp(-1 / (seg * SR))], [1, -np.exp(-1 / (seg * SR))], x)
    alto = un(alto, .035); vol = un(vol, .02); t = np.arange(2 * L) / SR
    ph = np.cumsum(f(alto + .22 * np.sin(2 * np.pi * 5.6 * t))) / SR * 2 * np.pi
    return ((np.sin(ph) + .28 * np.sin(2 * ph) + .16 * np.sin(3 * ph)) * vol)[L:]
def acorde(b, voz, ms, bar, s, v=1, ancho=.18, rasgueo=0, **k):
    for i, m in enumerate(ms): put(b, voz(m, **k), pos(bar, s) + int(i * rasgueo * SR), v, (i - (len(ms) - 1) / 2) * ancho)
def lineas(voz, tipo, donde):
    b = nuevo()
    for bar in range(4):
        for x in donde(bar): put(b, voz(x[2], x[1], tipo, *(x[3:])), pos(bar, x[0]))
    return b

# ── BOOM BAP ── 90 BPM, Do menor: Cm7 | Cm7 | Abmaj7 | G7. Bombo pesado, caja polvosa, sampler viejo
def boombap():
    b1, b2, b3 = nuevo(), nuevo(), nuevo(); gordo = lambda: kick(.45, 150, 50, .16, .9); seca = lambda: snare(.24, 205, .06, 7500, .9); ancha = lambda: snare(.34, 176, .11, 8000, .8) + clap(.05) * .5
    pinta(b1, gordo, lambda b: [0, 7, 10] if b % 2 == 0 else [0, 3, 10]); pinta(b1, seca, [4, 12], .85); pinta(b1, hat, corchea, .32, .12)
    pinta(b2, gordo, lambda b: [0, 2, 10, (11, .7)] if b % 2 == 0 else [0, 6, 9, (15, .6)]); pinta(b2, ancha, [4, 12], .8); pinta(b2, seca, lambda b: [(7, .18), (9, .2)] + ([(15, .3)] if b == 3 else []), .85)
    pinta(b2, hat, [(s, 1 if s % 4 == 0 else .75 if s % 2 == 0 else .35) for s in range(16)], .3, -.12); pinta(b2, lambda: hat(.09), lambda b: [14] if b % 2 else [], .3, .2)
    pinta(b3, gordo, lambda b: [0, 10] if b < 3 else [0, 7, 10, 13]); pinta(b3, seca, [4, 12], .85); pinta(b3, ride, [0, 4, 6, 8, 12, 14], .3, .25); pinta(b3, lambda: hat(.012), [4, 12], .3, -.2)
    R = [36, 36, 32, 31]; w = [[36, 39, 43, 46], [48, 46, 43, 39], [32, 36, 39, 43], [31, 35, 38, 41]]
    j1 = lineas(bajo_, 'contra', lambda b: [(0, 5, R[b]), (7, 2, R[b]), (10, 4, R[b] + 7 if b != 3 else R[b] + 12)])
    j2 = lineas(bajo_, 'contra', lambda b: [(i * 4, 3.4, m) for i, m in enumerate(w[b])] + ([(15, 1, 34)] if b == 1 else []))
    j3 = lineas(bajo_, 'duro', lambda b: [(0, 2.5, R[b]), (3, 2, R[b]), (6, 1.5, R[b] + 12), (10, 3, R[b]), (14, 1.6, R[b] + (3 if b < 2 else 0))])
    A = [[60, 63, 67, 70], [60, 63, 67, 72], [56, 60, 63, 67], [59, 62, 65, 67]]; m1, m2, m3 = nuevo(), nuevo(), nuevo()
    for b, a in enumerate(A):
        acorde(m1, piano, a, b, 0, .8, rasgueo=.006); acorde(m1, piano, a[1:], b, 7, .5, d=.9); put(m1, piano(a[3] + 12, 1.4), pos(b, 10), .6, .2); put(m1, piano(a[2] + 12, 1.4), pos(b, 13), .5, .2)
        for s, n, v in ((0, .16, 1), (3, .14, .8), (10, .42, .9)) if b % 2 == 0 else ((6, .16, .9), (8, .5, 1)): acorde(m2, metal, a, b, s, v, .25, d=n)
        for s, i, o in ((0, 3, 12), (3, 2, 12), (5, 1, 12), (8, 0, 24), (11, 3, 12), (14, 2, 12)): put(m3, vibra(a[i] + o - (12 if o == 24 else 0)), pos(b, s), .8 if s in (0, 8) else .6, .3 if i % 2 else -.3)
        acorde(m3, vibra, a[:3], b, 0, .4)
    polvo = lambda b: vuelta(grano(b, 9, 2), lambda x: filt(x, 'low', 7500))
    return [b1 * 1, polvo(b2), polvo(b3)], [j1, j2, j3], [polvo(eco(m1, 3, .16)), polvo(cuarto(m2, .5, .25)), eco(m3, 3, .22)]

# ── G-FUNK ── 96 BPM, Mi menor: Em7 | A7 | Em7 | A7. Aplauso, pandero, bajo de sinte y silbido
def gfunk():
    b1, b2, b3 = nuevo(), nuevo(), nuevo(); bom = lambda: kick(.4, 140, 48, .15, .5); pal = lambda: clap(.09); caja = lambda: snare(.3, 200, .09, 9500)
    K = lambda b: [0, 6, 10] if b % 2 == 0 else [0, 3, 8, 10]
    pinta(b1, bom, lambda b: [0, 8, 10] if b % 2 == 0 else [0, 7, 10]); pinta(b1, pal, [4, 12], 1.1); pinta(b1, hat, corchea, .28, .12); pinta(b1, lambda: hat(.1), [14], .22, .12)
    pinta(b2, bom, K); pinta(b2, pal, [4, 12], .9); pinta(b2, caja, [4, 12], .5); pinta(b2, pandero, [(s, 1 if s % 4 == 2 else .5) for s in range(0, 16, 2)], .3, .3); pinta(b2, shaker, [(s, 1 if s % 2 == 0 else .55) for s in range(16)], .3, -.3)
    pinta(b3, bom, K); pinta(b3, caja, [4, 12], .85); pinta(b3, cencerro, lambda b: [0, 3, 6, 10, 12] if b % 2 == 0 else [0, 3, 6, 9, 12, 14], .17, .3); pinta(b3, hat, [(s, 1 if s % 2 == 0 else .5) for s in range(16)], .26, -.12)
    R = [28, 33, 28, 33]
    j1 = lineas(bajo_, 'moog', lambda b: [(0, 5, R[b]), (6, 1.6, R[b]), (8, 1.6, R[b] + 12), (10, 4, R[b])])
    j2 = lineas(bajo_, 'moog', lambda b: [(0, 2.6, R[b]), (3, 1, R[b] + 12), (4, 1, R[b] + 10), (6, 1.8, R[b] + 7), (8, 1.4, R[b]), (10, 1, R[b] + 12), (11, 1, R[b] + 10), (13, 1, R[b] + 7), (14, 1.8, R[b] + (3 if b % 2 == 0 else 4))])
    j3 = lineas(bajo_, 'moog', lambda b: [(0, 6, R[b], R[b] + 12), (7, 2.6, R[b] + 12, R[b]), (10, 5.5, R[b], R[b] + 7)])
    A = [[59, 62, 64, 67], [57, 61, 64, 67], [59, 62, 66, 67], [55, 61, 64, 71]]; m2, m3 = nuevo(), nuevo()
    lead = silbido([(0, 0, 5.5, 83), (0, 6, 1.8, 86), (0, 8, 3.6, 83), (0, 12, 1.8, 81), (0, 14, 1.8, 79), (1, 0, 9, 81), (1, 12, 1.8, 79), (1, 14, 1.8, 81), (2, 0, 5.5, 83), (2, 6, 1.8, 86), (2, 8, 5, 88), (2, 14, 1.8, 86), (3, 0, 3.6, 85), (3, 4, 3.6, 83), (3, 8, 7, 81)])
    m1 = np.stack([lead, lead])
    for b, a in enumerate(A):
        acorde(m2, rhodes, a, b, 0, .8, d=1.5); acorde(m2, rhodes, a, b, 6, .55, d=.7); acorde(m2, rhodes, a, b, 10, .7, d=1.3)
        for i, m in enumerate(a):
            for x, pan in sierras(m + 12, 15 * S16 / SR, 2200, .12): put(m3, x, pos(b, 0), .28, pan)
        for s in (4, 7, 12): put(m3, cuerda(a[(s // 4) % 4] + 12, .5, 6000), pos(b, s), .5, .3)
    trem = 1 + .3 * np.stack([np.sin(2 * np.pi * 32 * np.arange(L) / L), -np.sin(2 * np.pi * 32 * np.arange(L) / L)])
    return [cuarto(b1, .35, .1), b2, b3], [j1, j2, j3], [cuarto(eco(m1, 3, .22, 3500), .9, .16), m2 * trem, cuarto(m3, .8, .2)]

# ── TRAPSOUL ── 70 BPM, La menor: Fmaj7 | Em7 | Dm9 | Am9. 808 largo, hats que redoblan y mucho espacio
def trapsoul():
    b1, b2, b3 = nuevo(), nuevo(), nuevo(); bom = lambda: kick(.32, 170, 45, .1, .35); caja = lambda: snare(.4, 210, .12, 9500, .5); tic = lambda: hat(.011, 8200)
    redoble = lambda s, n, de: [(s + i * de, .45 + .5 * i / n) for i in range(n)]
    pinta(b1, bom, lambda b: [0, 7] if b % 2 == 0 else [0, 6, 11]); pinta(b1, caja, [4, 12], .7); pinta(b1, tic, corchea, .3, .1)
    pinta(b2, bom, lambda b: [0, 3, 10] if b % 2 == 0 else [0, 7, 10]); pinta(b2, caja, [4, 12], .7); pinta(b2, lambda: clap(.08), [4, 12], .5)
    pinta(b2, tic, lambda b: [(s, 1 if s % 4 == 0 else .7) for s in range(16) if not (b % 2 == 0 and s in (14, 15)) and not (b % 2 and s in (6, 7, 14, 15))] + (redoble(14, 6, 1 / 3) if b % 2 == 0 else redoble(6, 4, .5) + redoble(14, 8, .25)), .3, .1); pinta(b2, lambda: hat(.12), lambda b: [10] if b == 1 else [], .2, -.2)
    pinta(b3, bom, lambda b: [0, 10] if b % 2 == 0 else [0, 3, 10], .7); pinta(b3, chasquido, [4, 12], 1.7); pinta(b3, aro, lambda b: [7, 14] if b % 2 == 0 else [6, 9], .22, .35); pinta(b3, tic, lambda b: [(s, .8) for s in range(0, 16, 2)] + (redoble(13, 3, 1 / 3) if b == 3 else []), .22, -.15)
    R = [29, 28, 26, 33]
    j1 = lineas(bajo_, '808', lambda b: [(0, 9, R[b]), (10, 5.5, R[b])])
    j2 = lineas(bajo_, '808', lambda b: [(0, 6, R[b]), (7, 2.8, R[b] + 12, R[b]), (10, 5.5, R[b], R[b] + 12)])
    j3 = lineas(bajo_, '808', lambda b: [(0, 2.6, R[b]), (3, 2.6, R[b]), (7, 2, R[b]), (10, 2.6, R[b] + (7 if b % 2 else 0)), (13, 2.6, R[b])])
    A = [[57, 60, 64, 65], [55, 59, 62, 64], [53, 57, 60, 64], [55, 59, 60, 64]]; m1, m2, m3 = nuevo(), nuevo(), nuevo()
    for b, a in enumerate(A):
        acorde(m1, rhodes, a, b, 0, .8, d=3.0, rasgueo=.012, duro=.7); put(m1, rhodes(a[3] + 12, 1.6, .5), pos(b, 7), .45, .3); put(m1, rhodes(a[2] + 12, 1.6, .5), pos(b, 10), .45, -.3); put(m1, rhodes(a[1] + 12, 1.6, .5), pos(b, 13), .35, .3)
        for m in a[1:]:
            for x, pan in voces(m, 15 * S16 / SR): put(m2, x, pos(b, 0), .4, pan)
        put(m2, voces(a[3] + 12, 4 * S16 / SR)[1][0], pos(b, 10), .45, .2)
        for s, i, o in ((0, 0, 0), (2, 1, 0), (4, 3, 0), (6, 2, 0), (8, 1, 12), (10, 3, 0), (13, 2, 0)): put(m3, cuerda(a[i] + o, 2.2, 2600), pos(b, s), .9 if s % 8 == 0 else .7, .3 if i % 2 else -.3)
    return [cuarto(b1, .6, .12), cuarto(b2, .6, .1), cuarto(b3, .9, .2)], [j1, j2, j3], [cuarto(eco(m1, 3, .2, 1800), 1.8, .3), cuarto(m2, 2.2, .35), cuarto(eco(m3, 3, .28), 1.8, .35)]

# ── LO-FI ── 80 BPM, Do mayor: Dm9 | G13 | Cmaj9 | A7. Todo apagado, con casete y polvo de vinil
def lofi():
    b1, b2, b3 = nuevo(), nuevo(), nuevo(); bom = lambda: kick(.36, 120, 48, .12, .25); caja = lambda: snare(.26, 180, .07, 4800, .8); suave = lambda: hat(.02, 5200)
    pinta(b1, bom, lambda b: [0, 7, 10] if b % 2 == 0 else [0, 10]); pinta(b1, caja, [4, 12], .7); pinta(b1, suave, corchea, .24, .12)
    pinta(b2, bom, lambda b: [0, 3, 10] if b % 2 == 0 else [0, 7, 10, (15, .5)]); pinta(b2, caja, [4, 12], .75); pinta(b2, caja, lambda b: [(9, .16), (15, .2)] if b % 2 else [(7, .16)], .75); pinta(b2, suave, [(s, 1 if s % 2 == 0 else .45) for s in range(16)], .22, -.12)
    pinta(b3, bom, lambda b: [0, 10] if b < 3 else [0, 6, 10]); pinta(b3, aro, [4, 12], .6); pinta(b3, shaker, [(s, 1 if s % 4 == 2 else .6) for s in range(0, 16, 2)], .4, .2); pinta(b3, aro, lambda b: [(15, .3)] if b % 2 else [], .6, -.3)
    polvo = nuevo()
    for _ in range(150): put(polvo, filt(noise(.004), 'band', [1200, 6000]), int(rng.integers(L)), rng.uniform(.02, .16) ** 1.3, rng.uniform(-.7, .7))
    b2 += polvo + vuelta(rng.normal(0, .0035, (2, L)), lambda x: filt(x, 'low', 4000))
    R = [38, 31, 36, 33]; w = [[38, 41, 45, 44], [43, 41, 38, 37], [36, 40, 43, 40], [33, 37, 40, 37]]
    j1 = lineas(bajo_, 'redondo', lambda b: [(0, 7, R[b]), (10, 5, R[b])])
    j2 = lineas(bajo_, 'contra', lambda b: [(i * 4, 3.5, m) for i, m in enumerate(w[b])])
    j3 = lineas(bajo_, 'redondo', lambda b: [(0, 3, R[b]), (3, 2.5, R[b] + 7), (7, 2, R[b] + 12), (10, 3, R[b]), (14, 1.8, R[b] + 7)])
    A = [[53, 57, 60, 64], [53, 57, 59, 64], [52, 55, 59, 62], [55, 58, 61, 64]]; m1, m2, m3 = nuevo(), nuevo(), nuevo()
    for b, a in enumerate(A):
        acorde(m1, piano, a, b, 0, .8, rasgueo=.014); acorde(m1, piano, a, b, 7, .5, rasgueo=.01, d=1.2); put(m1, piano(a[3] + 12, 1.4), pos(b, 11), .55, .25); put(m1, piano(a[2] + 12, 1.4), pos(b, 14), .45, .25)
        acorde(m2, cuerda, a, b, 0, .8, .22, rasgueo=.022, corte=2200); acorde(m2, cuerda, a[1:], b, 6, .55, .22, rasgueo=.012, d=.6, corte=2200); acorde(m2, cuerda, a, b, 10, .65, .22, rasgueo=.018, d=1.2, corte=2200)
        acorde(m3, rhodes, a, b, 0, .5, d=2.6, duro=.5)
        for s, i in ((2, 3), (5, 2), (8, 1), (11, 3), (14, 2)): put(m3, vibra(a[i] + 12, 1.5), pos(b, s), .55, .3 if i % 2 else -.3)
    casete = lambda b, c: vuelta(cinta(b), lambda x: filt(x, 'low', c))
    return [vuelta(b, lambda x: filt(x, 'low', 8500)) for b in (b1, b2, b3)], [j1, j2, j3], [casete(cuarto(m1, .7, .15), 3400), casete(cuarto(m2, .7, .15), 3800), casete(eco(m3, 3, .2), 3600)]

if __name__ == '__main__':
    for e in sys.argv[2:] or ESTILOS:
        ajusta(e); dst = os.path.join(sys.argv[1], e); os.makedirs(dst, exist_ok=True)
        for fila, piezas, pico, sat in zip(('bateria', 'bajo', 'melodia'), globals()[e](), (.5, .42, .5), (1.3, 1.0, 1.1)):
            for k, b in enumerate(piezas): guarda(b, f'{fila}-{k + 1}', dst, pico, sat)
        print(e, BPM, 'BPM, 9 loops de', L / SR, 's')
