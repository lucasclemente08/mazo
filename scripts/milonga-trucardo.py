"""Render 'Milonga del reparto', an original AI-composed, sample-free loop.

Requires Python 3, NumPy and FFmpeg. Run from the project root.
"""
import math
import subprocess
from pathlib import Path

import numpy as np


RATE = 32_000
BPM = 104
BEAT = 60 / BPM
rng = np.random.default_rng(4812)

# Bass and voicings in MIDI pitches. Meter: 2/4, with a 3+3+2 guitar pulse.
VOICINGS = {
    "Am": (45, 52, (57, 60, 64)), "E7": (40, 47, (56, 62, 64)),
    "Dm": (50, 45, (57, 62, 65)), "C": (48, 43, (55, 60, 64)),
    "F": (41, 48, (57, 60, 65)), "G": (43, 50, (55, 59, 62)),
}
HARMONY = ("Am E7 E7 Am Dm Am E7 Am "
           "C G G C F C E7 Am "
           "Dm Am E7 Am F Dm E7 Am "
           "Dm Am C G F E7 E7 Am").split()
# Motifs for the answering guitar, played over the accompaniment without bass doubling.
MOTIF = {
    0: (69, 72, 76, 74), 1: (71, 68, 64), 2: (74, 71, 68, 64),
    3: (69,), 4: (77, 76, 74, 69), 5: (72, 71, 69),
    6: (68, 71, 74), 7: (72, 69),
    8: (76, 79, 76, 72), 9: (74, 71, 67), 10: (74, 77, 74, 71),
    11: (72,), 12: (77, 81, 79, 77), 13: (76, 72, 67),
    14: (68, 71, 74), 15: (72, 69),
    16: (74, 77, 81, 77), 17: (76, 72, 69), 18: (71, 74, 76),
    19: (72, 69), 20: (77, 76, 72, 69), 21: (74, 72, 69),
    22: (68, 71, 74, 76), 23: (72, 69),
    24: (69, 74, 77, 76), 25: (72, 69, 64), 26: (67, 72, 76),
    27: (74, 71, 67), 28: (65, 69, 72, 77), 29: (76, 74, 71),
    30: (68, 71, 74, 71), 31: (69,),
}
mix = np.zeros((round(len(HARMONY) * 2 * BEAT * RATE), 2))


def place(beat, wave, amp, pan=0):
    start = round(beat * BEAT * RATE) % len(mix)
    stereo = wave[:, None] * amp * np.sqrt(np.array([1 - pan, 1 + pan]) / 2)
    tail = min(len(wave), len(mix) - start)
    mix[start:start + tail] += stereo[:tail]
    mix[:len(wave) - tail] += stereo[tail:]


def guitar(note, seconds, color):
    f = 440 * 2 ** ((note - 69) / 12)
    t = np.arange(round(seconds * RATE)) / RATE
    # Nylon-like plucks: pick-position harmonic balance and rapid damping of overtones.
    f *= 1 + rng.normal(0, 0.00038)
    signal = np.zeros_like(t)
    for h in range(1, min(15, int(13_000 / f))):
        weight = np.sin(math.pi * h * color) / (h ** 1.16)
        phase = rng.uniform(-0.19, 0.19)
        signal += weight * np.sin(2 * math.pi * h * f * t + phase) * np.exp(-t * (3.25 + h * 1.04))
    signal *= np.minimum(1, t / 0.005)
    signal += rng.normal(0, 0.020, len(t)) * np.exp(-t * 195) * (1 - np.exp(-t * 420))
    signal *= np.minimum(1, (seconds - t) / 0.055)
    return signal


def drum():
    t = np.arange(round(0.26 * RATE)) / RATE
    attack = np.minimum(1, t / 0.007)
    thump = np.sin(2 * math.pi * (50 * t + 11 * (1 - np.exp(-32 * t)) / 32))
    return attack * (thump * np.exp(-21 * t) + rng.normal(0, .12, len(t)) * np.exp(-75 * t))


for bar, key in enumerate(HARMONY):
    at = bar * 2
    root, fifth, upper = VOICINGS[key]
    for where, note, weight in ((0, root, .24), (.75, fifth, .15), (1.5, root, .17)):
        place(at + where, guitar(note, .52, .28), weight, -.18)
    for j, where in enumerate((.25, 1, 1.75)):
        notes = upper if j != 1 else upper[::-1]
        for k, note in enumerate(notes):
            place(at + where + .021 * k, guitar(note, .36, .22), (.080 - .011 * k) * (1 if j != 1 else .78), -.28)
    for beat, note in zip((.14, .63, 1.16, 1.57), MOTIF[bar]):
        place(at + beat, guitar(note, .66 if len(MOTIF[bar]) == 1 else .47, .23), .158, .28)
    if bar % 4 in (2, 3):
        place(at + 1, drum(), .038, 0)
    place(at, drum(), .029, 0)

dry = mix.copy()
for delay, gain in ((.060, .14), (.104, .11), (.175, .066), (.241, .04)):
    mix += np.roll(dry[:, ::-1], round(delay * RATE), axis=0) * gain
mix *= .27 / np.max(np.abs(mix))
pcm = np.rint(mix * 32767).astype("<i2").tobytes()
out = Path("public/audio/milonga-del-reparto.mp3")
out.parent.mkdir(parents=True, exist_ok=True)
subprocess.run(["ffmpeg", "-nostdin", "-hide_banner", "-loglevel", "error", "-y", "-f", "s16le",
                "-ar", str(RATE), "-ac", "2", "-i", "-", "-c:a", "libmp3lame", "-b:a", "48k",
                "-metadata", "title=Milonga del reparto", str(out)], input=pcm, check=True)
