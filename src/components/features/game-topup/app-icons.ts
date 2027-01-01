/**
 * ไอคอนแอปของเกม/บัตร (ไฟล์ public/topup/apps/<รหัสค่าย ตัวเล็ก>.webp ขนาด 256px)
 * ที่มา: ไอคอนแอปปัจจุบันจาก App Store (iTunes Search API) ดึงเมื่อ 2026-12-20
 * ใช้ที่ provider-art.tsx → การ์ดใน /games, /cards, หัวหน้าเกม และการ์ดสินค้าทั่วไป (รูปที่แอดมินอัปโหลดให้สินค้าชนะเสมอ)
 * เพิ่มไอคอน: วางไฟล์ในโฟลเดอร์ แล้วเพิ่มรหัสค่าย wePAY (company_id) ในรายการนี้
 */
export const APP_ICONS: ReadonlySet<string> = new Set([
    "AFKJOURNEY",
    "ANIIMO",
    "ARENABO",
    "BIGOLIVE",
    "BLOODSTRK",
    "BNET",
    "COD-M",
    "DIABLO-IMM",
    "DRAGONN-MC",
    "DRAGONRAJA",
    "EOSRED",
    "FIFA-M",
    "FREEFIRE",
    "GANGSTARMC",
    "GENSHIN",
    "GRN-DTF",
    "HAIKYUFH",
    "HEARTOPIA",
    "HOKINGS",
    "HONKAISR",
    "IDENTITYV",
    "KUROKOBSR",
    "LDSPACE",
    "LINE",
    "LOR",
    "MAGICCHESS",
    "METALSLUG",
    "MLBB",
    "MONGIL-SD",
    "MONSTERHO",
    "MPS-RE",
    "MU3-M",
    "NIKKE",
    "PSN",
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
    "STARBUCKS",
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

// คำนำหน้า slug ตอนนำเข้าสินค้าจาก wePAY (ตรงกับ TYPE_META ฝั่ง API game-topup/game-topup.rules.ts)
const SLUG_PREFIX: Record<string, string> = { game: "topup-", mobile: "topup-mobile-", card: "card-" };

/**
 * สินค้าเติมเกม/เติมมือถือ/บัตร → รหัสค่าย เช่น topup-freefire → FREEFIRE · สินค้าอื่น = null
 * ใช้กับรายการสินค้าทั่วไป (/products, หน้าแรก, โปรโมชั่น) ที่ API ไม่ได้ส่ง company_id มา
 */
export function topupCompany(product: { slug: string; kind: string }): string | null {
    const prefix = SLUG_PREFIX[product.kind];
    return prefix && product.slug.startsWith(prefix) ? product.slug.slice(prefix.length).toUpperCase() : null;
}

/** รหัสค่าย → path รูป (ไม่มีไอคอน = null) */
export function appIconOf(company: string | undefined): string | null {
    if (company === "DELTAFORCE") return "/topup/apps/grn-dtf.webp"; // Delta Force (Steam) เกมเดียวกับรุ่น Garena
    if (company === "ROBUX") return "/topup/apps/roblox.webp"; // สินค้า topup-robux (เติม Robux)
    return company && APP_ICONS.has(company) ? `/topup/apps/${company.toLowerCase()}.webp` : null;
}
