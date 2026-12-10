"use client";

import type { MusicSettings, MusicTrack } from "@api/modules/settings/types/settings.type";
import { ArrowDown, ArrowUp, Check, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { assetUpload, saveSetting } from "@/app/actions/admin";
import { findSkin, MUSIC_SKINS } from "@/components/music/skins/registry";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { confirm, Tip, toast } from "@/components/ui/overlay";
import { IMAGE_PRESETS } from "@/lib/image-compress";
import { musicColors, musicCover } from "@/lib/music-look";
import { cn } from "@/lib/utils";
import { parseImageLink, parseYoutubeId } from "@/lib/validators/music";

import { AdminPreview } from "./admin-preview";
import { ImageUploader } from "./image-uploader";

/**
 * หลังบ้าน → เพลงประจำร้าน (/admin/settings/music)
 *   - วางลิงก์ YouTube → แปลงเป็นรหัสวิดีโอ (lib/validators/music.ts) แล้วเพิ่มเข้ารายการเพลง
 *   - เลือกแบบกล่องเพลง (components/music/skins/registry.ts) พร้อมตัวอย่างเคลื่อนไหวจริง
 *   - รูปปกแผ่นเสียง (อัปโหลด/ลิงก์/Google Drive) สีตัวโน้ต สีแผ่นเสียง เล่นเอง ตำแหน่ง
 *   - ระดับเสียงเริ่มต้น วนซ้ำ/สุ่ม และเพลงช่วงเทศกาล
 * บันทึก → saveSetting("music") → API PUT /admin/settings/music
 *   ตรวจด้วย settingSchemas.music (varinzxify-api/src/modules/settings/dtos/settings.dto.ts)
 * หน้าร้านแสดงผลที่ components/music/music-dock.tsx
 */

type Festive = MusicSettings["festive"][number];

const DEFAULTS: MusicSettings = {
    enabled: false,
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
    const skin = findSkin(state.style);
    const badCover = Boolean(state.cover_url) && !parseImageLink(state.cover_url ?? "");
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
                <header>
                    <h2 className="font-medium">แบบกล่องเพลง</h2>
                    <p className="text-xs text-muted-foreground">
                        ทุกแบบเป็นปุ่มเล็กมุมจอ · ตอนเพลงเล่นจะมีวิดีโอเล็กเด้งขึ้นเหนือปุ่ม (ข้อกำหนด YouTube) · ปุ่มขึ้นหลังหน้าเว็บโหลดเสร็จ
                        ไม่ทำให้เว็บช้า
                    </p>
                </header>
                <div className="grid grid-cols-2 gap-3 md:grid-cols-4" role="radiogroup" aria-label="แบบกล่องเพลง">
                    {MUSIC_SKINS.map((s) => {
                        const on = skin.key === s.key;
                        return (
                            <label
                                key={s.key}
                                className={cn(
                                    "relative flex cursor-pointer flex-col items-center gap-2 rounded-xl border p-3 text-center transition",
                                    on
                                        ? "border-primary bg-primary/5 ring-2 ring-primary/30"
                                        : "border-border hover:border-primary/40",
                                )}
                            >
                                <input
                                    type="radio"
                                    name="music-style"
                                    checked={on}
                                    onChange={() => set("style", s.key)}
                                    className="sr-only"
                                />
                                {on && (
                                    <Check className="absolute right-2 top-2 size-4 text-primary" aria-hidden="true" />
                                )}
                                <SkinSample state={state} skinKey={s.key} />
                                <span className="text-sm font-medium">{s.label}</span>
                                <span className="text-xs text-muted-foreground">
                                    {s.hint} · {s.size}
                                </span>
                            </label>
                        );
                    })}
                </div>
            </section>

            <section className="space-y-4 rounded-xl border border-border bg-card p-4">
                <h2 className="font-medium">หน้าตา</h2>
                {skin.usesCover && (
                    <div className="space-y-2">
                        <p className="text-sm font-medium">รูปปกแผ่นเสียง</p>
                        <div className="flex flex-wrap items-start gap-3">
                            <div className="w-40">
                                <ImageUploader
                                    value={state.cover_path}
                                    onChange={(p) => set("cover_path", p)}
                                    preset={IMAGE_PRESETS.cover}
                                    requestUpload={assetUpload.bind(null, "branding")}
                                />
                            </div>
                            <label className="min-w-56 flex-1 space-y-1 text-xs">
                                หรือวางลิงก์รูป / ลิงก์แชร์ Google Drive (ตั้งแชร์เป็น &quot;ทุกคนที่มีลิงก์&quot;)
                                <Input
                                    value={state.cover_url ?? ""}
                                    placeholder="https://drive.google.com/file/d/…"
                                    aria-invalid={badCover}
                                    onChange={(e) => set("cover_url", e.target.value.trim() || null)}
                                    className="h-10"
                                />
                                <span className="block text-muted-foreground">
                                    {badCover
                                        ? "ลิงก์ไม่ถูกต้อง — ต้องขึ้นต้นด้วย https://"
                                        : "ไม่ใส่รูป = ใช้ภาพปกจากวิดีโอ YouTube ที่กำลังเล่น · มีรูปที่อัปโหลด จะใช้รูปนั้นก่อน"}
                                </span>
                            </label>
                        </div>
                    </div>
                )}
                <ColorChoice
                    label="สีตัวโน้ต / equalizer"
                    value={state.note_color}
                    options={[["theme", "ตามธีม"]]}
                    onChange={(v) => set("note_color", v)}
                />
                {skin.usesCover && (
                    <ColorChoice
                        label="สีแผ่นเสียง"
                        value={state.disc_color}
                        options={[
                            ["black", "ดำ"],
                            ["theme", "ตามธีม"],
                        ]}
                        onChange={(v) => set("disc_color", v)}
                    />
                )}
            </section>

            <section className="space-y-3 rounded-xl border border-border bg-card p-4">
                <h2 className="font-medium">รายการเพลง</h2>
                <Playlist tracks={state.playlist} onChange={(v) => set("playlist", v)} />
            </section>

            <section className="grid gap-4 rounded-xl border border-border bg-card p-4 sm:grid-cols-2">
                <label className="space-y-2 text-sm sm:col-span-2">
                    <span className="flex justify-between font-medium">
                        ระดับเสียงเริ่มต้น{" "}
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
                    <label className="flex cursor-pointer items-start gap-2">
                        <input
                            type="checkbox"
                            checked={state.autoplay}
                            onChange={(e) => set("autoplay", e.target.checked)}
                            className="mt-1 accent-primary"
                        />
                        <span>
                            เล่นเองเมื่อเปิดเว็บ
                            <span className="block text-xs text-muted-foreground">
                                เบราว์เซอร์ห้ามเล่นเสียงก่อนมีการแตะหน้าจอ เพลงจึงอาจเริ่มมีเสียงตอนแตะครั้งแรก · ปิด = ลูกค้ากดปุ่มเอง
                                (เว็บเบาสุด)
                            </span>
                        </span>
                    </label>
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
                caption="ตอนเล่นจะมีวิดีโอ YouTube เล็กเด้งเหนือปุ่ม · กดหยุดหรือปิดวิดีโอ = กลับเป็นปุ่มเล็ก · ไม่แสดงในหน้าหลังบ้าน"
            >
                <PreviewBox state={state} />
            </AdminPreview>

            <div className="sticky bottom-4 flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card/95 p-4 shadow-md backdrop-blur">
                <Button
                    type="button"
                    loading={pending}
                    disabled={!dirty || badDates || badCover}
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

/** ตัวอย่างแบบกล่องเพลงเคลื่อนไหวจริง (ไม่โหลด YouTube) · inert = กดไม่ได้ ใช้ดูอย่างเดียว */
function SkinSample({ state, skinKey }: { state: MusicSettings; skinKey: string }) {
    const { Component } = findSkin(skinKey);
    const first = state.playlist[0] ?? state.festive.find((f) => f.playlist.length > 0)?.playlist[0];
    return (
        <div className="vz-music grid h-16 place-items-center" data-playing="true" style={musicColors(state)} inert>
            <Component
                playing
                waiting={false}
                loading={false}
                failed={false}
                title={first?.title || "เพลงประจำร้าน"}
                cover={musicCover(state, first?.video_id)}
                onToggle={() => {}}
            />
        </div>
    );
}

/** เลือกสี: ตัวเลือกสำเร็จรูป (ตามธีม/ดำ) หรือเลือกสีเอง (#RRGGBB) */
function ColorChoice({
    label,
    value,
    options,
    onChange,
}: {
    label: string;
    value: string;
    options: [string, string][];
    onChange: (v: string) => void;
}) {
    const custom = value.startsWith("#");
    const chip = (on: boolean) =>
        cn(
            "h-9 rounded-full border px-4 text-sm transition",
            on ? "border-primary bg-primary/10 font-medium text-primary" : "border-border hover:border-primary/40",
        );
    return (
        <fieldset className="space-y-2">
            <legend className="mb-2 text-sm font-medium">{label}</legend>
            <div className="flex flex-wrap items-center gap-2">
                <label className={cn(chip(custom), "flex cursor-pointer items-center gap-2 pl-1.5")}>
                    <input
                        type="color"
                        value={custom ? value : "#e0679a"}
                        onChange={(e) => onChange(e.target.value)}
                        className="size-6 cursor-pointer rounded-full border-0 bg-transparent p-0"
                        aria-label={`${label} เลือกเอง`}
                    />
                    เลือกเอง
                </label>
                {options.map(([key, text]) => (
                    <button key={key} type="button" className={chip(value === key)} onClick={() => onChange(key)}>
                        {text}
                    </button>
                ))}
            </div>
        </fieldset>
    );
}

/** ตัวอย่างมุมจอหน้าร้าน: วิดีโอเด้งเหนือปุ่ม (ภาพนิ่ง) + ปุ่มแบบที่เลือก */
function PreviewBox({ state }: { state: MusicSettings }) {
    const skin = findSkin(state.style);
    const first = state.playlist[0] ?? state.festive.find((f) => f.playlist.length > 0)?.playlist[0];
    return (
        <div
            className={cn(
                "relative flex h-72 rounded-lg border border-dashed border-border bg-background p-3",
                state.position === "bottom-right" ? "items-end justify-end" : "items-end justify-start",
                !state.enabled && "opacity-50",
            )}
        >
            <span className="absolute left-3 top-3 text-xs text-muted-foreground">
                {state.enabled ? "หน้าร้าน (ตอนเพลงเล่น)" : "ปิดอยู่ — ลูกค้าจะไม่เห็นกล่องนี้"}
            </span>
            <div
                className={cn(
                    "vz-music flex flex-col gap-2",
                    state.position === "bottom-right" ? "items-end" : "items-start",
                )}
                data-playing="true"
                style={musicColors(state)}
                inert
            >
                <div className="w-[13.5rem] rounded-2xl bg-card p-1.5 shadow-xl ring-1 ring-border">
                    <div className="aspect-video w-full overflow-hidden rounded-xl bg-muted">
                        {first && <img src={thumb(first.video_id)} alt="" className="size-full object-cover" />}
                    </div>
                    <p className="truncate px-1.5 pt-1 text-xs font-medium">
                        {first ? first.title || "เพลงประจำร้าน" : "ยังไม่มีเพลง"}
                    </p>
                </div>
                <skin.Component
                    playing
                    waiting={false}
                    loading={false}
                    failed={false}
                    title={first?.title || "เพลงประจำร้าน"}
                    cover={musicCover(state, first?.video_id)}
                    onToggle={() => {}}
                />
            </div>
        </div>
    );
}
