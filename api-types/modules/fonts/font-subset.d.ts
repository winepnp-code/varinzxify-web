/** ตัวอักษรที่เก็บไว้ในไฟล์ตัวอย่าง (ตรงกับตารางตัวอักษร GLYPH_SETS ของหน้าเว็บ varinzxify-client/src/lib/fonts.ts) */
export declare const PREVIEW_CHARS: string;
/** ผลการย่อ: ไฟล์ใหม่ (.woff2) + ขนาดก่อน/หลัง ให้หน้าแอดมินบอกเจ้าของร้าน */
export interface PreviewResult {
    bytes: Uint8Array;
    before: number;
    after: number;
}
export declare function makePreview(font: Uint8Array): Promise<PreviewResult>;
