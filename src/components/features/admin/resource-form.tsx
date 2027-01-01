"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { assetUpload, deleteResource, saveResource } from "@/app/actions/admin";
import { premiumRuleUsage } from "@/app/actions/premium";
import { Button } from "@/components/ui/button";
import { AppIcon } from "@/components/ui/app-icon";
import { Input, Textarea } from "@/components/ui/input";
import { FieldError, Label } from "@/components/ui/label";
import { confirm, toast } from "@/components/ui/overlay";
import { NAV_LINK_OPTIONS } from "@/lib/nav-links";
import { cn } from "@/lib/utils";
import { formatTHB } from "@/lib/validators/money";
import { IMAGE_PRESETS } from "@/lib/image-compress";
import { publicImageUrl } from "@/lib/storage-url";
import type { ResourceField } from "@api/modules/admin/fields";

import { ImageUploader } from "./image-uploader";
import IconPicker from "./icon-picker";
import { AdminPreview, PreviewPlacement, PreviewRows } from "./admin-preview";
import { RESOURCE_DESTINATIONS } from "./preview-destinations";

// รายการใหม่: ช่องพวกนี้เริ่มแบบไม่ติ๊ก ให้ตรงกับค่าเริ่มต้นฝั่ง API (src/modules/admin/resources.ts) · ช่องอื่น เช่น "แสดงหน้าเว็บ" เริ่มแบบติ๊ก
const OFF_BY_DEFAULT = new Set(["vip_only", "featured", "recommended"]);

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
    const [draft, setDraft] = useState<Record<string, unknown>>(() => initial ?? {});
    const destination = RESOURCE_DESTINATIONS[resource];
    const imageKey = fields.find((field) => field.type === "image")?.name;
    const previewImage =
        imageKey && typeof draft[imageKey] === "string" ? publicImageUrl(draft[imageKey] as string) : null;
    const change = (name: string, value: unknown) => setDraft((current) => ({ ...current, [name]: value }));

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
        <div className="@container">
            {/* จอกว้าง: ช่องกรอกซ้าย พรีวิวขวา (เลื่อนตาม) ไม่เหลือที่โล่ง */}
            <form
                className="flex flex-col gap-5 rounded-2xl border border-border bg-card shadow-sm p-6 @4xl:grid @4xl:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] @4xl:grid-rows-[auto_1fr] @4xl:gap-x-8"
                onChange={(event) => {
                    const field = event.nativeEvent.target;
                    if (!(
                        field instanceof HTMLInputElement ||
                        field instanceof HTMLSelectElement ||
                        field instanceof HTMLTextAreaElement
                    ))
                        return;
                    const config = fields.find((entry) => entry.name === field.name);
                    if (config)
                        change(
                            field.name,
                            field instanceof HTMLInputElement && config.type === "boolean"
                                ? field.checked
                                : field.value,
                        );
                }}
                onSubmit={(event) => {
                    event.preventDefault();
                    if (pending) return;
                    const fd = new FormData(event.currentTarget);
                    start(async () => {
                        const res = await saveResource(resource, collect(fd), id);
                        // ช่องที่กรอกผิดยังแสดงใต้ช่อง (fieldErrors) ส่วนผลรวมแจ้งเป็น toast
                        setFieldErrors(res.ok ? {} : (res.fieldErrors ?? {}));
                        if (!toast.result(res, "บันทึกแล้ว")) return;
                        router.push(`/admin/r/${resource}`);
                        router.refresh();
                    });
                }}
            >
                <div className="flex min-w-0 flex-col gap-5">
                    {destination && <PreviewPlacement destinations={[destination]} />}
                    {fields.map((f) => (
                        <div key={f.name} className="flex flex-col gap-2">
                            {f.type === "boolean" ? (
                                <label className="flex items-center gap-3 text-sm font-medium">
                                    <input
                                        type="checkbox"
                                        name={f.name}
                                        defaultChecked={initial ? Boolean(initial[f.name]) : !OFF_BY_DEFAULT.has(f.name)}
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
                                        <ImageField
                                            field={f}
                                            initial={(initial?.[f.name] as string | null) ?? null}
                                            onChange={(path) => change(f.name, path)}
                                        />
                                    ) : f.type === "textarea" || f.type === "tags" ? (
                                        <Textarea
                                            id={f.name}
                                            name={f.name}
                                            defaultValue={val(f)}
                                            rows={f.type === "tags" ? 4 : 5}
                                        />
                                    ) : f.type === "icon" ? (
                                        <IconPicker
                                            name={f.name}
                                            value={val(f) || null}
                                            label={f.label}
                                            onChange={(icon) => change(f.name, icon)}
                                        />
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
                                            list={f.name === "link" ? "link-options" : undefined}
                                            type={
                                                f.type === "number" || f.type === "money"
                                                    ? "number"
                                                    : f.type === "datetime"
                                                      ? "datetime-local"
                                                      : "text"
                                            }
                                            step={f.type === "money" ? "0.01" : f.type === "number" ? "any" : undefined}
                                            inputMode={
                                                f.type === "number" || f.type === "money" ? "decimal" : undefined
                                            }
                                        />
                                    )}
                                </>
                            )}
                            {f.help && <p className="text-xs text-muted-foreground">{f.help}</p>}
                            <FieldError>{fieldErrors[f.name]?.[0]}</FieldError>
                        </div>
                    ))}
                    {/* ช่องลิงก์: กดแล้วมีหน้าในร้านให้เลือก หรือพิมพ์/วางลิงก์เองก็ได้ (รายการจาก lib/nav-links.ts) */}
                    {fields.some((f) => f.name === "link") && (
                        <datalist id="link-options">
                            {NAV_LINK_OPTIONS.map((l) => (
                                <option key={l.id} value={l.href}>
                                    {l.label}
                                </option>
                            ))}
                        </datalist>
                    )}
                </div>
                <div className="min-w-0 @4xl:sticky @4xl:top-6 @4xl:col-start-2 @4xl:row-span-2 @4xl:row-start-1 @4xl:self-start">
                    <AdminPreview caption={destination?.title ?? "ตัวอย่างรายการในหลังบ้าน"}>
                        {draft.active === false && (
                            <p className="text-sm text-muted-foreground">สถานะปิด · รายการนี้จะถูกซ่อน</p>
                        )}
                        {resource === "faqs" ? (
                            <details className="rounded-lg border border-border bg-card p-3">
                                <summary className="cursor-pointer break-words font-medium">
                                    {String(draft.question || "หัวข้อคำถาม")}
                                </summary>
                                <p className="mt-2 whitespace-pre-wrap break-words text-sm">
                                    {String(draft.answer || "คำตอบจะแสดงตรงนี้")}
                                </p>
                            </details>
                        ) : (
                            <div className="rounded-2xl border border-border bg-card shadow-sm p-4">
                                {previewImage && (
                                    <Image
                                        src={previewImage}
                                        alt="รูปตัวอย่าง"
                                        width={600}
                                        height={220}
                                        unoptimized
                                        className={cn(
                                            "mb-3 w-full rounded-lg",
                                            // ป๊อปอัปประกาศแสดงรูปทั้งใบ ไม่ตัดขอบ
                                            resource === "announcements"
                                                ? "max-h-96 object-contain"
                                                : "max-h-48 object-cover",
                                        )}
                                    />
                                )}
                                {typeof draft.icon === "string" && draft.icon && (
                                    <AppIcon name={draft.icon} className="mb-2 size-5 text-primary" />
                                )}
                                {[
                                    "banners",
                                    "announcements",
                                    "promotions",
                                    "rewards",
                                    "membership_plans",
                                    "categories",
                                ].includes(resource) && (
                                    <h3 className="mb-2 break-words font-display text-xl">
                                        {String(draft.title || draft.name || draft.message || "หัวข้อตัวอย่าง")}
                                    </h3>
                                )}
                                <PreviewRows
                                    rows={fields
                                        .filter((field) => field.type !== "image")
                                        .map((field) => {
                                            const value = draft[field.name];
                                            return {
                                                label: field.label,
                                                value:
                                                    field.type === "boolean"
                                                        ? (value ?? (!initial && !OFF_BY_DEFAULT.has(field.name)))
                                                            ? "เปิด"
                                                            : "ปิด"
                                                        : field.type === "money" &&
                                                            value !== "" &&
                                                            value != null &&
                                                            Number.isFinite(Number(value))
                                                          ? formatTHB(
                                                                typeof value === "number"
                                                                    ? value
                                                                    : Math.round(Number(value) * 100),
                                                            )
                                                          : (field.options?.find(
                                                                (option) => option.value === String(value),
                                                            )?.label ??
                                                            (Array.isArray(value)
                                                                ? value.join("\n")
                                                                : String(value ?? field.options?.[0]?.label ?? "—"))),
                                            };
                                        })}
                                />
                            </div>
                        )}
                    </AdminPreview>
                </div>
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
                                let description = softDelete ? "ลูกค้าจะไม่เห็นรายการนี้อีก" : "ลบแล้วย้อนกลับไม่ได้";
                                if (resource === "rule_sets") {
                                    const usage = await premiumRuleUsage(id);
                                    if (!usage.ok) {
                                        toast.error(usage.message);
                                        return;
                                    }
                                    description = usage.data.length
                                        ? `กฎนี้จะถูกนำออกจาก ${usage.data.length} แพ็กเกจ ได้แก่ ${usage.data.join(", ")}`
                                        : "กฎนี้ยังไม่ได้ผูกกับแพ็กเกจ";
                                }
                                const ok = await confirm({
                                    title: softDelete ? "ปิดการใช้งานรายการนี้?" : "ลบรายการนี้?",
                                    description,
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
        </div>
    );
}

function ImageField({
    field,
    initial,
    onChange,
}: {
    field: ResourceField;
    initial: string | null;
    onChange: (path: string | null) => void;
}) {
    const [path, setPath] = useState(initial);
    const spec = field.image!;
    return (
        <ImageUploader
            name={field.name}
            value={path}
            onChange={(next) => {
                setPath(next);
                onChange(next);
            }}
            library={spec.kind === "library"}
            preset={
                spec.kind === "popup"
                    ? IMAGE_PRESETS.popup
                    : {
                          maxWidth: spec.width,
                          maxHeight: spec.height,
                          targetKB: spec.kind === "library" ? 100 : 220,
                          label: `${spec.width}×${spec.height}px`,
                      }
            }
            requestUpload={assetUpload.bind(null, spec.kind)}
            aspect={
                spec.kind === "popup"
                    ? "aspect-[4/5]"
                    : spec.kind === "library"
                      ? "aspect-video"
                      : spec.width > spec.height * 1.5
                        ? "aspect-[8/3]"
                        : "aspect-square"
            }
        />
    );
}
