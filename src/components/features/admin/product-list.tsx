import { PackagePlus } from "lucide-react";
import { cookies } from "next/headers";
import Link from "next/link";

import { toggleProduct } from "@/app/actions/admin";
import PremiumTabs from "@/components/features/admin/premium/premium-tabs";
import ProductColumnPicker from "@/components/features/admin/product-column-picker";
import { COLUMNS_COOKIE, type ProductColumn, readColumns } from "@/components/features/admin/product-columns";
import ProductRowActions from "@/components/features/admin/product-row-actions";
import ProductSortSheet from "@/components/features/admin/product-sort-sheet";
import { StatusToggle } from "@/components/features/admin/status-toggle";
import {
    AdminHeader,
    type Column,
    DataTable,
    dt,
    flat,
    NewButton,
    Pager,
    SearchBar,
    Select,
    type SP,
    StatusBadge,
    thb,
} from "@/components/features/admin/ui";
import { AppIcon } from "@/components/ui/app-icon";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { adminApi } from "@/lib/api/endpoints";
import { requireStaff, staffData } from "@/lib/auth";
import { publicImageUrl } from "@/lib/storage-url";
import { cn } from "@/lib/utils";

/**
 * รายการสินค้าหลังบ้าน ใช้ร่วมกัน 3 หน้า (ต่างกันแค่ view) → API GET /admin/products (admin/operations.service.ts productsList)
 *   apps  = /admin/products/apps   แอปพรีเมียมอย่างเดียว
 *   wepay = /admin/products/wepay  สินค้าที่ส่งผ่าน wePAY อย่างเดียว (เกม · มือถือ · บัตร · จ่ายบิล)
 *   all   = /admin/products        ทุกอย่าง ยกเว้นฟอนต์ (/admin/fonts) · สติกเกอร์ LINE (/admin/line-stickers) · Discord (/admin/discord-gifts)
 */
export type ProductView = "apps" | "wepay" | "all";

const VIEWS: Record<ProductView, { href: string; icon: string; label: string; title: string; subtitle: string; group?: string }> = {
    all: {
        href: "/admin/products",
        icon: "package",
        label: "สินค้าทั้งหมด",
        title: "สินค้าทั้งหมด",
        subtitle: "รวมทุกประเภท · ฟอนต์ สติกเกอร์ LINE และ Discord จัดการแยกที่เมนูของตัวเอง",
    },
    apps: {
        href: "/admin/products/apps",
        icon: "tv",
        label: "แอปพรีเมียม",
        title: "แอปพรีเมียม · สินค้าและราคา",
        subtitle: "เฉพาะแอปพรีเมียม · เห็นราคาและจำนวนคงเหลือของทุกแพ็กเกจ",
        group: "app",
    },
    wepay: {
        href: "/admin/products/wepay",
        icon: "gamepad-2",
        label: "สินค้า wePAY",
        title: "สินค้า wePAY",
        subtitle: "เฉพาะเติมเกม เติมเงินมือถือ บัตร และจ่ายบิล ที่ส่งผ่าน wePAY",
        group: "wepay",
    },
};
const STATUS = [
    { value: "active", label: "เปิดขาย" },
    { value: "draft", label: "ซ่อน (ฉบับร่าง)" },
    { value: "out_of_stock", label: "สินค้าหมด" },
    { value: "archived", label: "เก็บถาวร" },
];
const STOCK = [
    { value: "in", label: "มีสินค้า" },
    { value: "out", label: "สินค้าหมด" },
];
const KIND: Record<string, string> = {
    app: "แอป",
    game: "เติมเกม",
    mobile: "เติมเงินมือถือ",
    card: "บัตรเงินสด/บัตรเกม",
    bill: "จ่ายบิล",
};
/** หมวดที่ระบบสร้างเองให้ออเดอร์สติกเกอร์ LINE / Discord ไม่ใช่หมวดสินค้าของร้าน (ตรงกับ API categories/internal-categories.ts) */
const INTERNAL_CATEGORIES = ["line-sticker-fulfilment", "discord-gifts-internal"];
const WEPAY_KINDS = ["game", "mobile", "card", "bill"];
/** จำนวนแพ็กเกจที่โชว์ทันที ที่เหลือกดดูเพิ่ม */
const SHOW = 4;

type Row = Awaited<ReturnType<typeof adminApi.products>>["items"][number];
type Variant = Row["variants"][number];

export default async function ProductList({ view, searchParams }: { view: ProductView; searchParams: SP }) {
    const sp = flat(await searchParams);
    const v = VIEWS[view];
    const [{ items, meta }, cats] = await staffData("products.manage", Promise.all([
        adminApi.products({ ...sp, group: v.group }),
        adminApi.resources("categories", { pageSize: 100 }),
    ]));
    const staff = await requireStaff("products.manage");
    // ตัวเลือกหมวด: หน้าแอป = หมวดแอป · หน้า wePAY = หมวดเกม/มือถือ/บัตร/บิล · หมวดฟอนต์ไม่เกี่ยว
    const categories = cats.items
        .filter((c) => !INTERNAL_CATEGORIES.includes(String(c.slug)))
        .filter((c) => (view === "apps" ? c.kind === "app" : view === "wepay" ? c.kind !== "app" && c.kind !== "font" : c.kind !== "font"))
        .map((c) => ({ value: String(c.id), label: String(c.name) }));
    const canStock = staff.permissions.has("inventory.manage");
    const filtered = Boolean(sp.q || sp.status || sp.stock || sp.category || sp.kind);
    // คอลัมน์ที่แอดมินเลือกไว้ (ปุ่ม «แสดงคอลัมน์» → product-column-picker.tsx)
    const visible = readColumns((await cookies()).get(COLUMNS_COOKIE)?.value);
    const show = (key: ProductColumn) => visible.includes(key);
    const when = (key: ProductColumn, column: Column<Row>) => (show(key) ? [column] : []);

    return (
        <>
            <AdminHeader
                title={v.title}
                subtitle={v.subtitle}
                actions={
                    <>
                        <ProductColumnPicker visible={visible} />
                        <ProductSortSheet categories={categories} initial={sp.category} />
                        {view !== "wepay" ? (
                            <NewButton href="/admin/products/new" label="เพิ่มสินค้า" />
                        ) : staff.permissions.has("orders.manage") ? (
                            <NewButton href="/admin/game-topup" label="นำเข้าจาก wePAY" />
                        ) : null}
                    </>
                }
            />

            {/* แอปพรีเมียม: แถบเดียวกับหน้าสต๊อก (/admin/premium) */}
            {view === "apps" && <PremiumTabs active="products" permissions={staff.permissions} />}

            {/* สลับหน้าได้จากทุกหน้า (มือถือไม่ต้องเปิดเมนู) */}
            <nav aria-label="กลุ่มสินค้า" className="mb-4 grid grid-cols-3 gap-2">
                {(Object.keys(VIEWS) as ProductView[]).map((k) => (
                    <Link
                        key={k}
                        href={VIEWS[k].href}
                        aria-current={k === view ? "page" : undefined}
                        className={cn(
                            "flex items-center gap-3 rounded-2xl border bg-card p-4 font-medium shadow-sm transition hover:border-primary/50",
                            "max-sm:flex-col max-sm:gap-1.5 max-sm:p-3 max-sm:text-center max-sm:text-xs",
                            k === view ? "border-primary text-primary ring-2 ring-primary/30" : "border-border",
                        )}
                    >
                        <AppIcon name={VIEWS[k].icon} className="size-5 shrink-0" aria-hidden="true" />
                        {VIEWS[k].label}
                    </Link>
                ))}
            </nav>

            {view === "wepay" && (
                <nav aria-label="ประเภทสินค้า wePAY" className="mb-4 flex flex-wrap gap-2">
                    {["", ...WEPAY_KINDS].map((k) => (
                        <Link
                            key={k}
                            href={k ? `${v.href}?kind=${k}` : v.href}
                            aria-current={(sp.kind ?? "") === k ? "page" : undefined}
                            className="rounded-full bg-muted px-4 py-1.5 text-sm text-muted-foreground hover:text-foreground aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground"
                        >
                            {k ? KIND[k] : "ทุกประเภท"}
                        </Link>
                    ))}
                </nav>
            )}

            {/* key: เปลี่ยนตัวกรอง/หน้าแล้วช่องในฟอร์มต้องขึ้นค่าใหม่ */}
            <SearchBar key={JSON.stringify([view, sp])} q={sp.q} placeholder="ชื่อสินค้าหรือ slug">
                {view === "wepay" && sp.kind && <input type="hidden" name="kind" value={sp.kind} />}
                <Select name="status" label="สถานะ" value={sp.status} options={STATUS} />
                {/* wePAY ไม่มีสต๊อกให้นับ */}
                {view !== "wepay" && <Select name="stock" label="สต๊อก" value={sp.stock} options={STOCK} />}
                <Select name="category" label="หมวดหมู่" value={sp.category} options={categories} />
            </SearchBar>

            <DataTable<Row>
                rows={items}
                empty={filtered ? "ไม่พบสินค้าตามเงื่อนไข" : "ยังไม่มีสินค้าในหน้านี้"}
                columns={[
                    { label: "สินค้า", cell: (r) => (
                            <ProductName row={r} showKind={view !== "apps" && !show("kind")} showCategory={!show("category")} />
                        ) },
                    ...when("packages", {
                        label: "แพ็กเกจ / ราคา",
                        // มือถือ: รายการแพ็กเกจอยู่ใต้ชื่อคอลัมน์ กว้างเต็มการ์ด (ไม่เบียดชิดขวา)
                        className: "max-md:flex-col max-md:items-stretch max-md:gap-1",
                        // หน้า wePAY ไม่มีสต๊อกให้จัดการ → ไม่ต้องมีช่องปุ่ม
                        cell: (r) => <Packages productId={r.id} variants={r.variants} canStock={canStock && view !== "wepay"} />,
                    }),
                    ...when("status", {
                        label: "การขาย",
                        cell: (r) =>
                            r.status === "archived" ? (
                                <StatusBadge value={r.status} label="เก็บถาวร" />
                            ) : (
                                <span className="flex flex-col items-start gap-1 max-md:items-end">
                                    <StatusToggle
                                        size="sm"
                                        checked={r.status === "active" || r.status === "out_of_stock"}
                                        onToggle={toggleProduct.bind(null, r.id)}
                                    />
                                    {!r.in_stock && <Badge tone="peach">สินค้าหมด</Badge>}
                                </span>
                            ),
                    }),
                    ...when("stock", { label: "สต๊อกรวม", cell: (r) => stockTotal(r.variants) }),
                    ...when("category", { label: "หมวดหมู่", cell: (r) => r.category?.name ?? "—" }),
                    ...when("kind", { label: "ประเภท", cell: (r) => KIND[r.kind] ?? r.kind }),
                    ...when("sold", { label: "ขายแล้ว", cell: (r) => r.sold_count.toLocaleString("th-TH") }),
                    ...when("updated", {
                        label: "แก้ไขเมื่อ",
                        cell: (r) => <span className="whitespace-nowrap">{dt(r.updated_at)}</span>,
                    }),
                    ...when("id", {
                        label: "รหัสสินค้า (ID)",
                        cell: (r) => <span className="font-mono text-xs break-all">{r.id}</span>,
                    }),
                    {
                        label: "",
                        cell: (r) => (
                            // สินค้า wePAY ไม่มีปุ่มคัดลอก: รหัสแพ็กเกจผูกกับ wePAY ต้องนำเข้าใหม่ที่ /admin/game-topup
                            <ProductRowActions
                                id={r.id}
                                name={r.name}
                                archived={r.status === "archived"}
                                canCopy={!r.variants.some((x) => x.delivery_mode === "provider")}
                            />
                        ),
                    },
                ]}
            />
            <Pager meta={meta} params={sp} />
        </>
    );
}

/** จำนวนพร้อมขายรวมของแพ็กเกจที่เปิดขาย · ไม่มีแพ็กเกจที่นับสต๊อก (ส่งเอง/wePAY) = "ไม่นับ" */
function stockTotal(variants: Variant[]) {
    const counted = variants.filter((v) => v.active && v.available !== null);
    return counted.length ? counted.reduce((n, v) => n + v.available!, 0).toLocaleString("th-TH") : "ไม่นับ";
}

function ProductName({ row, showKind, showCategory }: { row: Row; showKind: boolean; showCategory: boolean }) {
    const image = publicImageUrl(row.image_path);
    return (
        <span className="flex items-center gap-3">
            <span className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-muted text-muted-foreground">
                {image ? (
                    // eslint-disable-next-line @next/next/no-img-element -- รูปย่อในตารางหลังบ้าน (ไฟล์ถูกย่อเป็น WebP ตอนอัปโหลดแล้ว)
                    <img src={image} alt="" loading="lazy" className="size-full object-cover" />
                ) : (
                    <AppIcon name="package" className="size-5" aria-hidden="true" />
                )}
            </span>
            <span className="flex min-w-0 flex-col gap-0.5">
                <Link href={`/admin/products/${row.id}`} className="font-medium text-primary hover:underline">
                    {row.name}
                </Link>
                <span className="text-xs font-normal text-muted-foreground">
                    {[showKind && (KIND[row.kind] ?? row.kind), showCategory && row.category?.name].filter(Boolean).join(" · ")}
                </span>
            </span>
        </span>
    );
}

/** แพ็กเกจของสินค้า: โชว์ 4 ตัวแรกทันที ที่เหลืออยู่ใน "ดูอีก" */
function Packages({ productId, variants, canStock }: { productId: string; variants: Variant[]; canStock: boolean }) {
    if (!variants.length) return "—";
    const line = (v: Variant) => <PackageLine key={v.id} v={v} productId={productId} canStock={canStock} />;
    return (
        <div className="min-w-0 text-left max-md:mb-2 md:min-w-52 md:max-w-xl">
            <ul className="divide-y divide-border/60">{variants.slice(0, SHOW).map(line)}</ul>
            {variants.length > SHOW && (
                <details className="border-t border-border/60 pt-1.5">
                    <summary className="cursor-pointer text-xs text-primary">ดูอีก {variants.length - SHOW} แพ็กเกจ</summary>
                    <ul className="mt-1 divide-y divide-border/60">{variants.slice(SHOW).map(line)}</ul>
                </details>
            )}
        </div>
    );
}

/**
 * แพ็กเกจ 1 แถว ความกว้างช่องคงที่ ทุกแถว/ทุกสินค้าจึงตรงแนวกัน
 *   จอกว้าง (2xl) = ชื่อ | ราคา | คงเหลือ | ปุ่มจัดการสต๊อก
 *   จอเล็กกว่า/มือถือ = ชื่อ + (ราคา · คงเหลือ) ใต้ชื่อ | ปุ่มชิดขวา
 */
function PackageLine({ v, productId, canStock }: { v: Variant; productId: string; canStock: boolean }) {
    return (
        <li
            className={cn(
                "grid min-h-11 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 py-1.5",
                canStock ? "2xl:grid-cols-[minmax(6rem,1fr)_4.5rem_4.5rem_8rem]" : "2xl:grid-cols-[minmax(6rem,1fr)_4.5rem_4.5rem]",
                !v.active && "text-muted-foreground",
            )}
        >
            <span className="min-w-0 wrap-break-word">
                {v.name}
                {!v.active && <span className="ms-2 text-xs whitespace-nowrap">ปิดขาย</span>}
            </span>
            {/* 2xl:contents = บนจอกว้างแตกเป็น 2 ช่องของตาราง · จอเล็กอยู่บรรทัดเดียวกันใต้ชื่อ */}
            <span className="col-start-1 flex items-baseline gap-2 2xl:contents">
                <b className="font-medium whitespace-nowrap tabular-nums 2xl:text-right">{thb(v.sale_price_satang)}</b>
                <span
                    className={cn(
                        "text-xs whitespace-nowrap tabular-nums",
                        v.available !== null && (v.available > 0 ? "text-success" : "text-destructive"),
                    )}
                >
                    {v.available !== null && (v.available > 0 ? `เหลือ ${v.available.toLocaleString("th-TH")}` : "หมด")}
                </span>
            </span>
            {canStock && (
                <span className="col-start-2 row-span-2 row-start-1 flex justify-end 2xl:col-start-4 2xl:row-span-1">
                    {v.delivery_mode === "inventory" ? (
                        // ไปหน้าจัดการสต๊อกของตัวเลือกนี้ (app/admin/products/[id]/stock)
                        <Link
                            href={`/admin/products/${productId}/stock?variant=${v.id}`}
                            aria-label={`จัดการสต๊อก ${v.name}`}
                            className={cn(buttonVariants({ size: "sm", variant: "soft" }), "px-3 text-xs")}
                        >
                            <PackagePlus aria-hidden="true" />
                            จัดการสต๊อก
                        </Link>
                    ) : (
                        // ไม่ได้ส่งจากสต๊อก จึงไม่มีปุ่ม → บอกวิธีส่งแทน จะได้รู้ว่าทำไมไม่มี
                        <span className="px-3 text-xs text-muted-foreground">
                            {v.delivery_mode === "provider" ? "ส่งผ่าน wePAY" : "แอดมินส่งเอง"}
                        </span>
                    )}
                </span>
            )}
        </li>
    );
}
