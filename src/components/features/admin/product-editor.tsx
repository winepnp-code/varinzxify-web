"use client";
import { Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import type { DeliveryTemplate } from "@api/modules/inventory/dtos/delivery-template";
import { useState, useTransition } from "react";

import { saveProduct, setVariantActive } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/overlay";
import { formatTHB } from "@/lib/validators";
import { AdminPreview } from "./admin-preview";

import { StatusToggle } from "./status-toggle";

type Variant = {
    id?: string;
    code: string;
    name: string;
    account_type: string;
    duration_days: string;
    original_price: string;
    sale_price: string;
    cost_price: string;
    delivery_mode: "inventory" | "manual" | "provider";
    delivery_template: DeliveryTemplate | null;
    provider_sku: string;
    provider_requires_server: boolean;
    stock_counter: string;
    low_stock_threshold: string;
    devices: string;
    warranty: string;
    warranty_days: string;
    renewable: boolean;
    active: boolean;
    sale_type: "instant" | "preorder" | "made_to_order";
    lead_days_min: string;
    lead_days_max: string;
};

const fromSatang = (v: unknown) => (v === null || v === undefined ? "" : String(Number(v) / 100));
const toSatang = (s: string) => (s.trim() === "" ? null : Math.round(Number(s) * 100));
const toInt = (s: string) => (s.trim() === "" ? null : Number.parseInt(s, 10));

function fromRow(v: Record<string, unknown>): Variant {
    return {
        id: v.id as string,
        code: String(v.code ?? ""),
        name: String(v.name ?? ""),
        account_type: String(v.account_type ?? ""),
        duration_days: v.duration_days == null ? "" : String(v.duration_days),
        original_price: fromSatang(v.original_price_satang),
        sale_price: fromSatang(v.sale_price_satang),
        cost_price: fromSatang(v.cost_price_satang),
        delivery_mode: (v.delivery_mode as Variant["delivery_mode"]) ?? "inventory",
        delivery_template: (v.delivery_template as DeliveryTemplate | null) ?? null,
        provider_sku: String(v.provider_sku ?? ""),
        provider_requires_server: v.provider_requires_server === true,
        stock_counter: v.stock_counter == null ? "" : String(v.stock_counter),
        low_stock_threshold: String(v.low_stock_threshold ?? 3),
        devices: ((v.devices as string[] | null) ?? []).join(", "),
        warranty: String(v.warranty ?? ""),
        warranty_days: v.warranty_days == null ? "" : String(v.warranty_days),
        renewable: v.renewable !== false,
        active: v.active !== false,
        sale_type: (v.sale_type as Variant["sale_type"]) ?? "instant",
        lead_days_min: v.lead_days_min == null ? "" : String(v.lead_days_min),
        lead_days_max: v.lead_days_max == null ? "" : String(v.lead_days_max),
    };
}
const blank = (): Variant => fromRow({ code: "", name: "", delivery_mode: "inventory", low_stock_threshold: 3 });

/** ฟอร์มสินค้า + แพ็กเกจหลายรายการ (ราคากรอกเป็นบาท ระบบเก็บเป็นสตางค์) — ต้นทุนเห็นเฉพาะหลังบ้าน */
export default function ProductEditor({
    categories,
    initial,
    id,
}: {
    categories: { value: string; label: string }[];
    initial: (Record<string, unknown> & { variants: Record<string, unknown>[] }) | null;
    id?: string;
}) {
    const router = useRouter();
    const [pending, start] = useTransition();
    const [preview, setPreview] = useState(() => ({
        name: String(initial?.name ?? ""),
        slug: String(initial?.slug ?? ""),
        short_description: String(initial?.short_description ?? ""),
        description: String(initial?.description ?? ""),
        status: String(initial?.status ?? "draft"),
    }));
    const [variants, setVariants] = useState<Variant[]>(
        initial?.variants.length ? initial.variants.map(fromRow) : [blank()],
    );
    const set = (i: number, patch: Partial<Variant>) =>
        setVariants((vs) => vs.map((v, j) => (j === i ? { ...v, ...patch } : v)));
    const str = (k: string) => (initial?.[k] == null ? "" : String(initial[k]));

    return (
        <form
            className="flex flex-col gap-6"
            onChange={(event) => {
                const input = event.nativeEvent.target;
                if (!(
                    input instanceof HTMLInputElement ||
                    input instanceof HTMLSelectElement ||
                    input instanceof HTMLTextAreaElement
                ))
                    return;
                if (Object.hasOwn(preview, input.name))
                    setPreview((current) => ({ ...current, [input.name]: input.value }));
            }}
            onSubmit={(event) => {
                event.preventDefault();
                if (pending) return;
                const fd = new FormData(event.currentTarget);
                start(async () => {
                    const g = (k: string) => String(fd.get(k) ?? "").trim();
                    const res = await saveProduct(
                        {
                            category_id: g("category_id"),
                            slug: g("slug"),
                            name: g("name"),
                            short_description: g("short_description") || null,
                            description: g("description") || null,
                            kind: g("kind"),
                            status: g("status"),
                            requires_uid: fd.get("requires_uid") === "on",
                            is_featured: fd.get("is_featured") === "on",
                            api_enabled: fd.get("api_enabled") === "on",
                            sort: Number(g("sort") || 0),
                            variants: variants.map((v, i) => ({
                                id: v.id,
                                code: v.code.trim(),
                                name: v.name.trim(),
                                account_type: v.account_type || null,
                                duration_days: toInt(v.duration_days),
                                original_price_satang: toSatang(v.original_price),
                                sale_price_satang: toSatang(v.sale_price),
                                cost_price_satang: toSatang(v.cost_price),
                                delivery_mode: v.delivery_mode,
                                delivery_template: v.delivery_mode === "inventory" ? v.delivery_template : null,
                                provider_sku: v.delivery_mode === "provider" ? v.provider_sku.trim() || null : null,
                                provider_requires_server: v.delivery_mode === "provider" && v.provider_requires_server,
                                stock_counter: v.delivery_mode === "inventory" ? null : toInt(v.stock_counter),
                                low_stock_threshold: toInt(v.low_stock_threshold) ?? 3,
                                devices: v.devices
                                    .split(",")
                                    .map((d) => d.trim())
                                    .filter(Boolean),
                                warranty: v.warranty || null,
                                warranty_days: toInt(v.warranty_days),
                                renewable: v.renewable,
                                active: v.active,
                                sort: i,
                                sale_type: v.sale_type,
                                lead_days_min: v.sale_type === "instant" ? null : toInt(v.lead_days_min),
                                lead_days_max: v.sale_type === "instant" ? null : toInt(v.lead_days_max),
                            })),
                        },
                        id,
                    );
                    if (!res.ok) {
                        const fe = res.fieldErrors
                            ? Object.entries(res.fieldErrors)
                                  .map(([k, m]) => `${k}: ${m?.[0]}`)
                                  .join(" · ")
                            : "";
                        // แจ้งเหตุผล + ช่องที่ผิด เป็น toast
                        return void toast.error(res.message, fe ? { description: fe } : undefined);
                    }
                    toast.success("บันทึกสินค้าแล้ว", { description: "หน้าร้านอัปเดตแล้ว" });
                    if (!id) router.replace(`/admin/products/${res.data.id}`);
                    router.refresh();
                });
            }}
        >
            <section className="grid gap-4 rounded-xl border border-border bg-card p-6 sm:grid-cols-2">
                <Field label="ชื่อสินค้า *">
                    <Input name="name" defaultValue={str("name")} required />
                </Field>
                <Field label="slug (URL) *">
                    <Input name="slug" defaultValue={str("slug")} required pattern="[a-z0-9-]+" />
                </Field>
                <Field label="หมวดหมู่ *">
                    <select
                        name="category_id"
                        defaultValue={str("category_id")}
                        required
                        className="h-12 rounded-md border border-input bg-card px-4"
                    >
                        <option value="" disabled>
                            เลือกหมวด
                        </option>
                        {categories.map((c) => (
                            <option key={c.value} value={c.value}>
                                {c.label}
                            </option>
                        ))}
                    </select>
                </Field>
                <div className="grid grid-cols-2 gap-3">
                    <Field label="ประเภท">
                        <select
                            name="kind"
                            defaultValue={str("kind") || "app"}
                            className="h-12 rounded-md border border-input bg-card px-3"
                        >
                            <option value="app">แอป</option>
                            <option value="game">เกม</option>
                            {/* ประเภทกำหนดว่าสินค้าโผล่ช่องทางไหน: เกม → /games, ฟอนต์ → /fonts (lib/channels.ts) */}
                            <option value="font">ฟอนต์</option>
                            {/* มือถือ/บัตร: ปกตินำเข้าจาก wePAY ที่ /admin/game-topup → /mobile, /cards */}
                            <option value="mobile">เติมเงินมือถือ</option>
                            <option value="card">บัตรเงินสด/บัตรเกม</option>
                        </select>
                    </Field>
                    <Field label="สถานะ">
                        <select
                            name="status"
                            defaultValue={str("status") || "draft"}
                            className="h-12 rounded-md border border-input bg-card px-3"
                        >
                            <option value="draft">ฉบับร่าง</option>
                            <option value="active">เปิดขาย</option>
                            <option value="out_of_stock">สินค้าหมด</option>
                            <option value="archived">เก็บถาวร</option>
                        </select>
                    </Field>
                </div>
                <Field label="คำอธิบายสั้น" className="sm:col-span-2">
                    <Input name="short_description" defaultValue={str("short_description")} maxLength={160} />
                </Field>
                <Field label="รายละเอียด / วิธีใช้งาน / เงื่อนไข" className="sm:col-span-2">
                    <Textarea name="description" defaultValue={str("description")} rows={6} />
                </Field>
                <div className="flex flex-wrap gap-5 text-sm sm:col-span-2">
                    <Check name="requires_uid" label="ต้องกรอก UID ผู้เล่น" checked={initial?.requires_uid === true} />
                    <Check name="is_featured" label="สินค้าแนะนำ" checked={initial?.is_featured === true} />
                    <Check name="api_enabled" label="ส่งผ่าน API ผู้ให้บริการ" checked={initial?.api_enabled === true} />
                    <label className="flex items-center gap-2">
                        ลำดับ <Input name="sort" type="number" defaultValue={str("sort") || "0"} className="h-9 w-20" />
                    </label>
                </div>
            </section>

            <section className="flex flex-col gap-4">
                <h2 className="text-xl">แพ็กเกจ ({variants.length})</h2>
                {variants.map((v, i) => (
                    <fieldset
                        key={v.id ?? i}
                        className="grid gap-3 rounded-xl border border-border bg-card p-5 sm:grid-cols-4"
                    >
                        <legend className="px-2 text-sm font-medium">แพ็กเกจ {i + 1}</legend>
                        <Field label="รหัส *">
                            <Input
                                value={v.code}
                                onChange={(e) => set(i, { code: e.target.value })}
                                required
                                pattern="[a-z0-9_]+"
                            />
                        </Field>
                        <Field label="ชื่อ *" className="sm:col-span-2">
                            <Input value={v.name} onChange={(e) => set(i, { name: e.target.value })} required />
                        </Field>
                        <Field label="ประเภทบัญชี">
                            <Input
                                value={v.account_type}
                                onChange={(e) => set(i, { account_type: e.target.value })}
                                placeholder="จอส่วนตัว / แชร์"
                            />
                        </Field>
                        <Field label="ราคาขาย (บาท) *">
                            <Input
                                type="number"
                                step="0.01"
                                value={v.sale_price}
                                onChange={(e) => set(i, { sale_price: e.target.value })}
                                required
                            />
                        </Field>
                        <Field label="ราคาปกติ (บาท)">
                            <Input
                                type="number"
                                step="0.01"
                                value={v.original_price}
                                onChange={(e) => set(i, { original_price: e.target.value })}
                            />
                        </Field>
                        <Field label="ต้นทุน (บาท) · หลังบ้าน">
                            <Input
                                type="number"
                                step="0.01"
                                value={v.cost_price}
                                onChange={(e) => set(i, { cost_price: e.target.value })}
                            />
                        </Field>
                        <Field label="ระยะเวลา (วัน)">
                            <Input
                                type="number"
                                value={v.duration_days}
                                onChange={(e) => set(i, { duration_days: e.target.value })}
                            />
                        </Field>
                        <Field label="ประเภทการขาย">
                            <select
                                value={v.sale_type}
                                onChange={(e) => set(i, { sale_type: e.target.value as Variant["sale_type"] })}
                                className="h-12 rounded-md border border-input bg-card px-3"
                            >
                                <option value="instant">พร้อมส่ง</option>
                                <option value="preorder">พรีออเดอร์ (สั่งได้แม้ของหมด)</option>
                                <option value="made_to_order">สั่งทำ (ไม่ใช้สต๊อก)</option>
                            </select>
                        </Field>
                        {v.sale_type !== "instant" && (
                            <Field
                                label={
                                    v.sale_type === "preorder"
                                        ? "ได้รับภายใน (วัน) ต่ำสุด–สูงสุด"
                                        : "ระยะเวลาทำ (วัน) ต่ำสุด–สูงสุด"
                                }
                            >
                                <span className="flex items-center gap-2">
                                    <Input
                                        type="number"
                                        min={0}
                                        max={365}
                                        value={v.lead_days_min}
                                        onChange={(e) => set(i, { lead_days_min: e.target.value })}
                                        aria-label="ต่ำสุด (วัน)"
                                    />
                                    –
                                    <Input
                                        type="number"
                                        min={0}
                                        max={365}
                                        value={v.lead_days_max}
                                        onChange={(e) => set(i, { lead_days_max: e.target.value })}
                                        aria-label="สูงสุด (วัน)"
                                    />
                                </span>
                            </Field>
                        )}
                        {v.sale_type !== "instant" && (
                            <p className="rounded-md bg-pastel-sky p-3 text-xs sm:col-span-2">
                                {v.sale_type === "preorder"
                                    ? "ลูกค้าสั่งและจ่ายได้แม้สต๊อกหมด → เข้าคิว · เติมสต๊อก (โหมดอัตโนมัติจากสต๊อก) แล้วระบบส่งให้ตามลำดับเอง · คิวที่รอแสดงใน Dashboard"
                                    : "ไม่ใช้สต๊อก ลูกค้าสั่งได้ตลอด · ทุกออเดอร์ขึ้นใน Dashboard (สินค้าสั่งทำ) พร้อมกำหนดส่ง จนกว่าจะกดส่งมอบ"}
                            </p>
                        )}
                        <Field label="การส่งมอบ">
                            <select
                                value={v.delivery_mode}
                                onChange={(e) => set(i, { delivery_mode: e.target.value as Variant["delivery_mode"] })}
                                className="h-12 rounded-md border border-input bg-card px-3"
                            >
                                <option value="inventory">อัตโนมัติจากสต๊อก</option>
                                <option value="manual">แอดมินส่งเอง</option>
                                <option value="provider">ผ่าน API ผู้ให้บริการ</option>
                            </select>
                        </Field>
                        {v.delivery_mode === "inventory" && (
                            <fieldset className="space-y-3 rounded-xl border border-border p-4 sm:col-span-2">
                                <legend className="px-1 text-sm font-medium">แบบฟอร์มส่งมอบ</legend>
                                <label className="flex items-center gap-2 text-sm">
                                    <input
                                        type="checkbox"
                                        checked={v.delivery_template !== null}
                                        onChange={(e) =>
                                            set(i, {
                                                delivery_template: e.target.checked
                                                    ? {
                                                          fields: [
                                                              { key: "email", label: "อีเมล", required: true },
                                                              { key: "password", label: "รหัสผ่าน", required: true },
                                                          ],
                                                          text: "อีเมล {{email}}\nรหัสผ่าน {{password}}",
                                                      }
                                                    : null,
                                            })
                                        }
                                    />{" "}
                                    ใช้แบบฟอร์มสำหรับสต๊อกที่นำเข้าใหม่
                                </label>
                                {v.delivery_template && (
                                    <>
                                        {v.delivery_template.fields.map((field, index) => (
                                            <div key={index} className="flex flex-wrap items-end gap-2">
                                                <Field label="คีย์">
                                                    <Input
                                                        value={field.key}
                                                        onChange={(e) =>
                                                            set(i, {
                                                                delivery_template: {
                                                                    ...v.delivery_template!,
                                                                    fields: v.delivery_template!.fields.map((f, n) =>
                                                                        n === index ? { ...f, key: e.target.value } : f,
                                                                    ),
                                                                },
                                                            })
                                                        }
                                                    />
                                                </Field>
                                                <Field label="ชื่อช่อง">
                                                    <Input
                                                        value={field.label}
                                                        onChange={(e) =>
                                                            set(i, {
                                                                delivery_template: {
                                                                    ...v.delivery_template!,
                                                                    fields: v.delivery_template!.fields.map((f, n) =>
                                                                        n === index
                                                                            ? { ...f, label: e.target.value }
                                                                            : f,
                                                                    ),
                                                                },
                                                            })
                                                        }
                                                    />
                                                </Field>
                                                <label className="flex items-center gap-2 py-3 text-sm">
                                                    <input
                                                        type="checkbox"
                                                        checked={field.required}
                                                        onChange={(e) =>
                                                            set(i, {
                                                                delivery_template: {
                                                                    ...v.delivery_template!,
                                                                    fields: v.delivery_template!.fields.map((f, n) =>
                                                                        n === index
                                                                            ? { ...f, required: e.target.checked }
                                                                            : f,
                                                                    ),
                                                                },
                                                            })
                                                        }
                                                    />{" "}
                                                    บังคับกรอก
                                                </label>
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    aria-label="ลบช่อง"
                                                    onClick={() =>
                                                        set(i, {
                                                            delivery_template: {
                                                                ...v.delivery_template!,
                                                                fields: v.delivery_template!.fields.filter(
                                                                    (_, n) => n !== index,
                                                                ),
                                                            },
                                                        })
                                                    }
                                                >
                                                    <Trash2 aria-hidden="true" />
                                                </Button>
                                            </div>
                                        ))}
                                        <Button
                                            type="button"
                                            variant="soft"
                                            size="sm"
                                            disabled={v.delivery_template.fields.length >= 16}
                                            onClick={() =>
                                                set(i, {
                                                    delivery_template: {
                                                        ...v.delivery_template!,
                                                        fields: [
                                                            ...v.delivery_template!.fields,
                                                            { key: "", label: "", required: false },
                                                        ],
                                                    },
                                                })
                                            }
                                        >
                                            <Plus aria-hidden="true" /> เพิ่มช่อง
                                        </Button>
                                        <Field label="ข้อความคัดลอก">
                                            <Textarea
                                                value={v.delivery_template.text}
                                                maxLength={2000}
                                                onChange={(e) =>
                                                    set(i, {
                                                        delivery_template: {
                                                            ...v.delivery_template!,
                                                            text: e.target.value,
                                                        },
                                                    })
                                                }
                                            />
                                        </Field>
                                        <p className="text-xs text-muted-foreground">
                                            ใส่คีย์ของทุกช่องในวงเล็บคู่ เช่น {"{{email}}"}
                                        </p>
                                        <div className="rounded-lg bg-muted p-3">
                                            <p className="text-sm font-medium">ตัวอย่างที่ลูกค้าคัดลอก</p>
                                            <pre className="whitespace-pre-wrap break-all font-sans text-sm">
                                                {v.delivery_template.text.replace(
                                                    /\{\{([a-z_][a-z0-9_]*)\}\}/g,
                                                    (tag, key: string) => {
                                                        const field = v.delivery_template!.fields.find(
                                                            (f) => f.key === key,
                                                        );
                                                        return field ? `[ตัวอย่าง${field.label}]` : tag;
                                                    },
                                                )}
                                            </pre>
                                        </div>
                                    </>
                                )}
                            </fieldset>
                        )}
                        {v.delivery_mode === "provider" && (
                            <>
                                <Field label="รหัสแพ็กเกจผู้ให้บริการ">
                                    <Input
                                        value={v.provider_sku}
                                        maxLength={80}
                                        onChange={(e) => set(i, { provider_sku: e.target.value })}
                                        placeholder="mock_success"
                                    />
                                </Field>
                                <label className="flex items-center gap-2 text-sm">
                                    <input
                                        type="checkbox"
                                        checked={v.provider_requires_server}
                                        onChange={(e) => set(i, { provider_requires_server: e.target.checked })}
                                    />{" "}
                                    ต้องระบุเซิร์ฟเวอร์
                                </label>
                            </>
                        )}
                        {v.delivery_mode !== "inventory" && (
                            <Field label="จำนวนที่ขายได้ (ว่าง = ไม่จำกัด)">
                                <Input
                                    type="number"
                                    value={v.stock_counter}
                                    onChange={(e) => set(i, { stock_counter: e.target.value })}
                                />
                            </Field>
                        )}
                        <Field label="แจ้งเตือนเมื่อเหลือ ≤">
                            <Input
                                type="number"
                                value={v.low_stock_threshold}
                                onChange={(e) => set(i, { low_stock_threshold: e.target.value })}
                            />
                        </Field>
                        <Field label="อุปกรณ์ (คั่นด้วย ,)">
                            <Input
                                value={v.devices}
                                onChange={(e) => set(i, { devices: e.target.value })}
                                placeholder="TV, มือถือ"
                            />
                        </Field>
                        <Field label="การรับประกัน" className="sm:col-span-2">
                            <Input
                                value={v.warranty}
                                onChange={(e) => set(i, { warranty: e.target.value })}
                                placeholder="รับประกันตลอดอายุการใช้งาน"
                            />
                        </Field>
                        <Field label="รับประกัน (วัน)">
                            <Input
                                type="number"
                                value={v.warranty_days}
                                onChange={(e) => set(i, { warranty_days: e.target.value })}
                            />
                        </Field>
                        <div className="flex flex-wrap items-center gap-4 text-sm sm:col-span-4">
                            <label className="flex items-center gap-2">
                                <input
                                    type="checkbox"
                                    checked={v.renewable}
                                    onChange={(e) => set(i, { renewable: e.target.checked })}
                                />
                                ต่ออายุได้
                            </label>
                            {v.id && id ? (
                                <StatusToggle
                                    size="sm"
                                    checked={v.active}
                                    onToggle={async (next) => {
                                        const r = await setVariantActive(v.id!, next, id);
                                        if (r.ok) set(i, { active: next });
                                        return r;
                                    }}
                                />
                            ) : (
                                <label className="flex items-center gap-2">
                                    <input
                                        type="checkbox"
                                        checked={v.active}
                                        onChange={(e) => set(i, { active: e.target.checked })}
                                    />
                                    เปิดขาย
                                </label>
                            )}
                            {variants.length > 1 && !v.id && (
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => setVariants((vs) => vs.filter((_, j) => j !== i))}
                                >
                                    <Trash2 aria-hidden="true" />
                                    ลบแพ็กเกจนี้
                                </Button>
                            )}
                            {v.id && (
                                <span className="text-xs text-muted-foreground">
                                    แพ็กเกจที่เคยขายแล้วลบไม่ได้ ให้ปิดการขายแทน
                                </span>
                            )}
                        </div>
                    </fieldset>
                ))}
                <div>
                    <Button
                        type="button"
                        variant="soft"
                        size="sm"
                        onClick={() => setVariants((vs) => [...vs, blank()])}
                    >
                        <Plus aria-hidden="true" />
                        เพิ่มแพ็กเกจ
                    </Button>
                </div>
            </section>

            <AdminPreview
                title="พรีวิวหน้าสินค้า"
                caption={
                    preview.status === "active"
                        ? "สถานะร่างนี้จะเปิดขายหลังบันทึก"
                        : preview.status === "out_of_stock"
                          ? "สถานะร่างนี้จะแสดงเป็นสินค้าหมด"
                          : "สินค้าสถานะนี้จะซ่อนจากหน้าร้าน"
                }
            >
                <div className="space-y-3 rounded-xl border border-border bg-card p-4">
                    <p className="break-all text-xs text-muted-foreground">
                        /products/{preview.slug.trim() || "ชื่อ-url"}
                    </p>
                    <h3 className="break-words font-display text-2xl">{preview.name.trim() || "ชื่อสินค้า"}</h3>
                    {preview.short_description && (
                        <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">
                            {preview.short_description}
                        </p>
                    )}
                    {preview.description && (
                        <p className="max-h-56 overflow-auto whitespace-pre-wrap break-words text-sm">
                            {preview.description}
                        </p>
                    )}
                    <h4 className="text-sm font-medium">เลือกแพ็กเกจ</h4>
                    <ul className="grid gap-2 sm:grid-cols-2">
                        {variants
                            .filter((variant) => variant.active)
                            .map((variant, i) => (
                                <li
                                    key={i}
                                    className="flex flex-wrap justify-between gap-2 rounded-lg bg-muted p-3 text-sm"
                                >
                                    <span className="break-words">{variant.name.trim() || `แพ็กเกจ ${i + 1}`}</span>
                                    <strong>
                                        {variant.sale_price.trim() && Number.isFinite(Number(variant.sale_price))
                                            ? formatTHB(Math.round(Number(variant.sale_price) * 100))
                                            : "ราคาขาย"}
                                    </strong>
                                </li>
                            ))}
                    </ul>
                </div>
            </AdminPreview>
            <div className="sticky bottom-0 flex items-center gap-3 border-t border-border bg-background/90 py-4 backdrop-blur">
                <Button type="submit" loading={pending}>
                    บันทึกสินค้า
                </Button>
            </div>
        </form>
    );
}

function Field({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
    return (
        <div className={`flex flex-col gap-1.5 ${className ?? ""}`}>
            <Label>{label}</Label>
            {children}
        </div>
    );
}
function Check({ name, label, checked }: { name: string; label: string; checked: boolean }) {
    return (
        <label className="flex items-center gap-2">
            <input type="checkbox" name={name} defaultChecked={checked} className="size-4" />
            {label}
        </label>
    );
}
