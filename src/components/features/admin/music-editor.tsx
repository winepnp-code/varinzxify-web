"use client";

import type { MusicSettings, MusicTrack } from "@api/modules/settings/types/settings.type";
import { ArrowDown, ArrowUp, Disc3, Pause, Plus, SkipBack, SkipForward, Trash2, Volume2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { saveSetting } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { confirm, Tip, toast } from "@/components/ui/overlay";
import { cn } from "@/lib/utils";
import { parseYoutubeId } from "@/lib/validators/music";

import { AdminPreview } from "./admin-preview";

/**
 * หลังบ้าน → เพลงประจำร้าน (/admin/settings/music)
 *   - วางลิงก์ YouTube → แปลงเป็นรหัสวิดีโอ (lib/validators/music.ts) แล้วเพิ่มเข้ารายการเพลง
 *   - ระดับเสียงเริ่มต้น ตำแหน่งกล่อง วนซ้ำ/สุ่ม และเพลงช่วงเทศกาล
 * บันทึก → saveSetting("music") → API PUT /admin/settings/music
 *   ตรวจด้วย settingSchemas.music (varinzxify-api/src/modules/settings/dtos/settings.dto.ts)
 * หน้าร้านแสดงผลที่ components/layout/music-box.tsx
 */

type Festive = MusicSettings["festive"][number];

const DEFAULTS: MusicSettings = {
    enabled: false,
    position: "bottom-left",
    default_volume: 25,
    loop: true,
    shuffle: false,
    playlist: [],
    festive: [],
};

const thumb = (id: string) => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;
const MONTH_DAY = /^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

export default function MusicEditor({ value }: { value: Partial<MusicSettings> }) {
    const router = useRouter();
    const initial = (): MusicSettings => ({ ...DEFAULTS, ...value });
    const [state, setState] = useState(initial);
    const [pending, start] = useTransition();
    const dirty = JSON.stringify(state) !== JSON.stringify(initial());
    const set = <K extends keyof MusicSettings>(key: K, v: MusicSettings[K]) => setState((s) => ({ ...s, [key]: v }));
    const badDates = state.festive.some((f) => !MONTH_DAY.test(f.from) || !MONTH_DAY.test(f.to));
    const empty = state.enabled && state.playlist.length === 0 && state.festive.every((f) => f.playlist.length === 0);

    const setFestive = (i: number, patch: Partial<Festive>) =>
        set(
            "festive",
            state.festive.map((f, j) => (j === i ? { ...f, ...patch } : f)),
        );

    return (
        <div className="flex flex-col gap-5">
            <Switch
                label="เปิดกล่องเพลงบนหน้าร้าน"
                hint="ลูกค้าเปิดเว็บแล้วเพลงเล่นทันที · ถ้าเบราว์เซอร์บล็อกเสียง จะเปิดเสียงเมื่อลูกค้าแตะหน้าเว็บครั้งแรก · ลูกค้ากดหยุดเองได้"
                checked={state.enabled}
                onChange={(v) => set("enabled", v)}
            />

            <section className="space-y-3 rounded-xl border border-border bg-card p-4">
                <h2 className="font-medium">รายการเพลง</h2>
                <Playlist tracks={state.playlist} onChange={(v) => set("playlist", v)} />
            </section>

            <section className="grid gap-4 rounded-xl border border-border bg-card p-4 sm:grid-cols-2">
                <label className="space-y-2 text-sm sm:col-span-2">
                    <span className="flex justify-between font-medium">
                        ระดับเสียงเริ่มต้น <span className="tabular-nums text-muted-foreground">{state.default_volume}%</span>
                    </span>
                    <input
                        type="range"
                        min={0}
                        max={100}
                        value={state.default_volume}
                        onChange={(e) => set("default_volume", Number(e.target.value))}
                        className="w-full accent-primary"
                    />
                    <span className="block text-xs text-muted-foreground">ลูกค้าปรับเองได้ และเว็บจำค่าในเครื่องลูกค้า</span>
                </label>
                <fieldset className="space-y-2 text-sm">
                    <legend className="mb-2 font-medium">ตำแหน่งกล่องเพลง</legend>
                    {(
                        [
                            ["bottom-left", "มุมซ้ายล่าง (แนะนำ)"],
                            ["bottom-right", "มุมขวาล่าง (เหนือปุ่มติดต่อ)"],
                        ] as const
                    ).map(([key, label]) => (
                        <label key={key} className="flex cursor-pointer items-center gap-2">
                            <input
                                type="radio"
                                name="music-position"
                                checked={state.position === key}
                                onChange={() => set("position", key)}
                                className="accent-primary"
                            />
                            {label}
                        </label>
                    ))}
                </fieldset>
                <div className="space-y-2 text-sm">
                    <p className="mb-2 font-medium">การเล่น</p>
                    <label className="flex cursor-pointer items-center gap-2">
                        <input
                            type="checkbox"
                            checked={state.loop}
                            onChange={(e) => set("loop", e.target.checked)}
                            className="accent-primary"
                        />
                        วนซ้ำเมื่อเล่นครบทุกเพลง
                    </label>
                    <label className="flex cursor-pointer items-center gap-2">
                        <input
                            type="checkbox"
                            checked={state.shuffle}
                            onChange={(e) => set("shuffle", e.target.checked)}
                            className="accent-primary"
                        />
                        สุ่มลำดับเพลง
                    </label>
                </div>
            </section>

            <section className="space-y-3 rounded-xl border border-border bg-card p-4">
                <header className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <h2 className="font-medium">เพลงช่วงเทศกาล</h2>
                        <p className="text-xs text-muted-foreground">
                            วันที่อยู่ในช่วงนี้ (ทุกปี) จะเล่นเพลงชุดนี้แทนรายการปกติ · ข้ามปีได้ เช่น 12-28 ถึง 01-03
                        </p>
                    </div>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={state.festive.length >= 12}
                        onClick={() =>
                            set("festive", [...state.festive, { label: "", from: "12-15", to: "12-31", playlist: [] }])
                        }
                    >
                        <Plus className="size-4" aria-hidden="true" /> เพิ่มช่วงเทศกาล
                    </Button>
                </header>
                {state.festive.map((f, i) => (
                    <div key={i} className="space-y-3 rounded-lg border border-border p-3">
                        <div className="flex flex-wrap items-end gap-2">
                            <label className="min-w-40 flex-1 space-y-1 text-xs">
                                ชื่อเทศกาล
                                <Input
                                    value={f.label}
                                    maxLength={40}
                                    placeholder="เช่น คริสต์มาส"
                                    onChange={(e) => setFestive(i, { label: e.target.value })}
                                />
                            </label>
                            {(["from", "to"] as const).map((k) => (
                                <label key={k} className="w-28 space-y-1 text-xs">
                                    {k === "from" ? "เริ่ม (เดือน-วัน)" : "ถึง (เดือน-วัน)"}
                                    <Input
                                        value={f[k]}
                                        maxLength={5}
                                        placeholder="MM-DD"
                                        aria-invalid={!MONTH_DAY.test(f[k])}
                                        onChange={(e) => setFestive(i, { [k]: e.target.value.trim() })}
                                    />
                                </label>
                            ))}
                            <Tip content="ลบช่วงเทศกาลนี้">
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    aria-label="ลบช่วงเทศกาลนี้"
                                    onClick={async () => {
                                        if (
                                            await confirm({
                                                title: "ลบช่วงเทศกาลนี้?",
                                                description: "เพลงในช่วงนี้จะถูกลบด้วย (มีผลเมื่อกดบันทึก)",
                                                danger: true,
                                            })
                                        )
                                            set(
                                                "festive",
                                                state.festive.filter((_, j) => j !== i),
                                            );
                                    }}
                                >
                                    <Trash2 className="size-4" aria-hidden="true" />
                                </Button>
                            </Tip>
                        </div>
                        <Playlist tracks={f.playlist} onChange={(v) => setFestive(i, { playlist: v })} />
                    </div>
                ))}
            </section>

            <AdminPreview
                title="ตัวอย่างกล่องเพลงบนหน้าร้าน"
                caption="หน้าร้านใช้วิดีโอ YouTube จริงในกล่องนี้ · ไม่แสดงในหน้าหลังบ้าน"
            >
                <PreviewBox state={state} />
            </AdminPreview>

            <div className="sticky bottom-4 flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card/95 p-4 shadow-md backdrop-blur">
                <Button
                    type="button"
                    loading={pending}
                    disabled={!dirty || badDates}
                    onClick={() =>
                        start(async () => {
                            const r = await saveSetting("music", state);
                            toast.result(r, "บันทึกแล้ว — หน้าร้านใช้เพลงใหม่ทันที");
                            if (r.ok) router.refresh();
                        })
                    }
                >
                    บันทึก
                </Button>
                {badDates && <span className="text-sm text-destructive">วันที่ช่วงเทศกาลต้องเป็นรูปแบบ MM-DD เช่น 12-25</span>}
                {empty && <span className="text-sm text-warning">ยังไม่มีเพลง — กล่องเพลงจะไม่แสดงจนกว่าจะเพิ่มเพลง</span>}
            </div>
        </div>
    );
}

/** รายการเพลง: วางลิงก์เพิ่ม · แก้ชื่อ · เลื่อนลำดับ · ลบ (ใช้ทั้งรายการปกติและช่วงเทศกาล) */
function Playlist({ tracks, onChange }: { tracks: MusicTrack[]; onChange: (tracks: MusicTrack[]) => void }) {
    const [link, setLink] = useState("");
    const [title, setTitle] = useState("");
    const full = tracks.length >= 50;

    const add = () => {
        const id = parseYoutubeId(link);
        if (!id) return toast.error("ลิงก์ไม่ถูกต้อง — วางลิงก์วิดีโอ YouTube เช่น https://youtu.be/xxxxxxxxxxx");
        if (tracks.some((t) => t.video_id === id)) return toast.warning("เพลงนี้อยู่ในรายการแล้ว");
        onChange([...tracks, { video_id: id, title: title.trim().slice(0, 100) }]);
        setLink("");
        setTitle("");
    };

    const move = (i: number, step: number) => {
        const next = [...tracks];
        [next[i], next[i + step]] = [next[i + step]!, next[i]!];
        onChange(next);
    };

    return (
        <div className="space-y-3">
            {tracks.length > 0 ? (
                <ol className="space-y-2">
                    {tracks.map((t, i) => (
                        <li key={t.video_id} className="flex items-center gap-2 rounded-lg border border-border p-2">
                            <img
                                src={thumb(t.video_id)}
                                alt=""
                                className="h-10 w-[4.5rem] shrink-0 rounded-md bg-muted object-cover"
                            />
                            <Input
                                value={t.title}
                                maxLength={100}
                                placeholder="ชื่อเพลง (ไม่ใส่ก็ได้)"
                                aria-label={`ชื่อเพลงที่ ${i + 1}`}
                                onChange={(e) =>
                                    onChange(tracks.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))
                                }
                                className="h-10"
                            />
                            <Tip content="เลื่อนขึ้น">
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    disabled={i === 0}
                                    aria-label="เลื่อนขึ้น"
                                    onClick={() => move(i, -1)}
                                >
                                    <ArrowUp className="size-4" aria-hidden="true" />
                                </Button>
                            </Tip>
                            <Tip content="เลื่อนลง">
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    disabled={i === tracks.length - 1}
                                    aria-label="เลื่อนลง"
                                    onClick={() => move(i, 1)}
                                >
                                    <ArrowDown className="size-4" aria-hidden="true" />
                                </Button>
                            </Tip>
                            <Tip content="ลบเพลง">
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    aria-label="ลบเพลง"
                                    onClick={async () => {
                                        if (
                                            await confirm({
                                                title: "ลบเพลงนี้ออกจากรายการ?",
                                                description: t.title || t.video_id,
                                                danger: true,
                                            })
                                        )
                                            onChange(tracks.filter((_, j) => j !== i));
                                    }}
                                >
                                    <Trash2 className="size-4" aria-hidden="true" />
                                </Button>
                            </Tip>
                        </li>
                    ))}
                </ol>
            ) : (
                <p className="text-sm text-muted-foreground">ยังไม่มีเพลง — วางลิงก์ YouTube ด้านล่าง</p>
            )}
            <form
                className="flex flex-wrap gap-2"
                onSubmit={(e) => {
                    e.preventDefault();
                    add();
                }}
            >
                <Input
                    value={link}
                    onChange={(e) => setLink(e.target.value)}
                    placeholder="วางลิงก์ YouTube เช่น https://youtu.be/…"
                    aria-label="ลิงก์ YouTube"
                    className="h-10 min-w-56 flex-[2]"
                    disabled={full}
                />
                <Input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="ชื่อเพลง (ไม่บังคับ)"
                    aria-label="ชื่อเพลง"
                    maxLength={100}
                    className="h-10 min-w-40 flex-1"
                    disabled={full}
                />
                <Button type="submit" variant="outline" disabled={full || !link.trim()}>
                    <Plus className="size-4" aria-hidden="true" /> เพิ่มเพลง
                </Button>
            </form>
            {full && <p className="text-xs text-muted-foreground">ครบ 50 เพลงแล้ว (สูงสุด)</p>}
        </div>
    );
}

/** สวิตช์เปิด/ปิด (แบบเดียวกับ channels-editor.tsx) */
function Switch({
    label,
    hint,
    checked,
    onChange,
}: {
    label: string;
    hint?: string;
    checked: boolean;
    onChange: (v: boolean) => void;
}) {
    return (
        <label
            className={cn(
                "flex cursor-pointer items-start gap-3 rounded-xl border bg-card p-4 transition",
                checked ? "border-primary/40" : "border-border",
            )}
        >
            <span className="min-w-0 flex-1">
                <span className="block font-medium">{label}</span>
                {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
            </span>
            <input
                type="checkbox"
                role="switch"
                checked={checked}
                onChange={(e) => onChange(e.target.checked)}
                className="peer sr-only"
            />
            <span
                aria-hidden="true"
                className={cn(
                    "relative mt-1 h-6 w-11 shrink-0 rounded-full transition peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/50",
                    checked ? "bg-primary" : "bg-muted-foreground/30",
                )}
            >
                <span
                    className={cn(
                        "absolute top-0.5 size-5 rounded-full bg-white shadow transition-all",
                        checked ? "left-[1.375rem]" : "left-0.5",
                    )}
                />
            </span>
        </label>
    );
}

/** ตัวอย่างกล่องเพลง (ภาพนิ่ง ไม่เล่นเสียงในหลังบ้าน) วางตามตำแหน่งที่เลือก */
function PreviewBox({ state }: { state: MusicSettings }) {
    const first = state.playlist[0] ?? state.festive.find((f) => f.playlist.length > 0)?.playlist[0];
    return (
        <div
            className={cn(
                "relative flex h-64 rounded-lg border border-dashed border-border bg-background p-3",
                state.position === "bottom-right" ? "items-end justify-end" : "items-end justify-start",
                !state.enabled && "opacity-50",
            )}
        >
            <span className="absolute left-3 top-3 text-xs text-muted-foreground">
                {state.enabled ? "หน้าร้าน" : "ปิดอยู่ — ลูกค้าจะไม่เห็นกล่องนี้"}
            </span>
            <div className="flex w-56 flex-col gap-2 rounded-2xl bg-card p-2 shadow-xl ring-1 ring-border">
                <div className="aspect-video w-full overflow-hidden rounded-xl bg-muted">
                    {first && (
                        <img src={thumb(first.video_id)} alt="" className="size-full object-cover" />
                    )}
                </div>
                <p className="flex items-center gap-1.5 px-1 text-sm font-medium">
                    <Disc3 className="size-4 shrink-0 text-primary" aria-hidden="true" />
                    <span className="truncate">{first ? first.title || "เพลงประจำร้าน" : "ยังไม่มีเพลง"}</span>
                </p>
                <div className="flex items-center justify-between text-muted-foreground" aria-hidden="true">
                    <SkipBack className="m-2.5 size-4" />
                    <span className="grid size-10 place-items-center rounded-full bg-primary text-primary-foreground">
                        <Pause className="size-5" />
                    </span>
                    <SkipForward className="m-2.5 size-4" />
                    <Volume2 className="m-2.5 size-4" />
                </div>
            </div>
        </div>
    );
}
