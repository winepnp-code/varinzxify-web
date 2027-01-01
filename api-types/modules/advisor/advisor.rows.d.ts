/** Supabase ส่งได้ครั้งละไม่เกิน 1,000 แถว → อ่านทีละหน้าจนครบ (query ต้องเรียงด้วยคอลัมน์ที่ไม่ซ้ำ) */
export declare function allRows<T>(page: (from: number, to: number) => PromiseLike<{
    data: unknown;
    error: unknown;
}>, size?: number): Promise<T[]>;
