import type { CelebrateEvent } from "./effects-data";

/**
 * สั่งฉลองบนหน้าร้าน: เรียก celebrate("purchase", orderId) หลัง API ตอบว่าสำเร็จแล้วเท่านั้น
 * ตัวแสดงผลคือ celebrate-layer.tsx ใน app/(main)/layout.tsx (อยู่ข้ามหน้า จึงเปลี่ยนหน้าต่อได้เลย)
 * แอดมินปิดไว้ / ลูกค้าปิดเอฟเฟกต์ = ไม่มีอะไรเกิดขึ้น
 */
type Listener = (event: CelebrateEvent) => void;
let listener: Listener | null = null;

/** id = เลขรายการ ใส่แล้วรายการเดิมฉลองครั้งเดียว (รีเฟรชหน้าสถานะไม่เล่นซ้ำ) */
export function celebrate(event: CelebrateEvent, id?: string) {
    if (id) {
        const key = `vzx-cheer:${id}`;
        try {
            if (sessionStorage.getItem(key)) return;
            sessionStorage.setItem(key, "1");
        } catch {
            // เบราว์เซอร์ปิดที่เก็บข้อมูล: ฉลองได้ตามปกติ แค่จำไม่ได้ว่าเคยเล่นแล้ว
        }
    }
    listener?.(event);
}

export function onCelebrate(next: Listener) {
    listener = next;
    return () => {
        if (listener === next) listener = null;
    };
}
