import { BadgePlus, CalendarDays, Package, PackageCheck, ShoppingCart, Star } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { HotBadge, isHot } from "@/components/ui/hot-badge";
import { Price } from "@/components/ui/price";
import { ProductLogo } from "@/components/ui/product-logo";
import { DealTimer } from "@/components/features/products/deal-timer";
import { getAgentPrices } from "@/lib/agent-prices";
import { getSettings } from "@/lib/data";
import { appIconUrl, brandOf, brandTile } from "@/lib/app-icons";
import { publicEnv } from "@/lib/env";
import { cn } from "@/lib/utils";
import { formatTHB } from "@/lib/validators";
import type { ResolvedHomeDesign } from "@/lib/home-design";
import type { ProductListItem } from "@api/modules/products";

const TINTS = ["bg-pastel-pink", "bg-pastel-lavender", "bg-pastel-mint", "bg-pastel-peach", "bg-pastel-sky"];

export function imageUrl(path: string) {
    return `${publicEnv.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/product-images/${path}`;
}

export function ProductCard({
    product,
    priority = false,
    presentation = "standard",
    actionLabel,
    showStock = false,
    agentPrice = null,
    dealEndsAt,
}: {
    product: ProductListItem;
    priority?: boolean;
    presentation?: ResolvedHomeDesign["card"];
    actionLabel?: string;
    showStock?: boolean;
    /** ราคาตัวแทนต่ำสุด (สตางค์) เฉพาะคนที่เป็นตัวแทน ← lib/agent-prices.ts · null = ราคาปลีก */
    agentPrice?: number | null;
    /**
     * การ์ดในแถวดีลพิเศษหน้าแรก (store-showcase.tsx) → แถบดีลใต้ราคา (deal-timer.tsx)
     * เวลา = นับถอยหลัง · null = ดีลไม่มีวันจบ ("ดีลพิเศษ") · ไม่ส่ง = ไม่ใช่การ์ดดีล
     */
    dealEndsAt?: string | null;
}) {
    const tint = TINTS[product.name.length % TINTS.length];
    const discount =
        product.original_price_satang &&
        product.from_price_satang &&
        product.original_price_satang > product.from_price_satang
            ? Math.round((1 - product.from_price_satang / product.original_price_satang) * 100)
            : null;
    const isNew = Date.now() - new Date(product.created_at).getTime() < 14 * 86_400_000;
    const purchase = presentation === "purchase";
    const soldOut = product.status === "out_of_stock" || (purchase && product.stock_total === 0);
    // ป้าย HOT: ขายถึงเกณฑ์ + ยังไม่หมด (ui/hot-badge.tsx) · การ์ดแถวดีลพิเศษ (มี dealEndsAt จาก home/store-showcase.tsx) ขึ้นทุกใบที่ยังไม่หมด
    const hot = isHot(product) || (dealEndsAt !== undefined && !soldOut);
    const imgSizes = presentation === "compact" ? "96px" : `(min-width: 1024px) ${actionLabel ? 370 : 270}px, (min-width: 640px) 33vw, 50vw`;

    // การ์ดขาย → PurchaseCard (ด้านล่าง) · แบบอื่นใช้โค้ดเดิม
    if (purchase) {
        return (
            <PurchaseCard product={product} priority={priority} soldOut={soldOut} hot={hot} discount={discount}
                showStock={showStock} agentPrice={agentPrice} dealEndsAt={dealEndsAt} sizes={imgSizes} />
        );
    }

    return (
        <Link
            href={`/products/${product.slug}`}
            prefetch={false}
            className={cn(
                "group flex flex-col gap-3 rounded-xl border border-border bg-card p-2.5 transition-[border-color,transform] duration-300 hover:-translate-y-0.5 hover:border-ring/60 focus-visible:ring-[3px] focus-visible:ring-ring/50",
                actionLabel && "h-full",
                presentation === "compact" && "flex-row items-start gap-2",
                presentation === "cover" && "gap-2 overflow-hidden p-0 pb-2",
            )}
        >
            <div className={cn(
                "relative aspect-[4/3] overflow-hidden rounded-lg", tint,
                presentation === "compact" && "aspect-square w-[30%] max-w-24 shrink-0",
                presentation === "cover" && "aspect-video rounded-none",
            )}>
                {product.image ? (
                    <Image
                        src={imageUrl(product.image.storage_path)}
                        alt={product.image.alt ?? product.name}
                        fill
                        sizes={imgSizes}
                        className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                        priority={priority}
                    />
                ) : (
                    // ไม่มีรูป → โลโก้แอป/ไอคอนหมวด (ui/product-logo.tsx)
                    <span className="absolute inset-0 grid place-items-center">
                        <ProductLogo
                            icon={product.icon}
                            categoryIcon={product.category?.icon}
                            className={cn("size-14 transition-transform duration-500 group-hover:scale-105", presentation === "compact" && "size-1/2")}
                        />
                    </span>
                )}
                <span className={cn("absolute left-2 top-2 flex flex-col items-start gap-1", presentation === "compact" && "sr-only")}>
                    {discount && <Badge tone="peach">-{discount}%</Badge>}
                    {isNew && !hot && <Badge tone="mint">
                            <BadgePlus className="size-3" aria-hidden="true" /> ใหม่
                        </Badge>}
                    {product.sale_badge === "preorder" && <Badge tone="lavender">พรีออเดอร์</Badge>}
                    {product.sale_badge === "made_to_order" && <Badge tone="lavender">สั่งทำ</Badge>}
                    {/* ของค้างสต๊อกที่ระบบดันขาย: ข้อความแอดมินตั้ง (api products/clearance.ts) */}
                    {product.clearance_badge && (
                        <Badge className="bg-primary text-primary-foreground shadow-sm">
                            <PackageCheck className="size-3" aria-hidden="true" /> {product.clearance_badge}
                        </Badge>
                    )}
                </span>
                {/* ป้าย HOT ลูกไฟมุมขวาบน (ป้าย -% อยู่ซ้าย) · หมดแล้วไม่ขึ้น (isHot) */}
                {hot && presentation !== "compact" && <HotBadge className="absolute -right-0.5 top-1 w-16" />}
                {soldOut && presentation !== "compact" && (
                    <Badge tone="neutral" className="absolute right-2 top-2">
                        สินค้าหมด
                    </Badge>
                )}
            </div>
                <div className={cn("flex min-w-0 flex-1 flex-col gap-1 px-1.5 pb-1.5", presentation === "cover" && "px-3")}>
                    <p className="text-xs text-muted-foreground">{product.category?.name}</p>
                    <h3 className="line-clamp-1 font-sans text-[15px] font-medium">{product.name}</h3>
                    {soldOut && presentation === "compact" && <Badge tone="neutral" className="w-fit">สินค้าหมด</Badge>}
                    {product.short_description && (
                        <p className="line-clamp-1 text-sm text-muted-foreground">{product.short_description}</p>
                    )}
                    <div className="mt-auto flex items-center justify-between gap-2 pt-1.5">
                        <span className="text-sm">
                            <span className="text-muted-foreground">เริ่ม </span>
                            <Price satang={product.from_price_satang} original={product.original_price_satang} />
                        </span>
                        {product.rating_count > 0 && (
                            <span className="flex items-center gap-0.5 text-xs text-muted-foreground">
                                <Star className="size-3.5 fill-current text-warning" aria-hidden="true" />
                                {product.rating_avg.toFixed(1)}
                                <span className="sr-only">คะแนนจาก {product.rating_count} รีวิว</span>
                            </span>
                        )}
                    </div>
                    {actionLabel && (
                        <span className="mt-2 w-fit rounded-full bg-primary px-3 py-1 text-center text-xs text-primary-foreground">
                            {soldOut ? "ดูรายละเอียด" : actionLabel}
                        </span>
                    )}
                </div>
        </Link>
    );
}

/**
 * การ์ดขายสินค้า: รูป 1:1 + ป้าย -% ซ้ายบน + ป้าย HOT ลูกไฟขวาบน (ui/hot-badge.tsx)
 *   ใต้รูป: ชื่อ · ราคาใหญ่ + ราคาเดิมขีดฆ่า · ปุ่มแคปซูลกว้าง · บรรทัดล่างมีเส้นสองข้าง (เหลือ/ขายไปแล้ว)
 *   สถานะ: พร้อมส่ง = ซื้อสินค้า · พรีออเดอร์/สั่งทำ = ดูสินค้า · หมด = รูปเทา + ปุ่มเทา "สินค้าหมด"
 *   ราคา: ลูกค้าทั่วไปเห็นราคาปลีก · ตัวแทนเห็นราคาตัวแทน (ราคาจริงคิดใหม่ตอนซื้อเสมอ)
 *   ทั้งใบเป็นลิงก์ไปหน้าเลือกแพ็กเกจ ไม่หยิบลงตะกร้าเองโดยไม่ได้เลือกรายการ
 * รูป: อัปโหลด → ไฟล์ไอคอนแอป (lib/app-icons.ts) → โลโก้ในกรอบสีแบรนด์บนพื้นพาสเทล
 */
function PurchaseCard({ product, priority, soldOut, hot, discount, showStock, agentPrice, dealEndsAt, sizes }: {
    product: ProductListItem; priority: boolean; soldOut: boolean; hot: boolean; discount: number | null;
    showStock: boolean; agentPrice: number | null; dealEndsAt?: string | null; sizes: string;
}) {
    const { from_price_satang: low, to_price_satang: high, stock_total: stock } = product;
    const tint = TINTS[product.name.length % TINTS.length];
    const brand = brandOf(product);
    const src = product.image ? imageUrl(product.image.storage_path) : appIconUrl(product);
    const preorder = product.sale_badge === "preorder" || product.sale_badge === "made_to_order";
    const agent = agentPrice != null && low != null && agentPrice < low ? agentPrice : null;
    const price = agent ?? low;
    // มีหลายราคา (แพ็กเกจต่างราคา) → แสดง "เริ่ม" หน้าราคาต่ำสุด
    const top = price !== null && agent == null && high != null && high > price ? high : null;
    const struck = agent != null ? low : product.original_price_satang != null && low != null && product.original_price_satang > low ? product.original_price_satang : null;
    const count = (n: number) => n.toLocaleString("th-TH");

    // บรรทัดล่าง: หมด → เหลือ 0 · พร้อมส่ง+เปิดแสดงสต๊อก → เหลือ N · ขายแล้ว → ขายไปแล้ว N · ไม่งั้นป้ายค้างสต๊อก/ชื่อหมวด
    const foot = soldOut
        ? { icon: Package, text: "เหลือทั้งหมด 0 ชิ้น" }
        : !preorder && showStock && stock != null
          ? { icon: Package, text: `เหลือทั้งหมด ${count(stock)} ชิ้น` }
          : product.sold_count > 0
            ? { icon: CalendarDays, text: `ขายไปแล้ว ${count(product.sold_count)} ชิ้น` }
            : { icon: null, text: product.clearance_badge || product.category?.name || "" };

    return (
        <Link
            href={`/products/${product.slug}`}
            prefetch={false}
            className="@container group flex h-full flex-col gap-2 rounded-3xl border border-primary/15 bg-card p-2 shadow-[0_8px_24px_color-mix(in_srgb,var(--primary)_12%,transparent)] transition-[border-color,transform] duration-300 hover:-translate-y-0.5 hover:border-primary/40 focus-visible:ring-[3px] focus-visible:ring-ring/50 sm:p-2.5"
        >
            <div className={cn("relative aspect-square overflow-hidden rounded-2xl", !src && tint, soldOut && "[&>:not(.sold-tag)]:opacity-50 [&_img]:grayscale")}>
                {src ? (
                    <Image src={src} alt={product.image?.alt ?? product.name} fill sizes={sizes} priority={priority}
                        className="object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
                ) : (
                    // ไม่มีรูป: โลโก้ในกรอบมนสีแบรนด์ กลางพื้นพาสเทล
                    <span className="absolute inset-0 grid place-items-center">
                        <span
                            className={cn("relative grid size-[56%] place-items-center rounded-[24%] shadow-[0_10px_24px_color-mix(in_srgb,var(--primary)_22%,transparent)] transition-transform duration-500 group-hover:scale-105",
                                !brandTile(brand) && "bg-card/80")}
                            style={brandTile(brand) ? { background: brandTile(brand) } : undefined}
                        >
                            <ProductLogo icon={product.icon || (brand ? `brand:${brand}` : null)} categoryIcon={product.category?.icon} className="size-[64%]" />
                            {/* ป้าย HOT ลูกไฟ แปะมุมขวาบนของไอคอนแอป เอียงขึ้น */}
                            {hot && !soldOut && <HotBadge className="absolute right-[-34%] top-[-24%] w-[66%] rotate-[-16deg]" />}
                        </span>
                    </span>
                )}
                {/* มีรูปเต็มกรอบ: ป้าย HOT มุมขวาบนของรูป เอียงขึ้น · ป้าย -% มุมซ้ายบน */}
                {src && hot && !soldOut && <HotBadge className="absolute -right-0.5 top-1 w-[38%] max-w-24 rotate-[-16deg]" />}
                {discount != null && !soldOut && (
                    <span className="absolute left-1.5 top-1.5 rounded-full bg-linear-to-r from-primary/75 to-primary px-2 py-0.5 text-xs font-extrabold text-primary-foreground shadow-md sm:text-sm">
                        -{discount}%
                    </span>
                )}
                {soldOut && (
                    <span className="sold-tag absolute inset-0 grid place-items-center">
                        <span className="flex items-center gap-1.5 rounded-xl bg-foreground/75 px-3 py-1.5 text-sm font-semibold text-background shadow-lg">
                            <Package className="size-4" aria-hidden="true" />สินค้าหมด
                        </span>
                    </span>
                )}
            </div>
            <div className="flex flex-1 flex-col gap-1 px-1 pb-0.5">
                {/* ขนาดตัวอักษรชื่อ/ราคาอิงความกว้างการ์ด (cqw) ไม่ใช่ขนาดจอ → สมดุลทุกอุปกรณ์และทุกจำนวนคอลัมน์ */}
                <h3 className="truncate text-[clamp(0.85rem,7cqw,1.05rem)] font-bold">{product.name}</h3>
                <div className="mb-auto min-w-0">
                    {agent != null && <span className="block text-[11px] font-medium text-primary">ราคาตัวแทน</span>}
                    {/* ราคาแถวเดียว: (เริ่ม) ราคาใหญ่ + ราคาเดิมขีดฆ่าเล็ก · มีหลายราคา = ขึ้นคำว่า "เริ่ม" แทนการโชว์ช่วงราคา (ไม่ล้นบนการ์ดแคบ) */}
                    <p className="flex min-w-0 items-baseline gap-x-[3cqw] whitespace-nowrap leading-tight">
                        <span className={cn("shrink-0 text-[clamp(1.1rem,10.5cqw,1.6rem)] font-extrabold tracking-tight", soldOut ? "text-muted-foreground" : "text-primary")}>
                            {top != null && <span className="mr-[0.25em] text-[0.55em] font-semibold">เริ่ม</span>}
                            {price === null ? "ดูราคา" : formatTHB(price)}
                        </span>
                        {struck != null && <del className="min-w-0 truncate text-[clamp(0.7rem,5.5cqw,0.9rem)] text-muted-foreground">{formatTHB(struck)}</del>}
                    </p>
                    {dealEndsAt !== undefined && !soldOut && <DealTimer endsAt={dealEndsAt} />}
                </div>
                {/* ปุ่มแคปซูลกว้าง: หมด = เทา · พรีออเดอร์/สั่งทำ/ไม่มีราคา = ดูสินค้า · พร้อมส่ง = ซื้อสินค้า */}
                {/* การ์ดแคบ (แถวดีลมือถือ ~140px): ข้อความไม่ตัดบรรทัด ตัวเล็กลง */}
                <span className={cn("mt-1.5 flex min-h-11 items-center justify-center gap-1 whitespace-nowrap rounded-full px-2 text-sm font-semibold transition-[filter,transform] sm:gap-1.5 sm:text-[15px]",
                    soldOut ? "bg-muted text-muted-foreground"
                        : "bg-linear-to-r from-primary/75 to-primary text-primary-foreground shadow-[0_6px_16px_color-mix(in_srgb,var(--primary)_30%,transparent)] group-hover:brightness-110")}>
                    {soldOut ? <Package className="size-4 shrink-0 sm:size-5" aria-hidden="true" /> : <ShoppingCart className="size-4 shrink-0 sm:size-5" aria-hidden="true" />}
                    {soldOut ? "สินค้าหมด" : preorder || price === null ? "ดูสินค้า" : "ซื้อสินค้า"}
                </span>
                {foot.text && (
                    <span className="mt-1 flex items-center gap-2 text-xs text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
                        <span className="flex min-w-0 items-center gap-1">
                            {foot.icon && <foot.icon className="size-3.5 shrink-0" aria-hidden="true" />}
                            <span className="truncate">{foot.text}</span>
                        </span>
                    </span>
                )}
            </div>
        </Link>
    );
}

/**
 * ตารางการ์ดขายมาตรฐาน ใช้ทุกหน้าที่แสดงรายการสินค้า (สินค้าทั้งหมด โปรโมชั่น ช่องทาง สินค้าแนะนำ หน้าแรกแบบ sections)
 * เป็น server component: ดึงราคาตัวแทนเฉพาะคนที่เป็นตัวแทน ← lib/agent-prices.ts
 */
export async function ProductGrid({ products, priorityCount = 0, showCategory = false }: { products: ProductListItem[]; priorityCount?: number; showCategory?: boolean }) {
    const [agent, settings] = await Promise.all([getAgentPrices(products.map((p) => p.id)), getSettings()]);
    const showStock = settings.product_display?.show_stock ?? false;
    return (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {soldOutLast(products).map((p, i) => (
                <li key={p.id}>
                    {showCategory && p.category?.name && <p className="mb-1 truncate px-1 text-xs font-medium text-muted-foreground">{p.category.name}</p>}
                    <ProductCard product={p} priority={i < priorityCount} presentation="purchase" agentPrice={agent[p.id] ?? null} showStock={showStock} />
                </li>
            ))}
        </ul>
    );
}

/** สินค้าหมดไปไว้ท้ายรายการ (ลำดับอื่นคงเดิม) · ใช้ที่ ProductGrid และหน้าแรก store-showcase.tsx */
export function soldOutLast<T extends Pick<ProductListItem, "status" | "stock_total">>(items: T[]): T[] {
    const out = (p: T) => p.status === "out_of_stock" || p.stock_total === 0;
    return [...items.filter((p) => !out(p)), ...items.filter(out)];
}
