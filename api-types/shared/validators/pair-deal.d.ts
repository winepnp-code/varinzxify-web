/**
 * คิดราคา "ซื้อคู่ถูกกว่า" ต่อ 1 คู่ (สตางค์) สำหรับฟอร์มหลังบ้าน: ลดได้จริงเท่าไร เหลือกำไรเท่าไร
 * กติกาเดียวกับฐานข้อมูล pair_deal_quote ที่ใช้ตัดเงินจริง (เทสต์เทียบกันใน pair-deals.spec.ts)
 * ไฟล์นี้ต้องเหมือนกันทั้ง 2 repo (validators-sync.spec.ts ตรวจ)
 */
export declare function pairOffer(input: {
    /** ราคารวมถ้าซื้อแยก */
    base: number;
    /** ต้นทุนรวม · null = มีแอปที่ไม่ได้ใส่ต้นทุน จึงไม่ลดให้ */
    cost: number | null;
    /** ส่วนลดที่อยากให้ */
    want: number;
    /** กำไรที่ต้องเหลือต่อคู่ */
    minProfit: number;
}): {
    off: number;
    price: number;
    profit: number | null;
    /** ส่วนลดโดนตัดลงเพื่อกันกำไร */
    capped: boolean;
};
