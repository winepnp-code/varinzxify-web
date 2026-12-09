import { PageLoading } from "@/components/ui/page-loading";

/** หน้ารอโหลดของหลังบ้านทุกหน้า (เมนูซ้ายจาก admin/layout.tsx ยังแสดงอยู่) */
export default function Loading() {
    return <PageLoading variant="table" label="กำลังโหลดข้อมูล" />;
}
