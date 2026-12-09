/**
 * เงินทุกจำนวนในระบบเป็นจำนวนเต็มหน่วย "สตางค์" (1 บาท = 100 สตางค์)
 * เพื่อตัดปัญหาทศนิยมของ floating point
 */
export type Satang = number;
export declare function formatTHB(satang: Satang): string;
