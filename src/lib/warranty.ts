/**
 * วันสุดท้ายที่เคลมตามประกันได้ = วันส่งมอบ + วันรับประกันของแพ็กเกจ
 * สูตรเดียวกับที่ API ตรวจตอนแจ้งเคลม (varinzxify-api/src/modules/support/support.service.ts → warranty_expired)
 * ใช้ที่: app/(main)/support/page.tsx (แสดงเฉพาะรายการที่ยังเคลมได้)
 * คืน null = เคลมไม่ได้ (ยังไม่ส่งมอบ หรือแพ็กเกจไม่มีประกัน)
 */
export function warrantyUntil(deliveredAt: string | null | undefined, warrantyDays: number | null | undefined) {
    if (!deliveredAt || !warrantyDays || warrantyDays <= 0) return null;
    return new Date(new Date(deliveredAt).getTime() + warrantyDays * 86_400_000);
}
