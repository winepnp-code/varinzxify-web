import { AppIcon, brandColor } from "./app-icon";
import { cn } from "@/lib/utils";

/**
 * ไอคอนสินค้าเมื่อยังไม่มีรูป: โลโก้ที่เลือก (products.icon) → ไอคอนหมวด (categories.icon) → ไอคอนทั่วไป
 * (รูปที่อัปโหลดมาก่อนเสมอ — ผู้เรียกเช็กรูปเอง) · ใช้ที่ product-card.tsx, หน้า products/[slug]
 * โลโก้แบรนด์ใช้สีแบรนด์ (brandColor) · ไอคอนเส้นใช้สีธีม
 */
export function ProductLogo({
    icon,
    categoryIcon,
    className,
}: {
    icon?: string | null;
    categoryIcon?: string | null;
    className?: string;
}) {
    const name = icon || categoryIcon || "package";
    const color = brandColor(name);
    return (
        <span
            aria-hidden="true"
            className={cn("grid place-items-center", !color && "text-foreground/60", className)}
            style={color ? { color } : undefined}
        >
            <AppIcon name={name} fallback="package" className="size-full" />
        </span>
    );
}
