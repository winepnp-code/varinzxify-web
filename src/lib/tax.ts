/**
 * ตัวช่วยหน้าเว็บของระบบใบกำกับภาษี (ใช้ทั้งหน้าลูกค้า /account/tax-invoices และหลังบ้าน /admin/tax-requests)
 * ข้อมูลจริงและกติกาทั้งหมดอยู่ที่ API: varinzxify-api/src/modules/invoices/ (README.md)
 */

/** สถานะคำขอ → ป้ายภาษาไทย + โทนสีของ Badge (ตรงกับ tax_requests.status ในฐานข้อมูล) */
export const TAX_STATUS: Record<
    string,
    { label: string; tone: "pink" | "lavender" | "mint" | "peach" | "neutral"; hint: string }
> = {
    pending: { label: "รอตรวจสอบ", tone: "lavender", hint: "ทีมงานกำลังตรวจข้อมูลก่อนออกใบกำกับภาษี" },
    needs_changes: { label: "ขอแก้ไขข้อมูล", tone: "peach", hint: "กรุณาแก้ไขตามหมายเหตุแล้วส่งใหม่" },
    approved: { label: "ออกเอกสารแล้ว", tone: "mint", hint: "กรุณาดาวน์โหลดเก็บไว้เอง · ข้อมูลในใบผิด กรุณาติดต่อร้าน" },
    generating: { label: "กำลังสร้างเอกสาร", tone: "lavender", hint: "ระบบกำลังสร้างไฟล์เอกสาร" },
    emailed: { label: "ส่งอีเมลแล้ว", tone: "mint", hint: "ส่งเข้าอีเมลแล้ว กรุณาดาวน์โหลดเก็บไว้เอง · ข้อมูลในใบผิด กรุณาติดต่อร้าน" },
    rejected: { label: "ปฏิเสธ", tone: "neutral", hint: "ไม่สามารถออกเอกสารได้ ดูเหตุผลในหมายเหตุ" },
    cancelled: { label: "ยกเลิก", tone: "neutral", hint: "ยกเลิกคำขอแล้ว" },
    voided: { label: "ยกเลิกใบกำกับ", tone: "peach", hint: "ร้านยกเลิกใบกำกับใบนี้แล้ว (ใช้ไม่ได้) ส่งข้อมูลที่ถูกต้องจากใบเสร็จเดิม ทีมงานจะตรวจแล้วออกใบแทน" },
};

/** ชื่อรายการในใบกำกับ 6 แบบ (สำเนาจาก API modules/invoices/tax-items.ts — หน้าเว็บ import โค้ด API ตรงไม่ได้) */
export const TAX_ITEM_LABEL: Record<string, string> = {
    entertainment: "บริการความบันเทิงดิจิทัล (Digital Entertainment Services)",
    digital_subscription: "บริการสมาชิกแอปพลิเคชัน (Digital Subscription Services)",
    game_topup: "บริการเติมเกมออนไลน์ (Online Game Top-up Services)",
    software_subscription: "บริการใช้งานซอฟต์แวร์ (Software Subscription Services)",
    gift_card: "บัตรของขวัญดิจิทัล (Digital Gift Card)",
    digital_services: "บริการดิจิทัล (Digital Services)",
};

/** สถานะที่มีเอกสารให้ดู/ดาวน์โหลดแล้ว */
export const hasDocument = (status: string) => ["approved", "generating", "emailed"].includes(status);

const DIGITS = ["ศูนย์", "หนึ่ง", "สอง", "สาม", "สี่", "ห้า", "หก", "เจ็ด", "แปด", "เก้า"];
const PLACES = ["", "สิบ", "ร้อย", "พัน", "หมื่น", "แสน"];

/** อ่านเลขไม่เกิน 6 หลัก · tail = ส่วนท้ายของเลขที่ยาวกว่า (1 ตัวท้ายอ่าน "เอ็ด" เช่น 1,000,001) */
function readGroup(n: number, tail: boolean): string {
    if (n === 0) return "";
    let out = "";
    const s = String(n);
    for (let i = 0; i < s.length; i++) {
        const d = Number(s[i]);
        const place = s.length - i - 1;
        if (d === 0) continue;
        if (place === 1 && d === 1) out += "สิบ";
        else if (place === 1 && d === 2) out += "ยี่สิบ";
        else if (place === 0 && d === 1 && (s.length > 1 || tail)) out += "เอ็ด";
        else out += (DIGITS[d] ?? "") + (PLACES[place] ?? "");
    }
    return out;
}

/** อ่านจำนวนเต็มเป็นภาษาไทย (รองรับหลักล้านซ้อน เช่น 1,000,000,000) · ชุดเดียวกับ API modules/invoices/tax-pdf.ts */
function readInt(n: number): string {
    if (n >= 1_000_000) return readInt(Math.floor(n / 1_000_000)) + "ล้าน" + readGroup(n % 1_000_000, true);
    return readGroup(n, false);
}

/** จำนวนเงินเป็นตัวอักษร เช่น 100000 สตางค์ → "หนึ่งพันบาทถ้วน" (ใช้ในใบกำกับภาษี) */
export function bahtText(satang: number): string {
    const baht = Math.floor(Math.abs(satang) / 100);
    const st = Math.abs(satang) % 100;
    const b = baht === 0 ? "ศูนย์" : readInt(baht);
    return `${b}บาท${st === 0 ? "ถ้วน" : readInt(st) + "สตางค์"}`;
}
