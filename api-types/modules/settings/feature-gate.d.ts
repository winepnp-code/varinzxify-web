import type { FeatureKey } from './types/settings.type';
/** ระบบเปิดอยู่ไหม — ค่าที่ไม่ได้ตั้ง (ร้านเก่า) ถือว่าเปิด */
export declare function featureOn(key: FeatureKey): Promise<boolean>;
/** ปิดระบบนี้จากหลังบ้าน → 403 feature_disabled (หน้าเว็บซ่อนปุ่มอยู่แล้ว กันเรียก API ตรง) */
export declare function assertFeature(key: FeatureKey): Promise<void>;
/** โหมดปิดปรับปรุง / งดรับออเดอร์ → 409 orders_paused */
export declare function assertOrdersOpen(): Promise<void>;
