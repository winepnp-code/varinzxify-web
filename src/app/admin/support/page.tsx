import { TICKET_STATUS } from "@/components/features/admin/labels";
import { AdminHeader, DataTable, dt, flat, Pager, Select, type SP, StatusBadge } from "@/components/features/admin/ui";
import { adminApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";

export const metadata = { title: "แจ้งปัญหา" };
type Row = {
    id: string;
    ticket_no: string;
    subject: string;
    status: string;
    email: string | null;
    updated_at: string;
    claim: { id: string; status: string }[] | { id: string; status: string } | null;
};

export default async function AdminSupport({ searchParams }: { searchParams: SP }) {
    await requireStaff("support.manage");
    const sp = flat(await searchParams);
    const { items, meta } = await adminApi.tickets(sp);
    const warranty = sp.type === "warranty";
    return (
        <>
            <AdminHeader title={warranty ? "แจ้งเคลมและรับประกัน" : "แจ้งปัญหา"} />
            <form className="mb-4 flex flex-wrap gap-2">
                {warranty && <input type="hidden" name="type" value="warranty" />}
                <Select name="status" label="สถานะ" value={sp.status} options={TICKET_STATUS} />
                <button type="submit" className="rounded-full bg-foreground px-4 text-sm text-background">
                    กรอง
                </button>
            </form>
            <DataTable<Row>
                rows={items as Row[]}
                rowHref={(r) => `/admin/support/${r.id}`}
                empty="ไม่มีรายการ"
                columns={[
                    { label: "เลขที่", cell: (r) => r.ticket_no },
                    { label: "เรื่อง", cell: (r) => r.subject },
                    { label: "ลูกค้า", cell: (r) => r.email ?? "—" },
                    {
                        label: "เคลม",
                        cell: (r) => {
                            const c = Array.isArray(r.claim) ? r.claim[0] : r.claim;
                            return c ? <StatusBadge value={c.status} /> : "—";
                        },
                    },
                    {
                        label: "สถานะ",
                        cell: (r) => (
                            <StatusBadge
                                value={r.status}
                                label={TICKET_STATUS.find((s) => s.value === r.status)?.label}
                            />
                        ),
                    },
                    { label: "อัปเดต", cell: (r) => dt(r.updated_at) },
                ]}
            />
            <Pager meta={meta} params={sp} />
        </>
    );
}
