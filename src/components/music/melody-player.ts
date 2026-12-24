import type { MelodyDef, MelodyVoice } from "./melodies";

/**
 * ตัวเล่นเมโลดี้ในตัว (Web Audio สร้างเสียงเอง ไม่มีไฟล์) ← use-audio.ts โหลดแบบ dynamic import ตอนกดเล่นเท่านั้น
 * - ทำนองหลัก (lead) + เบส (bass) วนไม่รู้จบ · เสียงต่างกันตามเครื่องดนตรี (voice ใน melodies.ts)
 * - จองโน้ตล่วงหน้า 1.5 วิ ตามนาฬิกาเสียง → แท็บถูกซ่อน (timer ช้าลง) เพลงก็ไม่สะดุด
 * - onNote() ถูกเรียกตรงจังหวะโน้ตทำนองหลัก → ภาพเครื่องดนตรีเด้งตามโน้ต (art/instrument-art.tsx bumpArt)
 * - ctx ต้องสร้างตอนลูกค้ากด (กฎเบราว์เซอร์/Safari) → use-audio.ts สร้างให้ก่อน import ไฟล์นี้
 * คืนฟังก์ชันหยุดเสียง
 */

type Note = { pitch: number | null; len: number };

/** "72 - 74:2" → [{72,1},{null,1},{74,2}] */
function parse(line: string): Note[] {
    return line
        .split(/\s+/)
        .filter(Boolean)
        .map((t) => {
            if (t === "-") return { pitch: null, len: 1 };
            const [p, l] = t.split(":");
            return { pitch: Number(p), len: Number(l ?? 1) || 1 };
        });
}

const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

/** เล่นโน้ต 1 ตัวตามแบบเสียง: ต่อ oscillator → (filter) → gain → master */
function playNote(
    ctx: AudioContext,
    out: AudioNode,
    voice: MelodyVoice,
    pitch: number,
    at: number,
    dur: number,
    level: number,
) {
    const f = hz(pitch);
    const gain = ctx.createGain();
    gain.connect(out);
    const g = gain.gain;
    const oscs: OscillatorNode[] = [];
    const osc = (type: OscillatorType, freq: number, amount = 1) => {
        const o = ctx.createOscillator();
        o.type = type;
        o.frequency.value = freq;
        if (amount === 1) o.connect(gain);
        else {
            const part = ctx.createGain();
            part.gain.value = amount;
            o.connect(part).connect(gain);
        }
        oscs.push(o);
        return o;
    };
    let end = at + dur;

    if (voice === "chime") {
        // กล่องดนตรี: sine + เสียงระฆังสูงจางเร็ว
        osc("sine", f);
        osc("sine", f * 3, 0.18);
        end = at + 0.9;
        g.setValueAtTime(0, at);
        g.linearRampToValueAtTime(level, at + 0.008);
        g.exponentialRampToValueAtTime(0.0001, end);
    } else if (voice === "piano") {
        osc("triangle", f);
        osc("sine", f * 2, 0.25);
        end = at + Math.max(1.1, dur);
        g.setValueAtTime(0, at);
        g.linearRampToValueAtTime(level, at + 0.006);
        g.exponentialRampToValueAtTime(level * 0.35, at + 0.25);
        g.exponentialRampToValueAtTime(0.0001, end);
    } else if (voice === "strings") {
        // ไวโอลิน: sawtooth ผ่าน lowpass + vibrato · เข้าช้า ค้างตามความยาวโน้ต
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 1900;
        gain.disconnect();
        gain.connect(filter).connect(out);
        const o = osc("sawtooth", f);
        const lfo = ctx.createOscillator();
        const depth = ctx.createGain();
        lfo.frequency.value = 5.5;
        depth.gain.value = f * 0.006;
        lfo.connect(depth).connect(o.frequency);
        oscs.push(lfo);
        end = at + dur + 0.25;
        g.setValueAtTime(0, at);
        g.linearRampToValueAtTime(level * 0.55, at + 0.09);
        g.setValueAtTime(level * 0.55, at + dur);
        g.exponentialRampToValueAtTime(0.0001, end);
    } else {
        // แกรมโมโฟน (horn) / วิทยุ (radio): ผ่าน bandpass ให้เสียงแบบเครื่องเก่า
        const filter = ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.value = voice === "horn" ? 950 : 1300;
        filter.Q.value = 0.8;
        gain.disconnect();
        gain.connect(filter).connect(out);
        osc(voice === "horn" ? "triangle" : "square", f, voice === "horn" ? 1 : 0.5);
        if (voice === "horn") osc("square", f, 0.15);
        end = at + Math.max(0.5, dur * 0.9);
        g.setValueAtTime(0, at);
        g.linearRampToValueAtTime(level * 1.4, at + 0.015);
        g.exponentialRampToValueAtTime(0.0001, end);
    }

    for (const o of oscs) {
        o.start(at);
        o.stop(end + 0.05);
    }
}

export function startMelody({
    ctx,
    melody,
    volume,
    onNote,
}: {
    ctx: AudioContext;
    melody: MelodyDef;
    /** ระดับเสียง 0–100 (อ่านทุกรอบ → ปรับแถบเสียงแล้วได้ยินทันที) */
    volume: () => number;
    onNote?: () => void;
}): () => void {
    const step = melody.step / 1000;
    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);

    const tracks = [
        { notes: parse(melody.lead), i: 0, t: ctx.currentTime + 0.06, level: 0.5, lead: true },
        { notes: parse(melody.bass), i: 0, t: ctx.currentTime + 0.06, level: 0.28, lead: false },
    ];
    const timers = new Set<number>();

    // จองโน้ตที่จะเล่นใน 1.5 วิข้างหน้า
    const tick = () => {
        // ความดัง: ใช้รากที่สองของระดับเสียง → ระดับต่ำ (ค่าเริ่มต้น 25%) ยังได้ยินชัดบนลำโพงมือถือ
        // (เดิมคูณตรง 25% = 0.08 เบาจนลำโพง iPhone แทบไม่มีเสียง) · 100% = 0.45 ยังไม่แตก
        master.gain.setTargetAtTime(Math.sqrt(volume() / 100) * 0.45, ctx.currentTime, 0.05);
        const until = ctx.currentTime + 1.5;
        for (const tr of tracks) {
            if (tr.notes.length === 0) continue;
            while (tr.t < until) {
                const n = tr.notes[tr.i++ % tr.notes.length]!;
                const dur = n.len * step;
                if (n.pitch != null) {
                    playNote(ctx, master, melody.voice, n.pitch, tr.t, dur, tr.level);
                    if (tr.lead && onNote) {
                        const id = window.setTimeout(
                            () => {
                                timers.delete(id);
                                onNote();
                            },
                            Math.max(0, (tr.t - ctx.currentTime) * 1000),
                        );
                        timers.add(id);
                    }
                }
                tr.t += dur;
            }
        }
    };

    void ctx.resume();
    tick();
    const loop = window.setInterval(tick, 200);
    return () => {
        window.clearInterval(loop);
        for (const id of timers) window.clearTimeout(id);
        timers.clear();
        // ค่อยๆ เบาลงก่อนปิด กันเสียงคลิก
        master.gain.setTargetAtTime(0, ctx.currentTime, 0.04);
        window.setTimeout(() => void ctx.close(), 200);
    };
}
