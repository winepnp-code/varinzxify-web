/**
 * ทะเบียนเครื่องดนตรี (แหล่งเพลง file / melody) — setting music.instrument เก็บ key ของที่นี่
 * ภาพเป็น SVG พาสเทลแยกชิ้น ขยับได้ตอนเล่น → components/music/art/instrument-art.tsx
 * เพิ่มแบบใหม่: วาดใน instrument-art.tsx + เพิ่ม 1 รายการที่นี่ + ทำนองคู่ใน melodies.ts (ไม่ต้องแก้ API)
 * ใช้ที่: components/music/instrument-widget.tsx (หน้าร้าน + พรีวิว) · features/admin/music-editor.tsx (การ์ดเลือกแบบ)
 */
export interface InstrumentDef {
    key: string;
    /** ชื่อไทยในหลังบ้าน */
    label: string;
    /** ขยับอะไรตอนเล่น (แสดงในการ์ดหลังบ้าน) */
    hint: string;
}

export const INSTRUMENTS: InstrumentDef[] = [
    { key: "fox", label: "จิ้งจอกใส่หูฟัง", hint: "โยกหัวหลับตาพริ้ม · หูกระดิก" },
    { key: "gramophone", label: "แกรมโมโฟนทองเหลือง", hint: "ปากแตรพองตามจังหวะ · แผ่นหมุน" },
    { key: "record", label: "เครื่องเล่นแผ่นเสียง", hint: "แผ่นหมุน · แขนเข็มสั่นเบาๆ" },
    { key: "piano", label: "แกรนด์เปียโน", hint: "คีย์กดสลับเป็นทำนอง · ฝาโยก" },
    { key: "violin", label: "ไวโอลิน", hint: "คันชักสีไปมา · ตัวไวโอลินโยก" },
    { key: "radio", label: "วิทยุย้อนยุค", hint: "ลำโพงเต้น · ไฟหน้าปัดเรืองแสง" },
    { key: "musicbox", label: "กล่องดนตรีบัลเลรินา", hint: "นักบัลเลต์หมุน · กุญแจไขลาน" },
    { key: "clef", label: "กุญแจซอล", hint: "บรรทัดห้าเส้นพลิ้ว · โน้ตเด้ง" },
];

/** หาเครื่องดนตรีจาก key · ไม่รู้จัก → แกรมโมโฟน */
export const findInstrument = (key: string | undefined) => 
    INSTRUMENTS.find((i) => i.key === key) ?? INSTRUMENTS.find((i) => i.key === "gramophone")!;
