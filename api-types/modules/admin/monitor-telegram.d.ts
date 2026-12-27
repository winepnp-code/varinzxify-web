/** ส่งข้อความ "ระบบมีปัญหา/กลับมาปกติ" เข้าห้องร้านทั้ง Telegram และ Discord (ช่องทางที่เปิดไว้) · พลาด = แค่ลง log */
export declare function sendSystemTelegram(text: string): Promise<boolean>;
/** ข้อความอัปเดตเวอร์ชัน · null = ไม่ต้องแจ้ง (ครั้งแรกที่เห็น/เวอร์ชันเดิม) — ทดสอบใน monitor-telegram.spec.ts */
export declare function deployMessage(prev: string | null | undefined, current: string | undefined, message?: string): string | null;
/** ตัดสินว่าตอนฐานข้อมูลล่มควรส่งไหม (ส่งครั้งแรก + ซ้ำทุก 1 ชม.) — ทดสอบใน spec */
export declare function shouldAlertDown(lastSent: number, at: number): boolean;
/** ฐานข้อมูลล่ม (runMonitor เรียกก่อน return) → แจ้งผ่าน env token + chat สำรอง */
export declare function alertDatabaseDown(detail: string): Promise<boolean>;
/** ฐานข้อมูลกลับมาแล้ว → ถ้าเคยแจ้งว่าล่ม ส่ง "กลับมาปกติ" ไปห้องเดิม */
export declare function alertDatabaseRecovered(): Promise<boolean>;
