"use client";

import { KeyRound, Save } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";

import { fontCreate, fontUpdate } from "@/app/actions/admin";
import { useFontFace } from "@/components/features/fonts/use-font-face";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/overlay";
import { publicEnv } from "@/lib/env";
import { DEFAULT_SAMPLE } from "@/lib/fonts";
import { cn } from "@/lib/utils";
import { useFontSection } from "./font-edit";

/**
 * หน้าจัดการฟอนต์ (app/admin/fonts/new + [id]) ส่วนที่ 1–2: ข้อมูลฟอนต์ + ราคาตามประเภทใบอนุญาต
 *   บันทึก → API POST /admin/fonts (สร้าง) · PUT /admin/fonts/:id (แก้) ← varinzxify-api/src/modules/fonts/font.admin.ts
 *   ราคา 1 แถว = 1 แพ็กเกจของสินค้า (รหัส = รหัสสิทธิ์) · เอาติ๊กออก = ปิดขายสิทธิ์นั้น (ไม่ลบ ออเดอร์เก่ายังอ้างถึง)
 *   ค่าเริ่มต้น = ใช้ "ราคากลาง" ของแต่ละประเภท (ตั้งครั้งเดียวที่ /admin/r/font_license_tiers ← API fonts/font.prices.ts)
 *     แก้ราคากลางแล้วฟอนต์นี้เปลี่ยนตามเอง · เปิดสวิตช์ "ตั้งราคาเอง" (เช่น ชุดฟอนต์) = กรอกราคาของฟอนต์นี้เอง ไม่เปลี่ยนตาม
 *   ส่วนที่ 3 (ไฟล์ฟอนต์) อยู่ที่ font-setup.tsx · เปิดหลังสร้างเฉพาะเมื่อเลือกอัปไฟล์ต่อ
 */
export type FontManagerInitial = {
    name: string;
    slug: string;
    category_id: string;
    short_description: string | null;
    description: string | null;
    status: "draft" | "active" | "out_of_stock" | "archived";
    custom_prices: boolean;
    prices: {
        tier_code: string;
        active: boolean;
        sale_price_satang: number | null;
        original_price_satang: number | null;
        default_price_satang?: number | null;
        default_original_satang?: number | null;
        reseller_price_satang?: number | null;
        default_reseller_satang?: number | null;
    }[];
};
export type FontTierOption = {
    code: string;
    name: string;
    emoji?: string | null;
    recommended?: boolean;
    default_price_satang?: number | null;
    default_original_satang?: number | null;
    default_reseller_satang?: number | null;
};

const STATUS = [
    { value: "draft", label: "ฉบับร่าง (ยังไม่ขาย)" },
    { value: "active", label: "เปิดขาย" },
    { value: "archived", label: "เก็บถาวร (ซ่อน)" },
] as const;

// บาท ↔ สตางค์ (API เก็บเป็นสตางค์)
const toBaht = (satang: number | null | undefined) => (satang ? String(satang / 100) : "");
const toSatang = (baht: string) => Math.round(Number(baht) * 100);
const baht = (satang: number) => `฿${(satang / 100).toLocaleString("th-TH")}`;
const SELECT = "h-11 w-full rounded-md border border-input bg-card px-3 text-base md:text-sm";
const TEXTAREA =
    "min-h-28 w-full rounded-md border border-input bg-card px-3 py-2 text-base outline-none transition-[border-color,box-shadow] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40 md:text-sm";

type PriceRow = { on: boolean; price: string; original: string; agent: string };

export default function FontManager({
    id,
    initial,
    tiers,
    families,
}: {
    /** ไม่มี = สร้างฟอนต์ใหม่ */
    id?: string;
    initial?: FontManagerInitial;
    tiers: FontTierOption[];
    /** เครือฟอนต์ = หมวดชนิดฟอนต์ (/admin/r/font_families) */
    families: { value: string; label: string }[];
}) {
    const router = useRouter();
    const { markChanged, finish, bundleMissing } = useFontSection("prices");
    const [pending, start] = useTransition();
    const [form, setForm] = useState({
        name: initial?.name ?? "",
        slug: initial?.slug ?? "",
        category_id: initial?.category_id ?? families[0]?.value ?? "",
        short_description: initial?.short_description ?? "",
        description: initial?.description ?? "",
        status: initial?.status === "out_of_stock" ? "active" : (initial?.status ?? "draft"),
    });
    const [prices, setPrices] = useState<Record<string, PriceRow>>(() =>
        Object.fromEntries(
            tiers.map((t) => {
                const p = initial?.prices.find((x) => x.tier_code === t.code);
                return [
                    t.code,
                    {
                        // ฟอนต์ใหม่: ติ๊กไว้ก่อนทุกสิทธิ์ (กรอกราคาแล้วบันทึกได้เลย)
                        on: initial ? Boolean(p?.active) : true,
                        price: toBaht(p?.sale_price_satang),
                        original: toBaht(p?.original_price_satang),
                        agent: toBaht(p?.reseller_price_satang),
                    },
                ];
            }),
        ),
    );
    const setPrice = (code: string, patch: Partial<PriceRow>) =>
        setPrices((all) => ({ ...all, [code]: { ...all[code]!, ...patch } }));

    // ราคากลางของแต่ละประเภท (หน้าเพิ่มฟอนต์ส่งมากับ tiers · หน้าแก้ส่งมากับ prices จาก API)
    const central = (code: string) => {
        const t = tiers.find((x) => x.code === code);
        const p = initial?.prices.find((x) => x.tier_code === code);
        return {
            price: t?.default_price_satang ?? p?.default_price_satang ?? null,
            original: t?.default_original_satang ?? p?.default_original_satang ?? null,
            agent: t?.default_reseller_satang ?? p?.default_reseller_satang ?? null,
        };
    };
    const [custom, setCustom] = useState(initial?.custom_prices ?? false);
    function toggleCustom(on: boolean) {
        setCustom(on);
        // เปิดตั้งราคาเองครั้งแรก: เติมราคากลางให้ในช่องที่ยังว่าง แก้ต่อได้เลย
        if (on)
            setPrices((all) =>
                Object.fromEntries(
                    Object.entries(all).map(([code, row]) => {
                        const c = central(code);
                        return [
                            code,
                            {
                                ...row,
                                price: row.price || toBaht(c.price),
                                original: row.original || toBaht(c.original),
                                agent: row.agent || toBaht(c.agent),
                            },
                        ];
                    }),
                ),
            );
    }

    function save(uploadNext = false) {
        if (bundleMissing) return;
        if (!form.name.trim()) return void toast.error("กรอกชื่อฟอนต์");
        if (!form.category_id) return void toast.error("เลือกเครือฟอนต์ก่อน (เพิ่มได้ที่หมวดหมู่ ชนิดฟอนต์)");
        // ใช้ราคากลาง: ขายได้เฉพาะประเภทที่ตั้งราคากลางแล้ว
        const picked = tiers.filter((t) => prices[t.code]?.on && (custom || central(t.code).price));
        if (custom) for (const t of picked) {
            const p = prices[t.code]!;
            if (!(Number(p.price) > 0)) return void toast.error(`กรอกราคาขายของ ${t.name}`);
            if (p.original && !(Number(p.original) > Number(p.price)))
                return void toast.error(`ราคาเต็มของ ${t.name} ต้องมากกว่าราคาขาย`);
            if (p.agent && !(Number(p.agent) > 0 && Number(p.agent) <= Number(p.price)))
                return void toast.error(`ราคาตัวแทนของ ${t.name} ต้องมากกว่า 0 และไม่เกินราคาขาย`);
        }
        if (!id && !picked.length)
            return void toast.error(
                custom ? "ติ๊กขายอย่างน้อย 1 ประเภทใบอนุญาต" : "ยังไม่มีราคากลาง → ตั้งที่ «ประเภทใบอนุญาต» ก่อน หรือเปิด «ตั้งราคาเอง»",
            );
        const body = {
            name: form.name.trim(),
            slug: form.slug.trim() || null,
            category_id: form.category_id,
            short_description: form.short_description.trim() || null,
            description: form.description.trim() || null,
            status: form.status,
            custom_prices: custom,
            // ใช้ราคากลาง: บอกแค่ประเภทที่ไม่ขาย (ที่เหลือ API ขายตามราคากลางให้เอง)
            off_tiers: custom ? [] : tiers.filter((t) => !prices[t.code]?.on).map((t) => t.code),
            prices: (custom ? picked : []).map((t) => ({
                tier_code: t.code,
                sale_price_satang: toSatang(prices[t.code]!.price),
                original_price_satang: prices[t.code]!.original ? toSatang(prices[t.code]!.original) : null,
                reseller_price_satang: prices[t.code]!.agent ? toSatang(prices[t.code]!.agent) : null,
            })),
        };
        start(async () => {
            if (id) {
                const res = await fontUpdate(id, body);
                if (toast.result(res, "บันทึกข้อมูลและราคาแล้ว")) finish();
                return;
            }
            const res = await fontCreate(body);
            if (!res.ok) return void toast.error(res.message);
            toast.success("สร้างฟอนต์แล้ว");
            router.replace(uploadNext ? `/admin/fonts/${res.data.id}#font-files` : "/admin/fonts");
        });
    }

    return (
        <div className="flex flex-col gap-5" onChange={markChanged}>
            {/* 1. ข้อมูลฟอนต์ */}
            <section className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5">
                <h2 className="text-lg font-semibold">1. ข้อมูลฟอนต์</h2>
                <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="ชื่อฟอนต์ *" wide>
                        <Input
                            value={form.name}
                            maxLength={120}
                            placeholder="เช่น Mintai Cloud"
                            onChange={(e) => setForm({ ...form, name: e.target.value })}
                        />
                    </Field>
                    <Field label="เครือฟอนต์ *">
                        <select
                            value={form.category_id}
                            onChange={(e) => setForm({ ...form, category_id: e.target.value })}
                            className={SELECT}
                        >
                            {!families.length && <option value="">— ยังไม่มีเครือ —</option>}
                            {families.map((f) => (
                                <option key={f.value} value={f.value}>
                                    {f.label}
                                </option>
                            ))}
                        </select>
                        <Link href="/admin/r/font_families/new" className="text-xs text-primary hover:underline">
                            + เพิ่มเครือใหม่
                        </Link>
                    </Field>
                    <Field label="สถานะ">
                        <select
                            value={form.status}
                            onChange={(e) => setForm({ ...form, status: e.target.value as typeof form.status })}
                            className={SELECT}
                        >
                            {STATUS.map((s) => (
                                <option key={s.value} value={s.value}>
                                    {s.label}
                                </option>
                            ))}
                        </select>
                    </Field>
                    <Field label="slug (ลิงก์หน้าฟอนต์)" wide>
                        <Input
                            value={form.slug}
                            maxLength={80}
                            pattern="[a-z0-9-]+"
                            placeholder="ว่าง = สร้างจากชื่อให้เอง"
                            onChange={(e) => setForm({ ...form, slug: e.target.value.toLowerCase() })}
                        />
                        <SlugPreview name={form.name} slug={form.slug} />
                    </Field>
                    <Field label="คำอธิบายสั้น (การ์ดฟอนต์)" wide>
                        <Input
                            value={form.short_description}
                            maxLength={160}
                            onChange={(e) => setForm({ ...form, short_description: e.target.value })}
                        />
                    </Field>
                    <Field label="รายละเอียดและเงื่อนไขการใช้ฟอนต์" wide>
                        <textarea
                            value={form.description}
                            maxLength={10_000}
                            onChange={(e) => setForm({ ...form, description: e.target.value })}
                            className={TEXTAREA}
                        />
                    </Field>
                </div>
            </section>

            {/* 2. ราคาตามประเภทใบอนุญาต */}
            <section className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5">
                <header className="space-y-1">
                    <h2 className="flex items-center gap-2 text-lg font-semibold">
                        <KeyRound className="size-5 text-primary" aria-hidden="true" />
                        2. ราคาตามประเภทใบอนุญาต
                    </h2>
                    <p className="text-sm text-muted-foreground">
                        {custom
                            ? "ฟอนต์นี้ตั้งราคาเอง: ติ๊กสิทธิ์ที่ขาย แล้วกรอกราคา (บาท) · ราคาเต็มใส่เมื่อมีส่วนลด · แก้ราคากลางแล้วฟอนต์นี้จะไม่เปลี่ยนตาม"
                            : "ใช้ราคากลางของร้าน ไม่ต้องกรอกทุกครั้ง · แก้ราคากลางแล้วฟอนต์นี้เปลี่ยนตามเอง · เอาติ๊กออก = ฟอนต์นี้ไม่ขายประเภทนั้น"}{" "}
                        แก้ราคากลางที่หน้า{" "}
                        <Link href="/admin/fonts/prices" className="text-primary hover:underline">
                            ราคากลาง
                        </Link>{" "}
                        · เงื่อนไขของแต่ละประเภทตั้งที่{" "}
                        <Link href="/admin/r/font_license_tiers" className="text-primary hover:underline">
                            ประเภทใบอนุญาต
                        </Link>
                    </p>
                </header>
                <label className="flex items-center justify-between gap-3 rounded-xl bg-muted/60 p-3 text-sm">
                    <span>
                        <span className="block font-medium">ตั้งราคาเอง</span>
                        <span className="text-xs text-muted-foreground">
                            เปิดเมื่อฟอนต์นี้ราคาไม่เหมือนตัวอื่น เช่น ชุดฟอนต์ / ฟอนต์พิเศษ
                        </span>
                    </span>
                    <input
                        type="checkbox"
                        role="switch"
                        checked={custom}
                        onChange={(e) => toggleCustom(e.target.checked)}
                        className="size-5 shrink-0 accent-primary"
                    />
                </label>
                {tiers.length === 0 ? (
                    <p className="rounded-xl bg-muted p-4 text-sm text-muted-foreground">
                        ยังไม่มีประเภทใบอนุญาตที่เปิดใช้ — เพิ่มที่ «ประเภทใบอนุญาต» ก่อน
                    </p>
                ) : (
                    <ul className="flex flex-col gap-2">
                        {tiers.map((t) => {
                            const p = prices[t.code]!;
                            const c = central(t.code);
                            // ใช้ราคากลาง: แสดงราคากลางอย่างเดียว (แก้ที่หน้า ประเภทใบอนุญาต)
                            if (!custom)
                                return (
                                    <li
                                        key={t.code}
                                        className={cn(
                                            "flex items-center justify-between gap-3 rounded-xl border p-3",
                                            p.on && c.price ? "border-primary/40 bg-primary/5" : "border-border",
                                        )}
                                    >
                                        <label className="flex min-w-0 items-center gap-3">
                                            <input
                                                type="checkbox"
                                                checked={p.on && Boolean(c.price)}
                                                disabled={!c.price}
                                                onChange={(e) => setPrice(t.code, { on: e.target.checked })}
                                                className="size-4 shrink-0 accent-primary"
                                            />
                                            <span className="min-w-0">
                                                <span className="block truncate text-sm font-medium">
                                                    {t.emoji ? `${t.emoji} ` : ""}
                                                    {t.name}
                                                </span>
                                                <span className="text-xs text-muted-foreground">
                                                    รหัส {t.code}
                                                    {t.recommended ? " · แนะนำ" : ""}
                                                </span>
                                            </span>
                                        </label>
                                        <span className="shrink-0 text-right text-sm">
                                            {c.price ? (
                                                <>
                                                    <b className="font-semibold">{baht(c.price)}</b>
                                                    {c.original && (
                                                        <s className="ml-1.5 text-xs text-muted-foreground">
                                                            {baht(c.original)}
                                                        </s>
                                                    )}
                                                </>
                                            ) : (
                                                <Link href="/admin/fonts/prices" className="text-xs text-warning hover:underline">
                                                    ยังไม่ตั้งราคากลาง · ตั้งเลย →
                                                </Link>
                                            )}
                                        </span>
                                    </li>
                                );
                            return (
                                <li
                                    key={t.code}
                                    className={cn(
                                        "grid items-center gap-3 rounded-xl border p-3 sm:grid-cols-[minmax(0,1fr)_7rem_7rem_7rem]",
                                        p.on ? "border-primary/40 bg-primary/5" : "border-border",
                                    )}
                                >
                                    <label className="flex min-w-0 items-center gap-3">
                                        <input
                                            type="checkbox"
                                            checked={p.on}
                                            onChange={(e) => setPrice(t.code, { on: e.target.checked })}
                                            className="size-4 shrink-0 accent-primary"
                                        />
                                        <span className="min-w-0">
                                            <span className="block truncate text-sm font-medium">
                                                {t.emoji ? `${t.emoji} ` : ""}
                                                {t.name}
                                            </span>
                                            <span className="text-xs text-muted-foreground">
                                                รหัส {t.code}
                                                {t.recommended ? " · แนะนำ" : ""}
                                            </span>
                                        </span>
                                    </label>
                                    <Input
                                        type="number"
                                        inputMode="decimal"
                                        min={1}
                                        step="0.01"
                                        aria-label={`ราคาขาย ${t.name}`}
                                        placeholder="ราคาขาย ฿"
                                        value={p.price}
                                        disabled={!p.on}
                                        onChange={(e) => setPrice(t.code, { price: e.target.value })}
                                    />
                                    <Input
                                        type="number"
                                        inputMode="decimal"
                                        min={1}
                                        step="0.01"
                                        aria-label={`ราคาเต็ม ${t.name}`}
                                        placeholder="ราคาเต็ม ฿"
                                        value={p.original}
                                        disabled={!p.on}
                                        onChange={(e) => setPrice(t.code, { original: e.target.value })}
                                    />
                                    <Input
                                        type="number"
                                        inputMode="decimal"
                                        min={1}
                                        step="0.01"
                                        aria-label={`ราคาตัวแทน ${t.name}`}
                                        placeholder="ตัวแทน ฿"
                                        value={p.agent}
                                        disabled={!p.on}
                                        onChange={(e) => setPrice(t.code, { agent: e.target.value })}
                                    />
                                </li>
                            );
                        })}
                    </ul>
                )}
                <div className="flex flex-wrap items-center justify-end gap-2">
                    {bundleMissing && (
                        <a href="#font-bundle" className="text-sm text-destructive underline underline-offset-4">
                            เลือกฟอนต์ในชุดอย่างน้อย 1 ตัวก่อนบันทึก
                        </a>
                    )}
                    {!id && (
                        <Button variant="outline" onClick={() => save(true)} disabled={pending}>
                            สร้างฟอนต์ แล้วไปอัปไฟล์
                        </Button>
                    )}
                    <Button onClick={() => save()} loading={pending} disabled={bundleMissing}>
                        <Save aria-hidden="true" />
                        {id ? "บันทึกข้อมูลและราคา" : "บันทึกฟอนต์"}
                    </Button>
                </div>
            </section>
        </div>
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

// โดเมนหน้าร้าน (เช่น varinzxify.vizmi.xyz) ← NEXT_PUBLIC_SITE_URL
const SITE_HOST = (() => {
    try {
        return new URL(publicEnv.NEXT_PUBLIC_SITE_URL).host;
    } catch {
        return "";
    }
})();

/**
 * ลิงก์เต็มของหน้าฟอนต์ เปลี่ยนตามทันทีที่พิมพ์ชื่อหรือ slug
 * slug ว่าง = สร้างจากชื่อแบบเดียวกับ API (fonts/font.admin.ts uniqueSlug) · ชื่อไม่มีตัวอังกฤษ = font-สุ่ม
 */
function SlugPreview({ name, slug }: { name: string; slug: string }) {
    const fromName = name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 60);
    const typed = slug.trim();
    const shown = typed || (fromName.length >= 2 ? fromName : "font-xxxxxx");
    return (
        <span className="flex flex-col gap-0.5 text-xs">
            <span className="break-all text-muted-foreground">
                ลิงก์หน้าฟอนต์: {SITE_HOST}/fonts/<b className="font-semibold text-foreground">{shown}</b>
                {!typed && (fromName.length >= 2 ? " · สร้างจากชื่อให้อัตโนมัติ" : " · สุ่มให้ เพราะชื่อไม่มีตัวอังกฤษ")}
            </span>
            <span className="text-muted-foreground/80">
                แนะนำ: ตั้งครั้งเดียวแล้วอย่าเปลี่ยนภายหลัง เพราะลิงก์เดิมที่เคยแชร์ไว้ (เช่น ในเพจหรือแบนเนอร์) จะเปิดไม่เจอ
                แบนเนอร์โปรก็อ้างฟอนต์ด้วย slug นี้เหมือนกัน
            </span>
        </span>
    );
}

/** ตัวอย่างชื่อฟอนต์ด้วยฟอนต์จริง (โหลดเมื่อเลื่อนมาเห็น) ← หน้าสต๊อก app/admin/fonts/page.tsx */
export function FontSample({ path, text }: { path: string | null; text?: string | null }) {
    const ref = useRef<HTMLSpanElement>(null);
    const family = useFontFace(path, ref);
    return (
        <span
            ref={ref}
            className={cn("block max-w-56 truncate text-xl leading-tight", !family && path && "opacity-40")}
            style={family ? { fontFamily: `"${family}"` } : undefined}
        >
            {text || DEFAULT_SAMPLE}
        </span>
    );
}
