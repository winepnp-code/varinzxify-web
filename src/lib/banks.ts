/**
 * ธนาคาร/วอลเล็ตที่แอดมินเลือกได้ในบัญชีรับเงิน (หลังบ้าน → ตั้งค่า → ข้อมูลรับชำระเงิน)
 * รหัสต้องตรงกับ BANK_CODES ใน varinzxify-api/src/modules/settings/dtos/settings.dto.ts
 * ไอคอนเป็นวงกลมสีประจำธนาคาร + ตัวย่อ (components/ui/bank-badge.tsx)
 */
export const BANK_CODES = [
    "kbank",
    "scb",
    "bbl",
    "ktb",
    "bay",
    "ttb",
    "gsb",
    "baac",
    "ghb",
    "uob",
    "cimb",
    "kkp",
    "lhb",
    "tisco",
    "icbc",
    "ibank",
    "tcrb",
    "promptpay",
    "truemoney",
    "other",
] as const;

export type BankCode = (typeof BANK_CODES)[number];

export interface BankMeta {
    /** ชื่อเต็มภาษาไทย (แสดงหน้าชำระเงิน) */
    name: string;
    /** ชื่อสั้นใต้ไอคอนในตัวเลือก */
    short: string;
    /** ตัวย่อบนไอคอน */
    mark: string;
    /** สีพื้นไอคอน (สีประจำธนาคาร ไม่ใช่สีธีม) */
    color: string;
    /** สีตัวอักษรบนไอคอน */
    ink: string;
    /** เลขพร้อมเพย์/วอลเล็ต = เบอร์มือถือหรือเลขบัตร ไม่ใช่เลขบัญชี */
    wallet?: boolean;
}

export const BANKS: Record<BankCode, BankMeta> = {
    kbank: { name: "กสิกรไทย", short: "กสิกร", mark: "K", color: "#138F2D", ink: "#fff" },
    scb: { name: "ไทยพาณิชย์", short: "ไทยพาณิชย์", mark: "SCB", color: "#4E2A84", ink: "#fff" },
    bbl: { name: "กรุงเทพ", short: "กรุงเทพ", mark: "BBL", color: "#1E4598", ink: "#fff" },
    ktb: { name: "กรุงไทย", short: "กรุงไทย", mark: "KTB", color: "#0E7FC1", ink: "#fff" },
    bay: { name: "กรุงศรีอยุธยา", short: "กรุงศรี", mark: "BAY", color: "#FFC423", ink: "#4A3B00" },
    ttb: { name: "ทหารไทยธนชาต", short: "ทีทีบี", mark: "ttb", color: "#0A4FD6", ink: "#fff" },
    gsb: { name: "ออมสิน", short: "ออมสิน", mark: "GSB", color: "#D3157F", ink: "#fff" },
    baac: { name: "ธ.ก.ส.", short: "ธ.ก.ส.", mark: "ธกส", color: "#3F8A2A", ink: "#fff" },
    ghb: { name: "อาคารสงเคราะห์", short: "อาคารฯ", mark: "GHB", color: "#E06B12", ink: "#fff" },
    uob: { name: "ยูโอบี", short: "ยูโอบี", mark: "UOB", color: "#0B3979", ink: "#fff" },
    cimb: { name: "ซีไอเอ็มบี ไทย", short: "ซีไอเอ็มบี", mark: "CIMB", color: "#7E2F36", ink: "#fff" },
    kkp: { name: "เกียรตินาคินภัทร", short: "เกียรตินาคิน", mark: "KKP", color: "#5B5794", ink: "#fff" },
    lhb: { name: "แลนด์ แอนด์ เฮ้าส์", short: "แลนด์ฯ", mark: "LH", color: "#5F6064", ink: "#fff" },
    tisco: { name: "ทิสโก้", short: "ทิสโก้", mark: "TSC", color: "#12549F", ink: "#fff" },
    icbc: { name: "ไอซีบีซี (ไทย)", short: "ไอซีบีซี", mark: "ICBC", color: "#B5121B", ink: "#fff" },
    ibank: { name: "อิสลามแห่งประเทศไทย", short: "อิสลามฯ", mark: "IB", color: "#1F5C3A", ink: "#fff" },
    tcrb: { name: "ไทยเครดิต", short: "ไทยเครดิต", mark: "TCR", color: "#E85A1C", ink: "#fff" },
    promptpay: { name: "พร้อมเพย์", short: "พร้อมเพย์", mark: "PP", color: "#1D3E6E", ink: "#fff", wallet: true },
    truemoney: { name: "ทรูมันนี่ วอลเล็ต", short: "ทรูมันนี่", mark: "TM", color: "#E8590C", ink: "#fff", wallet: true },
    other: { name: "ธนาคารอื่น", short: "อื่น ๆ", mark: "฿", color: "#6B7280", ink: "#fff" },
};

/** บัญชีรับโอนหนึ่งบัญชี (ตรงกับ payment_info.accounts ฝั่ง API) */
export interface PaymentAccount {
    bank: BankCode;
    account_name: string;
    account_no: string;
    note: string;
    enabled: boolean;
}

/** ข้อมูลรับชำระเงินที่หน้าเว็บใช้ (ช่องใหม่อาจไม่มีในข้อมูลเก่า) */
export interface PaymentInfo {
    bank_name: string;
    account_name: string;
    account_no: string;
    promptpay_id?: string;
    accounts?: PaymentAccount[];
    slip_note?: string;
    slip_note_order_no?: boolean;
}

/** เดาธนาคารจากชื่อที่พิมพ์ไว้แบบเดิม (ใช้ตอนแปลงข้อมูลเก่าเป็นรายการบัญชี) */
export function guessBank(name: string | null | undefined): BankCode {
    const n = (name ?? "").toLowerCase();
    if (!n) return "other";
    const hit = (Object.entries(BANKS) as [BankCode, BankMeta][]).find(
        ([code, m]) => code !== "other" && (n.includes(m.short.toLowerCase()) || n.includes(code)),
    );
    return hit?.[0] ?? "other";
}

/** รายการบัญชีที่แสดงหน้าชำระเงิน: ใช้ accounts ถ้ามี ไม่งั้นแปลงจากช่องเดิม */
export function visibleAccounts(info: PaymentInfo): PaymentAccount[] {
    if (info.accounts?.length) return info.accounts.filter((a) => a.enabled !== false);
    const legacy: PaymentAccount[] = [];
    if (info.account_no)
        legacy.push({
            bank: guessBank(info.bank_name),
            account_name: info.account_name ?? "",
            account_no: info.account_no.replace(/\D/g, ""),
            note: "",
            enabled: true,
        });
    if (info.promptpay_id)
        legacy.push({
            bank: "promptpay",
            account_name: info.account_name ?? "",
            account_no: info.promptpay_id.replace(/\D/g, ""),
            note: "",
            enabled: true,
        });
    return legacy;
}

/** จัดเลขให้อ่านง่าย (แสดงเท่านั้น ตอนคัดลอกใช้ตัวเลขล้วน) */
export function formatAccountNo(no: string, bank: BankCode): string {
    const d = no.replace(/\D/g, "");
    if (BANKS[bank].wallet && d.length === 10) return `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}`;
    if (d.length === 10) return `${d.slice(0, 3)}-${d.slice(3, 4)}-${d.slice(4, 9)}-${d.slice(9)}`;
    return d;
}
