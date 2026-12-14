import { Redis } from 'ioredis';
/** คืน null เมื่อไม่ได้ตั้ง REDIS_URL — rate-limit.guard ตัดสิน fail-open/closed ตาม bucket */
export declare function getRedis(): Redis | null;
