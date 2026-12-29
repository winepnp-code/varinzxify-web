import { redirect } from "next/navigation";

import { flat, type SP } from "@/components/features/admin/ui";

/** ลิงก์เดิม (อีเมลแจ้งทีมงาน/บุ๊กมาร์ก) → หน้าภาษีรวม app/admin/tax/page.tsx พร้อมตัวกรองเดิม */
export default async function Page({ searchParams }: { searchParams: SP }) {
    const sp = flat(await searchParams);
    redirect(`/admin/tax?${new URLSearchParams({ ...(sp as Record<string, string>), tab: "invoices" })}`);
}
