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
/** 1 คำสั่งซื้อในข้อความ (เลขที่/เวลาซื้อ ใช้เฉพาะตอนคัดลอกหลายคำสั่งซื้อ) */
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

/** วันที่แบบสั้น ค.ศ. เวลาไทย เช่น 25/1/2027 · หมดระหว่างวันจะต่อท้ายด้วยเวลา (23:59 = สิ้นวัน ไม่ต้องบอก) */
export function shortDate(iso: string) {
    // เวลาไทย = UTC+7 ตลอดปี · อ่านทีละส่วนให้ได้ 25/1/2027 เหมือนกันทุกเบราว์เซอร์
    const d = new Date(new Date(iso).getTime() + 7 * 3_600_000);
    const day = `${d.getUTCDate()}/${d.getUTCMonth() + 1}/${d.getUTCFullYear()}`;
    const time = d.toISOString().slice(11, 16);
    return time === "23:59" ? day : `${day} ${time}`;
}

/** หัวข้อช่องหลักในข้อความที่ส่งลูกค้า (แบบที่ร้านใช้) · ช่องอื่นใช้ชื่อจากแม่แบบฟอร์ม */
const COPY_LABELS: Record<string, string> = { email: "Email", password: "Password", slot: "screen / at", pin: "PIN" };
const APP_HEAD = "⌇🍒 App : ";
const RULE_HEAD = "🍉 𓈒 กฎการใช้งาน 𓈒֯ ♡";

/** 1 ชิ้นของแอปพรีเมียม → บล็อกข้อความ · กฎของชิ้นนั้นเองมาก่อนกฎของแพ็กเกจ */
export function unitBlock(item: TextItem, u: TextUnit): CopyBlock {
    const shown = u.fields.filter((f) => f.value && !isDateKind(f.kind) && f.key !== USAGE_RULE_KEY);
    // ช่องหลักเรียงตามแบบของร้านเสมอ (ชนิดซ้ำ เช่น อีเมลสำรอง → ช่องที่ 2 ใช้ชื่อจากแม่แบบ)
    const main = Object.keys(COPY_LABELS).map((kind) => shown.find((f) => f.kind === kind));
    const [email, password, slot, pin] = main;
    const line = (f: DeliveryField) => `${COPY_LABELS[f.kind]} : ${shownValue(f)}`;
    const lines: string[] = [];
    if (email) lines.push(line(email));
    if (password) lines.push(line(password));
    // ไม่มีช่องจอในแม่แบบที่ส่งให้ลูกค้า → ใส่หมายเลขจอให้เอง
    if (slot || u.slot) lines.push(slot ? line(slot) : `${COPY_LABELS.slot} : ${u.slot}`);
    // ของรายจอที่ไม่ได้ตั้ง PIN → "-" ลูกค้าจะได้รู้ว่าไม่มี ไม่ใช่ข้อมูลหาย
    if (pin) lines.push(line(pin));
    else if (slot || u.slot) lines.push(`${COPY_LABELS.pin} : -`);
    for (const f of shown) if (!main.includes(f)) lines.push(`${f.label} : ${shownValue(f)}`);
    const d = datesOf(u);
    if (d.access) lines.push(`Exp : ${shortDate(d.access)}`);
    if (d.link) lines.push(`${u.invite_accept_by ? "รับคำเชิญภายใน" : "ลิงก์หมดอายุ"} : ${thaiTime(d.link)}`);
    if (item.claim_until) lines.push(`แจ้งเคลมได้ถึง : ${thaiTime(item.claim_until)}`);

    const own = u.fields.find((f) => f.key === USAGE_RULE_KEY && f.value)?.value.trim();
    const rules = own ?? item.rules.map((r) => `【${r.title}】\n${r.body}`).join("\n\n");
    // ร้านวางข้อความที่มีหัวข้อ "กฎการใช้งาน" มาแล้ว → ไม่ใส่หัวซ้ำ
    const titled = rules.split("\n", 1)[0]!.includes("กฎการใช้งาน");
    return {
        title: `${APP_HEAD}${item.product_name} • ${item.variant_name}${item.units.length > 1 ? ` (ชิ้นที่ ${u.no})` : ""}`,
        body: lines.join("\n"),
        rules: rules && !titled ? `${RULE_HEAD}\n${rules}` : rules,
    };
}

/** ทุกชิ้นที่ใช้งานได้ของรายการ (ชิ้นที่แจ้งเคลมแล้วไม่รวม) */
export const itemBlocks = (item: TextItem) => item.units.filter((u) => !u.under_review).map((u) => unitBlock(item, u));

const DIVIDER = "\n\n────────────\n\n";
const blockText = (b: CopyBlock) => [b.title, b.body].filter(Boolean).join("\n");

/**
 * รวมเป็นข้อความเดียว
 *   คำสั่งซื้อเดียว: แต่ละชิ้น → กฎ · ชิ้นที่ติดกันและใช้กฎเดียวกันพิมพ์กฎครั้งเดียว
 *   หลายคำสั่งซื้อ: ขึ้นต้นด้วยเลขที่ คั่นด้วยเส้น → กฎอยู่ท้ายข้อความ (sharedRules)
 */
export function copyText(orders: CopyOrder[], withRules: boolean) {
    const list = orders.filter((o) => o.blocks.length);
    // นับจากที่เลือกมาทั้งหมด: บางคำสั่งซื้อไม่มีอะไรให้คัดลอก ก็ยังบอกเลขที่ของอันที่เหลือ
    if (orders.length > 1) {
        const parts = list.map((o) => {
            const head = [`คำสั่งซื้อ ${o.order_no}`, o.paid_at && `ซื้อเมื่อ ${thaiTime(o.paid_at)}`].filter(Boolean);
            return [head.join("\n"), ...o.blocks.map(blockText)].join("\n\n");
        });
        return [...parts, ...(withRules ? sharedRules(list) : [])].join(DIVIDER);
    }
    return list
        .flatMap((o) =>
            o.blocks.flatMap((b, n) => {
                const last = o.blocks[n + 1]?.rules !== b.rules;
                return withRules && b.rules && last ? [blockText(b), b.rules] : [blockText(b)];
            }),
        )
        .join("\n\n");
}

/**
 * กฎของหลายคำสั่งซื้อ: กฎที่เหมือนกันพิมพ์ครั้งเดียว
 * ใช้กฎเดียวกันทุกชิ้น = ไม่ต้องบอกอะไรเพิ่ม · ไม่ใช่ทุกชิ้น = ขึ้นบรรทัด "กฎนี้ใช้กับ" เลขคำสั่งซื้อ
 * (ในคำสั่งซื้อเดียวกันใช้กฎไม่เหมือนกัน → บอกชื่อชิ้นด้วย)
 */
function sharedRules(orders: CopyOrder[]) {
    const rules = [...new Set(orders.flatMap((o) => o.blocks.map((b) => b.rules)))];
    return rules.filter(Boolean).map((rule) => {
        if (rules.length === 1) return rule;
        const used = orders.flatMap((o) => {
            const own = o.blocks.filter((b) => b.rules === rule);
            if (!own.length) return [];
            const names = own.map((b) => b.title.replace(APP_HEAD, "")).join(", ");
            return [`• ${o.order_no}${own.length < o.blocks.length ? ` (${names})` : ""}`];
        });
        return `กฎนี้ใช้กับคำสั่งซื้อ\n${used.join("\n")}\n\n${rule}`;
    });
}
