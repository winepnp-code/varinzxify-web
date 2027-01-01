"use client";

import { useSitePath } from "@/lib/use-site-path";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";

import type { ActionResult } from "@/app/actions/result";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { confirm, toast } from "@/components/ui/overlay";
import { PreviewRows } from "./admin-preview";
import { actionDestination } from "./preview-destinations";

type Variant = "default" | "soft" | "outline" | "ghost" | "dark";

/**
 * ปุ่มเรียก Server Action (bind อาร์กิวเมนต์มาจากฝั่ง server)
 * - แสดงผลที่จะเกิดขึ้นและรอยืนยันก่อนเรียก Server Action
 * - ไม่มีปุ่มที่กดแล้วเงียบ: แจ้งผลสำเร็จ/ข้อผิดพลาดเป็น toast เสมอ
 */
export function ActionButton({
    action,
    label,
    confirm: confirmText,
    variant = "outline",
    done = "สำเร็จ",
}: {
    action: () => Promise<ActionResult<unknown>>;
    label: string;
    /** คำถามยืนยัน เช่น "ยืนยันยกเลิกคำสั่งซื้อ?" */
    confirm?: string;
    variant?: Variant;
    done?: string;
}) {
    const router = useRouter();
    const target = actionDestination(useSitePath(), label);
    const [pending, start] = useTransition();
    return (
        <Button
            type="button"
            size="sm"
            variant={variant}
            loading={pending}
            onClick={async () => {
                if (
                    !(await confirm({
                        title: confirmText ?? `ตรวจสอบก่อน${label}`,
                        description: `${target.title} · ${target.text}`,
                        confirmText: label,
                        danger: Boolean(confirmText),
                    }))
                )
                    return;
                start(async () => {
                    if (toast.result(await action(), done)) router.refresh();
                });
            }}
        >
            {label}
        </Button>
    );
}

/** ป้ายของตัวเลขที่ API ส่งกลับหลังทำรายการ */
const RESULT_LABELS: Record<string, string> = {
    inserted: "นำเข้า",
    fulfilled: "ส่งให้คิวที่รอของอัตโนมัติ",
    balance_satang: "ยอดคงเหลือ (สตางค์)",
    refunded_baht: "คืนเครดิต (บาท)", // ← cancelPaidOrderForm (หน้าออเดอร์)
    balance_baht: "ยอดคงเหลือ (บาท)", // ← adjustBalanceForm (หน้าลูกค้า)
};

export interface FormField {
    name: string;
    label: string;
    type?: "text" | "textarea" | "number" | "select" | "checkbox" | "email" | "password" | "date" | "datetime-local";
    hint?: string;
    options?: { value: string; label: string }[];
    placeholder?: string;
    defaultValue?: string;
    required?: boolean;
}

/** ฟอร์มเล็กสำหรับงานหลังบ้าน (ตอบลูกค้า ส่งของเอง ปรับดาว ฯลฯ) */
export function ActionForm({
    action,
    formAction,
    fields,
    submit,
    done = "บันทึกแล้ว",
    reset = true,
    inline = false,
}: ({
    action: (values: Record<string, string>) => Promise<ActionResult<unknown>>;
    formAction?: never;
} | {
    formAction: (form: FormData) => Promise<ActionResult<unknown>>;
    action?: never;
}) & {
    fields: FormField[];
    submit: string;
    done?: string;
    reset?: boolean;
    inline?: boolean;
}) {
    const router = useRouter();
    const fieldId = useId();
    const target = actionDestination(useSitePath(), submit);
    const [pending, start] = useTransition();
    return (
        <form
            className={inline ? "flex flex-wrap items-end gap-2" : "flex flex-col gap-3"}
            onSubmit={async (event) => {
                event.preventDefault();
                if (pending) return;
                const form = event.currentTarget;
                const fd = new FormData(form);
                const values = Object.fromEntries(
                    fields.map((f) => [
                        f.name,
                        f.type === "checkbox" ? (fd.get(f.name) === "on" ? "1" : "") : String(fd.get(f.name) ?? ""),
                    ]),
                );
                const accepted = await confirm({
                    title: `พรีวิวก่อน${submit}`,
                    description: `${target.title} · ${target.text}`,
                    confirmText: submit,
                    cancelText: "กลับไปแก้ไข",
                    body: (
                        <div className="space-y-3">
                            {submit === "ส่งแจ้งเตือน" && (
                                <div className="rounded-xl border border-primary/30 bg-pastel-pink/40 p-4">
                                    <p className={`break-words font-medium ${values.link ? "underline" : ""}`}>
                                        {values.title}
                                    </p>
                                    {values.body && (
                                        <p className="break-words text-sm text-muted-foreground">{values.body}</p>
                                    )}
                                </div>
                            )}
                            <PreviewRows
                                rows={fields.map((field) => {
                                    const value = values[field.name] ?? "";
                                    const privateValue =
                                        field.type === "password" ||
                                        /(?:^|_)(?:secret|pass|password|token|pin|key|lines|csv|credential)(?:_|$)/i.test(
                                            field.name,
                                        );
                                    return {
                                        label: field.label,
                                        value: privateValue
                                            ? value
                                                ? "กรอกข้อมูลแล้ว · ซ่อนในพรีวิว"
                                                : "—"
                                            : field.type === "checkbox"
                                              ? value
                                                  ? "เปิด"
                                                  : "ปิด"
                                              : (field.options?.find((option) => option.value === value)?.label ??
                                                (value || "—")),
                                    };
                                })}
                            />
                        </div>
                    ),
                });
                if (!accepted) return;
                start(async () => {
                    // ฟอร์มคีย์ลับส่ง FormData โดยตรง เพื่อไม่ส่งคีย์เป็นอาร์กิวเมนต์ข้อความในโหมดพัฒนา
                    const r = formAction ? await formAction(fd) : await action(values);
                    if (!r.ok) return void toast.error(r.message);
                    const extra =
                        r.data && typeof r.data === "object"
                            ? Object.entries(r.data as Record<string, unknown>)
                                  .filter(([, v]) => typeof v === "number")
                                  .map(([k, v]) => `${RESULT_LABELS[k] ?? k}: ${v}`)
                                  .join(" · ")
                            : "";
                    // ผลลัพธ์ตัวเลขจาก API (เช่น นำเข้า 20 รายการ) แสดงเป็นคำอธิบายใต้ toast
                    toast.success(done, extra ? { description: extra } : undefined);
                    if (reset) form.reset();
                    router.refresh();
                });
            }}
        >
            {/* ฟอร์มที่มีช่องบังคับ: บอกความหมายของดอกจันไว้บนสุด (ไม่แสดงในฟอร์มแบบแถวเดียว) */}
            {!inline && fields.some((f) => f.required) && (
                <p className="text-xs text-muted-foreground">
                    <span className="text-destructive" aria-hidden="true">
                        *
                    </span>{" "}
                    = จำเป็นต้องกรอก
                </p>
            )}
            {fields.map((f) => (
                <div key={f.name} className={inline ? "flex flex-col gap-1" : "flex flex-col gap-1.5"}>
                    {f.type === "checkbox" ? (
                        <label className="flex items-center gap-2 text-sm">
                            <input
                                type="checkbox"
                                name={f.name}
                                defaultChecked={f.defaultValue === "1"}
                                className="size-4"
                            />
                            {f.label}
                        </label>
                    ) : (
                        <>
                            <Label htmlFor={`${fieldId}-${f.name}`} className={inline ? "text-xs" : undefined}>
                                {f.label}
                                {/* ช่องบังคับกรอก: ดอกจันแดง (โปรแกรมอ่านหน้าจออ่านว่า "จำเป็น") */}
                                {f.required && (
                                    <>
                                        <span className="ms-0.5 text-destructive" aria-hidden="true">
                                            *
                                        </span>
                                        <span className="sr-only"> (จำเป็น)</span>
                                    </>
                                )}
                            </Label>
                            {f.type === "textarea" ? (
                                <Textarea
                                    id={`${fieldId}-${f.name}`}
                                    name={f.name}
                                    placeholder={f.placeholder}
                                    defaultValue={f.defaultValue}
                                    required={f.required}
                                    rows={4}
                                />
                            ) : f.type === "select" ? (
                                <select
                                    id={`${fieldId}-${f.name}`}
                                    name={f.name}
                                    defaultValue={f.defaultValue}
                                    className="h-11 rounded-md border border-input bg-card px-3 text-sm"
                                >
                                    {f.options?.map((o) => (
                                        <option key={o.value} value={o.value}>
                                            {o.label}
                                        </option>
                                    ))}
                                </select>
                            ) : (
                                <Input
                                    id={`${fieldId}-${f.name}`}
                                    name={f.name}
                                    type={
                                        f.type === "number" ||
                                        f.type === "email" ||
                                        f.type === "password" ||
                                            f.type === "date" || f.type === "datetime-local"
                                            ? f.type
                                            : "text"
                                    }
                                    autoComplete={f.type === "password" ? "new-password" : undefined}
                                    step="any"
                                    placeholder={f.placeholder}
                                    defaultValue={f.defaultValue}
                                    required={f.required}
                                    className={inline ? "h-11" : undefined}
                                />
                            )}
                            {f.hint && <span className="text-xs text-muted-foreground">{f.hint}</span>}
                        </>
                    )}
                </div>
            ))}
            <div>
                <Button type="submit" size="sm" loading={pending}>
                    {submit}
                </Button>
            </div>
        </form>
    );
}

/** เปิดดูสลิปผ่าน signed URL อายุ 60 วินาที (ขอเมื่อกดเท่านั้น) */
export function SlipViewer({ getUrl }: { getUrl: () => Promise<ActionResult<{ url: string }>> }) {
    const [url, setUrl] = useState<string | null>(null);
    const [pending, start] = useTransition();
    if (url) {
        // eslint-disable-next-line @next/next/no-img-element -- signed URL อายุสั้น ไม่ผ่าน image optimizer/แคช
        return (
            <a href={url} target="_blank" rel="noreferrer noopener">
                <img
                    src={url}
                    alt="สลิปโอนเงิน"
                    className="max-h-72 rounded-lg border border-border"
                    referrerPolicy="no-referrer"
                />
            </a>
        );
    }
    return (
        <Button
            type="button"
            size="sm"
            variant="ghost"
            loading={pending}
            onClick={() =>
                start(async () => {
                    const r = await getUrl();
                    if (r.ok) setUrl(r.data.url);
                    else toast.error(r.message);
                })
            }
        >
            ดูสลิป
        </Button>
    );
}
