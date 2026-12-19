import type { Member } from "../../../../assistant-widget/plush";

// ตัวละครพิเศษ ล็อกไว้บัญชีเดียว (super admin ที่ตรงกับ env SCARLET_OWNER): ไม่อยู่ใน crew.json จึงไม่โผล่ในวิดเจ็ตหน้าร้านหรือให้ลูกค้าเลือก
// เพิ่มเข้ารายการเลือกที่ personal-mascot.tsx เมื่อ admin-desk ส่ง vip (← src/app/admin/secretary/page.tsx ownsScarlet())
// ขยับด้วย mesh + กระดูก (scarlet-rig.ts) จากรูป scarlet-full.webp · รูปย่อในแชต scarlet-small.webp
export const scarlet: Member = {
    id: "scarlet",
    name: "เลดี้สการ์เล็ต",
    en: "Lady Scarlet",
    kind: "แมวสาวโกธิค · Super Admin",
    vibe: "เจ้าของร้านสายโกธิค ขี้เล่น ปากหวาน แต่คุมทุกอย่างอยู่หมัด",
    fx: ["🖤", "💋"],
    line: "ทั้งร้านอยู่ใต้อุ้งเท้าเราแล้ว เมี้ยว~",
    eyes: [],
    vip: true,
};
