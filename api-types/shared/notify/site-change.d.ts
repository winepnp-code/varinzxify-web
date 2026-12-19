/** แปลง route เป็นข้อความ · null = ไม่ต้องแจ้ง — ทดสอบใน site-change.spec.ts */
export declare function describeSiteChange(method: string, pattern: string, params: Record<string, string>): {
    group: string;
    text: string;
} | null;
/** ใส่คิวแจ้ง (ไม่ให้การแจ้งเตือนพลาดทำให้คำขอของแอดมินล้ม) */
export declare function notifySiteChange(input: {
    actorId: string;
    method: string;
    pattern: string;
    params: Record<string, string>;
}): Promise<void>;
