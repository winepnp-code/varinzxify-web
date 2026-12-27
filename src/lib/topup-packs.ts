/**
 * แปลงชื่อแพ็กเกจเติมเกมจาก wePAY เป็นข้อมูลสำหรับการ์ด แล้วจัดกลุ่ม + เรียงราคาน้อยไปมาก ← game-topup-form.tsx, robux-form.tsx
 *   "35 บาท ได้รับ 60 Genesis Crystals"      → จำนวน 60 · หน่วย Genesis Crystals (แต่ละหน่วยแยกกลุ่มกัน)
 *   "... Diamondsสำหรับการซื้อครั้งแรก"          → กลุ่มซื้อครั้งแรก
 *   "... Pointsสินค้าราคาพิเศษ มีจำนวนจำกัด"     → กลุ่มราคาพิเศษ
 *   "Weekly Pass 65 บาท" (ไม่ใช่เหรียญ/เพชร)   → กลุ่มบัตรสมาชิกและแพ็กพิเศษ
 * ใช้แสดงผลเท่านั้น: ตอนยืนยันและในคำสั่งซื้อยังใช้ชื่อเต็มจาก API
 */
export type Token = "coin" | "diamond" | "coupon" | "gift";
export type PackKind = "unit" | "sale" | "first" | "pass";
export type PackView = { kind: PackKind; title: string; unit: string; note: string; token: Token };

/** รูปของแพ็กเกจจากหน่วยหรือชื่อ (public/topup/<token>.webp) */
export function tokenOf(text: string): Token {
    if (/pass|card|member|subscription|บัตร|สมาชิก|สัญญา|คูปอง|coupon|voucher|ticket/i.test(text)) return "coupon";
    if (/diamond|gem|crystal|orb|shard|lunite|jade|ruby|bead|lattice|echo|monochrome|platinum|nexus|zem|เพชร|อัญมณี/i.test(text)) return "diamond";
    if (/pack|bundle|fund|case|supplies|treasure|bounty|discount|select|book|gazette|log|กองทุน|แพ็ก|หีบ|พร|bp/i.test(text)) return "gift";
    return "coin";
}

const PRICE = /[\d,.]+\s*บาท/g;
const FIRST = /\s*สำหรับการซื้อครั้งแรก/;
const SALE = /\s*สินค้าราคาพิเศษ\s*มีจำนวนจำกัด/;
const clean = (text: string) => text.replace(/\s+/g, " ").replace(/^[\s-]+|[\s-]+$/g, "");

export function parsePack(name: string): PackView {
    // เหรียญ/เพชร: ขึ้นต้นด้วยราคา แล้วตามด้วย "ได้รับ <จำนวน> <หน่วย>"
    const got = /^[\d,.\sบาท]*ได้รับ\s*([\d,]+)((?:\s*\+\s*[\d,]+)?)\s*(.+)$/.exec(name);
    if (got) {
        const kind = FIRST.test(got[3]!) ? "first" : SALE.test(got[3]!) ? "sale" : "unit";
        const rest = clean(got[3]!.replace(FIRST, "").replace(SALE, ""));
        const total = /รวม\s*([\d,]+)/.exec(rest)?.[1]; // X-HERO: "50 Tokens + โบนัส 2 Tokens รวม 52 Tokens"
        const [unit = "", extra = ""] = rest.split("+").map((s) => clean(s.replace(/\p{Extended_Pictographic}|\uFE0F/gu, "").replace(/รวม.*$/, "")));
        const number = (s: string) => Number(s.replace(/\D/g, "")).toLocaleString("en-US");
        const bonus = got[2] ? `+${number(got[2])}` : "";
        return {
            kind,
            title: number(total ?? got[1]!) + bonus,
            unit,
            note: total ? `${number(got[1]!)} + ${extra}` : extra && `+ ${extra}`,
            token: tokenOf(unit),
        };
    }
    // API ตัดชื่อที่ 80 ตัวอักษร → ตัดคำท้ายที่ขาดออก
    const text = name.length >= 80 ? `${name.replace(/\s\S*$/, "")}…` : name;
    const [before = "", ...after] = text.split(PRICE).map((s) => clean(s.replace(/^\s*ได้รับ\s*/, "")));
    const tail = clean(after.join(" "));
    const title = before || tail || name;
    return { kind: "pass", title, unit: "", note: before ? tail.replace(/^(?=\d)/, "ได้รับ ") : "", token: tokenOf(title) };
}

const TEXT: Record<Exclude<PackKind, "unit">, { title: string; hint: string }> = {
    sale: { title: "ราคาพิเศษ", hint: "มีจำนวนจำกัด" },
    first: { title: "ซื้อครั้งแรก", hint: "สำหรับการซื้อครั้งแรกเท่านั้น" },
    pass: { title: "บัตรสมาชิกและแพ็กพิเศษ", hint: "ได้สิทธิ์หรือไอเทมตามชื่อแพ็ก ไม่ใช่การเติมเหรียญปกติ" },
};

export type PackGroup<T> = { key: string; kind: PackKind; title: string; hint: string; token: Token; packs: (T & { view: PackView })[] };

/** กลุ่มที่เติมต่างกันแยกหัวข้อ: เหรียญ/เพชรแต่ละหน่วย → ราคาพิเศษ → ซื้อครั้งแรก → บัตรสมาชิก/แพ็ก · ในกลุ่มเรียงราคาน้อยไปมาก */
export function groupPacks<T extends { name: string; price_satang: number }>(packages: T[]): PackGroup<T>[] {
    const groups = new Map<string, PackGroup<T>>();
    for (const p of [...packages].sort((a, b) => a.price_satang - b.price_satang)) {
        const view = parsePack(p.name);
        const key = view.kind === "unit" ? `unit:${view.unit.toLowerCase()}` : view.kind;
        const text = view.kind === "unit" ? { title: view.unit, hint: "เติมเข้าบัญชีเกม" } : TEXT[view.kind];
        const group = groups.get(key) ?? { key, kind: view.kind, ...text, token: view.token, packs: [] };
        group.packs.push({ ...p, view });
        groups.set(key, group);
    }
    const order: PackKind[] = ["unit", "sale", "first", "pass"];
    return [...groups.values()].sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
}
