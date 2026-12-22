"use client";

import { CheckCircle2, FileUp, Lock, Save, Trash2, TriangleAlert, Upload } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, useTransition } from "react";

import { fontAttach, fontRemovePreview, fontSave, fontUploadUrl } from "@/app/actions/admin";
import { useFontFace } from "@/components/features/fonts/use-font-face";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { confirm, toast } from "@/components/ui/overlay";
import { APPS_ETC, DEFAULT_SAMPLE, FONT_APP_GROUPS, joinApps, splitApps } from "@/lib/fonts";
import { getBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { useFontBundle, useFontSection } from "./font-edit";

/**
 * แผง "ไฟล์ฟอนต์" ในหน้าจัดการฟอนต์ ← app/admin/fonts/[id]/page.tsx → font-manager.tsx
 *   ไฟล์ตัวอย่าง (bucket สาธารณะ font-previews) ใช้ทดลองพิมพ์ · ไฟล์ขาย (bucket ส่วนตัว font-files) ลูกค้าโหลดจากคลังฟอนต์
 *   ข้อมูลหน้าฟอนต์ + ชุดฟอนต์ → API PUT /admin/fonts/products/:id (varinzxify-api/src/modules/fonts/font.admin.ts)
 */
export type FontSetupData = {
    preview_path: string | null;
    preview_thin_path: string | null;
    preview_bold_path: string | null;
    has_file: boolean;
    file_size: number | null;
    file_name: string | null;
    file_format: string;
    compatible_apps: string;
    tags: string[];
    sample_text: string | null;
    featured: boolean;
    bestseller: boolean;
    fonts: { id: string; name: string; status: string; has_file: boolean }[];
};

// ช่องไฟล์: ตัวอย่าง ปกติ/บาง/หนา (สาธารณะ) + ไฟล์ขาย (ส่วนตัว) ← API fonts/font.admin.ts slotSchema
type Slot = "preview" | "preview_thin" | "preview_bold" | "file";
type PreviewSlot = Exclude<Slot, "file">;
const WEIGHT_ROWS: {
    slot: PreviewSlot;
    label: string;
    key: "preview_path" | "preview_thin_path" | "preview_bold_path";
    hint: string;
}[] = [
    { slot: "preview", label: "ปกติ (Regular)", key: "preview_path", hint: "ใช้กับการ์ดฟอนต์ ตารางตัวอักษร และปุ่ม «ปกติ»" },
    { slot: "preview_thin", label: "บาง (Thin/Light)", key: "preview_thin_path", hint: "ไม่อัป = หน้าร้านไม่แสดงปุ่ม «บาง»" },
    { slot: "preview_bold", label: "หนา (Bold)", key: "preview_bold_path", hint: "ไม่อัป = หน้าร้านไม่แสดงปุ่ม «หนา»" },
];

const PREVIEW_EXT = ["ttf", "otf", "woff", "woff2"];
const FILE_EXT = [...PREVIEW_EXT, "zip"];
const MAX = { preview: 10, file: 50 } as const; // MB ตรงกับ bucket (migrations/20270109000000_font_store.sql)
const MAX_BUNDLE_FONTS = 100; // ตรงกับ detailsInput.bundle_font_ids ใน font.admin.ts
const mb = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(2)} MB`;
const kb = (bytes: number) => `${(bytes / 1024).toFixed(1)} KB`;

export default function FontSetup({ productId, data }: { productId: string; data: FontSetupData }) {
    const router = useRouter();
    const { markChanged, finish, bundleMissing } = useFontSection("details");
    const { bundle, setBundle } = useFontBundle();
    const [pending, start] = useTransition();
    const [uploading, setUploading] = useState<Slot | null>(null);
    const [form, setForm] = useState({
        file_format: data.file_format,
        tags: data.tags.join(", "),
        sample_text: data.sample_text ?? "",
        file_name: data.file_name ?? "",
        featured: data.featured,
        bestseller: data.bestseller,
    });
    // "ใช้งานได้กับ": ติ๊กจากรายการ (lib/fonts.ts FONT_APP_GROUPS) + พิมพ์แอปอื่นเพิ่ม → รวมเป็นข้อความตอนบันทึก
    const [apps, setApps] = useState(() => {
        const a = splitApps(data.compatible_apps);
        return { picked: a.picked, others: a.others.join(", "), etc: a.etc };
    });
    const appsText = joinApps(apps.picked, apps.others, apps.etc);
    const [search, setSearch] = useState("");

    // ตรวจนามสกุล/ขนาด → ขอลิงก์ → อัปตรงไป Storage → ให้ API ตรวจเนื้อไฟล์และผูกกับสินค้า
    async function upload(slot: Slot, file: File) {
        const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
        const allowed = slot === "file" ? FILE_EXT : PREVIEW_EXT;
        if (!allowed.includes(ext)) return void toast.error(`รองรับไฟล์ .${allowed.join(" .")}`);
        const max = MAX[slot === "file" ? "file" : "preview"];
        if (file.size > max * 1024 * 1024) return void toast.error(`ไฟล์ใหญ่เกิน ${max} MB`);
        setUploading(slot);
        try {
            const signed = await fontUploadUrl(productId, slot, ext);
            if (!signed.ok) return void toast.error(signed.message);
            const { path, token, content_type } = signed.data;
            const up = await getBrowserClient()
                .storage.from(slot === "file" ? "font-files" : "font-previews")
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
            toast.success(slot === "file" ? "อัปไฟล์ขายแล้ว" : "อัปไฟล์ตัวอย่างแล้ว", {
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

    // ลบไฟล์ตัวอย่างน้ำหนักหนึ่ง → API POST /admin/fonts/products/:id/remove-preview (หน้าร้านซ่อนปุ่มนั้น)
    async function removePreview(slot: PreviewSlot, label: string) {
        if (
            !(await confirm({
                title: `ลบไฟล์ตัวอย่าง ${label}?`,
                description: "ลูกค้าจะไม่เห็นตัวเลือกนี้ในกล่องทดลองพิมพ์",
                danger: true,
            }))
        )
            return;
        start(async () => {
            const res = await fontRemovePreview(productId, slot);
            if (toast.result(res, "ลบไฟล์ตัวอย่างแล้ว")) router.refresh();
        });
    }

    function save() {
        if (bundleMissing) return;
        start(async () => {
            const res = await fontSave(productId, {
                file_format: form.file_format.trim() || ".TTF",
                compatible_apps: appsText,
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
                is_bundle: bundle.enabled,
                featured: form.featured,
                bestseller: form.bestseller,
                bundle_font_ids: bundle.enabled ? bundle.ids : [],
            });
            if (toast.result(res, "บันทึกข้อมูลฟอนต์แล้ว")) finish();
        });
    }

    const fonts = useMemo(() => {
        const q = search.trim().toLowerCase();
        return data.fonts.filter((f) => !q || f.name.toLowerCase().includes(q));
    }, [data.fonts, search]);
    const missingFiles = data.fonts.filter((f) => bundle.ids.includes(f.id) && !f.has_file);

    return (
        <section className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5">
            <header>
                <h2 className="text-lg font-semibold">3. ไฟล์ฟอนต์ & หน้าฟอนต์</h2>
                <p className="text-sm text-muted-foreground">
                    ลูกค้าจ่ายเงินแล้วได้ใบอนุญาต PDF + โหลดไฟล์ขายเองที่คลังฟอนต์ (ปุ่มเดียวได้ทั้ง 2 ไฟล์) · ไม่มีไฟล์ขาย =
                    ใบออกแล้วแต่ลูกค้าต้องรอไฟล์
                </p>
            </header>

            {/* ไฟล์ตัวอย่าง (สาธารณะ) แยกน้ำหนัก → กล่องทดลองพิมพ์หน้าฟอนต์แสดงปุ่ม บาง/ปกติ/หนา เท่าที่มีไฟล์ */}
            <div className="space-y-3 rounded-xl border border-border p-4">
                <p className="font-medium">ไฟล์ตัวอย่าง (ทดลองพิมพ์) · บาง / ปกติ / หนา</p>
                <p className="flex items-start gap-1.5 text-xs text-warning">
                    <TriangleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                    ระบบย่อให้อัตโนมัติ (เหลือเฉพาะอักษรไทย/อังกฤษ/ตัวเลข เป็น .woff2 เล็กลงราว 80%) · ช่อง «ปกติ» ไม่อัปเองก็ได้
                    ระบบสร้างจากไฟล์ขาย (.ttf/.otf) ให้ · ไฟล์ตัวอย่างเปิดสาธารณะ ใครก็โหลดได้
                </p>
                {WEIGHT_ROWS.map((row) => (
                    <PreviewRow
                        key={row.slot}
                        label={row.label}
                        hint={row.hint}
                        path={data[row.key]}
                        sample={form.sample_text || DEFAULT_SAMPLE}
                        busy={uploading === row.slot}
                        removing={pending}
                        onFile={(f) => void upload(row.slot, f)}
                        onRemove={row.slot === "preview" ? undefined : () => void removePreview(row.slot, row.label)}
                    />
                ))}
            </div>

            {/* ไฟล์ขาย (ส่วนตัว) */}
            {!bundle.enabled && (
                <div id="font-sale-file" className="scroll-mt-24 space-y-2 rounded-xl border border-border p-4">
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
                            ยังไม่มีไฟล์ขาย อัปโหลดไฟล์ต้นฉบับที่นี่เพื่อให้ลูกค้าดาวน์โหลดหลังซื้อ ไฟล์ตัวอย่างด้านบนใช้ทดลองพิมพ์เท่านั้น
                        </p>
                    )}
                    <p className="text-xs text-muted-foreground">
                        .ttf .otf .woff .woff2 หรือ .zip (หลายน้ำหนักในไฟล์เดียว) ไม่เกิน 50 MB
                    </p>
                </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2" onChange={markChanged}>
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
                <AppPicker
                    value={apps}
                    text={appsText}
                    onChange={(value) => {
                        markChanged();
                        setApps(value);
                    }}
                />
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

            {/* แถวพิเศษบนหน้าร้านฟอนต์ /fonts เท่านั้น (ไม่กระทบหน้าร้านค้าทั่วไป) → API font_details.featured / bestseller */}
            <div className="space-y-2 rounded-xl border border-border p-4" onChange={markChanged}>
                <p className="font-medium">โชว์บนหน้าร้านฟอนต์</p>
                <label className="flex items-center gap-3 text-sm">
                    <input
                        type="checkbox"
                        checked={form.featured}
                        onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                        className="size-4 accent-primary"
                    />
                    ⭐ ฟอนต์แนะนำ (แถว «ฟอนต์แนะนำ» บนสุดของหน้า /fonts)
                </label>
                <label className="flex items-center gap-3 text-sm">
                    <input
                        type="checkbox"
                        checked={form.bestseller}
                        onChange={(e) => setForm({ ...form, bestseller: e.target.checked })}
                        className="size-4 accent-primary"
                    />
                    🔥 ปักหมุดในแถว «ขายดี» (ไม่ติ๊ก = ระบบเรียงตามยอดขายจริงให้เอง)
                </label>
                <p className="text-xs text-muted-foreground">
                    กดปุ่ม «บันทึกข้อมูลฟอนต์» ด้านล่างเพื่อใช้ค่าใหม่ · โปรจับคู่/ซื้อครบ N ฟอนต์ ตั้งที่เมนู «ร้านฟอนต์ · ใบอนุญาต» → แท็บ
                    «โปรร้านฟอนต์»
                </p>
            </div>

            {/* ชุดฟอนต์: ขายหลายฟอนต์ในราคาเดียว ลูกค้าได้ใบอนุญาตทุกฟอนต์ */}
            <div id="font-bundle" className="scroll-mt-24 space-y-3 rounded-xl border border-border p-4">
                <label className="flex items-center gap-3 font-medium" onChange={markChanged}>
                    <input
                        type="checkbox"
                        checked={bundle.enabled}
                        aria-describedby={bundle.enabled ? "font-bundle-hint" : undefined}
                        disabled={pending}
                        onChange={(e) => setBundle({ ...bundle, enabled: e.target.checked })}
                        className="size-4 accent-primary"
                    />
                    สินค้านี้เป็น «ชุดฟอนต์» (ซื้อแล้วได้ใบอนุญาตทุกฟอนต์ในชุด)
                </label>
                {bundle.enabled && (
                    <>
                        <p id="font-bundle-hint" role="status" className={cn("text-sm", bundleMissing ? "text-destructive" : "text-muted-foreground")}>
                            {bundleMissing
                                ? data.fonts.length
                                    ? "กรุณาเลือกฟอนต์เดี่ยวในร้านอย่างน้อย 1 ตัว หรือเอาติ๊กชุดฟอนต์ออกหากขายตัวเดียว"
                                    : "ยังไม่มีฟอนต์เดี่ยวอื่นในร้าน เพิ่มฟอนต์เดี่ยวก่อน หรือเอาติ๊กชุดฟอนต์ออกหากขายตัวเดียว"
                                : `เลือกแล้ว ${bundle.ids.length} ฟอนต์ · เลือกได้สูงสุด ${MAX_BUNDLE_FONTS} ตัว`}
                        </p>
                        {missingFiles.length > 0 && (
                            <div className="space-y-1 rounded-xl bg-warning/10 p-3 text-sm">
                                <p className="font-medium">ยังขาดไฟล์ขาย {missingFiles.length} ตัว</p>
                                <p className="text-muted-foreground">บันทึกชุดไว้ก่อนได้ ลูกค้าต้องรอจนกว่าจะอัปโหลดไฟล์ครบ</p>
                                <ul className="max-h-36 overflow-y-auto">
                                    {missingFiles.map((f) => (
                                        <li key={f.id}>
                                            <Link
                                                className="inline-block break-words py-1.5 font-medium text-primary underline underline-offset-4"
                                                href={`/admin/fonts/${f.id}#font-sale-file`}
                                                target="_blank"
                                                rel="noopener"
                                            >
                                                อัปโหลดไฟล์ของ {f.name} <span className="sr-only">(เปิดแท็บใหม่)</span>↗
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                        {data.fonts.length > 0 && (
                            <Input type="search" aria-label="ค้นหาฟอนต์ในร้าน" placeholder="ค้นหาฟอนต์…" value={search} onChange={(e) => setSearch(e.target.value)} />
                        )}
                        {data.fonts.length > 0 && !fonts.length && <p className="text-sm text-muted-foreground">ไม่พบฟอนต์ที่ค้นหา</p>}
                        <ul className="max-h-64 space-y-1 overflow-y-auto" onChange={markChanged}>
                            {fonts.map((f) => (
                                <li key={f.id}>
                                    <label className="flex items-center gap-3 rounded-lg px-2 py-1.5 text-sm hover:bg-muted">
                                        <input
                                            type="checkbox"
                                            className="size-4 accent-primary"
                                            checked={bundle.ids.includes(f.id)}
                                            disabled={pending || (bundle.ids.length >= MAX_BUNDLE_FONTS && !bundle.ids.includes(f.id))}
                                            onChange={(e) =>
                                                setBundle({
                                                    ...bundle,
                                                    ids: e.target.checked ? [...bundle.ids, f.id] : bundle.ids.filter((x) => x !== f.id),
                                                })
                                            }
                                        />
                                        <span className="min-w-0 flex-1 break-words">{f.name}</span>
                                        {f.has_file === false && <span className="text-xs text-warning">ไม่มีไฟล์ขาย</span>}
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

            <Button
                onClick={save}
                loading={pending}
                disabled={!!uploading || bundleMissing}
                aria-describedby={bundleMissing ? "font-bundle-hint" : undefined}
                className="self-end"
            >
                {pending ? null : <Save aria-hidden="true" />}
                บันทึกข้อมูลฟอนต์
            </Button>
        </section>
    );
}

type AppsValue = { picked: string[]; others: string; etc: boolean };

/** ติ๊กเลือกแอปที่ใช้ฟอนต์ได้ (แสดงเป็นชิปบนหน้าฟอนต์ /fonts/[slug]) · API เก็บเป็นข้อความคั่นด้วย , (สูงสุด 600 ตัวอักษร) */
function AppPicker({ value, text, onChange }: { value: AppsValue; text: string; onChange: (v: AppsValue) => void }) {
    const toggle = (app: string, on: boolean) =>
        onChange({ ...value, picked: on ? [...value.picked, app] : value.picked.filter((a) => a !== app) });
    const groupOn = (apps: string[]) => apps.every((a) => value.picked.includes(a));
    const toggleGroup = (apps: string[]) =>
        onChange({
            ...value,
            picked: groupOn(apps)
                ? value.picked.filter((a) => !apps.includes(a))
                : [...new Set([...value.picked, ...apps])],
        });
    const tooLong = text.length > 600;
    return (
        <fieldset className="space-y-3 rounded-xl border border-border p-4 text-sm sm:col-span-2">
            <legend className="px-1 font-medium">ใช้งานได้กับ (ติ๊กได้หลายแอป)</legend>
            {FONT_APP_GROUPS.map((g) => (
                <div key={g.label} className="space-y-1.5">
                    <div className="flex items-center gap-2">
                        <p className="font-medium text-muted-foreground">{g.label}</p>
                        <button type="button" onClick={() => toggleGroup(g.apps)} className="text-xs text-primary underline">
                            {groupOn(g.apps) ? "เอาออกทั้งกลุ่ม" : "เลือกทั้งกลุ่ม"}
                        </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {g.apps.map((app) => {
                            const on = value.picked.includes(app);
                            return (
                                <label
                                    key={app}
                                    className={cn(
                                        "flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 transition-colors",
                                        on ? "border-primary bg-primary/10 font-medium" : "border-border hover:bg-muted",
                                    )}
                                >
                                    <input
                                        type="checkbox"
                                        checked={on}
                                        onChange={(e) => toggle(app, e.target.checked)}
                                        className="size-4 accent-primary"
                                    />
                                    {app}
                                </label>
                            );
                        })}
                    </div>
                </div>
            ))}
            <label className="flex flex-col gap-1.5">
                <span className="font-medium text-muted-foreground">แอปอื่น (พิมพ์เอง คั่นด้วย ,)</span>
                <Input
                    value={value.others}
                    placeholder="เช่น Sketch, Krita"
                    onChange={(e) => onChange({ ...value, others: e.target.value })}
                />
            </label>
            <label className="flex items-center gap-2">
                <input
                    type="checkbox"
                    checked={value.etc}
                    onChange={(e) => onChange({ ...value, etc: e.target.checked })}
                    className="size-4 accent-primary"
                />
                ต่อท้ายด้วย “{APPS_ETC}” (และแอปอื่นที่รองรับฟอนต์)
            </label>
            <p className={cn("text-xs", tooLong ? "text-destructive" : "text-muted-foreground")}>
                แสดงหน้าฟอนต์: {text || "— ยังไม่ได้เลือก (หน้าฟอนต์จะซ่อนแถวนี้)"}
                {tooLong && " · ยาวเกิน 600 ตัวอักษร เอาออกบางแอป"}
            </p>
        </fieldset>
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

/** 1 แถวไฟล์ตัวอย่าง (1 น้ำหนัก): ข้อความตัวอย่างด้วยฟอนต์จริง + อัปโหลด/เปลี่ยน + ลบ */
function PreviewRow({
    label,
    hint,
    path,
    sample,
    busy,
    removing,
    onFile,
    onRemove,
}: {
    label: string;
    hint: string;
    path: string | null;
    sample: string;
    busy: boolean;
    removing: boolean;
    onFile: (file: File) => void;
    onRemove?: () => void;
}) {
    const ref = useRef<HTMLParagraphElement>(null);
    const family = useFontFace(path, ref);
    return (
        <div className="space-y-2 rounded-lg bg-muted/50 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                    <p className="text-sm font-medium">{label}</p>
                    <p className="text-xs text-muted-foreground">{hint}</p>
                </div>
                <div className="flex items-center gap-2">
                    {path && onRemove && (
                        <Button
                            size="sm"
                            variant="ghost"
                            onClick={onRemove}
                            disabled={removing}
                            aria-label={`ลบไฟล์ ${label}`}
                        >
                            <Trash2 aria-hidden="true" />
                        </Button>
                    )}
                    <FilePick
                        accept={PREVIEW_EXT.map((e) => `.${e}`).join(",")}
                        busy={busy}
                        label={path ? "เปลี่ยนไฟล์" : "อัปโหลด"}
                        onFile={onFile}
                    />
                </div>
            </div>
            {path ? (
                <p
                    ref={ref}
                    className={cn("truncate rounded-lg bg-card px-4 py-3 text-3xl", !family && "opacity-40")}
                    style={family ? { fontFamily: `"${family}"` } : undefined}
                >
                    {sample}
                </p>
            ) : (
                <p className="text-sm text-muted-foreground">ยังไม่มีไฟล์</p>
            )}
        </div>
    );
}
