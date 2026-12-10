"use client";

import type { MusicSettings, MusicTrack } from "@api/modules/settings/types/settings.type";
import { ArrowDown, ArrowUp, Check, Plus, Trash2 } from "lucide-react";
import { useState } from "react";

import { assetUpload } from "@/app/actions/admin";
import { findSkin, MUSIC_SKINS } from "@/components/music/skins/registry";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { confirm, Tip, toast } from "@/components/ui/overlay";
import { IMAGE_PRESETS } from "@/lib/image-compress";
import { musicColors, musicCover } from "@/lib/music-look";
import { cn } from "@/lib/utils";
import { parseImageLink, parseYoutubeId } from "@/lib/validators/music";

import { ImageUploader } from "./image-uploader";
import { ColorChoice, Section, Switch } from "./music-editor-ui";

/**
 * ส่วนตั้งค่าของแหล่งเพลง YouTube ← music-editor.tsx (เมื่อ source = "youtube")
 *   - แบบกล่อง (components/music/skins/registry.ts) · รูปปก/สี · รายการเพลง · เล่นเอง/สุ่ม · เพลงช่วงเทศกาล
 * หน้าร้านแสดงที่ components/music/music-dock.tsx (วิดีโอเล็กเด้งตอนเล่น ตามข้อกำหนด YouTube)
 */

type Festive = MusicSettings["festive"][number];
type Setter = <K extends keyof MusicSettings>(key: K, v: MusicSettings[K]) => void;

export const MONTH_DAY = /^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const thumb = (id: string) => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;

export function YoutubeFields({ state, set }: { state: MusicSettings; set: Setter }) {
    const skin = findSkin(state.style);
    const badCover = Boolean(state.cover_url) && !parseImageLink(state.cover_url ?? "");
    const setFestive = (i: number, patch: Partial<Festive>) =>
        set(
            "festive",
            state.festive.map((f, j) => (j === i ? { ...f, ...patch } : f)),
        );

    return (
        <>
            <Section title="รายการเพลง YouTube" hint="วางลิงก์วิดีโอ · เปลี่ยนลำดับ/ชื่อได้ · สูงสุด 50 เพลง">
                <Playlist tracks={state.playlist} onChange={(v) => set("playlist", v)} />
            </Section>

            <Section title="แบบกล่องเพลง" hint="ตอนเพลงเล่นจะมีวิดีโอเล็กเด้งเหนือปุ่ม (ข้อกำหนด YouTube) · กดหยุด = กลับเป็นปุ่มเล็ก">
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
                            ["theme", "ตามธีม"],
                            ["black", "ดำ"],
                        ]}
                        onChange={(v) => set("disc_color", v)}
                    />
                )}
            </Section>

            <Section title="การเล่น YouTube">
                <Switch
                    label="เล่นเองเมื่อเปิดเว็บ"
                    hint="เบราว์เซอร์ห้ามเล่นเสียงก่อนลูกค้าแตะหน้าจอ เพลงจึงอาจเริ่มมีเสียงตอนแตะครั้งแรก · ปิด = ลูกค้ากดปุ่มเอง (เว็บเบาสุด)"
                    checked={state.autoplay}
                    onChange={(v) => set("autoplay", v)}
                />
                <Switch label="สุ่มลำดับเพลง" checked={state.shuffle} onChange={(v) => set("shuffle", v)} />
            </Section>

            <Section
                title="เพลงช่วงเทศกาล"
                hint="วันที่อยู่ในช่วงนี้ (ทุกปี) จะเล่นเพลงชุดนี้แทนรายการปกติ · ข้ามปีได้ เช่น 12-28 ถึง 01-03"
                action={
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={state.festive.length >= 12}
                        onClick={() =>
                            set("festive", [...state.festive, { label: "", from: "12-15", to: "12-31", playlist: [] }])
                        }
                    >
                        <Plus className="size-4" aria-hidden="true" /> เพิ่มช่วง
                    </Button>
                }
            >
                {state.festive.length === 0 && <p className="text-sm text-muted-foreground">ยังไม่มีช่วงเทศกาล</p>}
                {state.festive.map((f, i) => (
                    <div key={i} className="space-y-3 rounded-xl border border-border p-3">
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
            </Section>
        </>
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
                        <li key={t.video_id} className="flex items-center gap-2 rounded-xl border border-border p-2">
                            <img
                                src={thumb(t.video_id)}
                                alt=""
                                className="h-10 w-[4.5rem] shrink-0 rounded-lg bg-muted object-cover"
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

/** พรีวิวมุมจอแบบ YouTube: วิดีโอเด้งเหนือปุ่ม (ภาพนิ่ง) + ปุ่มแบบที่เลือก ← music-editor.tsx */
export function YoutubePreview({ state }: { state: MusicSettings }) {
    const skin = findSkin(state.style);
    const first = state.playlist[0] ?? state.festive.find((f) => f.playlist.length > 0)?.playlist[0];
    return (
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
    );
}
