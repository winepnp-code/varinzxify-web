import { Redis } from 'ioredis';
/** คืน null เมื่อไม่ได้ตั้ง REDIS_URL — ผู้เรียกต้องทำงานต่อได้ (fail-open) */
export declare function getRedis(): Redis | null;
