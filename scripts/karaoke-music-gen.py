# 🎤 Rx Karaoke · placeholder backing tracks (no voice), our own simple chords on the song's own beat grid
# (public/karaoke-songs.js: bpm, intro bars, bars a line, outro bars). Drums + bass + pad + a soft pluck, mono 44.1 kHz,
# loudness -16 LUFS like the BGM files. The owner listens before ship; a real arrangement can replace a file 1:1 later
# as long as it keeps the same BPM and length.
# python scripts/karaoke-music-gen.py   (needs numpy + ffmpeg on PATH)
import numpy as np, subprocess, os, sys, tempfile, wave

SR = 44100
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'karaoke')
# id: bpm, intro bars, bars a line, outro bars, key root (MIDI), progression (scale degrees, one chord a bar)
SONGS = {
    'label':  (96, 2, 4, 0, 60, [1, 5, 6, 4]),
    'course': (112, 4, 4, 2, 62, [1, 4, 5, 1, 6, 4, 5, 5]),
    'ask':    (84, 2, 3, 1, 65, [1, 6, 2, 5]),
}
MAJOR = [0, 2, 4, 5, 7, 9, 11]

def hz(m): return 440.0 * 2 ** ((m - 69) / 12.0)

def chord(root, deg):
    i = deg - 1
    notes = [root + MAJOR[(i + k) % 7] + 12 * ((i + k) // 7) for k in (0, 2, 4)]
    return notes

def env(n, a, r):
    e = np.ones(n)
    na, nr = int(a * SR), int(r * SR)
    if na: e[:na] = np.linspace(0, 1, na)
    if nr: e[-nr:] *= np.linspace(1, 0, nr)
    return e

def tone(f, dur, kind='sine', a=0.01, r=0.1, decay=None):
    n = int(dur * SR); t = np.arange(n) / SR
    if kind == 'sine': w = np.sin(2 * np.pi * f * t)
    elif kind == 'tri': w = 2 / np.pi * np.arcsin(np.sin(2 * np.pi * f * t))
    else: w = np.sign(np.sin(2 * np.pi * f * t)) * 0.5 + np.sin(2 * np.pi * f * t) * 0.5
    w *= env(n, a, min(r, dur / 2))
    if decay: w *= np.exp(-t / decay)
    return w

def add(buf, x, at):
    i = int(at * SR)
    if i >= len(buf): return
    x = x[:len(buf) - i]; buf[i:i + len(x)] += x

def kick():
    n = int(.25 * SR); t = np.arange(n) / SR
    f = 50 + 90 * np.exp(-t / .03)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / .12)

def noise(d, dec, seed):
    rng = np.random.default_rng(seed); n = int(d * SR); t = np.arange(n) / SR
    x = rng.standard_normal(n) * np.exp(-t / dec)
    return np.diff(x, prepend=0)   # brighter

def song(key):
    bpm, intro, bars, outro, root, prog = SONGS[key]
    beat = 60.0 / bpm; nbar = intro + 8 * bars + outro
    total = nbar * 4 * beat
    buf = np.zeros(int(round(total * SR)) + 1)
    K, S, H = kick(), noise(.18, .05, 1) * .5, noise(.05, .012, 2) * .25
    for b in range(nbar):
        deg = prog[b % len(prog)]; ch = chord(root, deg); t0 = b * 4 * beat
        first = b < intro; last = b >= nbar - outro
        # pad: the whole bar
        for m in ch: add(buf, tone(hz(m), 4 * beat, 'tri', a=.25, r=.6) * .06, t0)
        # bass: root on 1 and 3, fifth on the "and" of 4
        add(buf, tone(hz(ch[0] - 24), beat * 1.8, 'sine', a=.005, r=.15) * .32, t0)
        add(buf, tone(hz(ch[0] - 24), beat * 1.4, 'sine', a=.005, r=.15) * .28, t0 + 2 * beat)
        add(buf, tone(hz(ch[2] - 24), beat * .45, 'sine', a=.005, r=.1) * .2, t0 + 3.5 * beat)
        for k in range(4):
            tb = t0 + k * beat
            if not (last and b == nbar - 1 and k > 0):
                if k in (0, 2): add(buf, K * .55, tb)
                if k in (1, 3) and not first: add(buf, S, tb)
            for h in (0, .5):
                if not (last and b == nbar - 1): add(buf, H * (1 if h == 0 else .6), tb + h * beat)
        # pluck: an arpeggio on eighths (not in the intro's first bar), up then down
        if not (first and b == 0):
            arp = [ch[0], ch[1], ch[2], ch[0] + 12, ch[2], ch[1], ch[0] + 12, ch[2]]
            for k, m in enumerate(arp): add(buf, tone(hz(m + 12), beat * .5, 'sq', a=.003, r=.05, decay=.18) * .05, t0 + k * beat * .5)
    # an end chord ring
    add(buf, sum(tone(hz(m), 1.2, 'tri', a=.01, r=1.0) for m in chord(root, 1)) * .08, total - 1.25)
    buf = buf[:int(round(total * SR))]
    buf /= max(1e-9, np.abs(buf).max())
    buf = np.tanh(buf * 4.0) / np.tanh(4.0) * .8   # a soft limit, so -16 LUFS fits under the -1.5 dB true peak
    return buf, total

def main():
    os.makedirs(ROOT, exist_ok=True)
    for key in (sys.argv[1:] or SONGS):
        x, total = song(key)
        tmp = os.path.join(tempfile.gettempdir(), 'kar-' + key + '.wav')
        with wave.open(tmp, 'wb') as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype('<i2').tobytes())
        out = os.path.join(ROOT, key + '.mp3')
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tmp, '-af', 'loudnorm=I=-15.4:TP=-2:LRA=7,alimiter=limit=0.7:attack=2:release=40:level=false', '-ar', '44100', '-ac', '1', '-b:a', '96k', out], check=True)
        os.remove(tmp)
        print(key, round(total, 2), 's ->', out)

if __name__ == '__main__': main()
