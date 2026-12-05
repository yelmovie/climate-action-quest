# Makes assets/audio/sfx/wrong-glide-01.mp3 (2026-12-06): one soft sine-like note gliding down F4 -> Bb3 in 0.5 s,
# so a wrong answer reads as "try again", not as a success chime. Stdlib only; ffmpeg encodes the MP3.
#   python3 scripts/make-wrong-cue.py out.wav && ffmpeg -i out.wav -af volume=2.4dB -ac 1 -ar 44100 -b:a 112k assets/audio/sfx/wrong-glide-01.mp3
import math, struct, sys, wave
SR, DUR, TOTAL, F0, F1, HARM = 44100, .5, .62, 349, 233, .1
out = [0.0] * int(TOTAL * SR); ph = 0.0
for i in range(int(DUR * SR)):
    t = i / SR; ph += 2 * math.pi * F0 * (F1 / F0) ** (t / DUR) / SR
    env = min(1, t / .018) * math.exp(-t * 7.5) * min(1, (DUR - t) / .03)
    out[i] = (math.sin(ph) + HARM * math.sin(2 * ph) + HARM * .4 * math.sin(3 * ph)) * env
peak = max(map(abs, out))
w = wave.open(sys.argv[1], 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
w.writeframes(b''.join(struct.pack('<h', int(x / peak * .5 * 32767)) for x in out)); w.close()
