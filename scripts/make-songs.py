"""
สร้างเพลงในตัวของร้าน → public/music/*.mp3 (ใช้ที่ src/components/music/songs.ts)
ทำนองแต่งใหม่ทั้งหมดในไฟล์นี้ เสียงสังเคราะห์ด้วย numpy ไม่ได้ใช้เสียงหรือทำนองของใคร จึงไม่ติดลิขสิทธิ์
รันเมื่ออยากแก้/เพิ่มเพลงเท่านั้น: python3 scripts/make-songs.py (ต้องมี numpy และ ffmpeg)
"""
import pathlib, subprocess
import numpy as np

SR = 44100
OUT = pathlib.Path(__file__).resolve().parent.parent / "public" / "music"
rng = np.random.default_rng(7)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)


def tone(m, dur, kind):
    """เสียงโน้ต 1 ตัว (m = เลข MIDI)"""
    f = hz(m)
    n = int(SR * dur)
    t = np.arange(n) / SR
    s = lambda k: np.sin(2 * np.pi * f * k * t)
    if kind == "bell":  # กล่องดนตรี
        y = s(1) * np.exp(-3 * t) + 0.35 * s(2) * np.exp(-5 * t) + 0.16 * s(5.4) * np.exp(-11 * t)
    elif kind == "keys":  # เปียโนไฟฟ้านุ่มๆ
        y = np.sin(2 * np.pi * f * t + 1.1 * np.exp(-4 * t) * s(1)) * np.exp(-1.7 * t) + 0.12 * s(4) * np.exp(-9 * t)
    elif kind == "pluck":  # อูคูเลเล่
        y = sum(s(k) / k**1.4 * np.exp(-(2.6 + 1.5 * k) * t) for k in range(1, 8))
    elif kind == "marimba":
        y = s(1) * np.exp(-6 * t) + 0.3 * s(4) * np.exp(-16 * t)
    elif kind == "bass":
        y = (s(1) + 0.25 * s(2)) * np.exp(-2.2 * t)
    else:  # pad
        y = (s(1) + 0.4 * s(2.003) + 0.5 * s(0.998)) * np.minimum(1, t / 0.5) * 0.6
    a, r = int(0.004 * SR), min(n // 3, int(0.12 * SR))
    y[:a] *= np.linspace(0, 1, a)
    y[-r:] *= np.linspace(1, 0, r)
    return y


def drum(kind):
    n = int(SR * 0.22)
    t = np.arange(n) / SR
    noise = rng.standard_normal(n)
    if kind == "kick":
        return np.sin(2 * np.pi * (48 * t + 5 * (1 - np.exp(-22 * t)))) * np.exp(-14 * t)
    if kind == "snap":
        return np.diff(noise, prepend=0) * np.exp(-34 * t) * 0.35 + np.sin(2 * np.pi * 190 * t) * np.exp(-30 * t) * 0.3
    return np.diff(noise, prepend=0) * np.exp(-75 * t) * 0.3  # hat


class Song:
    """ความยาวเป็นจำนวนห้องพอดี หางเสียงที่เกินท้ายเพลงวนกลับไปต้นเพลง → เล่นวนแล้วไม่สะดุด"""

    def __init__(self, bpm, beats, swing=0.0):
        self.spb, self.swing = 60 / bpm, swing
        self.n = int(beats * self.spb * SR)
        self.y = np.zeros((self.n, 2))

    def put(self, wave, beat, vol, pan=0.0):
        if self.swing and round(beat * 2) % 2 == 1:
            beat += self.swing
        idx = (int(beat * self.spb * SR) + np.arange(len(wave))) % self.n
        for ch, g in ((0, np.sqrt((1 - pan) / 2)), (1, np.sqrt((1 + pan) / 2))):
            np.add.at(self.y[:, ch], idx, wave * vol * g)

    def line(self, text, kind, start, vol, pan=0.0, ring=1.6):
        """"72:1 -:.5 74:.5" = โน้ต:กี่จังหวะ"""
        b = start
        for tok in text.split():
            p, l = tok.split(":")
            if p != "-":
                self.put(tone(int(p), float(l) * self.spb * ring + 0.5, kind), b, vol * rng.uniform(0.88, 1), pan)
            b += float(l)
        return b

    def save(self, name, wet=0.22):
        # เสียงก้องเบาๆ (คำนวณแบบวนรอบ ให้หัวท้ายต่อกัน)
        n_ir = int(SR * 1.5)
        env = np.exp(-4.5 * np.arange(n_ir) / SR)
        out = np.zeros_like(self.y)
        for ch in (0, 1):
            ir = np.zeros(self.n)
            ir[:n_ir] = np.convolve(rng.standard_normal(n_ir), np.ones(12) / 12, "same") * env
            ir /= np.sqrt((ir**2).sum())
            out[:, ch] = self.y[:, ch] + wet * np.fft.irfft(np.fft.rfft(self.y[:, ch]) * np.fft.rfft(ir), self.n)
        out = np.tanh(out / np.abs(out).max() * 1.15) * 0.8
        pcm = (out * 32767).astype("<i2").tobytes()
        subprocess.run(
            ["ffmpeg", "-y", "-loglevel", "error", "-f", "s16le", "-ar", str(SR), "-ac", "2", "-i", "-",
             "-af", "loudnorm=I=-18:TP=-2", "-ar", str(SR), "-b:a", "112k", str(OUT / f"{name}.mp3")],
            input=pcm, check=True)
        print(name, round(self.n / SR, 1), "s")


C, Am, F, G, Em, Dm = (60, 64, 67), (57, 60, 64), (53, 57, 60), (55, 59, 62), (52, 55, 59), (50, 53, 57)
Fm7, Cm7, Dm7, G7 = (53, 57, 60, 64), (48, 52, 55, 59), (50, 53, 57, 60), (55, 59, 62, 65)
Em7, Am7 = (52, 55, 59, 62), (57, 60, 64, 67)


def fox_walk():
    """จิ้งจอกน้อยเดินเล่น: อูคูเลเล่ + กล่องดนตรี สดใส"""
    s = Song(108, 128)
    a = ["76:1 79:.5 76:.5 72:1 74:1", "76:1 74:.5 72:.5 69:2", "77:1 81:.5 79:.5 77:1 76:1", "74:1 76:.5 74:.5 71:2",
         "76:1 79:.5 76:.5 84:1 83:1", "81:1 79:.5 76:.5 72:2", "77:.5 76:.5 74:.5 72:.5 74:1 79:1", "72:3 -:1"]
    b = ["81:1.5 79:.5 77:1 81:1", "79:1.5 76:.5 72:2", "77:1.5 76:.5 74:1 77:1", "76:1 79:1 84:2",
         "81:1.5 79:.5 77:1 81:1", "79:1 76:1 72:1 76:1", "74:.5 76:.5 77:.5 79:.5 81:1 83:1", "84:3 -:1"]
    ca, cb = [C, Am, F, G, C, Am, F, C], [F, C, Dm, C, F, Am, G, C]
    for part, (mel, ch, voice) in enumerate([(a, ca, "marimba"), (a, ca, "bell"), (b, cb, "bell"), (a, ca, "bell")]):
        for bar in range(8):
            at = part * 32 + bar * 4
            s.line(mel[bar], voice, at, 0.42, 0.15)
            if part == 3:
                s.line(mel[bar], "marimba", at, 0.2, -0.3)
            chord = ch[bar]
            s.put(tone(chord[0] - 12, 1.1, "bass"), at, 0.42)
            s.put(tone(chord[2] - 24 + 12, 0.8, "bass"), at + 2, 0.28)
            for k, off in enumerate((0.0, 1.0, 1.5, 2.5, 3.0, 3.5)):
                for j, p in enumerate(chord):
                    s.put(tone(p + 12, 0.7, "pluck"), at + off + j * 0.02, 0.1 if k else 0.13, -0.35)
            if part:
                for q in range(4):
                    s.put(drum("snap" if q % 2 else "kick"), at + q, 0.16 if q % 2 else 0.4)
                    s.put(drum("hat"), at + q + 0.5, 0.14, 0.4)
    s.save("fox-walk")


def cozy_cafe():
    """คาเฟ่ยามบ่าย: โลไฟนุ่มๆ"""
    s = Song(76, 96, swing=0.09)
    prog = [Fm7, Em7, Dm7, Cm7, Fm7, Em7, Dm7, G7]
    mel = ["-:.5 72:.5 76:1 79:1 76:1", "74:1.5 71:.5 67:2", "-:.5 69:.5 72:1 77:1 76:1", "72:3 -:1",
           "-:.5 81:.5 79:1 76:1 72:1", "74:1 76:.5 74:.5 71:2", "69:1 72:.5 74:.5 76:1 74:1", "71:2 -:2"]
    for part in range(3):
        for bar in range(8):
            at = part * 32 + bar * 4
            ch = prog[bar]
            for off, v in ((0, 0.2), (1.5, 0.13), (2.5, 0.14)):
                for j, p in enumerate(ch):
                    s.put(tone(p + 12 if p < 52 else p, 2.2, "keys"), at + off + j * 0.015, v, -0.2)
            s.put(tone(ch[0] - 12, 1.7, "bass"), at, 0.5)
            s.put(tone(ch[0] - 12, 0.7, "bass"), at + 2.5, 0.34)
            if part != 0:
                s.line(mel[bar], "bell" if part == 2 else "keys", at, 0.24 if part == 2 else 0.34, 0.25)
            for q in range(4):
                s.put(drum("snap" if q % 2 else "kick"), at + q, 0.24 if q % 2 else 0.55)
                s.put(drum("hat"), at + q, 0.07, 0.3)
                s.put(drum("hat"), at + q + 0.5, 0.1, 0.3)
    s.save("cozy-cafe", 0.28)


def star_dream():
    """ฝันใต้แสงดาว: กล่องดนตรีวอลซ์ ช้าหวาน"""
    s = Song(96, 96)
    a = ["79:2 76:1", "77:1 76:1 72:1", "74:2 69:1", "71:2 -:1", "72:1 76:1 79:1", "84:2 79:1", "77:1 76:1 74:1", "72:2 -:1"]
    b = ["81:2 77:1", "79:1 76:1 72:1", "77:2 74:1", "76:2 -:1", "81:2 84:1", "83:1 79:1 76:1", "77:1 74:1 71:1", "72:2 -:1"]
    ca, cb = [C, Am, Dm, G, C, Em, F, C], [F, C, Dm, C, F, Em, G, C]
    for part, (mel, ch) in enumerate([(a, ca), (b, cb), (a, ca), (b, cb)]):
        for bar in range(8):
            at = part * 24 + bar * 3
            c = ch[bar]
            s.line(mel[bar], "bell", at, 0.42, 0.1, ring=2.2)
            if part >= 2:
                s.line(mel[bar], "keys", at, 0.14, -0.2)
            s.put(tone(c[0] - 12, 2.0, "keys"), at, 0.26, -0.1)
            for k in (1, 2):
                for p in c[1:]:
                    s.put(tone(p + 12, 1.2, "bell"), at + k, 0.09, -0.35)
            for p in c:
                s.put(tone(p, 3 * s.spb + 0.6, "pad"), at, 0.05, 0.3)
    s.save("star-dream", 0.34)


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    fox_walk()
    cozy_cafe()
    star_dream()
