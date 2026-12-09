/** อ่านจาก Redis ก่อน ไม่มีค่อยโหลดแล้วเก็บไว้ ttl วินาที (Redis ล่ม = โหลดตรง) */
export declare function cached<T>(key: string, ttlSeconds: number, load: () => Promise<T>): Promise<T>;
export declare function invalidate(pattern: string): Promise<void>;
