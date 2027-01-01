import Link from "next/link";

import { getSettings } from "@/lib/data";
import { publicImageUrl } from "@/lib/storage-url";
import { cn } from "@/lib/utils";

/**
 * ชื่อร้านเหนือการ์ดเข้าสู่ระบบ/สมัครสมาชิก ← app/(auth)/layout.tsx · กดแล้วกลับหน้าแรก
 * ชื่อและโลโก้มาจากหลังบ้าน → ตั้งค่า → ข้อมูลร้าน (settings.store)
 * เว็บเช่าแต่ละร้านมีฐานข้อมูลและที่เก็บรูปของตัวเอง จึงได้ชื่อ/โลโก้ของร้านนั้นเสมอ
 * ห้ามใส่ชื่อหรือรูปสำรองของร้านหลักที่นี่ ไม่งั้นจะไปโผล่ในเว็บเช่าที่ยังไม่ตั้งโลโก้
 * - มีโลโก้: โลโก้อยู่บน ชื่อร้านอยู่ล่าง
 * - ไม่มีโลโก้: ชื่อร้านตัวใหญ่ขึ้น
 */
export async function AuthBrand() {
    const { store } = await getSettings();
    const logo = publicImageUrl(store.logo_path);
    return (
        <Link href="/" className="mx-auto mb-4 flex w-fit max-w-full flex-col items-center gap-2 text-center">
            {logo && (
                // eslint-disable-next-line @next/next/no-img-element -- โลโก้ย่อเป็น WebP 512px ตอนอัปโหลดแล้ว
                <img src={logo} alt="" width={76} height={76} className="vz-auth-logo size-19 object-contain" />
            )}
            <span
                className={cn(
                    "vz-auth-name max-w-full font-display font-bold tracking-tight text-balance break-words",
                    logo ? "text-[2rem]" : "text-4xl sm:text-[2.625rem]",
                    "leading-normal", // ต้องอยู่หลังขนาดตัวอักษร (cn ตัดทิ้งถ้าอยู่ก่อน) · กันสระ/วรรณยุกต์ไทยโดนตัด
                )}
            >
                {store.name}
            </span>
        </Link>
    );
}
