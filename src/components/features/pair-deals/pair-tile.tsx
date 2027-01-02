import Image from "next/image";

import { ProductLogo } from "@/components/ui/product-logo";
import { appIconUrl, brandOf, brandTile } from "@/lib/app-icons";
import { isLocalSupabase, publicEnv } from "@/lib/env";
import { cn } from "@/lib/utils";

/** รูปแอปในการ์ดซื้อคู่และฟอร์มหลังบ้าน: รูปสินค้า → ไอคอนแอป → โลโก้แบรนด์ (ลำดับเดียวกับ home/deal-card.tsx) */
export function PairTile({ app, className }: {
    app: { product_name: string; slug: string; icon: string | null; image_path: string | null };
    className?: string;
}) {
    const src = app.image_path
        ? `${publicEnv.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/product-images/${app.image_path}`
        : appIconUrl(app);
    const brand = brandOf(app);
    return (
        <span
            className={cn("relative grid aspect-square shrink-0 place-items-center overflow-hidden rounded-[22%] bg-card", className)}
            style={!src && brandTile(brand) ? { background: brandTile(brand) } : undefined}
        >
            {src ? (
                <Image src={src} unoptimized={isLocalSupabase} alt="" fill sizes="160px" className="object-cover" />
            ) : (
                <ProductLogo icon={app.icon || (brand ? `brand:${brand}` : null)} className="size-[64%]" />
            )}
        </span>
    );
}
