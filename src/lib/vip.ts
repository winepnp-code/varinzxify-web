import { topupClosed } from "@/lib/channels";

/**
 * ข้อความเงื่อนไขสมาชิก VIP ใช้ร่วมกัน: การ์ดหน้าแรก (home/sections.tsx) และหน้า /membership
 * ต้องตรงกับที่ตัดเงินจริง → place_order (varinzxify-api/supabase/migrations/20270120000000_vip_scope.sql)
 */
export const VIP_SCOPE = "ส่วนลดใช้กับแอปพรีเมียมและฟอนต์";
const VIP_EXCEPT = "ยกเว้นเติมเงินมือถือ เติมเกม บัตร จ่ายบิล สติกเกอร์ LINE และของตกแต่ง Discord";
/** เว็บเช่าไม่มีเติมเกม/มือถือ/บัตร/บิล จึงไม่พูดถึง */
export const vipExcept = (settings: Parameters<typeof topupClosed>[0]) =>
    topupClosed(settings) ? "ยกเว้นสติกเกอร์ LINE และของตกแต่ง Discord" : VIP_EXCEPT;
export const VIP_RETAIL = "สมัครได้เฉพาะลูกค้าปลีก";
export const VIP_AGENT = "บัญชีตัวแทนสมัคร VIP ไม่ได้ เพราะใช้ราคาตัวแทนอยู่แล้ว";
