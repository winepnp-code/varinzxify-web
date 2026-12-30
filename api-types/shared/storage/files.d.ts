/** ลบรูปที่ไม่ได้ใช้แล้วจาก bucket product-images เพื่อไม่ให้มีไฟล์ค้างกินพื้นที่ */
export declare function removeOwnedFiles(paths: unknown[]): Promise<void>;
/** ไฟล์เพลงที่แอดมินอัปโหลด (bucket store-music) ← ค่าตั้ง music.songs[].src */
export declare const SONG_BUCKET = "store-music";
/** ลบไฟล์เพลงที่แอดมินเอาออกจากรายการแล้ว ← settings.service.ts ตอนบันทึก music */
export declare function removeSongs(paths: string[]): Promise<void>;
