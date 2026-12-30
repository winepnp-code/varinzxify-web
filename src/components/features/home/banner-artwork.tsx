import Image from "next/image";

import { bannerImageUrl } from "@/lib/storage-url";
import { cn } from "@/lib/utils";

/* รูปแบนเนอร์ (Hero/Promo) (รูปที่อัปโหลด หรือรูปที่มากับเว็บ) → ใช้ใน home/sections.tsx และพรีวิวที่ admin/storefront-hub.tsx
 * ไม่มีรูป = ไม่แสดงอะไร */
export default function BannerArtwork({
    path,
    className,
    sizes,
}: {
    path?: string | null;
    className?: string;
    sizes: string;
}) {
    const src = bannerImageUrl(path);
    if (!src) return null;
    return (
        <Image
            src={src}
            alt=""
            width={1600}
            height={600}
            sizes={sizes}
            className={cn("h-auto w-full rounded-xl", className)}
        />
    );
}
