// รวมไฟล์เป็น ZIP แบบ STORE (ไม่บีบอัดซ้ำ) พร้อมชื่อ UTF-8
// ใช้ที่: คลังรูป (admin/media-library.tsx) · ปุ่มโหลดฟอนต์ + ใบอนุญาต (fonts/my-fonts.tsx)

// ตาราง CRC32 สร้างครั้งเดียว → คำนวณทีละ byte (เร็วกว่าทีละ bit ราว 8 เท่า ไฟล์ฟอนต์ใหญ่ไม่ค้าง)
let CRC_TABLE: Uint32Array | null = null;
function crcTable() {
    if (CRC_TABLE) return CRC_TABLE;
    CRC_TABLE = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
        let c = n;
        for (let bit = 0; bit < 8; bit++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        CRC_TABLE[n] = c >>> 0;
    }
    return CRC_TABLE;
}
function crc32(bytes: Uint8Array) {
    const table = crcTable();
    let crc = -1;
    for (let i = 0; i < bytes.length; i++) crc = table[(crc ^ bytes[i]!) & 0xff]! ^ (crc >>> 8);
    return (~crc) >>> 0;
}
export function mediaZip(files: {name:string; data:ArrayBuffer}[]) {
    const parts:BlobPart[] = [], directory:BlobPart[] = [];
    let offset = 0, size = 0;
    for (const {name,data} of files) {
        const filename = new TextEncoder().encode(name);
        const header = new DataView(new ArrayBuffer(30));
        header.setUint32(0,0x04034b50,true);
        header.setUint16(4,20,true);
        header.setUint16(6,0x800,true);
        header.setUint16(12,33,true);
        header.setUint32(14,crc32(new Uint8Array(data)),true);
        header.setUint32(18,data.byteLength,true);
        header.setUint32(22,data.byteLength,true);
        header.setUint16(26,filename.length,true);
        parts.push(header.buffer,filename,data);
        const entry = new DataView(new ArrayBuffer(46));
        entry.setUint32(0,0x02014b50,true);
        entry.setUint16(4,20,true);
        new Uint8Array(entry.buffer).set(new Uint8Array(header.buffer,4),6);
        entry.setUint32(42,offset,true);
        directory.push(entry.buffer,filename);
        size+=46+filename.length;
        offset+=30+filename.length+data.byteLength;
    }
    const end=new DataView(new ArrayBuffer(22));
    end.setUint32(0,0x06054b50,true);
    end.setUint16(8,files.length,true);
    end.setUint16(10,files.length,true);
    end.setUint32(12,size,true);
    end.setUint32(16,offset,true);
    return new Blob([...parts,...directory,end.buffer], {type:"application/zip"});
}
