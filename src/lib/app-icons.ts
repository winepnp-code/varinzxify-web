import { APP_LOGOS } from "@/components/ui/app-logos";

/**
 * ไอคอนแอปของการ์ดสินค้า (รูป 1:1 เต็มกรอบ) ← components/features/products/product-card.tsx
 *   ลำดับรูปบนการ์ด: รูปที่แอดมินอัปโหลด → ไฟล์ใน APP_ICON_FILES → โลโก้แบรนด์ใหญ่บนพื้นสีแบรนด์ (brandTile)
 * เพิ่มไอคอนใหม่: วางไฟล์ public/app-icons/<ชื่อ>.webp แล้วเพิ่ม 1 บรรทัดด้านล่าง (key = slug สินค้า หรือชื่อหลัง brand:)
 */
export const APP_ICON_FILES: Record<string, string> = {};

/** ชื่อแบรนด์ของสินค้า: products.icon "brand:<ชื่อ>" ก่อน ไม่งั้นใช้ slug ถ้าตรงกับโลโก้ที่มี (canva-pro → canva) */
export function brandOf(product: { slug: string; icon: string | null }) {
    if (product.icon?.startsWith("brand:")) return product.icon.slice(6);
    const slug = product.slug === "canva-pro" ? "canva" : product.slug;
    return Object.hasOwn(APP_LOGOS, slug) ? slug : null;
}

/** ไฟล์ไอคอนแอปของสินค้า / null = ไม่มีไฟล์ */
export function appIconUrl(product: { slug: string; icon: string | null }) {
    const brand = brandOf(product);
    return APP_ICON_FILES[product.slug] ?? (brand ? APP_ICON_FILES[brand] : undefined) ?? null;
}

// พื้นหลังเต็มกรอบของโลโก้แบรนด์ (ไม่มีรูป/ไฟล์ไอคอน) · ไม่อยู่ในรายการ = พาสเทลตามธีม
const TILE_BG: Record<string, string> = {
    netflix: "linear-gradient(135deg, #353333, #070608)",
    spotify: "linear-gradient(135deg, #d0ffe1, #a1f3c0)",
    "apple-tv": "var(--pastel-sky)",
    "youtube-music": "var(--card)",
    "google-play": "var(--pastel-peach)",
    canva: "var(--pastel-sky)",
    iqiyi: "var(--pastel-mint)",
};

export function brandTile(brand: string | null) {
    return brand ? TILE_BG[brand] : undefined;
}
