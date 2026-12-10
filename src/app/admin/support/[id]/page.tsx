import Link from "next/link";
import { notFound } from "next/navigation";

import { claimForm, replyTicketForm, ticketStatusForm } from "@/app/actions/admin";
import { ActionForm } from "@/components/features/admin/controls";
import { TICKET_STATUS } from "@/components/features/admin/labels";
import { AdminHeader, dt, StatusBadge } from "@/components/features/admin/ui";
import { adminApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";

type Ticket = {
    id: string;
    ticket_no: string;
    subject: string;
    status: string;
    email: string | null;
    created_at: string;
    order_id: string | null;
    messages: { id: string; body: string; is_staff: boolean; created_at: string }[];
    claim:
        | { id: string; status: string; resolution_note: string | null }[]
        | { id: string; status: string; resolution_note: string | null }
        | null;
};
const CLAIM = [
    { value: "reviewing", label: "กำลังตรวจสอบ" },
    { value: "approved", label: "อนุมัติเคลม" },
    { value: "replaced", label: "เปลี่ยนบัญชีให้แล้ว" },
    { value: "refunded", label: "คืนเงินแล้ว" },
    { value: "rejected", label: "ไม่อนุมัติ" },
];

export default async function AdminTicket({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    await requireStaff("support.manage");
    const t = (await adminApi.ticket(id).catch(() => null)) as Ticket | null;
    if (!t) notFound();
    const claim = Array.isArray(t.claim) ? t.claim[0] : t.claim;
    return (
        <div className="max-w-3xl">
            <AdminHeader
                title={`${t.ticket_no} · ${t.subject}`}
                subtitle={`${t.email ?? ""} · ${dt(t.created_at)}`}
                actions={
                    <>
                        <StatusBadge value={t.status} label={TICKET_STATUS.find((s) => s.value === t.status)?.label} />
                        {t.order_id && (
                            <Link href={`/admin/orders/${t.order_id}`} className="text-sm text-primary hover:underline">
                                ดูคำสั่งซื้อ
                            </Link>
                        )}
                    </>
                }
            />
            <ol className="mb-6 flex flex-col gap-3">
                {t.messages
                    .sort((a, b) => a.created_at.localeCompare(b.created_at))
                    .map((m) => (
                        <li
                            key={m.id}
                            className={`max-w-[85%] rounded-xl p-4 text-sm ${m.is_staff ? "self-end bg-pastel-lavender" : "self-start border border-border bg-card"}`}
                        >
                            <p className="whitespace-pre-line">{m.body}</p>
                            <p className="mt-2 text-xs text-muted-foreground">
                                {m.is_staff ? "ทีมงาน" : "ลูกค้า"} · {dt(m.created_at)}
                            </p>
                        </li>
                    ))}
            </ol>
            <div className="grid gap-6 rounded-2xl border border-border bg-card shadow-sm p-5 md:grid-cols-2">
                <ActionForm
                    action={replyTicketForm.bind(null, t.id)}
                    submit="ตอบกลับ"
                    done="ส่งแล้ว ลูกค้าได้รับแจ้งเตือน"
                    fields={[{ name: "body", label: "ข้อความถึงลูกค้า", type: "textarea", required: true }]}
                />
                <div className="flex flex-col gap-6">
                    <ActionForm
                        action={ticketStatusForm.bind(null, t.id)}
                        submit="เปลี่ยนสถานะ"
                        reset={false}
                        inline
                        fields={[
                            {
                                name: "status",
                                label: "สถานะ",
                                type: "select",
                                options: TICKET_STATUS,
                                defaultValue: t.status,
                            },
                        ]}
                    />
                    {claim && (
                        <ActionForm
                            action={claimForm.bind(null, claim.id, t.id)}
                            submit="บันทึกผลเคลม"
                            reset={false}
                            fields={[
                                {
                                    name: "status",
                                    label: "ผลการเคลม",
                                    type: "select",
                                    options: CLAIM,
                                    defaultValue: claim.status,
                                },
                                { name: "note", label: "หมายเหตุถึงลูกค้า", defaultValue: claim.resolution_note ?? "" },
                            ]}
                        />
                    )}
                </div>
            </div>
        </div>
    );
}
