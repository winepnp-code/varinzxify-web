/**
 * คำนวณตัวเลขของ Dashboard หลังบ้าน (ฟังก์ชันล้วน ไม่แตะฐานข้อมูล → เทสต์ได้ใน admin.spec.ts)
 * ใช้โดย: admin.service.ts (salesSeries / salesMix) → หน้าเว็บ app/admin/page.tsx
 */
/** วันที่ตามเวลาไทย "YYYY-MM-DD" */
export declare const bangkokDay: (iso: string | Date) => string;
/**
 * รวมยอดขาย + จำนวนออเดอร์ต่อวัน และเติมวันที่ไม่มียอดเป็น 0 (กราฟไม่ขาดช่วง)
 * days = จำนวนวันย้อนหลังรวมวันนี้
 */
export declare function dailySeries(rows: {
    amount_satang: number;
    paid_at: string;
}[], days: number, now?: Date): {
    sales_satang: number;
    orders: number;
    date: string;
}[];
export interface MixSlice {
    key: string;
    sales_satang: number;
    orders: number;
}
/** รวมยอดตาม key แล้วเรียงมาก → น้อย (สัดส่วนกราฟวงกลม) */
export declare function mixBy(rows: {
    key: string;
    sales_satang: number;
    order_id: string;
}[]): MixSlice[];
