"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { assetUpload, deleteResource, saveResource } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { FieldError, Label } from "@/components/ui/label";
import { confirm, toast } from "@/components/ui/overlay";
import type { ResourceField } from "@api/modules/admin/fields";

import { ImageUploader } from "./image-uploader";
import IconPicker from "./icon-picker";

/** ฟอร์มที่สร้างจาก config ของ resource — แปลงบาท↔สตางค์ และเวลาไทย↔ISO ให้ */
export default function ResourceForm({
    resource,
    fields,
    initial,
    id,
    canDelete,
    softDelete,
}: {
    resource: string;
    fields: ResourceField[];
    initial: Record<string, unknown> | null;
    id?: string;
    canDelete: boolean;
    softDelete: boolean;
}) {
    const router = useRouter();
    const [pending, start] = useTransition();
    const [fieldErrors, setFieldErrors] = useState<Record<string, string[] | undefined>>({});

    function collect(fd: FormData) {
        const out: Record<string, unknown> = {};
        for (const f of fields) {
            const raw = fd.get(f.name);
            const s = typeof raw === "string" ? raw.trim() : "";
            switch (f.type) {
                case "boolean":
                    out[f.name] = fd.get(f.name) === "on";
                    break;
                case "number":
                    out[f.name] = s === "" ? null : Number(s);
                    break;
                case "money":
                    out[f.name] = s === "" ? null : Math.round(Number(s) * 100);
                    break;
                case "datetime":
                    out[f.name] = s ? new Date(s).toISOString() : null;
                    break;
                case "tags":
                    out[f.name] = s
                        .split("\n")
                        .map((x) => x.trim())
                        .filter(Boolean);
                    break;
                default:
                    out[f.name] = s === "" ? null : s;
            }
        }
        return out;
    }

    const val = (f: ResourceField) => {
        const v = initial?.[f.name];
        if (v === null || v === undefined) return "";
        if (f.type === "money") return String(Number(v) / 100);
        if (f.type === "datetime") {
            const d = new Date(String(v));
            return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
        }
        if (f.type === "tags") return (v as string[]).join("\n");
        return String(v);
    };

    return (
        <form
            className="flex flex-col gap-5 rounded-xl border border-border bg-card p-6"
            action={(fd) =>
                start(async () => {
                    const res = await saveResource(resource, collect(fd), id);
                    // ช่องที่กรอกผิดยังแสดงใต้ช่อง (fieldErrors) ส่วนผลรวมแจ้งเป็น toast
                    setFieldErrors(res.ok ? {} : (res.fieldErrors ?? {}));
                    if (!toast.result(res, "บันทึกแล้ว")) return;
                    router.push(`/admin/r/${resource}`);
                    router.refresh();
                })
            }
        >
            {fields.map((f) => (
                <div key={f.name} className="flex flex-col gap-2">
                    {f.type === "boolean" ? (
                        <label className="flex items-center gap-3 text-sm font-medium">
                            <input
                                type="checkbox"
                                name={f.name}
                                defaultChecked={initial ? Boolean(initial[f.name]) : true}
                                className="size-4 accent-[var(--primary)]"
                            />
                            {f.label}
                        </label>
                    ) : (
                        <>
                            <Label htmlFor={f.name}>
                                {f.label}
                                {f.required && <span className="text-destructive"> *</span>}
                            </Label>
                            {f.type === "image" && f.image ? (
                                <ImageField field={f} initial={(initial?.[f.name] as string | null) ?? null} />
                            ) : f.type === "textarea" || f.type === "tags" ? (
                                <Textarea
                                    id={f.name}
                                    name={f.name}
                                    defaultValue={val(f)}
                                    rows={f.type === "tags" ? 4 : 5}
                                />
                            ) : f.type === "icon" ? (
                                <IconPicker name={f.name} value={val(f) || null} label={f.label} />
                            ) : f.type === "select" ? (
                                <select
                                    id={f.name}
                                    name={f.name}
                                    defaultValue={val(f) || f.options?.[0]?.value}
                                    className="h-12 rounded-md border border-input bg-card px-4"
                                >
                                    {f.options?.map((o) => (
                                        <option key={o.value} value={o.value}>
                                            {o.label}
                                        </option>
                                    ))}
                                </select>
                            ) : (
                                <Input
                                    id={f.name}
                                    name={f.name}
                                    defaultValue={val(f)}
                                    required={f.required}
                                    type={
                                        f.type === "number" || f.type === "money"
                                            ? "number"
                                            : f.type === "datetime"
                                              ? "datetime-local"
                                              : "text"
                                    }
                                    step={f.type === "money" ? "0.01" : f.type === "number" ? "any" : undefined}
                                    inputMode={f.type === "number" || f.type === "money" ? "decimal" : undefined}
                                />
                            )}
                        </>
                    )}
                    {f.help && <p className="text-xs text-muted-foreground">{f.help}</p>}
                    <FieldError>{fieldErrors[f.name]?.[0]}</FieldError>
                </div>
            ))}
            <div className="flex flex-wrap gap-2">
                <Button type="submit" loading={pending}>
                    บันทึก
                </Button>
                {canDelete && id && (
                    <Button
                        type="button"
                        variant="outline"
                        disabled={pending}
                        onClick={async () => {
                            // ถามยืนยันก่อน (ลบแล้วย้อนกลับไม่ได้)
                            const ok = await confirm({
                                title: softDelete ? "ปิดการใช้งานรายการนี้?" : "ลบรายการนี้?",
                                description: softDelete ? "ลูกค้าจะไม่เห็นรายการนี้อีก" : "ลบแล้วย้อนกลับไม่ได้",
                                confirmText: softDelete ? "ปิดการใช้งาน" : "ลบ",
                                danger: true,
                            });
                            if (!ok) return;
                            start(async () => {
                                const res = await deleteResource(resource, id);
                                if (!toast.result(res, softDelete ? "ปิดการใช้งานแล้ว" : "ลบแล้ว")) return;
                                router.push(`/admin/r/${resource}`);
                                router.refresh();
                            });
                        }}
                    >
                        {softDelete ? "ปิดการใช้งาน" : "ลบ"}
                    </Button>
                )}
            </div>
        </form>
    );
}

function ImageField({ field, initial }: { field: ResourceField; initial: string | null }) {
    const [path, setPath] = useState(initial);
    const spec = field.image!;
    return (
        <ImageUploader
            name={field.name}
            value={path}
            onChange={setPath}
            preset={{ maxWidth: spec.width, maxHeight: spec.height, label: `${spec.width}×${spec.height}px` }}
            requestUpload={assetUpload.bind(null, spec.kind)}
            aspect={spec.width > spec.height * 1.5 ? "aspect-[8/3]" : "aspect-square"}
        />
    );
}
