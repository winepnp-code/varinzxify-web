import { type Actor } from '../../common/guards/actor.guard';
/**
 * ตรวจสุขภาพระบบและแจ้งผู้ดูแลในเว็บ (ROADMAP §8 "ระบบล่ม")
 *   GET /api/v1/health/ready       สาธารณะ: ok/ไม่ ok ต่อรายการ + HTTP 503 เมื่อฐานข้อมูลล่ม → ให้บริการ uptime ภายนอกเช็ก
 *                                   (ถ้า API ดับทั้งตัว API แจ้งเองไม่ได้ ต้องพึ่งตัวเช็กภายนอก ดูหน้า /admin/system)
 *   GET /api/v1/admin/system/status หลังบ้าน (settings.manage): รายละเอียด + ความพร้อมของค่าตั้ง
 *   งาน cron "monitor" ทุก 5 นาที ตรวจหน้าร้านและช่วยระบายคิวค้าง · เก็บผลใน monitor_state (ไม่สาธารณะ)
 */
export type CheckLevel = 'ok' | 'warn' | 'fail';
export interface Check {
    key: string;
    label: string;
    level: CheckLevel;
    detail: string;
    pending?: number;
}
export interface MonitorState {
    level: CheckLevel;
    /** key ของรายการที่มีปัญหาตอนแจ้งล่าสุด (เปลี่ยน = แจ้งใหม่) */
    issues: string[];
    alerted_at: string | null;
    storefront?: StorefrontSample | null;
    last_recovery_at?: string | null;
    last_recovery_kind?: 'outbox' | 'cache' | null;
    checked_at?: string;
    /** เวอร์ชันที่ deploy ล่าสุดที่เห็น (VERCEL_GIT_COMMIT_SHA) → แจ้ง "อัปเดตระบบ" เมื่อเปลี่ยน */
    version?: string | null;
}
export interface StorefrontSample {
    level: CheckLevel;
    ms: number;
    http_status: number | null;
    slow_streak: number;
    checked_at: string;
}
/** รวมระดับ: มี fail = fail · มี warn = warn · นอกนั้น ok */
export declare const overall: (checks: Check[]) => CheckLevel;
/**
 * ตัดสินว่าจะแจ้งผู้ดูแลไหม (ทดสอบได้ใน system-monitor.spec.ts)
 *   ปกติ → ปกติ: ไม่ส่ง · ปกติ → มีปัญหา หรือรายการปัญหาเปลี่ยน: ส่ง
 *   ปัญหาเดิมค้าง: ส่งซ้ำเมื่อครบ 1 ชม. · มีปัญหา → ปกติ: ส่ง "กลับมาปกติ"
 */
export declare function decideAlert(prev: MonitorState | null, checks: Check[], now: Date): {
    text: string | null;
    state: MonitorState;
};
export declare function probeStorefront(url: URL, previous: StorefrontSample | null | undefined): Promise<StorefrontSample>;
/** ตรวจเฉพาะหลังบ้านและ cron ไม่ผูกความพร้อมของเว็บทั้งร้านกับบริการตรวจ IP */
export declare function checkWepayProxy(): Promise<{
    current_ip: string | null;
    ms: number;
    checked_at: string;
    key: string;
    label: string;
    level: CheckLevel;
    detail: string;
    server_ip: string | null;
    ip_match: boolean | null;
} | null>;
/** รายการที่ใช้ทั้งหน้าสาธารณะ งาน cron และหลังบ้าน */
export declare const runtimeChecks: () => Promise<[Check, Check]>;
/** GET /health/ready — ไม่มีรายละเอียดภายใน มีแค่ชื่อรายการกับ ok/warn/fail · ฐานข้อมูลล่ม = 503 */
export declare function readiness(): Promise<Response>;
/** GET /admin/system/status */
export declare function systemStatus(actor: Actor | null): Promise<{
    status: CheckLevel;
    wepay_proxy: {
        current_ip: string | null;
        ms: number;
        checked_at: string;
        key: string;
        label: string;
        level: CheckLevel;
        detail: string;
        server_ip: string | null;
        ip_match: boolean | null;
    } | null;
    checked_at: string;
    runtime: Check[];
    config: Check[];
    last_alert_at: string | null;
    storefront: StorefrontSample | null;
    last_recovery_at: string | null;
    last_recovery_kind: "cache" | "outbox" | null;
}>;
/** งาน cron "monitor" (ทุก 5 นาที) */
export declare function runMonitor(): Promise<{
    level: string;
    issues: string[];
    alerted: boolean;
    recovery_attempted?: undefined;
} | {
    level: CheckLevel;
    issues: string[];
    alerted: boolean;
    recovery_attempted: boolean;
}>;
