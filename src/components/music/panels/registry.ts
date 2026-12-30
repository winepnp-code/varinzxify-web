/**
 * ทะเบียนแบบแผงเพลง (แหล่ง file / melody) — setting music.panel เก็บ key ของที่นี่ (ไม่รู้จัก → minimal)
 * หน้าตาแต่ละแบบอยู่ใน panels/panels.tsx (PANEL_VIEWS) · ความกว้างใช้กับ Popover ใน instrument-widget.tsx
 * เพิ่มแบบใหม่: เขียนคอมโพเนนต์ใน panels.tsx + เพิ่ม 1 รายการที่นี่ (ไม่ต้องแก้ API)
 * ใช้ที่: instrument-widget.tsx · features/admin/music-editor.tsx (การ์ดเลือกแบบ)
 */
export interface PanelDef {
    key: string;
    label: string;
    hint: string;
    /** คลาสความกว้างของ Popover (ไม่เกินจอมือถือ: Popover จำกัด max-w ไว้แล้ว) */
    width: string;
}

export const PANELS: PanelDef[] = [
    { key: "cute", label: "น่ารัก", hint: "ตัวการ์ตูนบนก้อนเมฆ มีปุ่มเปลี่ยนเพลง", width: "w-60 p-2" },
    { key: "minimal", label: "มินิมอล", hint: "แผงเล็ก ชื่อเพลง + ปุ่มเล่นยาว", width: "w-64 p-3" },
    { key: "polaroid", label: "โพลารอยด์", hint: "กรอบรูปขาว ภาพเครื่องดนตรีใหญ่", width: "w-60 p-2.5" },
    { key: "pocket", label: "เครื่องเล่นพกพา", hint: "แบบหน้าจอเล่นเพลงในมือถือ", width: "w-64 p-2" },
    { key: "sleeve", label: "ซองแผ่นเสียง", hint: "แผ่นเลื่อนออกจากซองแล้วหมุน", width: "w-[19rem] p-3" },
    { key: "wave", label: "การ์ดคลื่นเสียง", hint: "แท่งคลื่นเสียงเต้นตามเพลง", width: "w-64 p-3" },
];

/** หาแบบแผงจาก key · ไม่รู้จัก → มินิมอล */
export const findPanel = (key: string | undefined) => 
    PANELS.find((p) => p.key === key) ?? PANELS.find((p) => p.key === "minimal")!;
