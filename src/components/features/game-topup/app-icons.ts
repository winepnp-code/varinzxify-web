/**
 * ไอคอนแอปของเกม/บัตร (ไฟล์ public/topup/apps/<รหัสค่าย ตัวเล็ก>.webp ขนาด 256px)
 * ที่มา: ไอคอนแอปปัจจุบันจาก App Store (iTunes Search API) ดึงเมื่อ 2026-12-20
 * ใช้ที่ provider-art.tsx → การ์ดใน /games, /cards และหัวหน้าเกม (รูปที่แอดมินอัปโหลดให้สินค้าชนะเสมอ)
 * เพิ่มไอคอน: วางไฟล์ในโฟลเดอร์ แล้วเพิ่มรหัสค่าย wePAY (company_id) ในรายการนี้
 */
export const APP_ICONS: ReadonlySet<string> = new Set([
    "AFKJOURNEY",
    "ANIIMO",
    "ARENABO",
    "BIGOLIVE",
    "BLOODSTRK",
    "COD-M",
    "DIABLO-IMM",
    "DRAGONN-MC",
    "DRAGONRAJA",
    "FIFA-M",
    "FREEFIRE",
    "GANGSTARMC",
    "GENSHIN",
    "GRN-DTF",
    "HAIKYUFH",
    "HEARTOPIA",
    "HONKAISR",
    "IDENTITYV",
    "KUROKOBSR",
    "LDSPACE",
    "LOR",
    "MAGICCHESS",
    "METALSLUG",
    "MLBB",
    "MONGIL-SD",
    "MONSTERHO",
    "MPS-RE",
    "MU3-M",
    "NIKKE",
    "PTPLANET",
    "PUBGM",
    "RCMASTER",
    "RO-M",
    "RO-M-CSC",
    "ROBLOX",
    "ROGO",
    "RONEWWORLD",
    "ROO",
    "ROV-M",
    "SAUSAGE",
    "SEAL-M",
    "SKRE",
    "STEAM",
    "SUPERSUS",
    "SWOJTC",
    "TFTACTICS",
    "TMN",
    "UNDAWN",
    "WHITEOUTSV",
    "WILDRIFT",
    "WUWAVEST",
    "WWM",
    "XHERO",
    "ZEPETO",
    "ZZZERO",
]);

/** รหัสค่าย → path รูป (ไม่มีไอคอน = null) */
export function appIconOf(company: string | undefined): string | null {
    return company && APP_ICONS.has(company) ? `/topup/apps/${company.toLowerCase()}.webp` : null;
}
