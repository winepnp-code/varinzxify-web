/**
 * ทะเบียนตัวโหลดทั้งหมด (สไตล์ Varinz)
 * - หน้าตาแต่ละแบบอยู่ใน loaders.css: คลาส .vz-ld-<key>
 * - <Loader> (loader.tsx) อ่านทะเบียนนี้เพื่อสร้างชิ้นส่วน <i> ตามจำนวน parts
 * - หน้าเลือกตัวโหลดในหลังบ้าน (ui-editor.tsx) แสดงตามลำดับในรายการนี้
 *
 * เพิ่มตัวโหลดใหม่ในอนาคต: เพิ่ม 1 รายการที่นี่ + เขียน CSS .vz-ld-<key> 1 ก้อน (ไม่ต้องแก้ API)
 * แบบที่ต้องวาดหลายชั้น: ใส่ art: true แล้วเพิ่มภาพใน art.tsx
 */
export interface LoaderDef {
    key: string;
    /** ชื่อไทยที่แสดงในหลังบ้าน */
    label: string;
    /** จำนวนชิ้นส่วน <i> ข้างใน (แต่ละชิ้นได้ตัวแปร --i = 0,1,2…) */
    parts: number;
    /** square = จัตุรัส, wide = แนวนอน, text = ตัวอักษร */
    shape: "square" | "wide" | "text";
    /** ใส่ในปุ่มได้ไหม (ถ้าไม่ได้ ปุ่มจะใช้ "arc" แทน) */
    inline: boolean;
    /** รองรับการแสดงเปอร์เซ็นต์ (prop value) */
    progress?: boolean;
    /** ภาพหลายชั้น วาดใน art.tsx (parts = 0) · หน้ารอโหลดกลางจอแสดงขนาดใหญ่กว่าแบบอื่น */
    art?: boolean;
}

export const LOADERS: LoaderDef[] = [
    { key: "bloom", label: "ดอกไม้แก้ว", parts: 0, shape: "square", inline: false, art: true },
    { key: "gyro", label: "วงแหวนดวงดาว", parts: 0, shape: "square", inline: false, art: true },
    { key: "orb", label: "ลูกแก้วออโรรา", parts: 0, shape: "square", inline: false, art: true },
    { key: "ribbon", label: "ริบบิ้นไม่รู้จบ", parts: 0, shape: "wide", inline: false, art: true },
    { key: "bag", label: "ถุงช้อปอารมณ์ดี", parts: 0, shape: "square", inline: false, art: true },
    { key: "arc", label: "ส่วนโค้งคู่หมุน", parts: 2, shape: "square", inline: true },
    { key: "petals", label: "กลีบดอกไม้", parts: 8, shape: "square", inline: true },
    { key: "ring", label: "วงแหวนไล่สี", parts: 1, shape: "square", inline: true },
    { key: "orbit", label: "ดาวโคจร", parts: 3, shape: "square", inline: true },
    { key: "infinity", label: "เลขแปดเรืองแสง", parts: 5, shape: "wide", inline: false },
    { key: "ball", label: "ลูกบอลเด้ง", parts: 2, shape: "square", inline: false },
    { key: "dots", label: "จุดกระโดด", parts: 3, shape: "wide", inline: true },
    { key: "typing", label: "กำลังพิมพ์", parts: 3, shape: "wide", inline: false },
    { key: "pulse", label: "คลื่นชีพจร", parts: 3, shape: "square", inline: true },
    { key: "grid", label: "ตารางจุดคลื่น", parts: 9, shape: "square", inline: true },
    { key: "bar", label: "แถบวิ่ง", parts: 1, shape: "wide", inline: false },
    { key: "percent", label: "แถบเปอร์เซ็นต์", parts: 1, shape: "wide", inline: false, progress: true },
    { key: "liquid", label: "หยดน้ำเติม", parts: 1, shape: "square", inline: false, progress: true },
    { key: "battery", label: "แบตเตอรี่ชาร์จ", parts: 1, shape: "wide", inline: false, progress: true },
    { key: "equalizer", label: "อีควอไลเซอร์", parts: 5, shape: "square", inline: true },
    { key: "morph", label: "บล็อกแปลงร่าง", parts: 1, shape: "square", inline: true },
    { key: "flip", label: "การ์ดพลิก", parts: 1, shape: "square", inline: false },
    { key: "chase", label: "บล็อกไล่กัน", parts: 3, shape: "square", inline: true },
    { key: "skeleton", label: "โครงร่างประกาย", parts: 3, shape: "wide", inline: false },
    { key: "text", label: "ตัวอักษรประกาย", parts: 0, shape: "text", inline: false },
    { key: "atom", label: "วงโคจรอะตอม", parts: 3, shape: "square", inline: true },
    { key: "radar", label: "เรดาร์", parts: 3, shape: "square", inline: true },
    { key: "helix", label: "เกลียวคู่", parts: 6, shape: "square", inline: false },
    { key: "radial", label: "แฉกรัศมี", parts: 12, shape: "square", inline: true },
    { key: "nebula", label: "เนบิวลา", parts: 3, shape: "square", inline: true },
    { key: "triangle", label: "สามจุดสลับจังหวะ", parts: 3, shape: "square", inline: true },
    { key: "signal", label: "คลื่นสัญญาณ", parts: 5, shape: "square", inline: true },
];

export const DEFAULT_LOADER = "orbit";

/** หาตัวโหลดจากชื่อ: ไม่รู้จัก (เช่น ถูกลบไปแล้ว) → ใช้ค่าเริ่มต้น */
export function findLoader(key: string | undefined): LoaderDef {
    return LOADERS.find((l) => l.key === key) ?? LOADERS.find((l) => l.key === DEFAULT_LOADER)!;
}
