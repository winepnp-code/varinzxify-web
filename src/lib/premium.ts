/**
 * ชนิดช่องของแม่แบบฟอร์มแอปพรีเมียม — ต้องตรงกับ FIELD_KINDS ฝั่ง API
 * (varinzxify-api/src/modules/premium/dtos/premium.dto.ts)
 *   secret = ค่าความลับ (ไม่คัดลอกตอน "คัดลอกรอบรับเข้า") · buyer = ให้ลูกค้ากรอกก่อนซื้อได้
 */
export const FIELD_KINDS = {
    email: { label: "อีเมล", secret: false, buyer: true, sample: "family01@mail.com" },
    password: { label: "รหัสผ่าน", secret: true, buyer: false, sample: "Abc12345" },
    slot: { label: "จอ/ที่", secret: false, buyer: false, sample: "2" },
    pin: { label: "PIN", secret: true, buyer: false, sample: "1234" },
    expires_at: { label: "วันและเวลาหมดอายุ", secret: false, buyer: false, sample: "31/12/2026 23:59" },
    invite_link: { label: "ลิงก์เชิญ", secret: true, buyer: false, sample: "https://example.com/invite/xxxx" },
    link_expires_at: { label: "วันหมดอายุลิงก์", secret: false, buyer: false, sample: "7/1/2027 23:59" },
    code: { label: "โค้ดเปิดใช้งาน", secret: true, buyer: false, sample: "ABCD-EFGH-1234" },
    note: { label: "หมายเหตุสำหรับลูกค้า", secret: false, buyer: true, sample: "ห้ามเปลี่ยนรหัสผ่าน" },
    text: { label: "ข้อความ", secret: false, buyer: true, sample: "ข้อความตัวอย่าง" },
} as const;
export type FieldKind = keyof typeof FIELD_KINDS;

/** 1 ช่องของแม่แบบ (ตรงกับ templateField ฝั่ง API) */
export interface TemplateField {
    key: string;
    kind: FieldKind;
    label: string;
    required: boolean;
    audience: "stock" | "buyer";
    deliver: boolean;
    per_slot: boolean;
}

export const SLOT_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

/** สถานะหน่วยสต๊อก → ชื่อไทย + สีป้าย (Badge tone) */
export const UNIT_STATUS: Record<string, { label: string; tone: "mint" | "peach" | "lavender" | "pink" | "neutral" }> =
    {
        draft: { label: "ข้อมูลไม่ครบ", tone: "neutral" },
        available: { label: "พร้อมขาย", tone: "mint" },
        reserved: { label: "กำลังขาย", tone: "pink" },
        delivered: { label: "ขายแล้ว", tone: "lavender" },
        paused: { label: "ซ่อน (ไม่พร้อมขาย)", tone: "peach" },
        expired: { label: "หมดอายุ", tone: "neutral" },
        review: { label: "รอตรวจสอบ", tone: "peach" },
        void: { label: "ลบ/ดึงออกแล้ว", tone: "neutral" },
    };

/** ช่องวันเวลา (เก็บ ISO แสดงเวลาไทย) — ตรงกับ isDateKind ฝั่ง API (premium.stock.ts) */
export const isDateKind = (k?: string) => k === "expires_at" || k === "link_expires_at";

/** ย้ายรายการในอาร์เรย์ (ใช้กับลากเรียง/ปุ่มขึ้นลง) */
export function move<T>(list: T[], from: number, to: number): T[] {
    if (to < 0 || to >= list.length || from === to) return list;
    const next = [...list];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item!);
    return next;
}
