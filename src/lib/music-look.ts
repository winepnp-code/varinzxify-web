import type { MusicSettings } from "@api/modules/settings/types/settings.type";
import type { CSSProperties } from "react";

import { publicImageUrl } from "@/lib/storage-url";
import { parseImageLink } from "@/lib/validators/music";

/**
 * หน้าตากล่องเพลงจากค่าตั้ง (ใช้ทั้งหน้าร้าน components/music/music-dock.tsx และตัวอย่างในหลังบ้าน music-editor.tsx)
 */

/** รูปปกแผ่นเสียง: รูปที่อัปโหลด → ลิงก์รูป/Google Drive → ภาพปกวิดีโอ YouTube ของเพลงที่เล่นอยู่ */
export function musicCover(
    config: Pick<MusicSettings, "cover_path" | "cover_url">,
    videoId: string | undefined,
): string | null {
    return (
        publicImageUrl(config.cover_path) ??
        (config.cover_url ? parseImageLink(config.cover_url) : null) ??
        (videoId ? `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg` : null)
    );
}

/**
 * กล่องเพลงแสดงในหน้านี้ไหม (setting music.pages) ← components/music/music-dock.tsx
 *   all = ทุกหน้าหน้าร้าน · home = หน้าแรกของร้าน · shop = หน้าสินค้าทั้งหมด/สินค้าแต่ละชิ้น/หมวดหมู่
 */
export function musicOnPage(pages: MusicSettings["pages"] | undefined, pathname: string, homePath = "/"): boolean {
    if (pages === "home") return pathname === "/" || pathname === homePath;
    if (pages === "shop") return /^\/(products|categories)(\/|$)/.test(pathname);
    return true;
}

/** สีตัวโน้ต/แผ่นเสียง → CSS variable บนกล่อง .vz-music (theme = ใช้สีธีมจาก music.css) */
export function musicColors(
    config: Pick<MusicSettings, "note_color" | "disc_color"> & Partial<Pick<MusicSettings, "tint">>,
): CSSProperties {
    const vars: Record<string, string> = {};
    // สีปุ่มเครื่องดนตรี (แหล่ง file) → --vz-tint (theme = สีธีมจาก music.css)
    if (config.tint && config.tint !== "theme") vars["--vz-tint"] = config.tint;
    if (config.note_color && config.note_color !== "theme") vars["--vz-note"] = config.note_color;
    if (config.disc_color === "black") vars["--vz-disc"] = "#17171c";
    else if (config.disc_color && config.disc_color !== "theme") vars["--vz-disc"] = config.disc_color;
    return vars as CSSProperties;
}
