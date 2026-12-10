"use client";

import type { MusicSettings } from "@api/modules/settings/types/settings.type";
import { Check, Music } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { saveSetting } from "@/app/actions/admin";
import { InstrumentWidget } from "@/components/music/instrument-widget";
import { INSTRUMENTS, instrumentSrc } from "@/components/music/instruments";
import { useAudio } from "@/components/music/use-audio";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/overlay";
import { musicColors } from "@/lib/music-look";
import { cn } from "@/lib/utils";
import { parseAudioLink, parseImageLink } from "@/lib/validators/music";

import { ColorChoice, Section, Segmented, Switch } from "./music-editor-ui";
import { MONTH_DAY, YoutubeFields, YoutubePreview } from "./music-youtube-fields";

/**
 * หลังบ้าน → เพลงประกอบหน้าร้าน (/admin/settings/music)
 * ซ้าย = ตั้งค่า · ขวา = พรีวิวมุมจอหน้าร้าน (ติดจอตอนเลื่อน) กดเล่น/พักได้จริง
 *   แหล่ง "file": ชื่อเพลง + ลิงก์ไฟล์เสียง (MP3/OGG) + เครื่องดนตรี 6 แบบ (components/music/instruments.ts)
 *       ช่องลิงก์ว่าง → พรีวิวเล่นทำนองกล่องดนตรีตัวอย่าง (components/music/demo-melody.ts) เฉพาะหน้านี้
 *   แหล่ง "youtube": รายการเพลง/แบบกล่อง/เทศกาล (music-youtube-fields.tsx)
 *   ใช้ร่วม: หน้าที่แสดง ตำแหน่ง ระดับเสียงเริ่มต้น วนซ้ำ
 * ทดลองในพรีวิวไม่กระทบหน้าร้าน → กด "บันทึก" ถึงจะส่ง saveSetting("music") → API PUT /admin/settings/music
 *   ตรวจด้วย settingSchemas.music (varinzxify-api/src/modules/settings/dtos/settings.dto.ts)
 * หน้าร้านแสดงที่ components/music/music-dock.tsx
 */

const DEFAULTS: MusicSettings = {
    enabled: false,
    source: "youtube",
    audio_url: null,
    audio_title: "",
    instrument: "gramophone",
    floating_notes: true,
    tint: "theme",
    pages: "all",
    style: "vinyl",
    autoplay: true,
    cover_path: null,
    cover_url: null,
    note_color: "theme",
    disc_color: "theme",
    position: "bottom-left",
    default_volume: 25,
    loop: true,
    shuffle: false,
    playlist: [],
    festive: [],
};

const PAGE_OPTIONS = [
    { value: "all", label: "ทุกหน้า" },
    { value: "home", label: "หน้าแรก" },
    { value: "shop", label: "สินค้า & หมวดหมู่" },
] as const;

export default function MusicEditor({ value }: { value: Partial<MusicSettings> }) {
    const router = useRouter();
    const initial = (): MusicSettings => ({ ...DEFAULTS, ...value });
    const [state, setState] = useState(initial);
    const [pending, start] = useTransition();
    const set = <K extends keyof MusicSettings>(key: K, v: MusicSettings[K]) => setState((s) => ({ ...s, [key]: v }));

    const fileMode = state.source === "file";
    const dirty = JSON.stringify(state) !== JSON.stringify(initial());
    const badDates = state.festive.some((f) => !MONTH_DAY.test(f.from) || !MONTH_DAY.test(f.to));
    const badCover = Boolean(state.cover_url) && !parseImageLink(state.cover_url ?? "");
    const badAudio = Boolean(state.audio_url) && !parseAudioLink(state.audio_url ?? "");
    const blocked = fileMode ? badAudio : badDates || badCover;
    const empty = fileMode
        ? !state.audio_url
        : state.playlist.length === 0 && state.festive.every((f) => f.playlist.length === 0);

    const save = () =>
        start(async () => {
            const r = await saveSetting("music", state);
            toast.result(r, "บันทึกแล้ว — หน้าร้านใช้ค่าใหม่ทันที");
            if (r.ok) router.refresh();
        });

    return (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
            <div className="flex min-w-0 flex-col gap-5">
                {/* เปิด/ปิดทั้งระบบ */}
                <section className="flex items-center gap-4 rounded-2xl border border-border bg-card p-5">
                    <span
                        className={cn(
                            "grid size-11 shrink-0 place-items-center rounded-xl transition",
                            state.enabled ? "bg-primary/12 text-primary" : "bg-muted text-muted-foreground",
                        )}
                        aria-hidden="true"
                    >
                        <Music className="size-5" />
                    </span>
                    <Switch
                        className="flex-1"
                        label="แสดงกล่องเพลงบนหน้าร้าน"
                        hint={
                            state.enabled ? "เปิดอยู่ — ปุ่มเพลงขึ้นหลังหน้าเว็บโหลดเสร็จ ไม่ทำให้เว็บช้า" : "ปิดอยู่ — ลูกค้าจะไม่เห็นปุ่มเพลง"
                        }
                        checked={state.enabled}
                        onChange={(v) => set("enabled", v)}
                    />
                </section>

                <Section title="แหล่งเพลง" hint="เลือกได้ 1 แบบ · ค่าของอีกแบบยังเก็บไว้ สลับกลับได้">
                    <Segmented
                        label="ใช้เพลงจาก"
                        value={state.source}
                        onChange={(v) => set("source", v)}
                        options={[
                            { value: "file", label: "ลิงก์ไฟล์เสียง", hint: "MP3/OGG · เบา · ไม่มีวิดีโอ" },
                            { value: "youtube", label: "YouTube", hint: "หลายเพลง · วิดีโอเด้งตอนเล่น" },
                        ]}
                    />
                </Section>

                {fileMode ? (
                    <>
                        <Section title="เพลง" hint="ลูกค้ากดเล่นเอง (เบราว์เซอร์ไม่ให้เล่นเสียงก่อนลูกค้าแตะ)">
                            <label className="block space-y-1.5 text-sm">
                                <span className="font-medium">ชื่อเพลง</span>
                                <Input
                                    value={state.audio_title}
                                    maxLength={80}
                                    placeholder="เช่น Lavender Nights"
                                    onChange={(e) => set("audio_title", e.target.value)}
                                    className="h-10"
                                />
                            </label>
                            <label className="block space-y-1.5 text-sm">
                                <span className="font-medium">ลิงก์ไฟล์เสียง</span>
                                <Input
                                    type="url"
                                    value={state.audio_url ?? ""}
                                    placeholder="https://example.com/เพลง.mp3"
                                    aria-invalid={badAudio}
                                    onChange={(e) => set("audio_url", e.target.value.trim() || null)}
                                    className="h-10"
                                />
                                <span
                                    className={cn(
                                        "block text-xs",
                                        badAudio ? "text-destructive" : "text-muted-foreground",
                                    )}
                                >
                                    {badAudio
                                        ? "ลิงก์ไม่ถูกต้อง — ต้องเป็นลิงก์ https:// ของไฟล์เสียงโดยตรง"
                                        : "ลิงก์ไฟล์ MP3/OGG โดยตรง · ลิงก์แชร์ Google Drive / Dropbox ใช้ได้ (ตั้งแชร์เป็นสาธารณะ) · เว้นว่าง = พรีวิวเล่นทำนองตัวอย่าง"}
                                </span>
                            </label>
                        </Section>

                        <Section title="เครื่องดนตรี" hint="ลายเส้นวินเทจพื้นโปร่งใส · ปุ่มบนหน้าร้าน 58px">
                            <div
                                className="grid grid-cols-2 gap-3 sm:grid-cols-3"
                                role="radiogroup"
                                aria-label="เครื่องดนตรี"
                            >
                                {INSTRUMENTS.map((ins) => {
                                    const on = state.instrument === ins.key;
                                    return (
                                        <button
                                            key={ins.key}
                                            type="button"
                                            role="radio"
                                            aria-checked={on}
                                            onClick={() => set("instrument", ins.key)}
                                            className={cn(
                                                "group relative flex flex-col items-center gap-1.5 rounded-xl border p-3 text-center transition",
                                                on
                                                    ? "border-primary bg-primary/5 ring-2 ring-primary/25"
                                                    : "border-border hover:border-primary/40 hover:bg-muted/40",
                                            )}
                                        >
                                            {on && (
                                                <Check
                                                    className="absolute right-2 top-2 size-4 text-primary"
                                                    aria-hidden="true"
                                                />
                                            )}
                                            {/* eslint-disable-next-line @next/next/no-img-element -- รูปเล็กใน public/music/ */}
                                            <img
                                                src={instrumentSrc(ins.key)}
                                                alt=""
                                                width={72}
                                                height={72}
                                                loading="lazy"
                                                className="size-[4.5rem] object-contain transition group-hover:-translate-y-0.5"
                                            />
                                            <span className="text-sm font-medium">{ins.label}</span>
                                            <span className="text-[11px] leading-snug text-muted-foreground">
                                                {ins.hint}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                            <ColorChoice
                                label="สีปุ่มเพลง"
                                value={state.tint}
                                options={[["theme", "ตามธีมร้าน"]]}
                                onChange={(v) => set("tint", v)}
                            />
                            <Switch
                                label="โน้ตลอยขณะเล่นเพลง"
                                hint="♪ ♫ ลอยขึ้นทีละตัวแล้วจาง · ปิดเองถ้าเครื่องลูกค้าตั้งลดการเคลื่อนไหว"
                                checked={state.floating_notes}
                                onChange={(v) => set("floating_notes", v)}
                            />
                        </Section>
                    </>
                ) : (
                    <YoutubeFields state={state} set={set} />
                )}

                <Section title="การแสดงผล">
                    <Segmented
                        label="หน้าที่แสดง"
                        value={state.pages}
                        onChange={(v) => set("pages", v)}
                        options={PAGE_OPTIONS}
                    />
                    <Segmented
                        label="ตำแหน่งปุ่ม"
                        value={state.position}
                        onChange={(v) => set("position", v)}
                        options={[
                            { value: "bottom-left", label: "ซ้ายล่าง", hint: "แนะนำ" },
                            { value: "bottom-right", label: "ขวาล่าง", hint: "เหนือปุ่มติดต่อ" },
                        ]}
                    />
                    <label className="block space-y-2 text-sm">
                        <span className="flex justify-between font-medium">
                            ระดับเสียงเริ่มต้น
                            <span className="tabular-nums text-muted-foreground">{state.default_volume}%</span>
                        </span>
                        <input
                            type="range"
                            min={0}
                            max={100}
                            value={state.default_volume}
                            onChange={(e) => set("default_volume", Number(e.target.value))}
                            className="w-full accent-primary"
                        />
                        <span className="block text-xs text-muted-foreground">
                            ลูกค้าปรับเองได้ และเว็บจำค่าไว้ในเครื่องลูกค้า
                        </span>
                    </label>
                    <Switch
                        label={fileMode ? "เล่นวนเมื่อเพลงจบ" : "วนซ้ำเมื่อเล่นครบทุกเพลง"}
                        checked={state.loop}
                        onChange={(v) => set("loop", v)}
                    />
                </Section>
            </div>

            {/* พรีวิว + ปุ่มบันทึก (ติดจอบนคอม) */}
            <aside className="flex flex-col gap-3 lg:sticky lg:top-20 lg:self-start">
                <section className="rounded-2xl border border-border bg-card p-4">
                    <header className="mb-3 flex items-center justify-between gap-2">
                        <h2 className="text-[15px] font-semibold tracking-tight">พรีวิวหน้าร้าน</h2>
                        <span
                            className={cn(
                                "rounded-full px-2 py-0.5 text-[11px] font-medium",
                                state.enabled ? "bg-success/15 text-success" : "bg-muted text-muted-foreground",
                            )}
                        >
                            {state.enabled ? "เปิดอยู่" : "ปิดอยู่"}
                        </span>
                    </header>
                    <Stage state={state} />
                    <p className="mt-3 text-xs text-muted-foreground">
                        {fileMode
                            ? "กดปุ่มเครื่องดนตรีเพื่อเปิดแผง แล้วลองเล่น/พักได้ · ยังไม่มีผลกับหน้าร้านจนกว่าจะกดบันทึก"
                            : "ตอนเล่นจะมีวิดีโอเล็กเด้งเหนือปุ่ม · กดหยุดหรือปิดวิดีโอ = กลับเป็นปุ่มเล็ก"}
                    </p>
                </section>

                <div className="sticky bottom-4 space-y-2 rounded-2xl border border-border bg-card/95 p-4 shadow-md backdrop-blur lg:static lg:shadow-none">
                    <Button
                        type="button"
                        className="w-full"
                        loading={pending}
                        disabled={!dirty || blocked}
                        onClick={save}
                    >
                        {dirty ? "บันทึก" : "บันทึกแล้ว"}
                    </Button>
                    {!fileMode && badDates && (
                        <p className="text-xs text-destructive">วันที่ช่วงเทศกาลต้องเป็นรูปแบบ MM-DD เช่น 12-25</p>
                    )}
                    {blocked && fileMode && <p className="text-xs text-destructive">แก้ลิงก์ไฟล์เสียงก่อนบันทึก</p>}
                    {state.enabled && empty && (
                        <p className="text-xs text-warning">
                            {fileMode
                                ? "ยังไม่ใส่ลิงก์ไฟล์เสียง — ปุ่มเพลงจะยังไม่แสดงบนหน้าร้าน"
                                : "ยังไม่มีเพลง — กล่องเพลงจะไม่แสดงจนกว่าจะเพิ่มเพลง"}
                        </p>
                    )}
                </div>
            </aside>
        </div>
    );
}

/** เวทีจำลองหน้าร้าน: โครงหน้าเว็บจางๆ + ปุ่มเพลงที่มุมตามตำแหน่ง */
function Stage({ state }: { state: MusicSettings }) {
    const right = state.position === "bottom-right";
    return (
        <div
            className={cn(
                "relative h-80 overflow-hidden rounded-xl border border-border bg-background",
                !state.enabled && "opacity-60",
            )}
        >
            {/* โครงหน้าเว็บ (ตกแต่ง) */}
            <div className="space-y-2 p-3" aria-hidden="true">
                <div className="flex items-center gap-2">
                    <span className="size-5 rounded-md bg-muted" />
                    <span className="h-2 w-16 rounded-full bg-muted" />
                    <span className="ms-auto h-2 w-8 rounded-full bg-muted" />
                </div>
                <div className="h-20 rounded-lg bg-muted/70" />
                <div className="grid grid-cols-3 gap-2">
                    <span className="h-14 rounded-lg bg-muted/60" />
                    <span className="h-14 rounded-lg bg-muted/60" />
                    <span className="h-14 rounded-lg bg-muted/60" />
                </div>
                <span className="block h-2 w-2/3 rounded-full bg-muted/70" />
            </div>
            <div className={cn("absolute bottom-3", right ? "right-3" : "left-3")}>
                {state.source === "file" ? <FilePreview state={state} /> : <YoutubePreview state={state} />}
            </div>
        </div>
    );
}

/** ปุ่มเครื่องดนตรีในพรีวิว: กดเล่นได้จริง (ตัวเล่นแยกจากหน้าร้าน ไม่จำค่าในเครื่อง) */
function FilePreview({ state }: { state: MusicSettings }) {
    const src = state.audio_url ? parseAudioLink(state.audio_url) : null;
    const audio = useAudio({
        src,
        loop: state.loop,
        defaultVolume: state.default_volume,
        remember: false,
        demo: true,
    });
    return (
        <div className="vz-music" data-playing={audio.status === "playing"} style={musicColors(state)}>
            <InstrumentWidget
                instrument={state.instrument}
                title={state.audio_title || (src ? "เพลงประจำร้าน" : "ทำนองตัวอย่าง (พรีวิว)")}
                status={audio.status}
                volume={audio.volume}
                notes={state.floating_notes}
                side={state.position === "bottom-right" ? "right" : "left"}
                onToggle={audio.toggle}
                onVolume={audio.changeVolume}
            />
        </div>
    );
}
