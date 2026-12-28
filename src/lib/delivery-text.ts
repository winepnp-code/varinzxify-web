import { isDateKind } from "@/lib/premium";

/**
 * สร้าง "ข้อความพร้อมคัดลอก" ของสินค้าที่ลูกค้าซื้อ (ข้อมูลใช้งาน + วันหมดอายุ + กฎการใช้งาน)
 * ใช้ร่วม 2 ที่ให้ข้อความหน้าตาเดียวกัน:
 *   กล่อง «ข้อมูลการสั่งซื้อ» 1 ออเดอร์ (features/account/premium-delivery.tsx)
 *   คัดลอกทั้งคำสั่งซื้อ / หลายคำสั่งซื้อ (features/account/order-copy.tsx ← app/actions/order-copy.ts)
 */

/** ช่องข้อมูล 1 ช่อง ← API GET /premium/orders/:id/delivery */
export interface DeliveryField {
    key: string;
    kind: string;
    label: string;
    value: string;
    secret: boolean;
}
interface TextUnit {
    no: number;
    slot: number | null;
    under_review: boolean;
    account_expires_at: string | null;
    invite_accept_by?: string | null;
    fields: DeliveryField[];
}
interface TextItem {
    product_name: string;
    variant_name: string;
    claim_until: string | null;
    rules: { title: string; body: string }[];
    units: TextUnit[];
}

/** 1 ชิ้นในข้อความ: ชื่อสินค้า · ข้อมูลใช้งาน · กฎ (แยกไว้เพื่อเลือกได้ว่าจะรวมกฎหรือไม่) */
export interface CopyBlock {
    title: string;
    body: string;
    rules: string;
}
/** 1 คำสั่งซื้อในข้อความ */
export interface CopyOrder {
    order_no: string;
    paid_at: string | null;
    blocks: CopyBlock[];
}

/** ช่องกฎที่แอดมินเลือกตอนลงสต๊อก (ตรงกับ USAGE_RULE_KEY ใน premium.dto.ts ฝั่ง API) */
export const USAGE_RULE_KEY = "usage_rule";

/** เวลาไทยเสมอ (ไม่ขึ้นกับเครื่องลูกค้า) */
export const thaiTime = (iso: string) =>
    new Date(iso).toLocaleString("th-TH", {
        timeZone: "Asia/Bangkok",
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    }) + " น.";

/** ค่าที่แสดง: ช่องวันเวลาเก็บเป็น ISO → เวลาไทย · ช่องจอเก็บ "จอ 3" → "3" */
export const shownValue = (f: DeliveryField) =>
    isDateKind(f.kind) && f.value ? thaiTime(f.value) : f.kind === "slot" ? f.value.replace(/^จอ\s*/, "") : f.value;

/** วันสำคัญของ 1 ชิ้น (แยกกัน): สิทธิ์ใช้ได้ถึง · ลิงก์หมดอายุ */
export function datesOf(u: Pick<TextUnit, "fields" | "account_expires_at" | "invite_accept_by">) {
    const account = u.fields.find((f) => f.kind === "expires_at")?.value || null;
    const link = u.fields.find((f) => f.kind === "link_expires_at")?.value || null;
    return { access: u.account_expires_at ?? account, link: u.invite_accept_by ?? link };
}

/** 1 ชิ้นของแอปพรีเมียม → บล็อกข้อความ · กฎของชิ้นนั้นเองมาก่อนกฎของแพ็กเกจ */
export function unitBlock(item: TextItem, u: TextUnit): CopyBlock {
    const lines: string[] = [];
    // ไม่มีช่องจอในแม่แบบที่ส่งให้ลูกค้า → ใส่หมายเลขจอให้เอง
    if (u.slot && !u.fields.some((f) => f.kind === "slot")) lines.push(`จอ: ${u.slot}`);
    for (const f of u.fields)
        if (f.value && !isDateKind(f.kind) && f.key !== USAGE_RULE_KEY) lines.push(`${f.label}: ${shownValue(f)}`);
    const d = datesOf(u);
    if (d.access) lines.push(`ใช้ได้ถึง: ${thaiTime(d.access)}`);
    if (d.link) lines.push(`${u.invite_accept_by ? "รับคำเชิญภายใน" : "ลิงก์หมดอายุ"}: ${thaiTime(d.link)}`);
    if (item.claim_until) lines.push(`แจ้งเคลมได้ถึง: ${thaiTime(item.claim_until)}`);

    const own = u.fields.find((f) => f.key === USAGE_RULE_KEY && f.value);
    return {
        title: `${item.product_name} · ${item.variant_name}${item.units.length > 1 ? ` (ชิ้นที่ ${u.no})` : ""}`,
        body: lines.join("\n"),
        rules: own ? `【${own.label}】\n${own.value}` : item.rules.map((r) => `【${r.title}】\n${r.body}`).join("\n\n"),
    };
}

/** ทุกชิ้นที่ใช้งานได้ของรายการ (ชิ้นที่แจ้งเคลมแล้วไม่รวม) */
export const itemBlocks = (item: TextItem) => item.units.filter((u) => !u.under_review).map((u) => unitBlock(item, u));

/**
 * รวมเป็นข้อความเดียว: เลขคำสั่งซื้อ → แต่ละชิ้น → กฎ · หลายคำสั่งซื้อคั่นด้วยเส้น
 * ชิ้นที่ติดกันและใช้กฎเดียวกัน → พิมพ์กฎครั้งเดียวหลังชิ้นสุดท้าย (ข้อความไม่ยาวซ้ำ)
 */
export function copyText(orders: CopyOrder[], withRules: boolean) {
    return orders
        .filter((o) => o.blocks.length)
        .map((o) => {
            const head = [`คำสั่งซื้อ ${o.order_no}`, o.paid_at && `ซื้อเมื่อ ${thaiTime(o.paid_at)}`]
                .filter(Boolean)
                .join("\n");
            const parts = o.blocks.flatMap((b, n) => {
                const text = [`▸ ${b.title}`, b.body].filter(Boolean).join("\n");
                const last = o.blocks[n + 1]?.rules !== b.rules;
                return withRules && b.rules && last ? [text, b.rules] : [text];
            });
            return [head, ...parts].join("\n\n");
        })
        .join("\n\n────────────\n\n");
}
