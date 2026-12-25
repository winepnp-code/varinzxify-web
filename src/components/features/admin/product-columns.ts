/**
 * คอลัมน์ของตารางสินค้าหลังบ้านที่เปิด/ปิดได้ (ชื่อสินค้าและปุ่มจัดการแสดงเสมอ)
 * ใช้ร่วมกัน: product-list.tsx (เซิร์ฟเวอร์อ่าน cookie แล้ววาดตาราง) · product-column-picker.tsx (ปุ่มเลือกคอลัมน์)
 */
export const PRODUCT_COLUMNS = [
    { key: "packages", label: "แพ็กเกจ / ราคา", on: true },
    { key: "status", label: "การขาย", on: true },
    { key: "stock", label: "สต๊อกรวม", on: false },
    { key: "category", label: "หมวดหมู่", on: false },
    { key: "kind", label: "ประเภท", on: false },
    { key: "sold", label: "ขายแล้ว", on: true },
    { key: "updated", label: "แก้ไขเมื่อ", on: true },
    { key: "id", label: "รหัสสินค้า (ID)", on: false },
] as const;
export type ProductColumn = (typeof PRODUCT_COLUMNS)[number]["key"];

export const DEFAULT_COLUMNS: ProductColumn[] = PRODUCT_COLUMNS.filter((c) => c.on).map((c) => c.key);

/** จำที่เลือกไว้ต่อเครื่อง 1 ปี · ใช้ cookie เพื่อให้เซิร์ฟเวอร์วาดถูกตั้งแต่แรก ตารางไม่กระพริบ */
export const COLUMNS_COOKIE = "vzx-admin-product-cols";

// ขึ้นต้นด้วย v เสมอ → ซ่อนทุกคอลัมน์ ("v") ต่างจากยังไม่เคยเลือก (ไม่มี cookie)
export const writeColumns = (keys: ProductColumn[]) => ["v", ...keys].join(".");
export function readColumns(value: string | undefined): ProductColumn[] {
    const parts = value?.split(".") ?? [];
    if (parts[0] !== "v") return DEFAULT_COLUMNS;
    return PRODUCT_COLUMNS.map((c) => c.key).filter((k) => parts.includes(k));
}
