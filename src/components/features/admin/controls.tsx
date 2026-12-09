"use client";

import { Check, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import type { ActionResult } from "@/app/actions/result";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { FieldError, Label } from "@/components/ui/label";

type Variant = "default" | "soft" | "outline" | "ghost" | "dark";

/**
 * ปุ่มเรียก Server Action (bind อาร์กิวเมนต์มาจากฝั่ง server)
 * การกระทำที่ย้อนกลับไม่ได้ต้องกดยืนยันสองครั้ง — ไม่มีปุ่มที่กดแล้วเงียบ: แสดงผลสำเร็จ/ข้อผิดพลาดเสมอ
 */
export function ActionButton({
    action,
    label,
    confirm,
    variant = "outline",
    done = "สำเร็จ",
}: {
    action: () => Promise<ActionResult<unknown>>;
    label: string;
    confirm?: string;
    variant?: Variant;
    done?: string;
}) {
    const router = useRouter();
    const [pending, start] = useTransition();
    const [armed, setArmed] = useState(false);
    const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
    return (
        <span className="inline-flex flex-col gap-1">
            <Button
                type="button"
                size="sm"
                variant={armed ? "dark" : variant}
                disabled={pending}
                onClick={() => {
                    if (confirm && !armed) return setArmed(true);
                    setArmed(false);
                    start(async () => {
                        const r = await action();
                        setMsg(r.ok ? { ok: true, text: done } : { ok: false, text: r.message });
                        if (r.ok) router.refresh();
                    });
                }}
            >
                {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
                {armed ? confirm : label}
            </Button>
            {msg && (
                <span role="status" className={msg.ok ? "text-xs text-emerald-700" : "text-xs text-destructive"}>
                    {msg.ok && <Check className="inline size-3" aria-hidden="true" />} {msg.text}
                </span>
            )}
        </span>
    );
}

/** ป้ายของตัวเลขที่ API ส่งกลับหลังทำรายการ */
const RESULT_LABELS: Record<string, string> = {
    inserted: "นำเข้า",
    fulfilled: "ส่งให้คิวที่รอของอัตโนมัติ",
    balance_satang: "ยอดคงเหลือ (สตางค์)",
};

export interface FormField {
    name: string;
    label: string;
    type?: "text" | "textarea" | "number" | "select" | "checkbox" | "email" | "password";
    hint?: string;
    options?: { value: string; label: string }[];
    placeholder?: string;
    defaultValue?: string;
    required?: boolean;
}

/** ฟอร์มเล็กสำหรับงานหลังบ้าน (ตอบลูกค้า ส่งของเอง ปรับดาว ฯลฯ) */
export function ActionForm({
    action,
    fields,
    submit,
    done = "บันทึกแล้ว",
    reset = true,
    inline = false,
}: {
    action: (values: Record<string, string>) => Promise<ActionResult<unknown>>;
    fields: FormField[];
    submit: string;
    done?: string;
    reset?: boolean;
    inline?: boolean;
}) {
    const router = useRouter();
    const [pending, start] = useTransition();
    const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
    return (
        <form
            className={inline ? "flex flex-wrap items-end gap-2" : "flex flex-col gap-3"}
            action={(fd) =>
                start(async () => {
                    const values = Object.fromEntries(
                        fields.map((f) => [
                            f.name,
                            f.type === "checkbox" ? (fd.get(f.name) === "on" ? "1" : "") : String(fd.get(f.name) ?? ""),
                        ]),
                    );
                    const r = await action(values);
                    if (!r.ok) return setMsg({ ok: false, text: r.message });
                    const extra =
                        r.data && typeof r.data === "object"
                            ? Object.entries(r.data as Record<string, unknown>)
                                  .filter(([, v]) => typeof v === "number")
                                  .map(([k, v]) => `${RESULT_LABELS[k] ?? k}: ${v}`)
                                  .join(" · ")
                            : "";
                    setMsg({ ok: true, text: extra ? `${done} (${extra})` : done });
                    if (reset) (document.activeElement as HTMLElement | null)?.closest("form")?.reset();
                    router.refresh();
                })
            }
        >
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
                            <Label htmlFor={`af-${f.name}`} className={inline ? "text-xs" : undefined}>
                                {f.label}
                            </Label>
                            {f.type === "textarea" ? (
                                <Textarea
                                    id={`af-${f.name}`}
                                    name={f.name}
                                    placeholder={f.placeholder}
                                    defaultValue={f.defaultValue}
                                    required={f.required}
                                    rows={4}
                                />
                            ) : f.type === "select" ? (
                                <select
                                    id={`af-${f.name}`}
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
                                    id={`af-${f.name}`}
                                    name={f.name}
                                    type={
                                        f.type === "number" || f.type === "email" || f.type === "password"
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
                <Button type="submit" size="sm" disabled={pending}>
                    {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
                    {submit}
                </Button>
            </div>
            {msg && (
                <p role="status" className={msg.ok ? "text-xs text-emerald-700" : "text-xs text-destructive"}>
                    {msg.text}
                </p>
            )}
            {!msg && <FieldError>{null}</FieldError>}
        </form>
    );
}

/** เปิดดูสลิปผ่าน signed URL อายุ 60 วินาที (ขอเมื่อกดเท่านั้น) */
export function SlipViewer({ getUrl }: { getUrl: () => Promise<ActionResult<{ url: string }>> }) {
    const [url, setUrl] = useState<string | null>(null);
    const [err, setErr] = useState<string | null>(null);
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
        <span>
            <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={pending}
                onClick={() =>
                    start(async () => {
                        const r = await getUrl();
                        if (r.ok) setUrl(r.data.url);
                        else setErr(r.message);
                    })
                }
            >
                {pending && <Loader2 className="animate-spin" aria-hidden="true" />}ดูสลิป
            </Button>
            {err && <span className="text-xs text-destructive">{err}</span>}
        </span>
    );
}
