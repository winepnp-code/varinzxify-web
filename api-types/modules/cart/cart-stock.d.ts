import { AppError } from '../../common/http/http';
/**
 * ของในตะกร้าพอขายไหม · ใส่ตะกร้ายังไม่กันของ ใครกดจ่ายก่อนได้ก่อน (ตัด/กันจริงที่ place_order)
 *   ใช้ใน: cart.service (ป้ายหน้าตะกร้า) · orders/order.repository placeOrder (บอกชื่อสินค้าที่หมด)
 *   แพ็กเกจพรีออเดอร์/สั่งทำ/ไม่จำกัดจำนวน = พอเสมอ
 */
type Item = {
    variant_id: string;
    quantity: number;
};
/** คืนของที่คนอื่นกันไว้แต่ไม่จ่ายจนหมดเวลา (ปกติงานตั้งเวลาทำทุก 5 นาที) → มีของคืนไหม */
export declare function freeExpiredHolds(): Promise<boolean>;
/** อ่านจำนวนที่โชว์หน้าสินค้า โดยคืนของที่หมดเวลาจ่ายไปพร้อมกัน → จำนวนตรงกับที่ซื้อได้จริง ← products, premium */
export declare function readStock<T>(read: () => PromiseLike<T>): Promise<T>;
/** ต่อบรรทัด: null = ของพอ · ตัวเลข = ของไม่พอ เหลือเท่านี้ (0 = หมด) */
export declare function shortStock(items: Item[]): Promise<(number | null)[]>;
/** ข้อความของหมดที่บอกชื่อสินค้า · เช็กซ้ำแล้วของพอ (มีคนคืนของพอดี) = ข้อความกลาง */
export declare function soldOutError(items: Item[]): Promise<AppError>;
export {};
