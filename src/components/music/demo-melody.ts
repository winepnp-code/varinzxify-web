/**
 * ทำนองกล่องดนตรีตัวอย่าง (Web Audio) — ใช้เฉพาะพรีวิวหลังบ้านตอนยังไม่ใส่ลิงก์ไฟล์เสียง
 * โหลดแบบ dynamic import จาก use-audio.ts → ไม่ติดไปกับโค้ดหน้าร้าน
 * คืนฟังก์ชันหยุดเสียง
 */
// โน้ต MIDI ทีละจังหวะ (300ms) · "-" = เว้นจังหวะ
const MELODY = "72 76 79 76 74 77 81 - 79 76 74 72 71 74 72 - 69 72 76 72 67 71 74 - 72 76 79 81 79 76 72 -"
    .split(" ")
    .map((n) => (n === "-" ? null : Number(n)));

export function startMelody(volume: () => number): () => void {
    const Ctx =
        window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    let step = 0;

    // เล่นโน้ต 1 ตัว: เสียง sine เบาๆ ค่อยๆ จางแบบกล่องดนตรี
    const tone = () => {
        const pitch = MELODY[step++ % MELODY.length];
        if (pitch == null || volume() === 0) return;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const now = ctx.currentTime;
        osc.type = "sine";
        osc.frequency.value = 440 * Math.pow(2, (pitch - 69) / 12);
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(volume() * 0.0016, now + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.51);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.53);
    };

    void ctx.resume();
    tone();
    const timer = window.setInterval(tone, 300);
    return () => {
        window.clearInterval(timer);
        void ctx.close();
    };
}
