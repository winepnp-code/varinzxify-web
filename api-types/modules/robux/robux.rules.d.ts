/** รูปแบบรหัสแพ็กเกจ Robux (product_variants.provider_sku) = fluxgate.robux.<จำนวน> เช่น fluxgate.robux.100 */
export declare const ROBUX_MAX = 5000;
export declare function parseRobuxSku(sku: string | null | undefined): number | null;
export declare const robuxSku: (amount: number) => string;
/** ชื่อผู้ใช้ Roblox: a-z 0-9 _ ยาว 3–20 ตัว */
export declare const ROBLOX_NAME: RegExp;
