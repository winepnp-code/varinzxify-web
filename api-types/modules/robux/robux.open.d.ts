export declare const ROBUX_SLUG = "topup-robux";
export declare const ROBUX_OPEN_CACHE = "cms:v1:robux-open";
/** เปิดสวิตช์ + มีคีย์ + มีแพ็กเกจที่ขายอยู่ · อ่านไม่ได้ = ถือว่าปิด ไม่ให้หน้าร้านทั้งเว็บล้ม */
export declare function robuxOpen(): Promise<boolean>;
