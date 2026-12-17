import { MediaLibrary } from "@/components/features/admin/media-library";
import { AdminHeader } from "@/components/features/admin/ui";
import { requireStaff } from "@/lib/auth";

export default async function MediaPage(){
    await requireStaff("products.manage");
    return <><AdminHeader title="คลังรูปภาพ" subtitle="จัดเก็บรูปสินค้าและหมวดหมู่ใน Supabase Storage"/><MediaLibrary/></>;
}
