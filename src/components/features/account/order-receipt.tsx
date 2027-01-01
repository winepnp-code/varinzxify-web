import { accountApi } from "@/lib/api/endpoints";
import { getSettings } from "@/lib/data";

import { justPaid, ReceiptPrinter } from "./receipt-printer";

/**
 * เครื่องพิมพ์ใบสรุปในหน้าสถานะหลังซื้อ (เติมเกม · LINE · Discord) ที่ข้อมูลของหน้าเองไม่มีราคารายชิ้น
 *   ดึงคำสั่งซื้อจาก API GET /orders/:id (เจ้าของเท่านั้น) · โหลดไม่ได้ = ไม่แสดง ส่วนอื่นของหน้ายังใช้ได้
 *   ครอบด้วย <Suspense> เสมอ เพื่อไม่ให้สถานะส่งของต้องรอใบสรุป
 */
export async function OrderReceipt({ orderId }: { orderId: string }) {
    const [order, settings] = await Promise.all([accountApi.order(orderId).catch(() => null), getSettings()]);
    return order && <ReceiptPrinter order={order} storeName={settings.store.name} printing={justPaid(order.paid_at)} />;
}
