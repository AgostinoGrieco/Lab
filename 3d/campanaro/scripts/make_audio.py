"""Synthesises the sound of the 8-second clip: swing, thud of the mace, the cracked bell, the step.

python3 make_audio.py out.wav impact_frame bell_hit_frame [bell_hit_frame ...]

Everything is generated here with numpy (no samples, no external assets). The frames come from the
animation itself (scene["impact_frame"], scene["bell_hits"]) so picture and sound stay in sync.
"""
import sys
import wave

import numpy as np

FPS, SR, DUR = 30, 44100, 8.0
out = sys.argv[1]
impact = int(sys.argv[2])
hits = [int(a) for a in sys.argv[3:]]
n = int(SR * DUR)
t = np.arange(n) / SR
rng = np.random.default_rng(7)
mix = np.zeros((n, 2))


def at(frame):
    return (frame - 1) / FPS


def lowpass(x, hz):
    f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(np.fft.rfft(x) / (1 + (f / hz) ** 4), len(x))


def highpass(x, hz):
    f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(np.fft.rfft(x) * (f / hz) ** 2 / (1 + (f / hz) ** 2), len(x))


def add(sig, t0, gain=1.0, pan=0.0):
    i = int(t0 * SR)
    seg = sig[: max(0, n - i)]
    mix[i:i + len(seg), 0] += seg * gain * (1 - 0.5 * max(pan, 0))
    mix[i:i + len(seg), 1] += seg * gain * (1 + 0.5 * min(pan, 0))


def bell(strength):
    """Big cracked bell: inharmonic partials, fast beating from the crack, a short rattle."""
    d = 4.2
    tt = np.arange(int(SR * d)) / SR
    prime = 174.0
    partials = [  # ratio, level, decay seconds
        (0.50, 0.55, 3.2), (1.00, 1.00, 2.4), (1.19, 0.70, 1.9), (1.50, 0.35, 1.5), (2.00, 0.60, 1.3),
        (2.51, 0.30, 0.9), (2.66, 0.28, 0.8), (3.01, 0.22, 0.7), (4.10, 0.16, 0.5), (5.43, 0.10, 0.35),
    ]
    s = np.zeros_like(tt)
    for ratio, lvl, dec in partials:
        f = prime * ratio
        for det, g in ((0.0, 1.0), (0.012, 0.6)):        # the crack splits each partial in two: beating
            s += lvl * g * np.exp(-tt / dec) * np.sin(2 * np.pi * f * (1 + det) * tt + rng.uniform(0, 6.28))
    strike = highpass(rng.standard_normal(len(tt)), 1800) * np.exp(-tt / 0.012) * 1.6      # the clapper's tick
    rattle = lowpass(rng.standard_normal(len(tt)), 3200) * np.exp(-tt / 0.16) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 87 * tt))) * 0.5
    s = (s + strike + rattle) * np.minimum(1.0, tt / 0.002)
    return s * strength


def thud():
    d = 0.9
    tt = np.arange(int(SR * d)) / SR
    f = 46 + 70 * np.exp(-tt / 0.045)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt / 0.16)
    crack = lowpass(rng.standard_normal(len(tt)), 900) * np.exp(-tt / 0.035) * 0.9
    gravel = lowpass(rng.standard_normal(len(tt)), 2500) * np.exp(-tt / 0.22) * 0.12
    return body * 1.5 + crack + gravel


def whoosh(d):
    tt = np.arange(int(SR * d)) / SR
    env = np.sin(np.pi * tt / d) ** 2
    x = rng.standard_normal(len(tt))
    return (lowpass(x, 1400) - lowpass(x, 300)) * env


def step():
    tt = np.arange(int(SR * 0.3)) / SR
    return np.sin(2 * np.pi * 70 * tt) * np.exp(-tt / 0.05) + lowpass(rng.standard_normal(len(tt)), 700) * np.exp(-tt / 0.03) * 0.5


add(whoosh(0.50), at(impact) - 0.22, 0.22, pan=-0.3)             # the swing, ends just before the hit
add(thud(), at(impact), 0.95, pan=-0.25)
for k, f in enumerate(hits):
    add(bell(1.0 * 0.62 ** k), at(f) + 0.01, 0.34, pan=0.3)
add(step(), at(impact - 2), 0.30, pan=0.1)                        # the left foot lands
add(step(), at(impact + 36), 0.16, pan=0.1)                       # and steps back
# very quiet room tone so the track is never digital silence, faded at both ends for the loop
mix[:, 0] += lowpass(rng.standard_normal(n), 400) * 0.004
mix[:, 1] += lowpass(rng.standard_normal(n), 400) * 0.004
fade = np.minimum(1.0, np.minimum(t / 0.05, (DUR - t) / 0.35))
mix *= fade[:, None]
mix = np.tanh(mix * 1.1)
mix *= 0.89 / np.abs(mix).max()
with wave.open(out, "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((mix * 32767).astype("<i2").tobytes())
print(f"AUDIO {out}: {DUR:.1f} s, {SR} Hz stereo, impact at {at(impact):.3f} s, bell at " + ", ".join(f"{at(f):.3f} s" for f in hits))
