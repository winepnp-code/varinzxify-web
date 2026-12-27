/**
 * เรท Robux เริ่มต้น: จำนวน → ทุน ราคาปลีก ราคาส่ง (บาท) ← หลังบ้าน /admin/robux (robux-packages.tsx)
 *   ทุน = จำนวน × ทุนต่อ 1 Robux + ค่าส่ง FluxGate · ราคาปลีก/ส่ง = ทุน × ตัวคูณ ปัดเป็นบาทเต็ม
 *   แพ็กใหญ่กำไรเป็น % น้อยลง แต่เป็นบาทมากขึ้น · เป็นค่าตั้งต้นในฟอร์มเท่านั้น ราคาจริงคือที่กดบันทึก
 */

/**
 * ทุนสมมติ: ราคาเว็บทางการ 11,000 Robux = $99.99 (พ.ย. 2026) ที่ประมาณ 34 บาท/ดอลลาร์ ≈ 0.31 บาทต่อ Robux
 * ไม่ใช่ทุนจริงของร้าน เจ้าของต้องแก้ให้ตรงก่อนเปิดขาย
 */
export const ASSUMED_COST = 0.31;
/** ค่าส่งต่อรายการของ FluxGate แบบจ่ายตามใช้ (เรทแพงสุด ธ.ค. 2026) */
export const SEND_FEE = 0.5;

// [จำนวน Robux, ตัวคูณราคาปลีก, ตัวคูณราคาส่ง]
const TIERS = [
    [100, 1.27, 1.11], [200, 1.25, 1.09], [300, 1.23, 1.08], [400, 1.22, 1.075],
    [500, 1.215, 1.075], [800, 1.2, 1.07], [1000, 1.19, 1.065], [1500, 1.18, 1.063],
    [2000, 1.175, 1.06], [3000, 1.17, 1.06], [4000, 1.168, 1.06], [5000, 1.16, 1.055],
] as const;

export function robuxRates(costPerRobux: number) {
    return TIERS.map(([robux, retail, agent]) => {
        const cost = Math.ceil(Math.round((robux * costPerRobux + SEND_FEE) * 10000) / 100) / 100;
        // ปัดขึ้นเมื่อปัดปกติแล้วต่ำกว่าทุน (แพ็กเล็ก ทุนถูกมาก)
        const agentPrice = Math.max(Math.round(cost * agent), Math.ceil(cost));
        return { robux, cost, price: Math.max(Math.round(cost * retail), agentPrice), agent: agentPrice };
    });
}
