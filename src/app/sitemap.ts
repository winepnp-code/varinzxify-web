import type { MetadataRoute } from "next";

/** หน้าที่ Google เปิดได้ = หน้าที่ไม่ต้องล็อกอินเท่านั้น (หน้าสินค้าต้องล็อกอินก่อน ← lib/guest-page.ts) */
export default function sitemap(): MetadataRoute.Sitemap {
    const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
    return ["", "/contact", "/terms", "/privacy"].map((path) => ({
        url: base + path,
        changeFrequency: "daily" as const,
        priority: path ? 0.5 : 1,
    }));
}
