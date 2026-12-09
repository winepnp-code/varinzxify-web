/**
 * POST /api/webhooks/omise
 * 1) ตรวจลายเซ็น HMAC + เวลา (กัน replay)  2) กัน event ซ้ำด้วย payment_events
 * 3) ไม่เชื่อ payload: ดึงชาร์จจาก Omise API ซ้ำ  4) ยืนยันยอดและเปลี่ยนสถานะใน transaction เดียว
 */
export declare function handleOmiseWebhook(request: Request): Promise<Response>;
