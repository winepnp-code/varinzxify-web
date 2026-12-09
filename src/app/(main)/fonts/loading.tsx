import { PageLoading } from "@/components/ui/page-loading";

/** หน้ารอโหลดรายการสินค้า (Next แสดงทันทีตอนกดเข้าหน้านี้) */
export default function Loading() {
    return <PageLoading variant="grid" label="กำลังโหลดสินค้า" />;
}
