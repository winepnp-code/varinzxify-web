/**
 * เรท Robux เริ่มต้น: จำนวน → ทุน ราคาปลีก ราคาส่ง (บาท) ← หลังบ้าน /admin/robux (robux-packages.tsx)
 *   ทุน = จำนวน × ทุนต่อ 1 Robux + ค่าส่ง FluxGate · ราคาปลีก/ส่ง = ทุน × ตัวคูณ ปัดเป็นบาทเต็ม
 *   แพ็กใหญ่กำไรเป็น % น้อยลง แต่เป็นบาทมากขึ้น · เป็นค่าตั้งต้นในฟอร์มเท่านั้น ราคาจริงคือที่กดบันทึก
 */

/** ทุนสมมติต่อ 1 Robux จากใบราคาตัวอย่างที่เจ้าของส่งมา (27 ธ.ค. 2026): เรท 3.2 = 32 Robux ต่อ 10 บาท · ไม่ใช่ทุนจริงของร้าน */
export const ASSUMED_COST = 10 / 32;
/** ราคารายแพ็กในใบตัวอย่าง (บาท) · จำนวนที่ไม่มีในใบ คิดจากเรท 3.2 ปัดขึ้นเป็นบาทเต็ม */
const PRICE_LIST: Record<number, number> = { 100: 32, 150: 47, 200: 64, 250: 79, 300: 94, 350: 110 };
/** ค่าส่งต่อรายการของ FluxGate แบบจ่ายตามใช้ (เรทแพงสุด ธ.ค. 2026) */
export const SEND_FEE = 0.5;

// [จำนวน Robux, ตัวคูณราคาปลีก, ตัวคูณราคาส่ง] · ราคาส่งกำไรบางตั้งใจ (ราว 3-7%) เป็นจุดเด่นของร้าน เน้นขายจำนวนมาก
const TIERS = [
    [100, 1.27, 1.07], [150, 1.26, 1.065], [200, 1.25, 1.055], [250, 1.24, 1.05],
    [300, 1.23, 1.05], [350, 1.225, 1.045], [400, 1.22, 1.045], [500, 1.215, 1.042],
    [800, 1.2, 1.04], [1000, 1.19, 1.038], [1500, 1.18, 1.036], [2000, 1.175, 1.035],
    [3000, 1.17, 1.034], [4000, 1.168, 1.033], [5000, 1.16, 1.032],
] as const;

export function robuxRates(costPerRobux: number) {
    return TIERS.map(([robux, retail, agent]) => {
        const buy = costPerRobux === ASSUMED_COST ? (PRICE_LIST[robux] ?? Math.ceil(robux * ASSUMED_COST)) : robux * costPerRobux;
        const cost = Math.ceil(Math.round((buy + SEND_FEE) * 10000) / 100) / 100;
        // ปัดขึ้นเมื่อปัดปกติแล้วต่ำกว่าทุน (แพ็กเล็ก ทุนถูกมาก)
        const agentPrice = Math.max(Math.round(cost * agent), Math.ceil(cost));
        return { robux, cost, price: Math.max(Math.round(cost * retail), agentPrice), agent: agentPrice };
    });
}
