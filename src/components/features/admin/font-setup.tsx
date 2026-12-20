"use client";

import { CheckCircle2, FileUp, Lock, Save, TriangleAlert, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, useTransition } from "react";

import { fontAttach, fontSave, fontUploadUrl } from "@/app/actions/admin";
import { useFontFace } from "@/components/features/fonts/use-font-face";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/overlay";
import { DEFAULT_SAMPLE } from "@/lib/fonts";
import { getBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

/**
 * แผง "ไฟล์ฟอนต์" ในหน้าแก้สินค้า (สินค้าประเภทฟอนต์) ← app/admin/products/[id]/page.tsx → product-editor.tsx (fontPanel)
 *   ไฟล์ตัวอย่าง (bucket สาธารณะ font-previews) ใช้ทดลองพิมพ์ · ไฟล์ขาย (bucket ส่วนตัว font-files) ลูกค้าโหลดจากคลังฟอนต์
 *   ข้อมูลหน้าฟอนต์ + ชุดฟอนต์ → API PUT /admin/fonts/products/:id (varinzxify-api/src/modules/fonts/font.admin.ts)
 */
export type FontSetupData = {
    preview_path: string | null;
    has_file: boolean;
    file_size: number | null;
    file_name: string | null;
    file_format: string;
    compatible_apps: string;
    tags: string[];
    sample_text: string | null;
    is_bundle: boolean;
    bundle_font_ids: string[];
    fonts: { id: string; name: string; status: string }[];
};

const PREVIEW_EXT = ["ttf", "otf", "woff", "woff2"];
const FILE_EXT = [...PREVIEW_EXT, "zip"];
const MAX = { preview: 10, file: 50 } as const; // MB ตรงกับ bucket (migrations/20270109000000_font_store.sql)
const mb = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(2)} MB`;
const kb = (bytes: number) => `${(bytes / 1024).toFixed(1)} KB`;

export default function FontSetup({ productId, data }: { productId: string; data: FontSetupData }) {
    const router = useRouter();
    const [pending, start] = useTransition();
    const [uploading, setUploading] = useState<"preview" | "file" | null>(null);
    const [form, setForm] = useState({
        file_format: data.file_format,
        compatible_apps: data.compatible_apps,
        tags: data.tags.join(", "),
        sample_text: data.sample_text ?? "",
        file_name: data.file_name ?? "",
        is_bundle: data.is_bundle,
    });
    const [bundle, setBundle] = useState<string[]>(data.bundle_font_ids);
    const [search, setSearch] = useState("");
    const previewRef = useRef<HTMLParagraphElement>(null);
    const family = useFontFace(data.preview_path, previewRef);

    // ตรวจนามสกุล/ขนาด → ขอลิงก์ → อัปตรงไป Storage → ให้ API ตรวจเนื้อไฟล์และผูกกับสินค้า
    async function upload(slot: "preview" | "file", file: File) {
        const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
        const allowed = slot === "preview" ? PREVIEW_EXT : FILE_EXT;
        if (!allowed.includes(ext)) return void toast.error(`รองรับไฟล์ .${allowed.join(" .")}`);
        if (file.size > MAX[slot] * 1024 * 1024) return void toast.error(`ไฟล์ใหญ่เกิน ${MAX[slot]} MB`);
        setUploading(slot);
        try {
            const signed = await fontUploadUrl(productId, slot, ext);
            if (!signed.ok) return void toast.error(signed.message);
            const { path, token, content_type } = signed.data;
            const up = await getBrowserClient()
                .storage.from(slot === "preview" ? "font-previews" : "font-files")
                .uploadToSignedUrl(path, token, file, { contentType: content_type });
            if (up.error) return void toast.error("อัปโหลดไม่สำเร็จ ลองใหม่อีกครั้ง");
            const att = await fontAttach(
                productId,
                slot,
                path,
                slot === "file" ? form.file_name.trim() || file.name : null,
            );
            if (!att.ok) return void toast.error(att.message);
            // API ย่อไฟล์ตัวอย่างให้อัตโนมัติ (modules/fonts/font-subset.ts) → บอกขนาดก่อน/หลัง
            const shrink = att.data.preview;
            const shrunk = shrink ? `ย่อไฟล์ตัวอย่างจาก ${kb(shrink.before)} เหลือ ${kb(shrink.after)}` : null;
            toast.success(slot === "preview" ? "อัปไฟล์ตัวอย่างแล้ว" : "อัปไฟล์ขายแล้ว", {
                description:
                    [
                        slot === "file" && att.data.released
                            ? `ออกใบอนุญาตให้ออเดอร์ที่รอไฟล์ ${att.data.released} ใบ`
                            : null,
                        slot === "file" && shrunk ? `สร้างไฟล์ตัวอย่างให้อัตโนมัติ (${shrunk})` : shrunk,
                    ]
                        .filter(Boolean)
                        .join(" · ") || `${file.name} · ${mb(file.size)}`,
            });
            router.refresh();
        } finally {
            setUploading(null);
        }
    }

    function save() {
        start(async () => {
            const res = await fontSave(productId, {
                file_format: form.file_format.trim() || ".TTF",
                compatible_apps: form.compatible_apps.trim(),
                tags: [
                    ...new Set(
                        form.tags
                            .split(",")
                            .map((t) => t.trim())
                            .filter(Boolean),
                    ),
                ].slice(0, 20),
                sample_text: form.sample_text.trim() || null,
                file_name: form.file_name.trim() || null,
                is_bundle: form.is_bundle,
                bundle_font_ids: form.is_bundle ? bundle : [],
            });
            if (toast.result(res, "บันทึกข้อมูลฟอนต์แล้ว")) router.refresh();
        });
    }

    const fonts = useMemo(() => {
        const q = search.trim().toLowerCase();
        return data.fonts.filter((f) => !q || f.name.toLowerCase().includes(q) || bundle.includes(f.id));
    }, [data.fonts, search, bundle]);

    return (
        <section className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5">
            <header>
                <h2 className="text-lg font-semibold">ไฟล์ฟอนต์ & ใบอนุญาต</h2>
                <p className="text-sm text-muted-foreground">
                    ลูกค้าจ่ายเงินแล้วได้ใบอนุญาต + โหลดไฟล์ขายเองที่คลังฟอนต์ · แพ็กเกจต้องใช้รหัสตรงกับประเภทสิทธิ์ (ปุ่ม
                    «สร้างแพ็กเกจตามประเภทสิทธิ์» ด้านขวา) · ตั้งประเภทสิทธิ์ที่ /admin/r/font_license_tiers
                </p>
            </header>

            {/* ไฟล์ตัวอย่าง (สาธารณะ) */}
            <div className="space-y-2 rounded-xl border border-border p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-medium">ไฟล์ตัวอย่าง (ทดลองพิมพ์)</p>
                    <FilePick
                        accept={PREVIEW_EXT.map((e) => `.${e}`).join(",")}
                        busy={uploading === "preview"}
                        label={data.preview_path ? "เปลี่ยนไฟล์" : "อัปโหลด"}
                        onFile={(f) => void upload("preview", f)}
                    />
                </div>
                <p className="flex items-start gap-1.5 text-xs text-warning">
                    <TriangleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                    ระบบย่อให้อัตโนมัติ (เหลือเฉพาะอักษรไทย/อังกฤษ/ตัวเลข เป็น .woff2 เล็กลงราว 80%) · ไม่อัปเองก็ได้ ระบบสร้างจากไฟล์ขาย
                    (.ttf/.otf) ให้ · ไฟล์นี้เปิดสาธารณะ ใครก็โหลดได้
                </p>
                {data.preview_path ? (
                    <p
                        ref={previewRef}
                        className={cn("truncate rounded-lg bg-muted px-4 py-3 text-3xl", !family && "opacity-40")}
                        style={family ? { fontFamily: `"${family}"` } : undefined}
                    >
                        {form.sample_text || DEFAULT_SAMPLE}
                    </p>
                ) : (
                    <p className="text-sm text-muted-foreground">ยังไม่มี · หน้าร้านจะแสดงข้อความด้วยฟอนต์ปกติแทน</p>
                )}
            </div>

            {/* ไฟล์ขาย (ส่วนตัว) */}
            {!form.is_bundle && (
                <div className="space-y-2 rounded-xl border border-border p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="flex items-center gap-1.5 font-medium">
                            <Lock className="size-4" aria-hidden="true" />
                            ไฟล์ขาย (ลูกค้าที่มีใบอนุญาตโหลดได้)
                        </p>
                        <FilePick
                            accept={FILE_EXT.map((e) => `.${e}`).join(",")}
                            busy={uploading === "file"}
                            label={data.has_file ? "เปลี่ยนไฟล์" : "อัปโหลด"}
                            onFile={(f) => void upload("file", f)}
                        />
                    </div>
                    {data.has_file ? (
                        <p className="flex items-center gap-1.5 text-sm text-success">
                            <CheckCircle2 className="size-4" aria-hidden="true" />
                            มีไฟล์แล้ว{data.file_name ? ` · ${data.file_name}` : ""}
                            {data.file_size ? ` · ${mb(data.file_size)}` : ""}
                        </p>
                    ) : (
                        <p className="text-sm text-warning">
                            ยังไม่มีไฟล์ · ลูกค้าที่ซื้อแล้วจะได้ใบอนุญาตแต่ต้องรอไฟล์ (อัปแล้วระบบปิดออเดอร์ที่รอให้เอง)
                        </p>
                    )}
                    <p className="text-xs text-muted-foreground">
                        .ttf .otf .woff .woff2 หรือ .zip (หลายน้ำหนักในไฟล์เดียว) ไม่เกิน 50 MB
                    </p>
                </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
                <Field label="รูปแบบไฟล์ (แสดงหน้าฟอนต์)">
                    <Input
                        value={form.file_format}
                        maxLength={40}
                        onChange={(e) => setForm({ ...form, file_format: e.target.value })}
                    />
                </Field>
                <Field label="ชื่อไฟล์ตอนลูกค้าโหลด">
                    <Input
                        value={form.file_name}
                        maxLength={120}
                        placeholder="ว่าง = ชื่อไฟล์ที่อัป"
                        onChange={(e) => setForm({ ...form, file_name: e.target.value })}
                    />
                </Field>
                <Field label="ใช้งานได้กับ" wide>
                    <Input
                        value={form.compatible_apps}
                        maxLength={200}
                        onChange={(e) => setForm({ ...form, compatible_apps: e.target.value })}
                    />
                </Field>
                <Field label="แท็ก (คั่นด้วย , เช่น น่ารัก, มินิมอล, ปกคลิป)" wide>
                    <Input value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} />
                </Field>
                <Field label="ข้อความตัวอย่างบนการ์ด" wide>
                    <Input
                        value={form.sample_text}
                        maxLength={80}
                        placeholder={DEFAULT_SAMPLE}
                        onChange={(e) => setForm({ ...form, sample_text: e.target.value })}
                    />
                </Field>
            </div>

            {/* ชุดฟอนต์: ขายหลายฟอนต์ในราคาเดียว ลูกค้าได้ใบอนุญาตทุกฟอนต์ */}
            <div className="space-y-3 rounded-xl border border-border p-4">
                <label className="flex items-center gap-3 font-medium">
                    <input
                        type="checkbox"
                        checked={form.is_bundle}
                        onChange={(e) => setForm({ ...form, is_bundle: e.target.checked })}
                        className="size-4 accent-primary"
                    />
                    สินค้านี้เป็น «ชุดฟอนต์» (ซื้อแล้วได้ใบอนุญาตทุกฟอนต์ในชุด)
                </label>
                {form.is_bundle && (
                    <>
                        <Input placeholder="ค้นหาฟอนต์…" value={search} onChange={(e) => setSearch(e.target.value)} />
                        <p className="text-xs text-muted-foreground">
                            เลือกแล้ว {bundle.length} ฟอนต์ · ฟอนต์ในชุดต้องมีไฟล์ขายของตัวเอง
                        </p>
                        <ul className="max-h-64 space-y-1 overflow-y-auto">
                            {fonts.map((f) => (
                                <li key={f.id}>
                                    <label className="flex items-center gap-3 rounded-lg px-2 py-1.5 text-sm hover:bg-muted">
                                        <input
                                            type="checkbox"
                                            className="size-4 accent-primary"
                                            checked={bundle.includes(f.id)}
                                            onChange={(e) =>
                                                setBundle((b) =>
                                                    e.target.checked ? [...b, f.id] : b.filter((x) => x !== f.id),
                                                )
                                            }
                                        />
                                        <span className="flex-1">{f.name}</span>
                                        {f.status !== "active" && (
                                            <span className="text-xs text-muted-foreground">({f.status})</span>
                                        )}
                                    </label>
                                </li>
                            ))}
                        </ul>
                    </>
                )}
            </div>

            <Button onClick={save} loading={pending} className="self-end">
                {pending ? null : <Save aria-hidden="true" />}
                บันทึกข้อมูลฟอนต์
            </Button>
        </section>
    );
}

function Field({ label, wide, children }: { label: string; wide?: boolean; children: React.ReactNode }) {
    return (
        <label className={cn("flex flex-col gap-1.5 text-sm", wide && "sm:col-span-2")}>
            <span className="font-medium">{label}</span>
            {children}
        </label>
    );
}

/** ปุ่มเลือกไฟล์ (ซ่อน input จริง) */
function FilePick({
    accept,
    busy,
    label,
    onFile,
}: {
    accept: string;
    busy: boolean;
    label: string;
    onFile: (f: File) => void;
}) {
    const ref = useRef<HTMLInputElement>(null);
    return (
        <>
            <input
                ref={ref}
                type="file"
                accept={accept}
                hidden
                onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    if (f) onFile(f);
                }}
            />
            <Button size="sm" variant="outline" loading={busy} onClick={() => ref.current?.click()}>
                {busy ? null : label === "อัปโหลด" ? <Upload aria-hidden="true" /> : <FileUp aria-hidden="true" />}
                {label}
            </Button>
        </>
    );
}
