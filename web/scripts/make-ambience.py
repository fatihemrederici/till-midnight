# Synthesizes the four ambience loops: street, work, home and home with rain.
# Writes street.wav, work.wav, home.wav and home-rain.wav to the current folder.
# Encode them as described in public/audio/README.md.
import numpy as np
from scipy import signal
from scipy.io import wavfile
SR = 44100
LOOP = 48          # seconds in the finished loop
FADE = 4           # seconds blended from the end into the start
N = (LOOP + FADE) * SR
rng = np.random.default_rng(7)
t = np.arange(N) / SR

def white(): return rng.standard_normal(N)
def brown():
    x = np.cumsum(white()); x = signal.sosfilt(signal.butter(1, 20, 'hp', fs=SR, output='sos'), x)
    return x / np.abs(x).max()
def pink():
    b = [0.049922035, -0.095993537, 0.050612699, -0.004408786]; a = [1, -2.494956002, 2.017265875, -0.522189400]
    x = signal.lfilter(b, a, white()); return x / np.abs(x).max()
def band(x, lo=None, hi=None, order=4):
    if lo and hi: sos = signal.butter(order, [lo, hi], 'bp', fs=SR, output='sos')
    elif lo: sos = signal.butter(order, lo, 'hp', fs=SR, output='sos')
    else: sos = signal.butter(order, hi, 'lp', fs=SR, output='sos')
    return signal.sosfiltfilt(sos, x)
def norm(x, peak=0.9): return x / np.abs(x).max() * peak
def bump(center, width):
    # A smooth rise and fall around a moment, used for passing cars and thunder.
    return np.exp(-0.5 * ((t - center) / width) ** 2)

def street():
    rumble = band(brown(), hi=260) * 1.0
    hiss = band(pink(), 500, 3000) * 0.10
    swell = 0.55 + 0.45 * np.sin(2 * np.pi * t / 13 + 1.1) ** 2
    cars = np.zeros(N)
    for c in rng.uniform(2, LOOP + FADE - 2, 7):
        w = rng.uniform(1.2, 2.4)
        cars += band(pink(), 150, 1600) * bump(c, w) * rng.uniform(0.25, 0.5)
    return rumble * swell + hiss + cars

def work():
    hvac = band(brown(), hi=180) * 0.8 + band(pink(), 200, 1200) * 0.18
    hum = 0.012 * np.sin(2 * np.pi * 120 * t) + 0.006 * np.sin(2 * np.pi * 240 * t)
    murmur = band(pink(), 300, 900) * (0.4 + 0.6 * np.abs(np.sin(2 * np.pi * t / 7))) * 0.08
    return hvac + hum * 40 + murmur

def home():
    room = band(brown(), hi=140) * 0.6
    fridge = (0.02 * np.sin(2 * np.pi * 50 * t) + 0.01 * np.sin(2 * np.pi * 100 * t)) * (0.7 + 0.3 * np.sin(2 * np.pi * t / 19))
    return room + fridge * 25

def rain():
    hiss = band(white(), 900, 9000) * 0.55
    body = band(pink(), 200, 2500) * 0.6
    gust = 0.7 + 0.3 * np.sin(2 * np.pi * t / 11) * np.sin(2 * np.pi * t / 17)
    drops = np.zeros(N)
    idx = rng.integers(0, N - 2000, 900)
    click = np.exp(-np.arange(600) / 60) * np.sin(2 * np.pi * 2400 * np.arange(600) / SR)
    for i in idx: drops[i:i + 600] += click * rng.uniform(0.05, 0.25)
    thunder = band(brown(), hi=110) * bump(30, 2.5) * 1.6
    return (hiss + body) * gust + band(drops, 1500, 7000) * 0.6 + thunder + home() * 0.4

def loop(x):
    # The last FADE seconds fade into the first FADE seconds, so the loop has no seam.
    f = FADE * SR; ramp = np.linspace(0, 1, f)
    head, body, tail = x[:f], x[f:-f], x[-f:]
    return np.concatenate([tail * (1 - ramp) + head * ramp, body])[: LOOP * SR]

for name, make in [("street", street), ("work", work), ("home", home), ("home-rain", rain)]:
    x = norm(loop(make()))
    wavfile.write(f"{name}.wav", SR, (x * 32767).astype(np.int16))
    print(name)
