import { PageLoading } from "@/components/ui/page-loading";

/**
 * หน้ารอโหลดของหน้าร้านทุกหน้า (ตะกร้า ชำระเงิน โปรโมชั่น ฯลฯ) ที่ไม่มี loading.tsx ของตัวเอง
 * แสดงตัวโหลดแบบที่แอดมินเลือก
 */
export default function Loading() {
    return <PageLoading variant="page" />;
}
