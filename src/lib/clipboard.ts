import { toast } from "@/components/ui/overlay";

/**
 * คัดลอกข้อความลงคลิปบอร์ด + แจ้งผลด้วย toast → คืน true เมื่อสำเร็จ
 * text เป็น Promise ได้ (กดปุ่มแล้วค่อยดึงข้อมูลจาก API): iPhone/Safari ยอมให้คัดลอกเฉพาะตอนกดปุ่ม
 * จึงต้องจองคลิปบอร์ดด้วย ClipboardItem ทันที แล้วเติมข้อความทีหลัง
 * done เป็นฟังก์ชันได้ (นับจำนวนหลังดึงข้อมูลเสร็จ)
 * ใช้ใน features/account/premium-delivery.tsx และ order-copy.tsx
 */
export async function copyToClipboard(text: string | Promise<string>, done: string | (() => string) = "คัดลอกแล้ว") {
    try {
        if (typeof text !== "string" && typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
            const blob = text.then((t) => new Blob([t], { type: "text/plain" }));
            blob.catch(() => undefined); // จัดการข้อผิดพลาดที่ await text ด้านล่าง
            try {
                await navigator.clipboard.write([new ClipboardItem({ "text/plain": blob })]);
            } catch {
                // เบราว์เซอร์เก่าไม่รับ Promise ใน ClipboardItem → รอข้อความแล้วคัดลอกแบบปกติ
                await navigator.clipboard.writeText(await text);
            }
        } else {
            await navigator.clipboard.writeText(await text);
        }
        toast.success(typeof done === "string" ? done : done());
        return true;
    } catch (err) {
        // ดึงข้อมูลไม่สำเร็จ → บอกสาเหตุจาก API · นอกนั้น = เบราว์เซอร์ไม่ให้คัดลอก
        toast.error(err instanceof CopyError ? err.message : "คัดลอกไม่สำเร็จ กรุณาเลือกข้อความแล้วคัดลอกเอง");
        return false;
    }
}

/** ดึงข้อความมาคัดลอกไม่ได้ (message = ข้อความที่ให้ลูกค้าเห็น) */
export class CopyError extends Error {}
