"use client";

import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { assetUpload, saveSetting } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { FieldError, Label } from "@/components/ui/label";
import { IMAGE_PRESETS } from "@/lib/image-compress";

import { ImageUploader } from "./image-uploader";

/** ฟอร์มตั้งค่าที่สร้างจากชนิดค่าปัจจุบัน (boolean/number/string) — ตรวจความถูกต้องซ้ำด้วย Zod ที่ server */
export default function SettingForm({
    settingKey,
    value,
    meta,
}: {
    settingKey: string;
    value: Record<string, unknown>;
    meta: {
        fields: Record<string, string>;
        options?: Record<string, string[]>;
        long?: string[];
        images?: Record<string, "logo" | "favicon">;
    };
}) {
    const router = useRouter();
    const [pending, start] = useTransition();
    const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
    const [errs, setErrs] = useState<Record<string, string[] | undefined>>({});
    const names = Object.keys(meta.fields);
    const [images, setImages] = useState<Record<string, string | null>>(() =>
        Object.fromEntries(Object.keys(meta.images ?? {}).map((k) => [k, (value[k] as string | null) ?? null])),
    );
    const kind = (n: string) =>
        typeof value[n] === "boolean" ? "boolean" : typeof value[n] === "number" ? "number" : "string";

    return (
        <form
            className="flex flex-col gap-5 rounded-xl border border-border bg-card p-6"
            action={(fd) =>
                start(async () => {
                    const out: Record<string, unknown> = { ...value };
                    for (const n of names) {
                        if (meta.images?.[n]) {
                            out[n] = images[n] ?? null;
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
                    setMsg(r.ok ? { ok: true, text: "บันทึกแล้ว" } : { ok: false, text: r.message });
                    if (r.ok) router.refresh();
                })
            }
        >
            {names.map((n) => (
                <div key={n} className="flex flex-col gap-1.5">
                    {meta.images?.[n] ? (
                        <>
                            <span className="text-sm font-medium">{meta.fields[n]}</span>
                            <ImageUploader
                                value={images[n] ?? null}
                                onChange={(p) => setImages((cur) => ({ ...cur, [n]: p }))}
                                preset={IMAGE_PRESETS[meta.images[n]]}
                                requestUpload={assetUpload.bind(null, "branding")}
                            />
                        </>
                    ) : kind(n) === "boolean" ? (
                        <label className="flex items-center gap-3 text-sm font-medium">
                            <input type="checkbox" name={n} defaultChecked={value[n] === true} className="size-4" />
                            {meta.fields[n]}
                        </label>
                    ) : (
                        <>
                            <Label htmlFor={`s-${n}`}>{meta.fields[n]}</Label>
                            {meta.options?.[n] ? (
                                <select
                                    id={`s-${n}`}
                                    name={n}
                                    defaultValue={String(value[n] ?? "")}
                                    className="h-12 rounded-md border border-input bg-card px-4"
                                >
                                    {meta.options[n]!.map((o) => (
                                        <option key={o} value={o}>
                                            {o}
                                        </option>
                                    ))}
                                </select>
                            ) : meta.long?.includes(n) ? (
                                <Textarea
                                    id={`s-${n}`}
                                    name={n}
                                    defaultValue={String(value[n] ?? "")}
                                    rows={n.endsWith("_md") ? 14 : 4}
                                />
                            ) : (
                                <Input
                                    id={`s-${n}`}
                                    name={n}
                                    defaultValue={value[n] == null ? "" : String(value[n])}
                                    type={kind(n) === "number" ? "number" : "text"}
                                    step="any"
                                />
                            )}
                        </>
                    )}
                    <FieldError>{errs[n]?.[0]}</FieldError>
                </div>
            ))}
            <div className="flex items-center gap-3">
                <Button type="submit" disabled={pending}>
                    {pending && <Loader2 className="animate-spin" aria-hidden="true" />}บันทึก
                </Button>
                {msg && (
                    <span role="status" className={msg.ok ? "text-sm text-emerald-700" : "text-sm text-destructive"}>
                        {msg.text}
                    </span>
                )}
            </div>
        </form>
    );
}
