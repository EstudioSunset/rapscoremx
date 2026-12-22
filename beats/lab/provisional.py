# Loops PROVISIONALES del Beat Lab (sintetizados, sin samples de nadie). Se borran cuando lleguen los de Adn.
# python3 beats/lab/provisional.py <carpeta>   -> 9 WAV: 90 BPM, 4 compases exactos, La menor (Am7 | Fmaj7 | Dm7 | E7)
import sys, os, wave
import numpy as np
from scipy.signal import butter, sosfilt, lfilter
SR, BPM = 44100, 90
L = 4 * 240 * SR // BPM            # 470400 muestras exactas
S16 = L / 64; SW = 0.16
rng = np.random.default_rng(9)
f = lambda m: 440 * 2 ** ((m - 69) / 12)
T = lambda d: np.arange(int(d * SR)) / SR
filt = lambda x, k, fr, o=2: sosfilt(butter(o, np.array(fr) / (SR / 2), k, output='sos'), x)
noise = lambda d: rng.uniform(-1, 1, int(d * SR))
def pos(bar, s):                   # s en dieciseisavos; con swing
    return int((bar * 16 + s + (SW if s % 2 == 1 else 0)) * S16)
def put(b, x, at, v=1, pan=0):     # la cola que se pasa del final vuelve al inicio: así el loop cierra sin corte
    i = (at + np.arange(len(x))) % L
    np.add.at(b[0], i, x * v * (1 - max(0, pan))); np.add.at(b[1], i, x * v * (1 + min(0, pan)))
nuevo = lambda: np.zeros((2, L))
def guarda(b, n, dst, pico=0.5, sat=1.0):
    b = np.tanh(b / np.abs(b).max() * sat); b *= pico / np.abs(b).max()
    with wave.open(os.path.join(dst, n + '.wav'), 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((b.T * 32767).astype('<i2').tobytes())
# ── batería ──
def kick(d=.42, a=165, z=46):
    t = T(d); ph = 2 * np.pi * (z * t + (a - z) * .028 * (1 - np.exp(-t / .028)))
    x = np.sin(ph) * np.exp(-t / .13); x[:200] += filt(noise(200 / SR), 'low', 5000) * np.linspace(.6, 0, 200); return np.tanh(1.7 * x)
def snare(d=.26, seco=False):
    t = T(d); c = np.sin(2 * np.pi * (188 * t + 1.6 * (1 - np.exp(-t / .012)))) * np.exp(-t / .06)
    n = filt(noise(d), 'band', [900, 9000]) * np.exp(-t / (.055 if seco else .085)); return np.tanh(1.5 * (.7 * c + 1.1 * n))
def clap():
    x = np.zeros(int(.24 * SR))
    for k, o in enumerate((0, .011, .021)): n = filt(noise(.2), 'band', [900, 5000]) * np.exp(-T(.2) / (.008 if k < 2 else .06)); a = int(o * SR); x[a:a + len(n)] += n
    return x
def hat(d=.06, op=False): d = .3 if op else d; return filt(noise(d), 'high', 7200) * np.exp(-T(d) / (.09 if op else .016))
def bateria(k):
    b = nuevo()
    for bar in range(4):
        ks = {1: [0, 10] if bar % 2 == 0 else [0, 7, 10], 2: [0, 3, 10] if bar % 2 == 0 else [0, 6, 7, 10, 13], 3: [0, 10] if bar % 2 == 0 else [0, 3, 10]}[k]
        for s in ks: put(b, kick(), pos(bar, s), 1 if s in (0, 10) else .72)
        for s in (4, 12):
            put(b, snare(seco=k == 3), pos(bar, s), .8)
            if k == 2: put(b, clap(), pos(bar, s), .9)
        if k != 1 and bar == 3: put(b, snare(seco=True), pos(bar, 15), .28)
        for s in range(16):
            if k == 3 and s % 4 != 3 or s % 2 == 0: put(b, hat(op=(s == 14 and bar % 2 == 1)), pos(bar, s), (.34 if s % 4 == 0 else .24 if s % 2 == 0 else .15), .15)
        if k == 3 and bar in (1, 3):
            for q in range(6): put(b, hat(.03), int((bar * 16 + 14 + q / 3) * S16), .12 + .03 * q, -.2)
    return b
# ── bajo ── notas: (compás, paso, largo en pasos, midi)
def nota_bajo(m, n, tipo):
    d = n * S16 / SR; t = T(d + .05); fr = f(m); env = np.minimum(t / .006, 1) * np.where(t < d, 1, np.exp(-(t - d) / .012))
    if tipo == 3:
        ph = 2 * np.pi * (fr * t + fr * .9 * .03 * (1 - np.exp(-t / .03))); return np.tanh(2.6 * np.sin(ph) * np.exp(-t / .75)) * env
    x = np.sin(2 * np.pi * fr * t) + .34 * np.sin(4 * np.pi * fr * t) * np.exp(-t / .25) + .16 * np.sin(6 * np.pi * fr * t) * np.exp(-t / .12); return x * np.exp(-t / 1.1) * env
R = [33, 29, 38 - 12, 28]
def bajo(k):
    b = nuevo()
    for bar, r in enumerate(R):
        n = {1: [(0, 7, r), (10, 5, r)], 2: [(0, 3, r), (3, 2, r + 12), (6, 2, r + 7), (8, 2, r), (10, 3, r + 12), (13, 1, r + 10), (14, 2, r + 7)], 3: [(0, 9, r), (10, 6, r)] if bar < 3 else [(0, 6, r), (7, 3, r), (10, 6, r)]}[k]
        for s, l, m in n: put(b, nota_bajo(m if m >= 28 else m + 12 if k != 3 else m, l, k), pos(bar, s))
    return b
# ── melodía ──
AC = [[57, 60, 64, 67], [53, 57, 60, 64], [50, 53, 57, 60], [52, 56, 59, 62]]
def piano(m, d=2.2):
    t = T(d); fr = f(m); x = 0
    for h in range(1, 9): fh = fr * h * np.sqrt(1 + .0004 * h * h); x = x + np.sin(2 * np.pi * fh * t + h) * np.exp(-t * (1.1 + .55 * h) * (fr / 260) ** .5) / h ** 1.35
    x[:300] += filt(noise(300 / SR), 'low', 2500) * np.linspace(.25, 0, 300); return x * np.minimum(t / .003, 1) * np.minimum((d - t) / .1, 1)
def cuerda(m, d=1.9):              # Karplus-Strong
    n = int(round(SR / f(m) - .5)); N = int(d * SR); ex = np.zeros(N); ex[:n] = filt(rng.uniform(-1, 1, n), 'low', 3800, 1)
    a = np.zeros(n + 2); a[0] = 1; a[n] = -.4985; a[n + 1] = -.4985
    x = lfilter([1], a, ex); return filt(x, 'high', 90) * np.minimum((d - T(d)[:N]) / .15, 1)
def melodia(k):
    b = nuevo()
    for bar, ch in enumerate(AC):
        if k == 1:
            for i, m in enumerate(ch): put(b, piano(m), pos(bar, 0) + i * 260, .8, (i - 1.5) * .18)
            for s, m, v in [(6, ch[2] + 12, .55), (8, ch[1] + 12, .6), (11, ch[3] + 12, .5), (14, ch[2] + 12, .42)]: put(b, piano(m, 1.6), pos(bar, s), v, .2)
        if k == 2:
            for j, (s, i) in enumerate([(0, 0), (2, 1), (3, 2), (5, 3), (8, 2), (10, 1), (11, 3), (14, 2)]): put(b, cuerda(ch[i] + (12 if i < 1 and s else 0)), pos(bar, s), 1 if s in (0, 8) else .75, .25 if j % 2 else -.25)
            put(b, cuerda(ch[0] - 12, 2.4), pos(bar, 0), .8)
        if k == 3:
            d = 16 * S16 / SR + .25; t = T(d); e = np.minimum(t / .18, 1) * np.minimum((d - t) / .3, 1)
            for i, m in enumerate(ch[:3]):
                for det, pan in ((-.006, -.5), (.006, .5)):
                    fr = f(m) * (1 + det); x = sum(np.sin(2 * np.pi * fr * h * t + i + h) / h for h in range(1, 14)); put(b, filt(x, 'low', 780 + 120 * i) * e, pos(bar, 0), .32, pan)
            for s, m in [(0, ch[3] + 12), (3, ch[2] + 12), (6, ch[1] + 12), (10, ch[2] + 12)]:
                t2 = T(1.3); g = f(m); put(b, (np.sin(2 * np.pi * g * t2 + 1.4 * np.sin(2 * np.pi * g * 3.01 * t2) * np.exp(-t2 / .12)) * np.exp(-t2 / .34)), pos(bar, s), .3, .3)
    # eco corto, a tiempo (también da la vuelta)
    e = np.roll(b, int(3 * S16), 1)[::-1] * .22 + np.roll(b, int(6 * S16), 1) * .09
    return b + filt(np.concatenate([e, e], 1), 'low', 2600)[:, L:]
dst = sys.argv[1]; os.makedirs(dst, exist_ok=True)
for k in (1, 2, 3):
    guarda(bateria(k), f'bateria-{k}', dst, .5, 1.3); guarda(bajo(k), f'bajo-{k}', dst, .42 if k < 3 else .46); guarda(melodia(k), f'melodia-{k}', dst, .5, 1.1)
print('9 loops de', L / SR, 's')
