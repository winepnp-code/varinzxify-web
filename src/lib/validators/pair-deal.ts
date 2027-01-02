/**
 * คิดราคา "ซื้อคู่ถูกกว่า" ต่อ 1 คู่ (สตางค์) สำหรับฟอร์มหลังบ้าน: ลดได้จริงเท่าไร เหลือกำไรเท่าไร
 * กติกาเดียวกับฐานข้อมูล pair_deal_quote ที่ใช้ตัดเงินจริง (เทสต์เทียบกันใน pair-deals.spec.ts)
 * ไฟล์นี้ต้องเหมือนกันทั้ง 2 repo (validators-sync.spec.ts ตรวจ)
 */
export function pairOffer(input: {
  /** ราคารวมถ้าซื้อแยก */
  base: number;
  /** ต้นทุนรวม · null = มีแอปที่ไม่ได้ใส่ต้นทุน จึงไม่ลดให้ */
  cost: number | null;
  /** ส่วนลดที่อยากให้ */
  want: number;
  /** กำไรที่ต้องเหลือต่อคู่ */
  minProfit: number;
}) {
  const room = input.cost === null ? 0 : input.base - input.cost - input.minProfit;
  // ลดเกินกำไรที่เหลือ = ลดเท่าที่ลดได้ ปัดลงเป็นบาทเต็ม
  const off = input.want <= room ? input.want : Math.max(0, Math.floor(room / 100) * 100);
  return {
    off,
    price: input.base - off,
    profit: input.cost === null ? null : input.base - off - input.cost,
    /** ส่วนลดโดนตัดลงเพื่อกันกำไร */
    capped: off < input.want,
  };
}
