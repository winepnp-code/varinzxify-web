import { AdminHeader, DataTable, dt, flat, Pager, type SP } from "@/components/features/admin/ui";
import { adminApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";

export const metadata = { title: "ประวัติการดำเนินการ" };
type Row = {
    id: number;
    actor_id: string | null;
    action: string;
    table_name: string;
    record_id: string | null;
    created_at: string;
};

export default async function AdminAudit({ searchParams }: { searchParams: SP }) {
    await requireStaff("audit.read");
    const sp = flat(await searchParams);
    const { items, meta } = await adminApi.auditLogs(sp);
    return (
        <>
            <AdminHeader title="ประวัติการดำเนินการ" subtitle="บันทึกอัตโนมัติด้วย trigger ในฐานข้อมูล แก้ไขหรือลบไม่ได้จากหน้าเว็บ" />
            <DataTable<Row>
                rows={items as Row[]}
                columns={[
                    { label: "เวลา", cell: (r) => dt(r.created_at) },
                    { label: "ผู้ทำ", cell: (r) => <code className="text-xs">{r.actor_id?.slice(0, 8) ?? "ระบบ"}</code> },
                    { label: "การกระทำ", cell: (r) => r.action },
                    { label: "ตาราง", cell: (r) => r.table_name },
                    {
                        label: "รายการ",
                        cell: (r) => <code className="text-xs">{r.record_id?.slice(0, 12) ?? "—"}</code>,
                    },
                ]}
            />
            <Pager meta={meta} params={sp} />
        </>
    );
}
