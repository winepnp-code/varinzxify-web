import type { MetadataRoute } from "next";

import { getCategories, getProducts, getSettings } from "@/lib/data";
import { helpLink } from "@/lib/features";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
    const help = helpLink((await getSettings()).features); // /support หรือ /faq ตามระบบที่เปิด
    const statics = [
        "",
        "/products",
        "/categories",
        "/promotions",
        "/reviews",
        "/membership",
        "/rewards",
        ...(help ? [help.href] : []),
        "/contact",
        "/terms",
        "/privacy",
    ];
    const [{ items }, categories] = await Promise.all([getProducts({ pageSize: 60 }), getCategories()]);
    const now = new Date();
    return [
        ...statics.map((p) => ({
            url: `${base}${p}`,
            lastModified: now,
            changeFrequency: "daily" as const,
            priority: p === "" ? 1 : 0.6,
        })),
        ...categories.map((c) => ({ url: `${base}/products?category=${c.slug}`, lastModified: now, priority: 0.5 })),
        ...items.map((p) => ({
            url: `${base}/products/${p.slug}`,
            lastModified: new Date(p.created_at),
            priority: 0.8,
        })),
    ];
}
