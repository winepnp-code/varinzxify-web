/** URL ของ proxy (ไม่ตั้ง = null) — ห้ามส่งค่านี้ไปหน้าเว็บ (มีรหัสผ่าน proxy) */
export declare function wepayProxyUrl(): string | null;
/** เรียกออกไปหา wePAY (หรือบริการเช็ก IP) ผ่าน proxy IP คงที่ถ้าตั้งไว้ */
export declare function wepayFetch(url: string, init?: RequestInit): Promise<Response>;
/** วัดเส้นทางจริงทุกครั้ง ใช้ร่วมกันที่ /admin/game-topup และ /admin/system */
export declare function probeOutboundIp(): Promise<{
    current_ip: string | null;
    ms: number;
    checked_at: string;
}>;
