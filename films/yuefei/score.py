"""Original score for the Yue Fei film. No third-party recording.

Silence is forced from 176.6s, where the picture hard-cuts to black.
"""

import numpy as np
import wave

SR = 44100
DUR = 179.40


def main(path):
    n = int(SR * DUR)
    buf = np.zeros(n, dtype=np.float64)
    rng = np.random.default_rng(12)

    def seg(t0, t1):
        i0 = max(0, int(t0 * SR))
        i1 = min(n, int(t1 * SR))
        tt = np.arange(i1 - i0) / SR
        return i0, i1, tt

    def bow(freq, t0, t1, amp, vib=4.2, att=0.08, rel=0.45):
        i0, i1, tt = seg(t0, t1)
        if i1 <= i0:
            return
        dur = max(0.05, t1 - t0)
        env = np.clip(tt / att, 0, 1) * np.clip((dur - tt) / rel, 0, 1)
        wob = 1 + 0.0045 * np.sin(2 * np.pi * vib * tt)
        wave_ = np.sin(2 * np.pi * freq * tt * wob)
        wave_ += 0.22 * np.sin(2 * np.pi * freq * 2 * tt * wob)
        buf[i0:i1] += wave_ * env * amp

    def pluck(freq, t0, dur, amp, decay=3.4):
        i0, i1, tt = seg(t0, t0 + dur)
        if i1 <= i0:
            return
        env = np.exp(-tt * decay) * np.clip(tt / 0.006, 0, 1)
        wave_ = np.sin(2 * np.pi * freq * tt)
        wave_ += 0.35 * np.sin(2 * np.pi * freq * 2 * tt) * np.exp(-tt * 6)
        buf[i0:i1] += wave_ * env * amp

    def bell(freq, t0, amp, decay=3.1):
        i0, i1, tt = seg(t0, t0 + 1.6)
        if i1 <= i0:
            return
        wave_ = np.sin(2 * np.pi * freq * tt) * np.exp(-tt * decay)
        wave_ += 0.4 * np.sin(2 * np.pi * freq * 2.71 * tt) * np.exp(-tt * (decay + 1.4))
        wave_ += 0.18 * np.sin(2 * np.pi * freq * 5.2 * tt) * np.exp(-tt * (decay + 3))
        buf[i0:i1] += wave_ * amp

    def thud(t0, amp, pitch=96):
        i0, i1, tt = seg(t0, t0 + 0.32)
        if i1 <= i0:
            return
        noise = rng.standard_normal(i1 - i0)
        noise = np.convolve(noise, np.ones(48) / 48, mode="same")
        f = pitch * np.exp(-tt * 12)
        phase = 2 * np.pi * np.cumsum(f) / SR
        env = np.exp(-tt * 9) * np.clip(tt / 0.006, 0, 1)
        buf[i0:i1] += (np.sin(phase) * 0.9 + noise * 0.22) * env * amp

    def tick(t0, amp, freq=1760):
        i0, i1, tt = seg(t0, t0 + 0.09)
        if i1 <= i0:
            return
        env = np.exp(-tt * 46) * np.clip(tt / 0.002, 0, 1)
        buf[i0:i1] += np.sin(2 * np.pi * freq * tt) * env * amp

    # Drones. Prison sour interval is intentional.
    bow(73.42, 0.0, 53.8, 0.055, vib=0.25, att=0.6, rel=1.2)
    bow(110.0, 0.3, 53.8, 0.022, vib=0.2, att=0.8, rel=1.2)
    bow(55.0, 53.8, 107.6, 0.05, vib=0.3, att=0.4, rel=0.6)
    bow(82.41, 53.9, 103.4, 0.02, vib=0.25, att=0.5, rel=0.5)
    bow(87.31, 107.7, 132.2, 0.04, vib=0.15, att=0.3, rel=1.0)
    bow(92.50, 108.2, 132.2, 0.028, vib=0.15, att=0.4, rel=1.0)
    bow(73.42, 132.2, 176.2, 0.05, vib=0.22, att=0.5, rel=1.4)
    bow(110.0, 132.5, 175.8, 0.02, vib=0.2, att=0.6, rel=1.4)

    # The question.
    bow(293.66, 0.25, 2.05, 0.07, vib=5.0, att=0.25, rel=0.3)
    bow(440.0, 1.15, 2.12, 0.04, vib=5.0, att=0.2, rel=0.25)

    # Twelve gold plaques, fast.
    for i in range(12):
        bell(1568 + (i % 3) * 80, 2.167 + i * 0.052, 0.045, decay=8)

    # Biography, pentatonic, unhurried.
    phrase = [
        (3.1, 5.6, 293.66),
        (5.6, 8.1, 329.63),
        (8.1, 10.6, 392.00),
        (10.6, 13.1, 329.63),
        (13.3, 17.4, 293.66),
        (17.6, 20.2, 329.63),
        (20.3, 23.4, 392.00),
        (23.5, 26.6, 440.00),
        (26.7, 30.6, 329.63),
    ]
    for t0, t1, freq in phrase:
        bow(freq, t0, t1, 0.07, vib=4.6, att=0.05, rel=0.28)
        bow(freq / 2, t0, t1, 0.02, vib=4.6, att=0.08, rel=0.28)

    # Discipline: a march that does not hurry.
    step = 31.1
    while step < 53.5:
        thud(step, 0.16, pitch=88)
        pluck(220.0, step + 0.02, 0.35, 0.035, decay=6)
        step += 0.84
    for t0, freq in ((33.2, 392.0), (37.8, 329.63), (42.1, 440.0), (46.4, 392.0), (50.2, 293.66)):
        bow(freq, t0, t0 + 2.4, 0.045, vib=4.4, att=0.04, rel=0.4)

    # The treaty tears.
    tick(56.15, 0.12, 980)
    tick(56.28, 0.08, 1320)
    bow(466.16, 54.2, 57.2, 0.04, vib=6, att=0.02, rel=0.2)

    # Northbound ostinato.
    ost = 57.5
    while ost < 69.1:
        pluck(196.0, ost, 0.4, 0.04, decay=5)
        pluck(293.66, ost + 0.22, 0.3, 0.025, decay=6)
        ost += 0.5

    # Yancheng. Blade ticks match the six horses.
    beat = 69.25
    while beat < 78.5:
        thud(beat, 0.22, pitch=78)
        beat += 0.47
    for when in (70.95, 72.26, 73.58, 74.71, 75.84, 76.97):
        tick(when, 0.16, 1480)
        thud(when, 0.12, pitch=140)

    # He says it is over.
    bow(440.0, 80.5, 83.2, 0.06, vib=4.8, att=0.04, rel=0.5)
    bow(392.0, 82.2, 84.8, 0.05, vib=4.5, att=0.05, rel=0.6)
    bow(329.63, 83.6, 86.6, 0.045, vib=4.2, att=0.05, rel=0.7)

    # The red field, a slow heart.
    heart = 87.25
    while heart < 91.3:
        thud(heart, 0.28, pitch=64)
        heart += 0.86

    # Hope, still pentatonic, before the court answers.
    for t0, t1, freq in (
        (92.2, 95.0, 293.66),
        (95.0, 97.6, 392.00),
        (97.6, 100.4, 440.00),
        (100.4, 103.6, 587.33),
        (103.6, 106.4, 440.00),
    ):
        bow(freq, t0, t1, 0.06, vib=4.5, att=0.04, rel=0.3)
    # The scholar cuts the line off.
    bow(293.66, 106.4, 107.55, 0.05, vib=3.5, att=0.02, rel=0.08)

    # Prison: almost no melody. Three dry hits for 莫须有.
    for when in (125.0, 125.85, 126.7):
        thud(when, 0.2, pitch=70)
        bell(311.13, when, 0.05, decay=4)

    # Rehabilitation lifts the opening phrase.
    for t0, t1, freq in (
        (132.8, 135.4, 392.00),
        (135.4, 138.2, 329.63),
        (138.4, 142.0, 293.66),
        (142.2, 146.2, 440.00),
        (146.4, 151.1, 329.63),
    ):
        bow(freq, t0, t1, 0.055, vib=4.3, att=0.06, rel=0.4)
        bow(freq * 1.5, t0 + 0.02, t1, 0.012, vib=4.3, att=0.08, rel=0.35)

    # The plaques again, slower, remembered.
    for i in range(12):
        bell(1174.66, 151.40 + i * 0.12, 0.03, decay=5)

    # Four words, then let go.
    for when, freq in ((162.2, 293.66), (166.0, 440.0), (169.8, 587.33), (173.4, 440.0)):
        bell(freq, when, 0.07, decay=2.2)
        bow(freq / 2, when, when + 2.2, 0.03, vib=3.2, att=0.02, rel=0.8)
    bow(73.42, 173.8, 176.15, 0.04, vib=0.2, att=0.1, rel=1.3)

    delay = int(0.17 * SR)
    wet = np.zeros_like(buf)
    wet[delay:] += buf[:-delay] * 0.16
    buf += wet

    buf[int(176.6 * SR) :] = 0
    peak = float(np.max(np.abs(buf))) or 1.0
    buf *= 0.78 / peak
    buf = np.tanh(buf * 1.15)
    pcm = np.clip(buf * 32000, -32767, 32767).astype(np.int16)
    with wave.open(path, "w") as handle:
        handle.setnchannels(1)
        handle.setsampwidth(2)
        handle.setframerate(SR)
        handle.writeframes(pcm.tobytes())


if __name__ == "__main__":
    main("/tmp/yuefei-score.wav")
