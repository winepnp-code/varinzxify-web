/** เซิร์ฟเวอร์จริง = NODE_ENV=production (Vercel ตั้งให้) ยกเว้นตอน build และตอนตั้งใจใช้ฐานจำลอง LOCAL_SUPABASE=true */
export declare function isProductionServer(env?: NodeJS.ProcessEnv): boolean;
export declare function missingRequiredEnv(env?: NodeJS.ProcessEnv): string[];
export declare function assertRequiredEnv(env?: NodeJS.ProcessEnv): void;
