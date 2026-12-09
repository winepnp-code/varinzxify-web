/**
 * ตรวจลายเซ็น webhook ของ Omise
 * - ลายเซ็น = hex(HMAC-SHA256(key = base64decode(secret), message = `${timestamp}.${rawBody}`))
 * - ช่วงหมุนคีย์ header จะมี 2 ลายเซ็นคั่นด้วยจุลภาค ผ่านถ้าตรงอันใดอันหนึ่ง
 * - ปฏิเสธ timestamp ที่ห่างจากเวลาปัจจุบันเกิน tolerance (กัน replay)
 * เอกสาร: https://docs.omise.co/api-webhooks
 */
export declare function verifyOmiseSignature(input: {
    rawBody: string;
    signatureHeader: string | null;
    timestampHeader: string | null;
    secretBase64: string;
    toleranceSeconds?: number;
    nowSeconds?: number;
}): boolean;
/** ลายเซ็นที่ varinzxify ส่งไปพร้อม webhook ของร้านค้า: `t=<unix>,v1=<hex>` */
export declare function signMerchantWebhook(secret: string, rawBody: string, nowSeconds?: number): string;
/** ให้ร้านค้าใช้ตรวจ webhook จาก varinzxify (ใส่ไว้ในเอกสาร API ด้วย) */
export declare function verifyMerchantWebhook(input: {
    secret: string;
    rawBody: string;
    header: string | null;
    toleranceSeconds?: number;
    nowSeconds?: number;
}): boolean;
