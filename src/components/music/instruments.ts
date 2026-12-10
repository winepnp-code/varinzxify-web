/**
 * ทะเบียนเครื่องดนตรี (แหล่งเพลง "file") — setting music.instrument เก็บ key ของที่นี่
 * รูปลายเส้นวินเทจพื้นโปร่งใสอยู่ที่ public/music/<key>.webp (ราว 15 KB/รูป โหลดเฉพาะรูปที่ร้านเลือก)
 * เพิ่มแบบใหม่: วางรูป webp ใน public/music/ + เพิ่ม 1 รายการที่นี่ (ไม่ต้องแก้ API)
 * ใช้ที่: components/music/instrument-widget.tsx (หน้าร้าน + พรีวิว) · features/admin/music-editor.tsx (การ์ดเลือกแบบ)
 */
export interface InstrumentDef {
    key: string;
    /** ชื่อไทยในหลังบ้าน */
    label: string;
    hint: string;
}

export const INSTRUMENTS: InstrumentDef[] = [
    { key: "gramophone", label: "แกรมโมโฟนทองเหลือง", hint: "ปากแตรทองแกะลายบนฐานไม้" },
    { key: "record", label: "แผ่นเสียงกุหลาบ", hint: "แผ่นเสียงจิ๋วบนเครื่องเล่นสีชมพู" },
    { key: "piano", label: "เปียโนเบอร์กันดี", hint: "แกรนด์เปียโนฝาเปิด คีย์สีงาช้าง" },
    { key: "violin", label: "ไวโอลินสีไม้", hint: "ไวโอลินและคันชักโทนพีช" },
    { key: "radio", label: "วิทยุมิ้นต์", hint: "วิทยุย้อนยุคสีมิ้นต์" },
    { key: "musicbox", label: "กล่องดนตรีบัลเลรินา", hint: "กล่องไม้แกะลายพร้อมตุ๊กตาบัลเลรินา" },
];

/** หาเครื่องดนตรีจาก key · ไม่รู้จัก → แกรมโมโฟน */
export const findInstrument = (key: string | undefined) => INSTRUMENTS.find((i) => i.key === key) ?? INSTRUMENTS[0]!;

/** ที่อยู่รูปเครื่องดนตรี (public/music/) */
export const instrumentSrc = (key: string) => `/music/${findInstrument(key).key}.webp`;
