import { PageLoading } from "@/components/ui/page-loading";

/** หน้ารอโหลดในบัญชีลูกค้า (เมนูด้านข้างจาก account/layout.tsx ยังแสดงอยู่) */
export default function Loading() {
    return <PageLoading variant="list" label="กำลังโหลดข้อมูลบัญชี" />;
}
