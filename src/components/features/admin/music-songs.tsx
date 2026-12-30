"use client";

import { ArrowDown, ArrowUp, Check, Link2, Music, Plus, Trash2, Upload } from "lucide-react";
import { useRef, useState } from "react";

import { songUpload } from "@/app/actions/admin";
import { BUILTIN_SONGS, builtinSong, builtinSrc, SONG_BUCKET, type SongSetting } from "@/components/music/songs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/overlay";
import { getBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { parseAudioLink, SONG_PATH } from "@/lib/validators/music";

import { Section } from "./music-editor-ui";

/**
 * รายการเพลงของร้าน (แหล่ง file) ← music-editor.tsx · เก็บใน setting music.songs (ยังไม่มีผลจนกว่าจะกดบันทึก)
 *   เพลงในตัว: กดเพื่อเพิ่ม/เอาออก (components/music/songs.ts)
 *   อัปโหลด: ขอลิงก์จาก API (songUpload) → ส่งไฟล์ตรงไป bucket store-music
 *   ลิงก์: ไฟล์เสียงภายนอก / Google Drive / Dropbox
 */
const MAX_SONGS = 20; // ตรงกับ settings.dto.ts songs.max
const MAX_MB = 10; // ตรงกับ bucket store-music (migration 20270203000000)
// ดูจากนามสกุล เพราะแต่ละเครื่องบอกชนิดไฟล์ไม่เหมือนกัน (m4a = audio/x-m4a บ้าง audio/mp4 บ้าง)
const TYPES: Record<string, string> = { mp3: "audio/mpeg", m4a: "audio/mp4", ogg: "audio/ogg" };

export function SongsSection({ songs, onChange }: { songs: SongSetting[]; onChange: (songs: SongSetting[]) => void }) {
    const fileRef = useRef<HTMLInputElement>(null);
    // อัปโหลดใช้เวลา → อ่านรายการล่าสุดตอนเสร็จ (แอดมินอาจแก้รายการระหว่างรอ)
    const latest = useRef(songs);
    latest.current = songs;
    const [uploading, setUploading] = useState(false);
    const [link, setLink] = useState("");
    const full = songs.length >= MAX_SONGS;
    const badLink = link.trim() !== "" && !parseAudioLink(link);

    const add = (song: SongSetting) => {
        latest.current = [...latest.current, song];
        onChange(latest.current);
    };
    const move = (i: number, step: number) => {
        const list = [...songs];
        [list[i], list[i + step]] = [list[i + step]!, list[i]!];
        onChange(list);
    };
    const addLink = () => {
        if (!link.trim() || badLink) return;
        add({ src: link.trim(), title: "" });
        setLink("");
    };

    async function upload(files: File[]) {
        setUploading(true);
        try {
            for (const file of files.slice(0, MAX_SONGS - latest.current.length)) {
                const type = TYPES[file.name.split(".").pop()?.toLowerCase() ?? ""];
                if (!type) {
                    toast.error(`${file.name}: รองรับเฉพาะ MP3, M4A, OGG`);
                    continue;
                }
                if (file.size > MAX_MB * 1024 * 1024) {
                    toast.error(`${file.name}: ไฟล์ใหญ่เกิน ${MAX_MB} MB`);
                    continue;
                }
                const signed = await songUpload(type);
                if (!signed.ok) {
                    toast.error(signed.message);
                    return;
                }
                const { path, token } = signed.data;
                const up = await getBrowserClient()
                    .storage.from(SONG_BUCKET)
                    .uploadToSignedUrl(path, token, new Blob([file], { type }), {
                        contentType: type,
                        cacheControl: "31536000", // ชื่อไฟล์ไม่ซ้ำ → เก็บแคชได้นาน ลูกค้าไม่ต้องโหลดซ้ำ
                    });
                if (up.error) toast.error(`${file.name}: อัปโหลดไม่สำเร็จ ลองใหม่อีกครั้ง`);
                else add({ src: path, title: file.name.replace(/\.[^.]+$/, "").slice(0, 80) });
            }
        } catch {
            toast.error("อัปโหลดไม่สำเร็จ ตรวจอินเทอร์เน็ตแล้วลองใหม่");
        } finally {
            setUploading(false);
        }
    }

    return (
        <Section
            title="เพลงของร้าน"
            hint={`เล่นต่อกันตามลำดับ สูงสุด ${MAX_SONGS} เพลง · ใช้เฉพาะเพลงที่ร้านมีสิทธิ์ใช้`}
        >
            {songs.length > 0 && (
                <ol className="space-y-2">
                    {songs.map((song, i) => {
                        const builtin = builtinSong(song.src);
                        const name = song.title || builtin?.label || "";
                        const btn =
                            "grid size-9 shrink-0 place-items-center rounded-lg text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:opacity-30";
                        return (
                            <li
                                key={`${song.src}-${i}`}
                                className="flex flex-wrap items-center gap-2 rounded-xl border border-border p-2 sm:flex-nowrap"
                            >
                                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                                    <Music className="size-4" aria-hidden="true" />
                                </span>
                                <span className="min-w-0 flex-1">
                                    <Input
                                        value={song.title}
                                        maxLength={80}
                                        placeholder={builtin?.label ?? "ชื่อเพลง"}
                                        aria-label={`ชื่อเพลงที่ ${i + 1}`}
                                        onChange={(e) =>
                                            onChange(songs.map((s, n) => (n === i ? { ...s, title: e.target.value } : s)))
                                        }
                                        className="h-9"
                                    />
                                    <span className="mt-0.5 block truncate px-1 text-[11px] text-muted-foreground">
                                        {builtin ? "เพลงในตัว" : SONG_PATH.test(song.src) ? "ไฟล์ที่อัปโหลด" : song.src}
                                    </span>
                                </span>
                                <span className="ms-auto flex">
                                    <button
                                        type="button"
                                        className={btn}
                                        disabled={i === 0}
                                        onClick={() => move(i, -1)}
                                        aria-label={`เลื่อน ${name} ขึ้น`}
                                    >
                                        <ArrowUp className="size-4" aria-hidden="true" />
                                    </button>
                                    <button
                                        type="button"
                                        className={btn}
                                        disabled={i === songs.length - 1}
                                        onClick={() => move(i, 1)}
                                        aria-label={`เลื่อน ${name} ลง`}
                                    >
                                        <ArrowDown className="size-4" aria-hidden="true" />
                                    </button>
                                    <button
                                        type="button"
                                        className={cn(btn, "hover:text-destructive")}
                                        onClick={() => onChange(songs.filter((_, n) => n !== i))}
                                        aria-label={`เอา ${name} ออก`}
                                    >
                                        <Trash2 className="size-4" aria-hidden="true" />
                                    </button>
                                </span>
                            </li>
                        );
                    })}
                </ol>
            )}

            <div className="space-y-2">
                <p className="text-sm font-medium">เพลงน่ารักในตัว (ใช้ได้เลย ไม่ติดลิขสิทธิ์)</p>
                <div className="grid gap-2 sm:grid-cols-3">
                    {BUILTIN_SONGS.map((b) => {
                        const src = builtinSrc(b.key);
                        const on = songs.some((s) => s.src === src);
                        const Icon = on ? Check : Plus;
                        return (
                            <button
                                key={b.key}
                                type="button"
                                aria-pressed={on}
                                disabled={!on && full}
                                onClick={() => (on ? onChange(songs.filter((s) => s.src !== src)) : add({ src, title: "" }))}
                                className={cn(
                                    "flex items-start gap-2 rounded-xl border p-3 text-left transition disabled:opacity-50",
                                    on ? "border-primary bg-primary/5" : "border-border hover:border-primary/40",
                                )}
                            >
                                <Icon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                                <span>
                                    <span className="block text-[13px] font-medium leading-tight">{b.label}</span>
                                    <span className="block text-[11px] text-muted-foreground">{b.hint}</span>
                                </span>
                            </button>
                        );
                    })}
                </div>
            </div>

            <div className="space-y-2">
                <p className="text-sm font-medium">เพิ่มเพลงเอง</p>
                <input
                    ref={fileRef}
                    type="file"
                    accept=".mp3,.m4a,.ogg"
                    multiple
                    aria-label="เลือกไฟล์เพลง"
                    className="sr-only"
                    tabIndex={-1}
                    onChange={(e) => {
                        const files = [...(e.target.files ?? [])];
                        e.target.value = ""; // เลือกไฟล์เดิมซ้ำได้
                        if (files.length) void upload(files);
                    }}
                />
                <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    loading={uploading}
                    disabled={full}
                    onClick={() => fileRef.current?.click()}
                >
                    <Upload className="size-4" aria-hidden="true" /> อัปโหลดไฟล์เพลง (MP3, M4A, OGG ไม่เกิน {MAX_MB} MB)
                </Button>
                <div className="flex gap-2">
                    <Input
                        type="url"
                        value={link}
                        placeholder="หรือวางลิงก์ไฟล์เสียง / Google Drive / Dropbox"
                        aria-label="ลิงก์ไฟล์เสียง"
                        aria-invalid={badLink}
                        onChange={(e) => setLink(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addLink())}
                        className="h-10"
                    />
                    <Button type="button" variant="outline" disabled={!link.trim() || badLink || full} onClick={addLink}>
                        <Link2 className="size-4" aria-hidden="true" /> เพิ่ม
                    </Button>
                </div>
                {badLink && (
                    <p className="text-xs text-destructive">ลิงก์ไม่ถูกต้อง ต้องเป็นลิงก์ https:// ของไฟล์เสียงโดยตรง</p>
                )}
            </div>
        </Section>
    );
}
