"""Original score for the 15-second sample. No third-party recording."""

import math
import struct
import wave

SR = 44100
DUR = 15.0
N = int(SR * DUR)


def main(path):
    samples = [0.0] * N

    def add(freq, t0, t1, amp, attack=0.02, release=0.08):
        i0 = max(0, int(t0 * SR))
        i1 = min(N, int(t1 * SR))
        span = max(1, i1 - i0)
        for i in range(i0, i1):
            local = (i - i0) / SR
            env = 1.0
            if local < attack:
                env = local / attack
            remain = (i1 - i) / SR
            if remain < release:
                env *= remain / release
            samples[i] += math.sin(2 * math.pi * freq * (i / SR)) * amp * env

    add(110.0, 0.0, 15.0, 0.06, attack=0.5, release=0.8)
    add(164.81, 0.4, 15.0, 0.028, attack=1.0, release=0.8)
    add(220.0, 3.3, 15.0, 0.018, attack=1.4, release=0.6)

    rise_end = int(2.42 * SR)
    for i in range(rise_end):
        t = i / SR
        u = t / 2.42
        freq = 311.13 + (830.61 - 311.13) * u * u
        env = math.sin(u * math.pi) * 0.045
        samples[i] += math.sin(2 * math.pi * freq * t) * env

    add(830.61, 2.38, 3.5, 0.09, attack=0.008, release=0.7)
    add(1244.51, 2.38, 3.15, 0.03, attack=0.008, release=0.35)

    melody = [
        (8.15, 9.0, 587.33),
        (9.0, 9.85, 698.46),
        (9.85, 10.7, 880.0),
        (10.7, 11.6, 783.99),
        (11.6, 12.55, 659.25),
        (12.55, 13.5, 698.46),
        (13.5, 15.0, 587.33),
    ]
    for t0, t1, freq in melody:
        add(freq, t0, t1, 0.1, attack=0.025, release=0.14)
        add(freq * 2, t0, t1, 0.018, attack=0.04, release=0.1)

    t = 8.12
    while t < 14.95:
        add(220.0, t, t + 0.07, 0.055, attack=0.004, release=0.03)
        add(660.0, t, t + 0.04, 0.016, attack=0.004, release=0.02)
        t += 0.27

    peak = max(abs(s) for s in samples) or 1.0
    gain = 0.72 / peak
    frames = bytearray()
    for s in samples:
        v = math.tanh(s * gain * 1.15)
        frames += struct.pack("<h", max(-32767, min(32767, int(v * 32000))))

    with wave.open(path, "w") as handle:
        handle.setnchannels(1)
        handle.setsampwidth(2)
        handle.setframerate(SR)
        handle.writeframes(frames)


if __name__ == "__main__":
    main("/tmp/hours-score.wav")
