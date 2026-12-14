import Link from "next/link";

import { rejectSlipForm, reviewSlip, saveFeelFreePay, setFeelFreePayEnabled, slipImageUrl } from "@/app/actions/admin";
import { ActionButton, ActionForm, SlipViewer } from "@/components/features/admin/controls";
import { AdminHeader, dt, flat, type SP, StatusBadge, thb } from "@/components/features/admin/ui";
import { Badge } from "@/components/ui/badge";
import { adminApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";

export const metadata = { title: "ตรวจสลิป" };
const TABS = [
    { v: "pending", l: "รอตรวจ" },
    { v: "approved", l: "อนุมัติแล้ว" },
    { v: "rejected", l: "ปฏิเสธ" },
] as const;

export default async function AdminPayments({ searchParams }: { searchParams: SP }) {
    await requireStaff("payments.manage");
    const sp = flat(await searchParams);
    const status = TABS.find((t) => t.v === sp.status)?.v ?? "pending";
    const [slips, gateway] = await Promise.all([adminApi.slips(status), adminApi.feelFreePay()]);
    return (
        <>
            <AdminHeader
                title="ชำระเงินและตรวจสลิป"
                subtitle="สลิปที่ระบบตรวจอัตโนมัติไม่ผ่านหรือไม่แน่ใจจะมาอยู่ที่นี่ · คืนเงินได้จากหน้าคำสั่งซื้อ"
            />
            <section aria-labelledby="feelfreepay-title" className="mb-6 grid gap-5 rounded-2xl border border-border bg-card p-5 lg:grid-cols-2">
                <div className="grid content-start gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                        <h2 id="feelfreepay-title" className="text-lg">FeelFreePay · พร้อมเพย์ QR</h2>
                        <Badge tone={gateway.enabled ? "mint" : "neutral"}>
                            {gateway.enabled ? "เปิดรับค่าสินค้า" : "ปิดรับค่าสินค้า"}
                        </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                        สวิตช์นี้ใช้กับคำสั่งซื้อสินค้าเท่านั้น การเติมเครดิตใช้คีย์ชุดเดียวกันและเปิดแยกในข้อมูลรับชำระเงิน
                    </p>
                    <div>
                        <ActionButton
                            action={setFeelFreePayEnabled.bind(null, !gateway.enabled)}
                            label={gateway.enabled ? "ปิดรับผ่าน FeelFreePay" : "เปิดรับผ่าน FeelFreePay"}
                            confirm={gateway.enabled ? "หยุดออก QR FeelFreePay สำหรับออเดอร์ใหม่" : "ใช้งาน FeelFreePay สำหรับออเดอร์พร้อมเพย์ใหม่"}
                            done={gateway.enabled ? "ปิดรับผ่าน FeelFreePay แล้ว" : "เปิดรับผ่าน FeelFreePay แล้ว"}
                            variant={gateway.enabled ? "outline" : "default"}
                        />
                    </div>
                    <Link href="/admin/settings/payment_info" className="w-fit text-sm text-primary hover:underline">
                        ตั้งค่าและตรวจความพร้อม QR เติมเครดิต
                    </Link>
                    <dl className="grid gap-1 text-sm">
                        <dt className="font-medium">QR Verify URL</dt>
                        <dd className="break-all text-muted-foreground">{gateway.verify_url}</dd>
                        <dt className="mt-2 font-medium">Background URL</dt>
                        <dd className="break-all text-muted-foreground">{gateway.callback_url}</dd>
                    </dl>
                </div>
                <ActionForm
                    formAction={saveFeelFreePay}
                    submit="บันทึกคีย์ FeelFreePay"
                    fields={[
                        {
                            name: "token", label: "Customer Key (Token) / Merchant Token", type: "password",
                            placeholder: gateway.has_token ? "บันทึกแล้ว · เว้นว่างเพื่อใช้ค่าเดิม" : "Token จากหน้า Profile ของ FeelFreePay",
                        },
                        {
                            name: "query_key", label: "Secret Key สำหรับ Query", type: "password",
                            hint: "ใช้ Secret Key สำหรับตรวจผลธุรกรรม เว้นว่างหากต้องการเก็บค่าเดิม",
                            placeholder: gateway.has_query_key ? "บันทึกแล้ว · เว้นว่างเพื่อใช้ค่าเดิม" : "Secret Key จาก FeelFreePay",
                        },
                    ]}
                />
            </section>
            <nav aria-label="สถานะสลิป" className="mb-4 flex gap-2">
                {TABS.map((t) => (
                    <Link
                        key={t.v}
                        href={`?status=${t.v}`}
                        aria-current={t.v === status ? "page" : undefined}
                        className="rounded-full border border-border px-4 py-2 text-sm aria-[current=page]:bg-foreground aria-[current=page]:text-background"
                    >
                        {t.l}
                    </Link>
                ))}
            </nav>
            {slips.length === 0 && (
                <p className="rounded-xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
                    ไม่มีสลิปในสถานะนี้
                </p>
            )}
            <ul className="grid gap-4 lg:grid-cols-2">
                {slips.map((s) => {
                    const mismatch =
                        s.verified_amount_satang !== null && s.verified_amount_satang !== s.payment.amount_satang;
                    return (
                        <li key={s.id} className="flex flex-col gap-3 rounded-2xl border border-border bg-card shadow-sm p-5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <Link
                                    href={`/admin/orders/${s.payment.order.id}`}
                                    className="font-medium text-primary hover:underline"
                                >
                                    {s.payment.order.order_no}
                                </Link>
                                <StatusBadge value={s.status} />
                            </div>
                            <dl className="grid grid-cols-2 gap-1 text-sm">
                                <dt className="text-muted-foreground">ยอดที่ต้องชำระ</dt>
                                <dd>{thb(s.payment.amount_satang)}</dd>
                                <dt className="text-muted-foreground">ยอดในสลิป</dt>
                                <dd className={mismatch ? "font-medium text-destructive" : undefined}>
                                    {thb(s.verified_amount_satang ?? s.declared_amount_satang)}
                                    {s.verified_amount_satang === null && " (ลูกค้าแจ้ง)"}
                                </dd>
                                <dt className="text-muted-foreground">ผลตรวจอัตโนมัติ</dt>
                                <dd>{s.review_reason ?? (s.verify_provider ? "ผ่าน" : "ไม่ได้ตรวจ")}</dd>
                                <dt className="text-muted-foreground">ส่งเมื่อ</dt>
                                <dd>{dt(s.created_at)}</dd>
                                <dt className="text-muted-foreground">ลูกค้า</dt>
                                <dd className="truncate">{s.payment.order.email}</dd>
                            </dl>
                            <SlipViewer getUrl={slipImageUrl.bind(null, s.storage_path)} />
                            {s.status === "pending" && (
                                <div className="flex flex-wrap items-start gap-3 border-t border-border pt-3">
                                    <ActionButton
                                        action={reviewSlip.bind(null, s.id, "approve", undefined)}
                                        label="อนุมัติ"
                                        confirm="ยืนยันว่าเงินเข้าบัญชีแล้ว"
                                        variant="default"
                                        done="ยืนยันชำระเงินและส่งของแล้ว"
                                    />
                                    <ActionForm
                                        action={rejectSlipForm.bind(null, s.id)}
                                        submit="ปฏิเสธ"
                                        done="ปฏิเสธแล้ว"
                                        inline
                                        fields={[
                                            { name: "note", label: "เหตุผล (แจ้งลูกค้า)", placeholder: "ยอดไม่ตรง / สลิปซ้ำ" },
                                        ]}
                                    />
                                </div>
                            )}
                        </li>
                    );
                })}
            </ul>
        </>
    );
}
