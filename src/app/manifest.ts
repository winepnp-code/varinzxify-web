import type { MetadataRoute } from "next";

import { getSettings } from "@/lib/data";
import { publicImageUrl } from "@/lib/storage-url";

/** ข้อมูลตอนลูกค้าเพิ่มเว็บลงหน้าจอมือถือ · เว็บเช่าใช้ชื่อ สี และไอคอนของร้านนั้น (ตั้งค่า → ข้อมูลร้าน) */
export default async function manifest(): Promise<MetadataRoute.Manifest> {
    const settings = await getSettings().catch(() => null);
    const base = { start_url: "/", display: "standalone", lang: "th" } as const;
    if (settings?.rental) {
        const icon = publicImageUrl(settings.store.favicon_path ?? settings.store.logo_path);
        return {
            ...base,
            name: settings.store.name,
            short_name: settings.store.name,
            description: settings.store.tagline,
            background_color: settings.theme.background,
            theme_color: settings.theme.background,
            icons: icon ? [{ src: icon, sizes: "any" }] : [],
        };
    }
    return {
        ...base,
        name: "varinzxify — แอปพรีเมียม & เติมเกม",
        short_name: "varinzxify",
        description: "แอปพรีเมียมครบ จบในร้านเดียว",
        background_color: "#fffbfc",
        theme_color: "#fffbfc",
        icons: [
            { src: "/icon-fox-192.png", sizes: "192x192", type: "image/png" },
            { src: "/icon-fox-512.png", sizes: "512x512", type: "image/png" },
            { src: "/icon-fox-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
    };
}
