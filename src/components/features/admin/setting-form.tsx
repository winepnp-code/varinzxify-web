"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { assetUpload, saveSetting } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/overlay";
import { Input, Textarea } from "@/components/ui/input";
import { FieldError, Label } from "@/components/ui/label";
import { IMAGE_PRESETS } from "@/lib/image-compress";
import { cn } from "@/lib/utils";

import { ImageUploader } from "./image-uploader";
import SettingPreview, { type HomePreviewContext } from "./setting-preview";

const homeShelfLabels: Record<string, string> = {
    separate: "แยกขายดีและแนะนำ",
    bestsellers: "ขายดี",
    featured: "แนะนำ",
    combined: "รวมขายดีและแนะนำ",
};

/** ฟอร์มตั้งค่าที่สร้างจากชนิดค่าปัจจุบัน (boolean/number/string) — ตรวจความถูกต้องซ้ำด้วย Zod ที่ server */
export default function SettingForm({
    settingKey,
    value,
    meta,
    home,
}: {
    settingKey: string;
    value: Record<string, unknown>;
    home?: HomePreviewContext;
    meta: {
        fields: Record<string, string>;
        options?: Record<string, string[]>;
        long?: string[];
        images?: Record<string, "logo" | "favicon">;
    };
}) {
    const router = useRouter();
    const [pending, start] = useTransition();
    const [errs, setErrs] = useState<Record<string, string[] | undefined>>({});
    const names = Object.keys(meta.fields);
    const [draft, setDraft] = useState(value);
    const change = (key: string, next: unknown) => setDraft((current) => ({ ...current, [key]: next }));
    const kind = (n: string) =>
        typeof value[n] === "boolean" ? "boolean" : typeof value[n] === "number" ? "number" : "string";

    return (
        <div className="@container">
            <form
                className={cn(
                    "flex flex-col gap-5 rounded-2xl border border-border bg-card shadow-sm p-6",
                    // จอกว้าง: ช่องกรอกซ้าย พรีวิวขวา (เลื่อนตาม) ไม่เหลือที่โล่ง · ฟอร์มที่มีรูปแบ่งช่องกรอก 2 คอลัมน์อยู่แล้ว
                    !meta.images &&
                        "@4xl:grid @4xl:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] @4xl:grid-rows-[auto_1fr] @4xl:gap-x-8",
                )}
                action={(fd) =>
                    start(async () => {
                        const out: Record<string, unknown> = { ...value };
                        for (const n of names) {
                            if (meta.images?.[n]) {
                                out[n] = draft[n] ?? null;
                                continue;
                            }
                            const raw = String(fd.get(n) ?? "").trim();
                            out[n] =
                                kind(n) === "boolean"
                                    ? fd.get(n) === "on"
                                    : kind(n) === "number"
                                      ? Number(raw)
                                      : raw === "" && value[n] === null
                                        ? null
                                        : raw;
                        }
                        const r = await saveSetting(settingKey, out);
                        setErrs(r.ok ? {} : (r.fieldErrors ?? {}));
                        toast.result(r, "บันทึกแล้ว");
                        if (r.ok) router.refresh();
                    })
                }
            >
                {/* ฟอร์มที่มีช่องอัปโหลดรูป (ข้อมูลร้าน) วาง 2 คอลัมน์บนจอกว้าง · ฟอร์มอื่นเรียงลงมา */}
                <div className={meta.images ? "grid items-start gap-5 lg:grid-cols-2" : "flex min-w-0 flex-col gap-5"}>
                    {names.map((n) => (
                        <div key={n} className="flex flex-col gap-1.5">
                            {meta.images?.[n] ? (
                                <>
                                    <span className="text-sm font-medium">{meta.fields[n]}</span>
                                    <ImageUploader
                                        value={(draft[n] as string | null) ?? null}
                                        onChange={(p) => change(n, p)}
                                        preset={IMAGE_PRESETS[meta.images[n]]}
                                        requestUpload={assetUpload.bind(null, "branding")}
                                    />
                                </>
                            ) : kind(n) === "boolean" ? (
                                <label className="flex items-center gap-3 text-sm font-medium">
                                    <input
                                        type="checkbox"
                                        name={n}
                                        checked={draft[n] === true}
                                        onChange={(e) => change(n, e.target.checked)}
                                        className="size-4"
                                    />
                                    {meta.fields[n]}
                                </label>
                            ) : (
                                <>
                                    <Label htmlFor={`s-${n}`}>{meta.fields[n]}</Label>
                                    {meta.options?.[n] ? (
                                        <select
                                            id={`s-${n}`}
                                            name={n}
                                            value={String(draft[n] ?? meta.options[n]?.[0] ?? "")}
                                            onChange={(e) => change(n, e.target.value)}
                                            className="h-12 rounded-md border border-input bg-card px-4"
                                        >
                                            {meta.options[n]!.map((o) => (
                                                <option key={o} value={o}>
                                                    {n === "home_shelves" ? (homeShelfLabels[o] ?? o) : o}
                                                </option>
                                            ))}
                                        </select>
                                    ) : meta.long?.includes(n) ? (
                                        <Textarea
                                            id={`s-${n}`}
                                            name={n}
                                            value={String(draft[n] ?? "")}
                                            onChange={(e) => change(n, e.target.value)}
                                            rows={n.endsWith("_md") ? 14 : 4}
                                        />
                                    ) : (
                                        <Input
                                            id={`s-${n}`}
                                            name={n}
                                            value={draft[n] == null ? "" : String(draft[n])}
                                            onChange={(e) => change(n, e.target.value)}
                                            type={kind(n) === "number" ? "number" : "text"}
                                            step="any"
                                        />
                                    )}
                                </>
                            )}
                            <FieldError>{errs[n]?.[0]}</FieldError>
                        </div>
                    ))}
                </div>
                <div
                    className={cn(
                        "min-w-0",
                        !meta.images &&
                            "@4xl:sticky @4xl:top-6 @4xl:col-start-2 @4xl:row-span-2 @4xl:row-start-1 @4xl:self-start",
                    )}
                >
                    <SettingPreview settingKey={settingKey} values={draft} labels={meta.fields} home={home} />
                </div>
                <div className="flex items-center gap-3">
                    <Button type="submit" loading={pending}>
                        บันทึก
                    </Button>
                </div>
            </form>
        </div>
    );
}
