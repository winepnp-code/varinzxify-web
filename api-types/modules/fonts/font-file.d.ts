/**
 * ตรวจชนิดไฟล์ฟอนต์จาก "เนื้อไฟล์จริง" (magic bytes) ไม่เชื่อนามสกุลที่หน้าเว็บส่งมา
 * ← font.admin.ts attach() ตอนแอดมินอัปไฟล์ตัวอย่าง/ไฟล์ขาย (แบบเดียวกับ shared/security/upload-check.ts ของรูปภาพ)
 */
export type FontFileKind = 'ttf' | 'otf' | 'woff' | 'woff2' | 'zip';
export declare function detectFontKind(head: Uint8Array): FontFileKind | null;
/** ไฟล์ตัวอย่าง (สาธารณะ) = ฟอนต์เท่านั้น · ไฟล์ขาย = ฟอนต์หรือ zip (หลายน้ำหนักในชุดเดียว) */
export declare const PREVIEW_KINDS: FontFileKind[];
export declare const FILE_KINDS: FontFileKind[];
/** Content-Type ตอนอัปโหลด (ต้องอยู่ใน allowed_mime_types ของ bucket: migrations/20270109000000_font_store.sql) */
export declare const FONT_MIME: Record<FontFileKind, string>;
