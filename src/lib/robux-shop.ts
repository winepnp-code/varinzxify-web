import { cache } from "react";

import { robuxApi } from "@/lib/api/endpoints";
import { ASSUMED_COST, robuxRates } from "@/lib/robux-rates";

/**
 * ข้อมูล Robux สำหรับหน้าร้าน → แบนเนอร์หน้าแรก (robux-spotlight.tsx), /games, /games/robux · ใช้ฝั่ง server เท่านั้น
 *   เปิดขายแล้ว (/admin/robux) = แพ็กเกจจริงจาก API, soon = false
 *   ยังไม่เปิดขาย = โชว์ก่อนแบบซื้อไม่ได้ (soon = true): ใช้แพ็กเกจที่บันทึกไว้ ถ้ายังไม่เคยบันทึกใช้ราคาปลีกตั้งต้นใน robux-rates.ts
 *   ส่งออกเฉพาะราคาขาย ห้ามส่งทุน/ราคาส่งไปที่เบราว์เซอร์ · API ล่ม = error ให้หน้าที่เรียกจัดการเอง
 */
export const robuxShop = cache(async () => {
    const shop = await robuxApi.shop();
    if (shop.packages.length) return { ...shop, soon: !shop.live };
    return {
        ...shop,
        live: false,
        soon: true,
        description: shop.description ?? "กรอกชื่อผู้ใช้ Roblox ระบบส่ง Robux เข้าบัญชีให้อัตโนมัติ",
        packages: robuxRates(ASSUMED_COST).map(({ robux, price }) => ({
            variant_id: `preview-${robux}`,
            robux,
            name: `${robux.toLocaleString("en-US")} Robux`,
            price_satang: price * 100,
            retail_satang: price * 100,
        })),
    };
});
