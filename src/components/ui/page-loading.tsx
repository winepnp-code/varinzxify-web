import { Loader } from "@/components/ui/loaders/loader";
import { cn } from "@/lib/utils";

/**
 * หน้ารอโหลดสำเร็จรูป ใช้ใน loading.tsx ของทุกกลุ่มหน้า (Next แสดงทันทีตอนกดเปลี่ยนหน้า)
 * ตัวโหลดอยู่กลางจอพอดี (fixed) ใช้แบบที่แอดมินเลือกใน /admin/settings/ui
 * กล่องนอกสูงเกือบเต็มจอ เพื่อดันท้ายเว็บลงไปไม่ให้ซ้อนกับตัวโหลด
 *
 *   admin = หลังบ้าน: จอใหญ่มีเมนูซ้ายกว้าง 18rem (admin/layout.tsx) → กลางพื้นที่เนื้อหาแทนกลางจอ
 */
export function PageLoading({ label = "กำลังโหลด", admin }: { label?: string; admin?: boolean }) {
    return (
        <div className="min-h-dvh" aria-busy="true">
            <div
                className={cn(
                    "vz-page-loading pointer-events-none fixed inset-0 z-10 flex flex-col items-center justify-center gap-9",
                    admin && "lg:left-72",
                )}
            >
                <Loader size="page" label={label} />
                <p aria-hidden="true" className="text-sm font-medium text-muted-foreground">
                    {label}…
                </p>
            </div>
        </div>
    );
}
