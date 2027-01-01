"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";

import { findTaxReceipt, issueTaxInvoice } from "@/app/actions/admin";
import { TaxBuyerFields } from "@/components/features/account/tax-buyer-fields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { confirm, Modal, toast } from "@/components/ui/overlay";
import { formatTHB } from "@/lib/validators/money";
import { type TaxProfileInput, taxProfileInput } from "@/lib/validators/forms";

type Found = Extract<Awaited<ReturnType<typeof findTaxReceipt>>, { ok: true }>["data"];

/**
 * ออกใบกำกับภาษีเต็มรูปให้ลูกค้าที่ติดต่อร้าน (ลูกค้าปลีกไม่มีหน้าขอบนเว็บ) — ใช้ที่ /admin/tax แท็บคำขอ
 *   1) ใส่เลขที่ใบเสร็จ → เห็นว่าเป็นของใคร ยอดเท่าไร 2) กรอกข้อมูลผู้ซื้อ → ออกเลขที่ ส่งอีเมลทันที
 *   API: GET /admin/tax/receipt + POST /admin/tax/issue (varinzxify-api/src/modules/invoices/tax.service.ts)
 */
export function TaxIssue() {
    const [open, setOpen] = useState(false);
    const [no, setNo] = useState("");
    const [found, setFound] = useState<Found | null>(null);
    const [pending, start] = useTransition();

    function change(next: boolean) {
        setOpen(next);
        if (next) return;
        setNo("");
        setFound(null);
    }
    function search() {
        const value = no.trim();
        if (!value) return void toast.error("กรุณากรอกเลขที่ใบเสร็จ");
        start(async () => {
            const r = await findTaxReceipt(value);
            if (!r.ok) {
                setFound(null);
                return void toast.error(r.message);
            }
            setFound(r.data);
        });
    }

    return (
        <>
            <Button size="sm" onClick={() => setOpen(true)}>
                ออกใบกำกับให้ลูกค้า
            </Button>
            <Modal
                open={open}
                onOpenChange={change}
                title="ออกใบกำกับให้ลูกค้า"
                description="สำหรับลูกค้าที่ติดต่อร้าน ออกได้ทุกยอดและทุกเดือน"
                size="lg"
            >
                <div className="space-y-5">
                    <form
                        className="flex flex-wrap items-center gap-2"
                        onSubmit={(e) => {
                            e.preventDefault();
                            search();
                        }}
                    >
                        <Input
                            value={no}
                            onChange={(e) => {
                                setNo(e.target.value);
                                setFound(null);
                            }}
                            placeholder="เลขที่ใบเสร็จ เช่น RT-202612-0001"
                            aria-label="เลขที่ใบเสร็จของลูกค้า"
                            className="max-w-xs"
                        />
                        <Button type="submit" size="sm" variant="soft" loading={pending}>
                            ค้นใบเสร็จ
                        </Button>
                    </form>
                    {found && (
                        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-xl border border-border bg-muted/40 p-4 text-sm">
                            <dt className="text-muted-foreground">ลูกค้า</dt>
                            <dd>
                                {found.customer.customer_code} {found.customer.display_name}
                            </dd>
                            <dt className="text-muted-foreground">ยอดชำระ</dt>
                            <dd className="font-semibold">{formatTHB(found.amount_satang)}</dd>
                            <dt className="text-muted-foreground">วันที่</dt>
                            <dd>
                                {new Date(found.issued_at).toLocaleDateString("th-TH", {
                                    dateStyle: "medium",
                                    timeZone: "Asia/Bangkok",
                                })}
                            </dd>
                            {found.replaces && (
                                <>
                                    <dt className="text-muted-foreground">ออกแทนใบเดิม</dt>
                                    <dd>{found.replaces}</dd>
                                </>
                            )}
                        </dl>
                    )}
                    {found?.invoice_no && (
                        <p className="text-sm text-warning">
                            ใบเสร็จนี้ออกใบกำกับเลขที่ {found.invoice_no} ไปแล้ว ถ้าข้อมูลผิดให้ยกเลิกใบเดิมก่อน
                        </p>
                    )}
                    {found && !found.invoice_no && (
                        <IssueForm key={found.receipt_no} receipt={found} onDone={() => change(false)} />
                    )}
                </div>
            </Modal>
        </>
    );
}

/** ฟอร์มข้อมูลผู้ซื้อ (ช่องเดียวกับที่ตัวแทนกรอกเอง) */
function IssueForm({ receipt, onDone }: { receipt: Found; onDone: () => void }) {
    const router = useRouter();
    const [pending, start] = useTransition();
    const form = useForm<TaxProfileInput>({
        resolver: zodResolver(taxProfileInput),
        defaultValues: { buyer_type: "person", branch_type: "head", email: receipt.customer.email ?? "" },
    });
    const submit = form.handleSubmit(async (values) => {
        const ok = await confirm({
            title: `ออกใบกำกับ ${formatTHB(receipt.amount_satang)}?`,
            description: `ในนาม ${values.buyer_name} แทนใบเสร็จ ${receipt.receipt_no} ออกแล้วแก้ไขไม่ได้ ต้องยกเลิกแล้วออกใหม่`,
            confirmText: "ออกใบกำกับ",
        });
        if (!ok) return;
        start(async () => {
            const r = await issueTaxInvoice(receipt.receipt_no, values);
            toast.result(r, "ออกใบกำกับภาษีแล้ว");
            if (!r.ok) return;
            onDone();
            router.refresh();
        });
    });
    return (
        <form onSubmit={submit} className="space-y-5" noValidate>
            <TaxBuyerFields form={form} />
            <Button type="submit" loading={pending}>
                ออกใบกำกับภาษี
            </Button>
        </form>
    );
}
