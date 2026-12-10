/**
 * บันทึกประวัติการแก้ไขข้อมูลบัญชี → ตาราง profile_history (migration 20261230000000_profile_v2.sql)
 * เรียกจาก: user.service.ts (ลูกค้าแก้เอง) · member.service.ts (แอดมินแก้)
 * หน้าที่แสดง: หน้าบัญชี → ความปลอดภัย · หลังบ้าน → สมาชิก → ประวัติการแก้ไข
 */
export type HistorySource = 'self' | 'admin' | 'system';
type Row = Record<string, unknown>;
/** เทียบค่าเก่า/ใหม่ → คืนเฉพาะช่องที่เปลี่ยนจริง */
export declare function diffProfile(before: Row, after: Row): {
    field: string;
    old_value: string | null;
    new_value: string | null;
}[];
export declare function logProfileChanges(userId: string, actorId: string | null, source: HistorySource, changes: {
    field: string;
    old_value: string | null;
    new_value: string | null;
}[]): Promise<void>;
/** เหตุการณ์ที่ไม่เก็บค่า เช่น เปลี่ยนรหัสผ่าน */
export declare function logProfileEvent(userId: string, actorId: string | null, source: HistorySource, field: string, newValue?: string | null): Promise<void>;
/** ประวัติล่าสุดของบัญชีหนึ่ง (+ ชื่อคนแก้) */
export declare function listProfileHistory(userId: string, limit?: number): Promise<{
    id: number;
    field: string;
    old_value: string | null;
    new_value: string | null;
    source: HistorySource;
    created_at: string;
    actor: {
        display_name: string | null;
        customer_code: string;
    } | null;
}[]>;
export {};
