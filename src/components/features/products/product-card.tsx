import { Flame, Sparkles, Star, Zap } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Price } from "@/components/ui/price";
import { ProductLogo } from "@/components/ui/product-logo";
import { publicEnv } from "@/lib/env";
import { cn } from "@/lib/utils";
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
}: {
    product: ProductListItem;
    priority?: boolean;
    presentation?: "standard" | "compact" | "cover";
    actionLabel?: string;
}) {
    const tint = TINTS[product.name.length % TINTS.length];
    const discount =
        product.original_price_satang &&
        product.from_price_satang &&
        product.original_price_satang > product.from_price_satang
            ? Math.round((1 - product.from_price_satang / product.original_price_satang) * 100)
            : null;
    const hot = product.sold_count >= 50;
    const isNew = Date.now() - new Date(product.created_at).getTime() < 14 * 86_400_000;
    const soldOut = product.status === "out_of_stock";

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
                        sizes={presentation === "compact" ? "96px" : `(min-width: 1024px) ${actionLabel ? 370 : 270}px, (min-width: 640px) 33vw, 50vw`}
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
                    {hot && <Badge tone="pink">
                            <Flame className="size-3" aria-hidden="true" /> ขายดี
                        </Badge>}
                    {isNew && !hot && <Badge tone="mint">
                            <Sparkles className="size-3" aria-hidden="true" /> ใหม่
                        </Badge>}
                    {product.sale_badge === "preorder" && <Badge tone="lavender">พรีออเดอร์</Badge>}
                    {product.sale_badge === "made_to_order" && <Badge tone="lavender">สั่งทำ</Badge>}
                    {/* ของค้างสต๊อกที่ระบบดันขาย: ข้อความแอดมินตั้ง (api products/clearance.ts) */}
                    {product.clearance_badge && (
                        <Badge className="bg-primary text-primary-foreground shadow-sm">
                            <Zap className="size-3" aria-hidden="true" /> {product.clearance_badge}
                        </Badge>
                    )}
                </span>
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

export function ProductGrid({ products, priorityCount = 0, showCategory = false }: { products: ProductListItem[]; priorityCount?: number; showCategory?: boolean }) {
    return (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {products.map((p, i) => (
                <li key={p.id}>
                    {showCategory && p.category?.name && <p className="mb-1 truncate px-1 text-xs font-medium text-muted-foreground">{p.category.name}</p>}
                    <ProductCard product={p} priority={i < priorityCount} />
                </li>
            ))}
        </ul>
    );
}
