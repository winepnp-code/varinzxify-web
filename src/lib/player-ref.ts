/**
 * ป้ายของ player_uid ในรายการสั่งซื้อ: เบอร์มือถือ → "เบอร์ 08…" · เกม → "UID …" · บัตร ("CARD" ไม่ต้องกรอก) → ว่าง
 * ใช้ที่: ตะกร้า · เช็คเอาต์ · ออเดอร์ของลูกค้า · หลังบ้าน (orders, game-delivery)
 */
export function playerRef(value: string | null | undefined) {
    if (!value || value === "CARD") return "";
    return `${/^0\d{9}$/.test(value.replace(/[\s-]/g, "")) ? "เบอร์" : "UID"} ${value}`;
}
