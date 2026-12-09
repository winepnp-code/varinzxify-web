/** งานแต่ละชนิด → ฟังก์ชันที่ทำ (โยนข้อผิดพลาด = ให้คิวลองใหม่) */
export declare const outboxHandlers: Record<string, (refId: string) => Promise<void>>;
export declare function runOutbox(opts?: {
    limit?: number;
    ref?: string;
}): Promise<{
    done: number;
    failed: number;
}>;
