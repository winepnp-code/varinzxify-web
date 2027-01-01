"use client";
import {
    ArrowDown,
    ArrowUp,
    ChevronDown,
    ClipboardList,
    FileQuestion,
    GripVertical,
    PackagePlus,
    Plus,
    RotateCcw,
    Save,
    Trash2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cloneElement, isValidElement, type ReactElement, type ReactNode, useId } from "react";
import type { DeliveryTemplate } from "@api/modules/inventory/dtos/delivery-template";
import { useState, useTransition } from "react";

import { removeVariant as removeVariantAction, restoreVariant, saveProduct, setVariantActive } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { confirm, toast } from "@/components/ui/overlay";
import { FIELD_KINDS, move, type TemplateField } from "@/lib/premium";
import { cn } from "@/lib/utils";
import { formatTHB } from "@/lib/validators/money";

import IconPicker from "./icon-picker";
import { LocalStatusToggle, StatusToggle } from "./status-toggle";

/**
 * หน้าสร้าง/แก้สินค้า "หน้าเดียวจบ" → API POST/PUT /admin/products (products/product.service.ts upsert)
 *   ซ้าย: ข้อมูลสินค้า · ขวา: รูปภาพ + ตัวเลือกสินค้า (แต่ละตัวเลือกมี ราคา ระยะเวลา วิธีส่ง แม่แบบ กฎ ของตัวเอง)
 *   วิธีส่ง "สต๊อกรายจอ (แอปพรีเมียม)" = ผูกแม่แบบฟอร์ม + กฎ (modules/premium) บันทึกพร้อมสินค้าในครั้งเดียว
 *   ราคากรอกเป็นบาท ระบบเก็บเป็นสตางค์ · ต้นทุนเห็นเฉพาะหลังบ้าน
 */

type Delivery = "premium" | "inventory" | "manual" | "provider";
type Variant = {
    id?: string;
    code: string;
    name: string;
    account_type: string;
    duration_days: string;
    original_price: string;
    sale_price: string;
    cost_price: string;
    delivery: Delivery;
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
    // แอปพรีเมียม
    form_template_id: string;
    rule_set_ids: string[];
    expiry_mode: "none" | "fixed" | "from_paid";
    claim_days: string;
    // แอปพรีเมียม ระยะ 3: ราคาตัวแทน (บาท) + โควตาตัวแทน + ผู้ให้บริการ (ว่าง = ส่งจากสต๊อกร้าน)
    reseller_price: string;
    reseller_quota: string;
    reseller_quota_period: "day" | "month";
    provider_connector_id: string;
    /** จำนวนพร้อมขาย (null = ไม่นับสต๊อก) · ใช้แสดงอย่างเดียว ไม่ส่งบันทึก */
    available: number | null;
};
/** ตัวเชื่อมผู้ให้บริการ ← API GET /admin/premium/providers */
export interface ProviderOption {
    id: string;
    name: string;
    test_mode: boolean;
    active: boolean;
}
export interface RuleOption {
    id: string;
    title: string;
    body: string;
    phase: string;
    active: boolean;
}
export interface TemplateOption {
    id: string;
    name: string;
    fields: TemplateField[];
}

const DELIVERY: Record<Delivery, { label: string; hint: string }> = {
    premium: {
        label: "ส่งทันที · สต๊อกรายจอ (แอปพรีเมียม)",
        hint: "ลูกค้ากด «ซื้อทันที» ด้วยยอดเงิน ได้ข้อมูลทันที เพิ่มสต๊อกที่เมนู แอปพรีเมียม",
    },
    inventory: { label: "ส่งอัตโนมัติจากสต๊อก (แบบเดิม)", hint: "นำเข้าสต๊อกที่เมนู สต๊อกและนำเข้าข้อมูล" },
    manual: { label: "แอดมินส่งเอง", hint: "ออเดอร์ขึ้นในคิวให้ทีมงานกดส่งมอบ" },
    provider: { label: "ผ่าน API ผู้ให้บริการ", hint: "ส่งต่อให้ผู้ให้บริการอัตโนมัติ" },
};
const PHASE: Record<string, string> = { before: "ก่อนซื้อ", after: "หลังซื้อ", both: "ก่อนและหลังซื้อ" };
const STATUS = [
    { value: "active", label: "เปิดขาย (Active)", dot: "bg-success" },
    { value: "draft", label: "ฉบับร่าง (Draft)", dot: "bg-muted-foreground" },
    { value: "out_of_stock", label: "สินค้าหมด (Out of stock)", dot: "bg-warning" },
    { value: "archived", label: "เก็บถาวร (Archived)", dot: "bg-destructive" },
];

const fromSatang = (v: unknown) => (v === null || v === undefined ? "" : String(Number(v) / 100));
const toSatang = (s: string) => (s.trim() === "" ? null : Math.round(Number(s) * 100));
const toInt = (s: string) => (s.trim() === "" ? null : Number.parseInt(s, 10));
const opt = (v: unknown) => (v == null ? "" : String(v));

function fromRow(v: Record<string, unknown>): Variant {
    const mode = (v.delivery_mode as string) ?? "inventory";
    return {
        id: v.id as string | undefined,
        code: opt(v.code),
        name: opt(v.name),
        account_type: opt(v.account_type),
        duration_days: opt(v.duration_days),
        original_price: fromSatang(v.original_price_satang),
        sale_price: fromSatang(v.sale_price_satang),
        cost_price: fromSatang(v.cost_price_satang),
        delivery: v.form_template_id ? "premium" : (mode as Delivery),
        delivery_template: (v.delivery_template as DeliveryTemplate | null) ?? null,
        provider_sku: opt(v.provider_sku),
        provider_requires_server: v.provider_requires_server === true,
        stock_counter: opt(v.stock_counter),
        low_stock_threshold: String(v.low_stock_threshold ?? 3),
        devices: ((v.devices as string[] | null) ?? []).join(", "),
        warranty: opt(v.warranty),
        warranty_days: opt(v.warranty_days),
        renewable: v.renewable !== false,
        active: v.active !== false,
        sale_type: (v.sale_type as Variant["sale_type"]) ?? "instant",
        lead_days_min: opt(v.lead_days_min),
        lead_days_max: opt(v.lead_days_max),
        form_template_id: opt(v.form_template_id),
        rule_set_ids: (v.rule_set_ids as string[] | null) ?? [],
        expiry_mode: (v.expiry_mode as Variant["expiry_mode"]) ?? "none",
        claim_days: opt(v.claim_days),
        reseller_price: fromSatang(v.reseller_price_satang),
        reseller_quota: opt(v.reseller_quota),
        reseller_quota_period: v.reseller_quota_period === "month" ? "month" : "day",
        provider_connector_id: opt(v.provider_connector_id),
        available: v.available == null ? null : Number(v.available),
    };
}
/** ภาพรวมค่าที่ต้องกดบันทึก (ใช้เทียบว่ามีการแก้ค้างไหม) — สวิตช์เปิดขายบันทึกทันทีอยู่แล้ว จึงไม่นับ */
const snapshot = (p: unknown, variants: Variant[]) =>
    JSON.stringify([p, variants.map((v) => ({ ...v, id: undefined, available: undefined, active: v.id ? undefined : v.active }))]);
const blank = (): Variant => fromRow({ delivery_mode: "inventory", low_stock_threshold: 3 });

/** slug จากชื่อ (ภาษาอังกฤษ/ตัวเลข) · ชื่อไทยล้วน = สุ่มสั้นๆ ให้ (แก้เองได้ในตั้งค่าเพิ่มเติม) */
const autoSlug = (name: string) =>
    name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 60) || `p-${Date.now().toString(36)}`;

export default function ProductEditor({
    categories,
    initial,
    id,
    templates,
    rules,
    providers = [],
    canStock = false,
    images,
    actions,
}: {
    categories: { value: string; label: string }[];
    initial: (Record<string, unknown> & { variants: Record<string, unknown>[] }) | null;
    id?: string;
    templates: TemplateOption[];
    rules: RuleOption[];
    providers?: ProviderOption[];
    /** มีสิทธิ์จัดการสต๊อก (inventory.manage) → แสดงปุ่ม «จัดการสต๊อกสินค้า» */
    canStock?: boolean;
    /** ส่วนรูปภาพ (product-images.tsx) — สินค้าใหม่ต้องบันทึกก่อนจึงอัปโหลดได้ */
    images: ReactNode;
    /** ปุ่มเสริมข้างปุ่มบันทึก (ดูหน้าร้าน · เก็บถาวร) */
    actions?: ReactNode;
}) {
    const router = useRouter();
    const [pending, start] = useTransition();
    const str = (k: string) => opt(initial?.[k]);
    const [p, setP] = useState({
        name: str("name"),
        slug: str("slug"),
        description: str("description"),
        short_description: str("short_description"),
        category_id: str("category_id"),
        status: str("status") || "active",
        is_featured: initial?.is_featured === true,
        sort: str("sort") || "0",
        kind: str("kind") || "app",
        icon: str("icon"),
        requires_uid: initial?.requires_uid === true,
        api_enabled: initial?.api_enabled === true,
    });
    const [variants, setVariants] = useState<Variant[]>(() =>
        (initial?.variants ?? []).filter((v) => !v.removed).map(fromRow),
    );
    // ตัวเลือกที่ลบแล้วแต่มีประวัติขาย/สต๊อก → กลุ่ม «ที่ลบแล้ว» ไม่ส่งไปกับการบันทึก
    const removed = (initial?.variants ?? []).filter((v) => v.removed).map(fromRow);
    const [saved, setSaved] = useState(() => snapshot(p, variants));
    const dirty = snapshot(p, variants) !== saved;

    // หลังบันทึก/ลบ/กู้คืน หน้าโหลดข้อมูลใหม่ → เติม id ให้ตัวเลือกที่เพิ่งสร้าง (จับคู่ด้วย code) และอัปเดตจำนวนคงเหลือ
    // ค่าที่กำลังแก้ค้างไว้ไม่ถูกทับ
    const [seen, setSeen] = useState(initial);
    if (initial !== seen) {
        setSeen(initial);
        const rows = (initial?.variants ?? []).filter((v) => !v.removed).map(fromRow);
        setVariants((vs) =>
            vs.map((v) => {
                const row = rows.find((r) => (v.id ? r.id === v.id : r.code === v.code));
                return row ? { ...v, id: row.id, available: row.available } : v;
            }),
        );
    }
    const [dragging, setDragging] = useState<number | null>(null);
    // ตัวเลือกที่กางอยู่ (สินค้าใหม่ = กางตัวแรกไว้)
    const [open, setOpen] = useState<number | null>(initial ? null : 0);
    const set = (i: number, patch: Partial<Variant>) =>
        setVariants((vs) => vs.map((v, j) => (j === i ? { ...v, ...patch } : v)));
    const status = STATUS.find((s) => s.value === p.status) ?? STATUS[0]!;

    function addVariant() {
        setVariants((vs) => [...vs, blank()]);
        setOpen(variants.length);
    }

    async function removeVariant(i: number) {
        const v = variants[i]!;
        const left = v.available ? `ยังมีสต๊อกพร้อมขาย ${v.available} ชิ้น · ` : "";
        const ok = await confirm({
            title: `ลบตัวเลือก "${v.name || `ที่ ${i + 1}`}"?`,
            description: v.id
                ? `${left}ถ้าเคยขายหรือเคยลงสต๊อก ระบบจะปิดขายและซ่อนไว้ กู้คืนได้ · ถ้าไม่เคยใช้เลยจะลบถาวร`
                : undefined,
            danger: true,
        });
        if (!ok) return;
        const rest = variants.filter((x) => x !== v);
        // ยังไม่เคยบันทึก = เอาออกจากหน้าจออย่างเดียว · บันทึกแล้ว = ลบที่ API (DELETE /admin/variants/:id)
        if (!v.id || !id) {
            setVariants(rest);
            setOpen(null);
            return;
        }
        start(async () => {
            const res = await removeVariantAction(v.id!, id);
            if (!res.ok) return void toast.error(res.message);
            toast.success(
                res.data.result === "deleted" ? "ลบตัวเลือกแล้ว" : "ปิดขายและซ่อนตัวเลือกแล้ว",
                res.data.result === "deleted" ? undefined : { description: "กู้คืนได้ที่ «ที่ลบแล้ว» ด้านล่าง" },
            );
            setVariants(rest);
            if (!dirty) setSaved(snapshot(p, rest));
            setOpen(null);
            router.refresh();
        });
    }

    /** กู้คืนตัวเลือกที่ลบ → กลับมาต่อท้ายแบบปิดขาย (เปิดขายเองเมื่อพร้อม) */
    function restore(v: Variant) {
        start(async () => {
            const res = await restoreVariant(v.id!, id!);
            if (!res.ok) return void toast.error(res.message);
            toast.success("กู้คืนแล้ว", { description: "ยังปิดขายอยู่ เปิดขายได้ในตัวเลือก" });
            const next = [...variants, { ...v, code: res.data.code, active: false }];
            setVariants(next);
            if (!dirty) setSaved(snapshot(p, next));
            router.refresh();
        });
    }

    /** ย้ายตำแหน่งตัวเลือก (ลาก หรือปุ่มเลื่อนขึ้น/ลง) · มีผลเมื่อกดบันทึก */
    function moveVariant(from: number, to: number, keepOpen = false) {
        if (to < 0 || to >= variants.length) return;
        setVariants((vs) => move(vs, from, to));
        setOpen(keepOpen ? to : null);
    }

    /** ไปหน้าจัดการสต๊อก /admin/products/[id]/stock · มีการแก้ค้าง = ถามก่อน */
    async function openStock(v: Variant) {
        if (!v.id || !id) return void toast.info("กด «บันทึกข้อมูล» ก่อน แล้วจึงจัดการสต๊อกได้");
        if (
            dirty &&
            !(await confirm({
                title: "ยังไม่ได้บันทึกการแก้ไข",
                description: "ถ้าไปหน้าจัดการสต๊อกตอนนี้ ข้อมูลสินค้าที่แก้ค้างไว้จะหายไป",
                confirmText: "ไปโดยไม่บันทึก",
            }))
        )
            return;
        router.push(`/admin/products/${id}/stock?variant=${v.id}`);
    }

    function save() {
        if (pending) return;
        if (!p.name.trim()) return void toast.error("กรุณากรอกชื่อสินค้า");
        if (!p.category_id) return void toast.error("กรุณาเลือกหมวดหมู่");
        if (!variants.length) return void toast.error("กรุณาเพิ่มตัวเลือกสินค้าอย่างน้อย 1 ตัวเลือก");
        const bad = variants.findIndex((v) => !v.name.trim() || !v.sale_price.trim());
        if (bad >= 0) {
            setOpen(bad);
            return void toast.error(`ตัวเลือกที่ ${bad + 1}: กรอกชื่อและราคาขาย`);
        }
        const noTpl = variants.findIndex((v) => v.delivery === "premium" && !v.form_template_id);
        if (noTpl >= 0) {
            setOpen(noTpl);
            return void toast.error(`ตัวเลือกที่ ${noTpl + 1}: เลือกแม่แบบฟอร์มของสต๊อกรายจอ`);
        }
        const slug = p.slug.trim() || autoSlug(p.name);
        // รหัสตัวเลือก: ไม่กรอก = ตั้งให้อัตโนมัติ (จำไว้ในหน้า → กดบันทึกซ้ำไม่สร้างตัวเลือกซ้ำ)
        const list = variants.map((v, i) => ({ ...v, code: v.code.trim() || `opt_${i + 1}_${Date.now().toString(36)}` }));
        setVariants(list);
        start(async () => {
            const res = await saveProduct(
                {
                    category_id: p.category_id,
                    slug,
                    name: p.name.trim(),
                    short_description: p.short_description.trim() || null,
                    description: p.description.trim() || null,
                    kind: p.kind,
                    icon: p.icon || null,
                    status: p.status,
                    requires_uid: p.requires_uid,
                    is_featured: p.is_featured,
                    api_enabled: p.api_enabled,
                    sort: Number(p.sort || 0),
                    variants: list.map((v, i) => {
                        const premium = v.delivery === "premium";
                        const mode = premium ? "inventory" : v.delivery;
                        return {
                            id: v.id,
                            code: v.code,
                            name: v.name.trim(),
                            account_type: v.account_type || null,
                            duration_days: toInt(v.duration_days),
                            original_price_satang: toSatang(v.original_price),
                            sale_price_satang: toSatang(v.sale_price),
                            cost_price_satang: toSatang(v.cost_price),
                            delivery_mode: mode,
                            delivery_template: mode === "inventory" && !premium ? v.delivery_template : null,
                            provider_sku: mode === "provider" ? v.provider_sku.trim() || null : null,
                            provider_requires_server: mode === "provider" && v.provider_requires_server,
                            stock_counter: mode === "inventory" ? null : toInt(v.stock_counter),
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
                            // แอปพรีเมียมเลือกได้แค่ พร้อมส่ง/พรีออเดอร์ (สั่งทำไม่ใช้สต๊อกรายจอ)
                            sale_type: premium && v.sale_type === "made_to_order" ? "instant" : v.sale_type,
                            lead_days_min: v.sale_type === "instant" ? null : toInt(v.lead_days_min),
                            lead_days_max: v.sale_type === "instant" ? null : toInt(v.lead_days_max),
                            // แอปพรีเมียม: แม่แบบ + กฎ (เรียงตามลำดับ) + วันหมดอายุ + ช่วงเคลม
                            form_template_id: premium ? v.form_template_id : null,
                            rule_set_ids: v.rule_set_ids,
                            expiry_mode: v.expiry_mode,
                            claim_days: toInt(v.claim_days),
                            reseller_price_satang: toSatang(v.reseller_price),
                            reseller_quota: toInt(v.reseller_quota),
                            reseller_quota_period: v.reseller_quota_period,
                            provider_connector_id: premium ? v.provider_connector_id || null : null,
                        };
                    }),
                },
                id,
            );
            if (!res.ok) {
                const fe = res.fieldErrors
                    ? Object.entries(res.fieldErrors)
                          .map(([k, m]) => `${k}: ${m?.[0]}`)
                          .join(" · ")
                    : "";
                return void toast.error(res.message, fe ? { description: fe } : undefined);
            }
            toast.success("บันทึกข้อมูลแล้ว", { description: "หน้าร้านอัปเดตแล้ว" });
            setSaved(snapshot(p, list));
            if (!id) router.replace(`/admin/products/${res.data.id}`);
            router.refresh();
        });
    }

    return (
        <div className="flex flex-col gap-5">
            <header className="flex flex-wrap items-end justify-between gap-3">
                <div>
                    <p className="text-xs font-medium text-primary">{id ? "Edit Product" : "Create Product"}</p>
                    <h1 className="text-2xl font-semibold tracking-tight">{id ? p.name || "แก้ไขสินค้า" : "สร้างสินค้า"}</h1>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                    {actions}
                    <Button onClick={save} loading={pending}>
                        {pending ? null : <Save aria-hidden="true" />}
                        บันทึกข้อมูล
                    </Button>
                </div>
            </header>

            <div className="grid items-start gap-5 lg:grid-cols-2">
                {/* ---------- ซ้าย: ข้อมูลสินค้า ---------- */}
                <div className="flex flex-col gap-5">
                    <Card title="ข้อมูลสินค้า">
                        <Field label="ชื่อสินค้า / Name" hint="ชื่อที่บ่งบอกสินค้าว่าสินค้าคืออะไร จะถูกแสดงบนหน้าร้าน">
                            <Input
                                value={p.name}
                                maxLength={120}
                                placeholder="Product"
                                onChange={(e) => setP({ ...p, name: e.target.value })}
                            />
                        </Field>
                        <Field label="รายละเอียดสินค้า / Description"
                            hint="รายละเอียดสินค้าจะถูกแสดงบนหน้าร้าน">
                            <Textarea
                                rows={6}
                                value={p.description}
                                placeholder="อธิบายสินค้าว่าสินค้าคุณคืออะไร"
                                onChange={(e) => setP({ ...p, description: e.target.value })}
                            />
                        </Field>
                        <Field
                            label="ข้อมูลสินค้า / Information"
                            hint="ข้อความสั้นใต้ชื่อสินค้าในการ์ดและหน้ารายละเอียด (ไม่เกิน 160 ตัวอักษร)"
                        >
                            <Textarea
                                rows={3}
                                maxLength={160}
                                value={p.short_description}
                                placeholder="ข้อมูลเพิ่มเติมเกี่ยวกับสินค้า"
                                onChange={(e) => setP({ ...p, short_description: e.target.value })}
                            />
                        </Field>
                        <Field
                            label="ไอคอน / โลโก้แอป"
                            hint="แสดงบนการ์ดเมื่อยังไม่มีรูปสินค้า · ไม่มีแอปที่ต้องการ = อัปโหลดรูปโลโก้ที่ “รูปภาพสินค้า”"
                        >
                            {/* ชื่อไอคอน → products.icon (varinzxify-api migration 20261225000000_product_icon) */}
                            <IconPicker
                                value={p.icon}
                                allowEmpty
                                label="ไอคอนสินค้า"
                                onChange={(v) => setP((cur) => ({ ...cur, icon: v }))}
                            />
                        </Field>
                        <Field label="หมวดหมู่ / Category" hint="หมวดหมู่จะไม่สามารถลบได้หากมีสินค้าอยู่ในหมวดหมู่นั้น">
                            <select
                                value={p.category_id}
                                onChange={(e) => setP({ ...p, category_id: e.target.value })}
                                className="h-11 rounded-md border border-input bg-card px-3"
                            >
                                <option value="" disabled>
                                    เลือกหมวดหมู่ของสินค้านี้
                                </option>
                                {categories.map((c) => (
                                    <option key={c.value} value={c.value}>
                                        {c.label}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <Field label="สถานะสินค้า / Status" hint="หากต้องการซ่อนสินค้าไว้จากการสั่งซื้อจะต้องกำหนดสถานะเป็นซ่อนไว้">
                            <div className="relative">
                                <span
                                    aria-hidden="true"
                                    className={cn(
                                        "absolute left-3 top-1/2 size-2 -translate-y-1/2 rounded-full",
                                        status.dot,
                                    )}
                                />
                                <select
                                    aria-label="สถานะสินค้า / Status"
                                    value={p.status}
                                    onChange={(e) => setP({ ...p, status: e.target.value })}
                                    className="h-11 w-full rounded-md border border-input bg-card ps-7 pe-3"
                                >
                                    {STATUS.map((s) => (
                                        <option key={s.value} value={s.value}>
                                            {s.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </Field>
                        <Field label="สินค้าแนะนำ / Recommended">
                            <label className="flex items-center gap-3 text-sm text-muted-foreground">
                                <Switch checked={p.is_featured} onChange={(v) => setP({ ...p, is_featured: v })} />
                                ระบบจะนำสินค้านี้ขึ้นหน้าร้าน
                            </label>
                        </Field>
                        <Field label="ลำดับทั่วไป / Order" hint="เรียงจากมากไปน้อยหากอยู่ในแนะนำจะขึ้นหน้าแรกก่อนเสมอ">
                            <Input
                                type="number"
                                value={p.sort}
                                onChange={(e) => setP({ ...p, sort: e.target.value })}
                            />
                        </Field>
                        <details className="rounded-lg border border-border p-3 text-sm">
                            <summary className="cursor-pointer text-muted-foreground">
                                ตั้งค่าเพิ่มเติม (URL · ประเภท)
                            </summary>
                            <div className="mt-3 grid gap-3 sm:grid-cols-2">
                                <Field label="URL (slug)" hint="ว่าง = ตั้งให้อัตโนมัติ · a-z 0-9 -">
                                    <Input
                                        value={p.slug}
                                        pattern="[a-z0-9-]+"
                                        placeholder={autoSlug(p.name || "product")}
                                        onChange={(e) => setP({ ...p, slug: e.target.value })}
                                    />
                                </Field>
                                <Field label="ประเภท (ช่องทางขาย)">
                                    <select
                                        value={p.kind}
                                        onChange={(e) => setP({ ...p, kind: e.target.value })}
                                        className="h-11 rounded-md border border-input bg-card px-3"
                                    >
                                        <option value="app">แอป</option>
                                        <option value="game">เกม</option>
                                        <option value="mobile">เติมเงินมือถือ</option>
                                        <option value="card">บัตรเงินสด/บัตรเกม</option>
                                        <option value="bill">จ่ายบิล</option>
                                    </select>
                                </Field>
                                <label className="flex items-center gap-2">
                                    <input
                                        type="checkbox"
                                        checked={p.requires_uid}
                                        onChange={(e) => setP({ ...p, requires_uid: e.target.checked })}
                                    />
                                    ต้องกรอก UID ผู้เล่น
                                </label>
                                <label className="flex items-center gap-2">
                                    <input
                                        type="checkbox"
                                        checked={p.api_enabled}
                                        onChange={(e) => setP({ ...p, api_enabled: e.target.checked })}
                                    />
                                    ส่งผ่าน API ผู้ให้บริการ
                                </label>
                            </div>
                        </details>
                    </Card>
                </div>

                {/* ---------- ขวา: ตัวเลือกสินค้า + รูปภาพ ให้สูงใกล้ฝั่งซ้าย ---------- */}
                {/* มือถือ: สินค้าที่มีอยู่แล้วขึ้นก่อนข้อมูลสินค้า จะได้กดจัดการสต๊อกได้เลย */}
                <div className={cn("flex flex-col gap-5 lg:sticky lg:top-4", id && "max-lg:order-first")}>
                    <Card
                        title="ตัวเลือกสินค้า"
                        action={
                            <div className="flex flex-wrap gap-2">
                                <Button size="sm" onClick={addVariant}>
                                    <Plus aria-hidden="true" /> เพิ่มตัวเลือก
                                </Button>
                            </div>
                        }
                    >
                        {variants.length === 0 ? (
                            <button
                                type="button"
                                onClick={addVariant}
                                className="flex flex-col items-center gap-2 rounded-xl border-2 border-dashed border-border px-4 py-8 text-center hover:bg-muted/50"
                            >
                                <FileQuestion className="size-6 text-muted-foreground" aria-hidden="true" />
                                <b>กรุณาเพิ่มตัวเลือกสินค้า</b>
                                <span className="text-xs text-muted-foreground">
                                    หากคุณมีตัวเลือกสินค้ามากกว่า 1 ชิ้น ระบบจะให้ลูกค้าเลือกตัวเลือกสินค้าในหน้าร้าน
                                </span>
                            </button>
                        ) : (
                            <ol className="flex flex-col gap-3">
                                {variants.map((v, i) => (
                                    <VariantCard
                                        key={v.id ?? `new-${i}`}
                                        index={i}
                                        count={variants.length}
                                        v={v}
                                        productId={id}
                                        busy={pending}
                                        dragging={dragging === i}
                                        onDrag={setDragging}
                                        onDrop={() => {
                                            if (dragging !== null) moveVariant(dragging, i);
                                            setDragging(null);
                                        }}
                                        onMove={(to) => moveVariant(i, to, true)}
                                        onStock={canStock ? () => void openStock(v) : undefined}
                                        open={open === i}
                                        onToggle={() => setOpen(open === i ? null : i)}
                                        set={(patch) => set(i, patch)}
                                        onRemove={() => void removeVariant(i)}
                                        templates={templates}
                                        rules={rules}
                                        providers={providers}
                                    />
                                ))}
                            </ol>
                        )}
                        {removed.length > 0 && (
                            <details className="rounded-xl border border-border p-3 text-sm">
                                <summary className="cursor-pointer text-muted-foreground">
                                    ที่ลบแล้ว ({removed.length})
                                </summary>
                                <ul className="mt-3 flex flex-col gap-2">
                                    {removed.map((v) => (
                                        <li key={v.id} className="flex items-center gap-3">
                                            <span className="min-w-0 flex-1 truncate">{v.name}</span>
                                            <Button
                                                size="sm"
                                                variant="soft"
                                                disabled={pending}
                                                aria-label={`กู้คืน ${v.name}`}
                                                onClick={() => restore(v)}
                                            >
                                                <RotateCcw aria-hidden="true" /> กู้คืน
                                            </Button>
                                        </li>
                                    ))}
                                </ul>
                            </details>
                        )}
                    </Card>
                    <Card title="รูปภาพสินค้า">{images}</Card>
                </div>
            </div>
        </div>
    );
}

/** การ์ดตัวเลือกสินค้า 1 รายการ: แถวสรุป (ลากเรียง · จัดการสต๊อก · ลบ · กดกาง) + ฟอร์มแก้ไข */
function VariantCard({
    index,
    count,
    v,
    productId,
    busy,
    dragging,
    onDrag,
    onDrop,
    onMove,
    onStock,
    open,
    onToggle,
    set,
    onRemove,
    templates,
    rules,
    providers,
}: {
    index: number;
    count: number;
    v: Variant;
    productId?: string;
    busy: boolean;
    dragging: boolean;
    onDrag: (index: number | null) => void;
    onDrop: () => void;
    onMove: (to: number) => void;
    /** ไม่มีสิทธิ์สต๊อก = ไม่แสดงปุ่ม */
    onStock?: () => void;
    open: boolean;
    onToggle: () => void;
    set: (patch: Partial<Variant>) => void;
    onRemove: () => void;
    templates: TemplateOption[];
    rules: RuleOption[];
    providers: ProviderOption[];
}) {
    const price =
        v.sale_price.trim() && Number.isFinite(Number(v.sale_price))
            ? formatTHB(toSatang(v.sale_price)!)
            : "ยังไม่ตั้งราคา";
    const template = templates.find((t) => t.id === v.form_template_id);
    const name = v.name || "ตัวเลือกใหม่";
    return (
        <li
            className={cn("rounded-xl border bg-card", open ? "border-primary" : "border-border", dragging && "opacity-50")}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
                e.preventDefault();
                onDrop();
            }}
        >
            <div className="flex flex-wrap items-center gap-2 p-3">
                {/* ลากด้วยเมาส์ · มือถือ/คีย์บอร์ดใช้ปุ่มเลื่อนขึ้น-ลงเมื่อกางตัวเลือก */}
                <span
                    draggable
                    onDragStart={(e) => {
                        e.dataTransfer.effectAllowed = "move";
                        onDrag(index);
                    }}
                    onDragEnd={() => onDrag(null)}
                    className="hidden cursor-grab text-muted-foreground sm:block"
                    aria-hidden="true"
                >
                    <GripVertical className="size-4" />
                </span>
                <button
                    type="button"
                    onClick={onToggle}
                    aria-expanded={open}
                    className="flex min-w-48 flex-1 items-center gap-3 text-left"
                >
                    <span
                        role="img"
                        aria-label={v.active ? "เปิดขาย" : "ปิดขาย"}
                        className={cn(
                            "size-2.5 shrink-0 rounded-full",
                            v.active ? "bg-success" : "bg-muted-foreground/40",
                        )}
                    />
                    <span className="min-w-0">
                        <span className="block truncate font-medium">{name}</span>
                        <span className="block truncate text-xs text-muted-foreground">
                            {price}
                            {v.available !== null && ` · เหลือ ${v.available} ชิ้น`}
                            {!v.active && " · ปิดขาย"}
                        </span>
                    </span>
                    <ChevronDown
                        className={cn("ms-auto size-4 shrink-0 transition-transform", open && "rotate-180")}
                        aria-hidden="true"
                    />
                </button>
                <div className="ms-auto flex gap-2">
                    {onStock && (
                        <Button size="sm" variant="soft" aria-label={`จัดการสต๊อกสินค้า ${name}`} onClick={onStock}>
                            <PackagePlus aria-hidden="true" /> จัดการสต๊อกสินค้า
                        </Button>
                    )}
                    <Button
                        size="sm"
                        variant="outline"
                        className="border-destructive/40 text-destructive hover:bg-destructive/10"
                        aria-label={`ลบ ${name}`}
                        disabled={busy}
                        onClick={onRemove}
                    >
                        <Trash2 aria-hidden="true" /> ลบ
                    </Button>
                </div>
            </div>

            {open && (
                <div className="flex flex-col gap-4 border-t border-border p-4">
                    {count > 1 && (
                        <div className="flex gap-2">
                            <Button size="sm" variant="ghost" disabled={index === 0} onClick={() => onMove(index - 1)}>
                                <ArrowUp aria-hidden="true" /> เลื่อนขึ้น
                            </Button>
                            <Button
                                size="sm"
                                variant="ghost"
                                disabled={index === count - 1}
                                onClick={() => onMove(index + 1)}
                            >
                                <ArrowDown aria-hidden="true" /> เลื่อนลง
                            </Button>
                        </div>
                    )}
                    <Field label="ชื่อตัวเลือก *" hint="เช่น จอหาร 30 วัน · ใช้เมลลูกค้า · โค้ดเปิดใช้งาน">
                        <Input value={v.name} maxLength={80} onChange={(e) => set({ name: e.target.value })} />
                    </Field>
                    <div className="grid gap-3 sm:grid-cols-3">
                        <Field label="ราคาขาย (บาท) *">
                            <Input
                                type="number"
                                step="0.01"
                                min={0}
                                value={v.sale_price}
                                onChange={(e) => set({ sale_price: e.target.value })}
                            />
                        </Field>
                        <Field label="ราคาปกติ (บาท)" hint="ขีดฆ่าบนหน้าร้าน">
                            <Input
                                type="number"
                                step="0.01"
                                min={0}
                                value={v.original_price}
                                onChange={(e) => set({ original_price: e.target.value })}
                            />
                        </Field>
                        <Field label="ต้นทุน (บาท)" hint="เห็นเฉพาะหลังบ้าน · ไม่ใส่ = คูปองไม่ลดให้">
                            <Input
                                type="number"
                                step="0.01"
                                min={0}
                                value={v.cost_price}
                                onChange={(e) => set({ cost_price: e.target.value })}
                            />
                        </Field>
                        <Field label="ระยะเวลา (วัน)">
                            <Input
                                type="number"
                                min={1}
                                value={v.duration_days}
                                onChange={(e) => set({ duration_days: e.target.value })}
                            />
                        </Field>
                        <Field label="ประเภทบัญชี">
                            <Input
                                value={v.account_type}
                                placeholder="จอส่วนตัว / แชร์"
                                onChange={(e) => set({ account_type: e.target.value })}
                            />
                        </Field>
                        <Field label="สถานะตัวเลือก">
                            {/* สูง h-11 เท่าช่องกรอกข้างๆ · บันทึกแล้ว = กดแล้วบันทึกทันที, ยังไม่บันทึก = เปลี่ยนแค่ในฟอร์ม */}
                            <div className="flex h-11 items-center">
                                {v.id && productId ? (
                                    <StatusToggle
                                        checked={v.active}
                                        onToggle={async (next) => {
                                            const r = await setVariantActive(v.id!, next, productId);
                                            if (r.ok) set({ active: next });
                                            return r;
                                        }}
                                    />
                                ) : (
                                    <LocalStatusToggle checked={v.active} onChange={(next) => set({ active: next })} />
                                )}
                            </div>
                        </Field>
                    </div>

                    <Field label="วิธีส่ง" hint={DELIVERY[v.delivery].hint}>
                        <select
                            value={v.delivery}
                            onChange={(e) => {
                                const delivery = e.target.value as Delivery;
                                set({ delivery, ...(delivery === "premium" && v.sale_type === "made_to_order" ? { sale_type: "instant" as const } : {}) });
                            }}
                            className="h-11 rounded-md border border-input bg-card px-3"
                        >
                            {Object.entries(DELIVERY).map(([k, d]) => (
                                <option key={k} value={k}>
                                    {d.label}
                                </option>
                            ))}
                        </select>
                    </Field>

                    {v.delivery === "premium" ? (
                        <PremiumSetup
                            v={v}
                            set={set}
                            template={template}
                            templates={templates}
                            rules={rules}
                            providers={providers}
                        />
                    ) : (
                        <LegacyDelivery v={v} set={set} />
                    )}

                    {/* ซ่อนส่วน "รับประกัน · อุปกรณ์ · แจ้งเตือนสต๊อก · รหัสตัวเลือก" ตามที่เจ้าของสั่ง
                        ค่าเดิมยังอยู่ใน state v และส่งไปบันทึกตามปกติ (warranty, devices, low_stock_threshold, code, renewable) */}
                </div>
            )}
        </li>
    );
}

/** แอปพรีเมียม: แม่แบบฟอร์ม + กฎ (ติ๊กหลายชุด ลากเรียง) + วันหมดอายุ/ช่วงเคลม + ตัวอย่างรวม */
function PremiumSetup({
    v,
    set,
    template,
    templates,
    rules,
    providers,
}: {
    v: Variant;
    set: (patch: Partial<Variant>) => void;
    template: TemplateOption | undefined;
    templates: TemplateOption[];
    rules: RuleOption[];
    providers: ProviderOption[];
}) {
    const [drag, setDrag] = useState<number | null>(null);
    const chosen = v.rule_set_ids.map((rid) => rules.find((r) => r.id === rid)).filter(Boolean) as RuleOption[];
    const toggleRule = (rid: string, on: boolean) =>
        set({ rule_set_ids: on ? [...v.rule_set_ids, rid] : v.rule_set_ids.filter((x) => x !== rid) });
    const buyerFields = template?.fields.filter((f) => f.audience === "buyer") ?? [];
    const delivered = template?.fields.filter((f) => f.audience === "stock" && f.deliver) ?? [];

    return (
        <div className="flex flex-col gap-4 rounded-xl bg-muted/40 p-4">
            <Field
                label="แม่แบบฟอร์ม *"
                hint={
                    <>
                        กำหนดช่องที่แอดมินกรอกสต๊อก ช่องที่ลูกค้ากรอกก่อนซื้อ และข้อมูลที่ลูกค้าได้รับ ·{" "}
                        <Link
                            href="/admin/premium?tab=templates"
                            className="text-primary hover:underline"
                            target="_blank"
                        >
                            จัดการแม่แบบ
                        </Link>
                    </>
                }
            >
                <select
                    value={v.form_template_id}
                    onChange={(e) => set({ form_template_id: e.target.value })}
                    className="h-11 rounded-md border border-input bg-card px-3"
                >
                    <option value="">— เลือกแม่แบบ —</option>
                    {templates.map((t) => (
                        <option key={t.id} value={t.id}>
                            {t.name}
                        </option>
                    ))}
                </select>
            </Field>

            {/* พร้อมส่ง = ของหมดกดซื้อไม่ได้ · พรีออเดอร์ = ลูกค้าจ่ายเต็มแล้วรอคิว เติมสต๊อกแล้วระบบส่งตามลำดับ (DB premium_fulfil_waiting) */}
            <div className="grid gap-3 sm:grid-cols-2">
                <Field label="ประเภทการขาย">
                    <select
                        value={v.sale_type === "preorder" ? "preorder" : "instant"}
                        onChange={(e) => set({ sale_type: e.target.value as Variant["sale_type"] })}
                        className="h-11 rounded-md border border-input bg-card px-3"
                    >
                        <option value="instant">พร้อมส่ง (ของหมด = ปิดปุ่มซื้อ)</option>
                        <option value="preorder">พรีออเดอร์ (จ่ายเต็ม รอคิวรับของ)</option>
                    </select>
                </Field>
                {v.sale_type === "preorder" && (
                    <Field label="ได้รับภายใน (วัน) ต่ำสุด–สูงสุด" hint="แสดงให้ลูกค้าเห็นก่อนสั่ง">
                        <span className="flex items-center gap-2">
                            <Input type="number" min={0} max={365} value={v.lead_days_min} aria-label="ต่ำสุด (วัน)"
                                onChange={(e) => set({ lead_days_min: e.target.value })} />
                            –
                            <Input type="number" min={0} max={365} value={v.lead_days_max} aria-label="สูงสุด (วัน)"
                                onChange={(e) => set({ lead_days_max: e.target.value })} />
                        </span>
                    </Field>
                )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
                <Field label="วันหมดอายุสิทธิ์ของลูกค้า">
                    <select
                        value={v.expiry_mode}
                        onChange={(e) => set({ expiry_mode: e.target.value as Variant["expiry_mode"] })}
                        className="h-11 rounded-md border border-input bg-card px-3"
                    >
                        <option value="none">ไม่แสดง</option>
                        <option value="fixed">ตามวันหมดอายุของบัญชีในสต๊อก</option>
                        <option value="from_paid">นับจากวันที่ซื้อ + ระยะเวลา</option>
                    </select>
                </Field>
                <Field label="ช่วงแจ้งเคลม (วัน)" hint="ว่าง = ไม่เปิดให้แจ้งเคลม">
                    <Input
                        type="number"
                        min={0}
                        max={365}
                        value={v.claim_days}
                        onChange={(e) => set({ claim_days: e.target.value })}
                    />
                </Field>
            </div>

            {/* ระยะ 3: ราคาตัวแทน + โควตา (สมาชิกที่ตั้งเป็นตัวแทนที่หน้าสมาชิก) */}
            <div className="grid gap-3 sm:grid-cols-3">
                <Field label="ราคาตัวแทน (บาท)" hint="ว่าง = ตัวแทนจ่ายราคาปลีก">
                    <Input
                        type="number"
                        min={0}
                        step="0.01"
                        value={v.reseller_price}
                        onChange={(e) => set({ reseller_price: e.target.value })}
                    />
                </Field>
                <Field label="โควตาตัวแทน (ชิ้น)" hint="ว่าง = ไม่จำกัด">
                    <Input
                        type="number"
                        min={1}
                        value={v.reseller_quota}
                        onChange={(e) => set({ reseller_quota: e.target.value })}
                    />
                </Field>
                <Field label="นับโควตาต่อ">
                    <select
                        value={v.reseller_quota_period}
                        onChange={(e) => set({ reseller_quota_period: e.target.value as Variant["reseller_quota_period"] })}
                        className="h-11 rounded-md border border-input bg-card px-3"
                    >
                        <option value="day">วัน (เวลาไทย)</option>
                        <option value="month">เดือน</option>
                    </select>
                </Field>
            </div>

            <Field
                label="ส่งของจาก"
                hint={
                    <>
                        ผู้ให้บริการ = หลังชำระ ระบบขอโค้ด/ลิงก์จากผู้ให้บริการแล้วส่งให้ลูกค้าเอง (ไม่ต้องเพิ่มสต๊อก) ·{" "}
                        <Link href="/admin/premium?tab=providers" className="text-primary hover:underline" target="_blank">
                            จัดการผู้ให้บริการ
                        </Link>
                    </>
                }
            >
                <select
                    value={v.provider_connector_id}
                    onChange={(e) => set({ provider_connector_id: e.target.value })}
                    className="h-11 rounded-md border border-input bg-card px-3"
                >
                    <option value="">สต๊อกของร้าน (เพิ่มสต๊อกที่เมนู แอปพรีเมียม)</option>
                    {providers.map((c) => (
                        <option key={c.id} value={c.id}>
                            ผู้ให้บริการ: {c.name}
                            {c.test_mode ? " (ทดลอง)" : ""}
                            {c.active ? "" : " · ปิดอยู่"}
                        </option>
                    ))}
                </select>
            </Field>

            <fieldset className="flex flex-col gap-2">
                <legend className="mb-1 text-sm font-medium">
                    กฎและวิธีใช้งาน (ติ๊กได้หลายชุด) ·{" "}
                    <Link
                        href="/admin/r/rule_sets"
                        className="font-normal text-primary hover:underline"
                        target="_blank"
                    >
                        คลังกฎและวิธีใช้งาน
                    </Link>
                </legend>
                {rules.length === 0 && <p className="text-sm text-muted-foreground">ยังไม่มีกฎในคลัง</p>}
                <div className="flex flex-wrap gap-2">
                    {rules
                        .filter((r) => r.active || v.rule_set_ids.includes(r.id))
                        .map((r) => (
                            <label
                                key={r.id}
                                className={cn(
                                    "flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-sm",
                                    v.rule_set_ids.includes(r.id)
                                        ? "border-primary bg-secondary/60"
                                        : "border-border bg-card",
                                )}
                            >
                                <input
                                    type="checkbox"
                                    className="accent-primary"
                                    checked={v.rule_set_ids.includes(r.id)}
                                    onChange={(e) => toggleRule(r.id, e.target.checked)}
                                />
                                {r.title}
                                <span className="text-xs text-muted-foreground">({PHASE[r.phase] ?? r.phase})</span>
                            </label>
                        ))}
                </div>
                {chosen.length > 1 && (
                    <ol className="flex flex-col gap-1">
                        <li className="text-xs text-muted-foreground">ลำดับที่ลูกค้าเห็น (ลากเพื่อเรียง)</li>
                        {chosen.map((r, n) => (
                            <li
                                key={r.id}
                                draggable
                                onDragStart={() => setDrag(n)}
                                onDragOver={(e) => e.preventDefault()}
                                onDrop={() => {
                                    if (drag !== null) set({ rule_set_ids: move(v.rule_set_ids, drag, n) });
                                    setDrag(null);
                                }}
                                className="flex cursor-grab items-center gap-2 rounded-lg border border-border bg-card px-3 py-1 text-sm"
                            >
                                <span className="flex-1">
                                    {n + 1}. {r.title}
                                </span>
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    aria-label="เลื่อนขึ้น"
                                    onClick={() => set({ rule_set_ids: move(v.rule_set_ids, n, n - 1) })}
                                >
                                    <ArrowUp aria-hidden="true" />
                                </Button>
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    aria-label="เลื่อนลง"
                                    onClick={() => set({ rule_set_ids: move(v.rule_set_ids, n, n + 1) })}
                                >
                                    <ArrowDown aria-hidden="true" />
                                </Button>
                            </li>
                        ))}
                    </ol>
                )}
            </fieldset>

            {/* พรีวิวรวม: หน้าร้านก่อนซื้อ + การ์ดรับสินค้าหลังซื้อ (ค่าตัวอย่าง) */}
            <div className="grid gap-3 sm:grid-cols-2">
                <section className="rounded-lg border border-border bg-card p-3 text-sm">
                    <h4 className="mb-2 font-medium">พรีวิวก่อนซื้อ</h4>
                    {buyerFields.map((f) => (
                        <p key={f.key} className="text-muted-foreground">
                            ลูกค้ากรอก: {f.label}
                            {f.required && " *"}
                        </p>
                    ))}
                    {chosen
                        .filter((r) => r.phase !== "after")
                        .map((r) => (
                            <div key={r.id} className="mt-2">
                                <b>{r.title}</b>
                                <p className="line-clamp-3 whitespace-pre-line text-muted-foreground">{r.body}</p>
                            </div>
                        ))}
                    {!buyerFields.length && !chosen.some((r) => r.phase !== "after") && (
                        <p className="text-muted-foreground">ไม่มีข้อมูลก่อนซื้อ</p>
                    )}
                </section>
                <section className="rounded-lg bg-pastel-mint/60 p-3 text-sm">
                    <h4 className="mb-2 font-medium">พรีวิวการ์ดรับสินค้า</h4>
                    {template ? (
                        <dl className="divide-y divide-border rounded-md bg-card px-2">
                            {delivered.map((f) => (
                                <div key={f.key} className="flex justify-between gap-2 py-1">
                                    <dt className="text-muted-foreground">{f.label}</dt>
                                    <dd className="truncate">{FIELD_KINDS[f.kind].sample}</dd>
                                </div>
                            ))}
                        </dl>
                    ) : (
                        <p className="text-muted-foreground">เลือกแม่แบบเพื่อดูตัวอย่าง</p>
                    )}
                    {v.claim_days && <p className="mt-2 text-xs">แจ้งเคลมได้ {v.claim_days} วันหลังซื้อ</p>}
                    {chosen
                        .filter((r) => r.phase !== "before")
                        .map((r) => (
                            <p key={r.id} className="mt-1 flex items-center gap-1 text-xs">
                                <ClipboardList className="size-3.5 shrink-0" aria-hidden="true" /> {r.title}
                            </p>
                        ))}
                </section>
            </div>
        </div>
    );
}

/** วิธีส่งแบบเดิม: ประเภทการขาย (พร้อมส่ง/พรีออเดอร์/สั่งทำ) + แบบฟอร์มสต๊อกเดิม / รหัสผู้ให้บริการ / จำนวนที่ขายได้ */
function LegacyDelivery({ v, set }: { v: Variant; set: (patch: Partial<Variant>) => void }) {
    const tpl = v.delivery_template;
    const setTpl = (next: DeliveryTemplate | null) => set({ delivery_template: next });
    return (
        <div className="flex flex-col gap-3 rounded-xl bg-muted/40 p-4">
            <div className="grid gap-3 sm:grid-cols-2">
                <Field label="ประเภทการขาย">
                    <select
                        value={v.sale_type}
                        onChange={(e) => set({ sale_type: e.target.value as Variant["sale_type"] })}
                        className="h-11 rounded-md border border-input bg-card px-3"
                    >
                        <option value="instant">พร้อมส่ง</option>
                        <option value="preorder">พรีออเดอร์ (สั่งได้แม้ของหมด)</option>
                        <option value="made_to_order">สั่งทำ (ไม่ใช้สต๊อก)</option>
                    </select>
                </Field>
                {v.sale_type !== "instant" && (
                    <Field
                        label={v.sale_type === "preorder" ? "ได้รับภายใน (วัน) ต่ำสุด–สูงสุด" : "ระยะเวลาทำ (วัน) ต่ำสุด–สูงสุด"}
                    >
                        <span className="flex items-center gap-2">
                            <Input
                                type="number"
                                min={0}
                                max={365}
                                value={v.lead_days_min}
                                aria-label="ต่ำสุด (วัน)"
                                onChange={(e) => set({ lead_days_min: e.target.value })}
                            />
                            –
                            <Input
                                type="number"
                                min={0}
                                max={365}
                                value={v.lead_days_max}
                                aria-label="สูงสุด (วัน)"
                                onChange={(e) => set({ lead_days_max: e.target.value })}
                            />
                        </span>
                    </Field>
                )}
                {v.delivery === "provider" && (
                    <>
                        <Field label="รหัสแพ็กเกจผู้ให้บริการ">
                            <Input
                                value={v.provider_sku}
                                maxLength={80}
                                onChange={(e) => set({ provider_sku: e.target.value })}
                            />
                        </Field>
                        <label className="flex items-center gap-2 self-end pb-3 text-sm">
                            <input
                                type="checkbox"
                                checked={v.provider_requires_server}
                                onChange={(e) => set({ provider_requires_server: e.target.checked })}
                            />
                            ต้องระบุเซิร์ฟเวอร์
                        </label>
                    </>
                )}
                {v.delivery !== "inventory" && (
                    <Field label="จำนวนที่ขายได้ (ว่าง = ไม่จำกัด)">
                        <Input
                            type="number"
                            min={0}
                            value={v.stock_counter}
                            onChange={(e) => set({ stock_counter: e.target.value })}
                        />
                    </Field>
                )}
            </div>
            {v.delivery === "inventory" && (
                <div className="flex flex-col gap-2 text-sm">
                    <label className="flex items-center gap-2">
                        <input
                            type="checkbox"
                            checked={tpl !== null}
                            onChange={(e) =>
                                setTpl(
                                    e.target.checked
                                        ? {
                                              fields: [
                                                  { key: "email", label: "อีเมล", required: true },
                                                  { key: "password", label: "รหัสผ่าน", required: true },
                                              ],
                                              text: "อีเมล {{email}}\nรหัสผ่าน {{password}}",
                                          }
                                        : null,
                                )
                            }
                        />
                        ใช้แบบฟอร์มสำหรับสต๊อกที่นำเข้าใหม่
                    </label>
                    {tpl && (
                        <>
                            {tpl.fields.map((field, n) => (
                                <div key={n} className="flex flex-wrap items-end gap-2">
                                    <Field label="คีย์">
                                        <Input
                                            value={field.key}
                                            onChange={(e) =>
                                                setTpl({
                                                    ...tpl,
                                                    fields: tpl.fields.map((f, k) =>
                                                        k === n ? { ...f, key: e.target.value } : f,
                                                    ),
                                                })
                                            }
                                        />
                                    </Field>
                                    <Field label="ชื่อช่อง">
                                        <Input
                                            value={field.label}
                                            onChange={(e) =>
                                                setTpl({
                                                    ...tpl,
                                                    fields: tpl.fields.map((f, k) =>
                                                        k === n ? { ...f, label: e.target.value } : f,
                                                    ),
                                                })
                                            }
                                        />
                                    </Field>
                                    <label className="flex items-center gap-2 py-3">
                                        <input
                                            type="checkbox"
                                            checked={field.required}
                                            onChange={(e) =>
                                                setTpl({
                                                    ...tpl,
                                                    fields: tpl.fields.map((f, k) =>
                                                        k === n ? { ...f, required: e.target.checked } : f,
                                                    ),
                                                })
                                            }
                                        />
                                        บังคับกรอก
                                    </label>
                                    <Button
                                        size="sm"
                                        variant="ghost"
                                        aria-label="ลบช่อง"
                                        onClick={() => setTpl({ ...tpl, fields: tpl.fields.filter((_, k) => k !== n) })}
                                    >
                                        <Trash2 aria-hidden="true" />
                                    </Button>
                                </div>
                            ))}
                            <Button
                                size="sm"
                                variant="soft"
                                className="w-fit"
                                disabled={tpl.fields.length >= 16}
                                onClick={() =>
                                    setTpl({ ...tpl, fields: [...tpl.fields, { key: "", label: "", required: false }] })
                                }
                            >
                                <Plus aria-hidden="true" /> เพิ่มช่อง
                            </Button>
                            <Field label="ข้อความคัดลอก" hint={`ใส่คีย์ในวงเล็บคู่ เช่น {{email}}`}>
                                <Textarea
                                    value={tpl.text}
                                    maxLength={2000}
                                    onChange={(e) => setTpl({ ...tpl, text: e.target.value })}
                                />
                            </Field>
                        </>
                    )}
                </div>
            )}
        </div>
    );
}

function Card({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
    return (
        <section className="rounded-2xl border border-border bg-card shadow-sm">
            <header className="flex items-center justify-between gap-2 border-b border-border px-5 py-3">
                <h2 className="text-base font-medium">{title}</h2>
                {action}
            </header>
            <div className="flex flex-col gap-4 p-5">{children}</div>
        </section>
    );
}

function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
    // ผูกชื่อช่องกับช่องกรอก (คลิกชื่อแล้วโฟกัส + โปรแกรมอ่านหน้าจออ่านชื่อได้) เมื่อข้างในเป็นช่องกรอกตัวเดียว
    const id = useId();
    const single =
        isValidElement(children) && [Input, Textarea, "select", "input"].includes(children.type as never)
            ? cloneElement(children as ReactElement<{ id?: string }>, { id })
            : null;
    return (
        <div className="flex flex-col gap-1.5">
            <Label htmlFor={single ? id : undefined}>{label}</Label>
            {single ?? children}
            {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
        </div>
    );
}

/** สวิตช์เปิด/ปิด (ไม่เรียก API) */
function Switch({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            onClick={() => onChange(!checked)}
            className={cn(
                "relative h-6 w-11 shrink-0 rounded-full transition-colors",
                checked ? "bg-primary" : "bg-muted-foreground/30",
            )}
        >
            <span
                className={cn(
                    "absolute top-0.5 size-5 rounded-full bg-card shadow transition-all",
                    checked ? "left-[22px]" : "left-0.5",
                )}
            />
        </button>
    );
}
