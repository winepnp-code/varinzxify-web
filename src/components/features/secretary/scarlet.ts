import type { Member } from "../../../../assistant-widget/plush";

// ตัวละครพิเศษ ล็อกไว้บัญชีเดียว (super admin ที่ตรงกับ env SCARLET_OWNER): ไม่อยู่ใน crew.json จึงไม่โผล่ในวิดเจ็ตหน้าร้านหรือให้ลูกค้าเลือก
// เพิ่มเข้ารายการเลือกที่ personal-mascot.tsx เมื่อ admin-desk ส่ง vip (← src/app/admin/secretary/page.tsx ownsScarlet())
// รูปอยู่ที่ public/assistant/chars/scarlet*.webp (ตัวหลักที่ลบหูออก · หูซ้าย · หูขวา · รูปย่อ)
export const scarlet: Member = {
    id: "scarlet",
    name: "เลดี้สการ์เล็ต",
    en: "Lady Scarlet",
    kind: "แมวสาวโกธิค · Super Admin",
    vibe: "เจ้าของร้านสายโกธิค ขี้เล่น ปากหวาน แต่คุมทุกอย่างอยู่หมัด",
    fx: ["🖤", "💋"],
    line: "ทั้งร้านอยู่ใต้อุ้งเท้าเราแล้ว เมี้ยว~",
    eyes: [],
    // จุดหมุนโคนหู และกรอบตาข้างที่ไม่ได้ปิดผ้า วัดเป็น % ของรูปจัตุรัส 384px
    rig: { ears: [44.9, 14.5, 61.1, 16.1], eye: [47.4, 24.1, 4.3, 3.3] },
};
