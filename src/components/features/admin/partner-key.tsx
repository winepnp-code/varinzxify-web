"use client";

import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";

import { addPartnerKey, createPartner } from "@/app/actions/partners";
import type { ActionResult } from "@/app/actions/result";
import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import { Input } from "@/components/ui/input";
import { FieldError, Label } from "@/components/ui/label";
import { Modal, toast } from "@/components/ui/overlay";

/**
 * ออกคีย์ให้เว็บเช่า (หน้า /admin/partners)
 * API ส่งคีย์เต็มมาครั้งเดียว จึงต้องแสดงในกล่องให้คัดลอกทันที ไม่ใช้ ActionForm ที่แจ้งแค่ผลสำเร็จ
 */
function useNewKey() {
    const router = useRouter();
    const [pending, start] = useTransition();
    const [key, setKey] = useState<string | null>(null);
    const [errs, setErrs] = useState<Record<string, string[] | undefined>>({});
    const issue = (action: () => Promise<ActionResult<{ key: string }>>, onDone?: () => void) =>
        start(async () => {
            const r = await action();
            setErrs(r.ok ? {} : (r.fieldErrors ?? {}));
            if (!r.ok) return void toast.error(r.message);
            setKey(r.data.key);
            onDone?.();
            router.refresh();
        });
    const dialog = (
        <Modal
            open={key !== null}
            onOpenChange={(open) => !open && setKey(null)}
            title="คัดลอกคีย์ตอนนี้"
            description="ระบบแสดงคีย์เต็มครั้งเดียว ปิดกล่องนี้แล้วจะดูอีกไม่ได้"
            footer={key && <CopyButton text={key} label="คัดลอก API key" done="คัดลอกคีย์แล้ว" />}
        >
            <p className="rounded-lg bg-muted p-3 font-mono text-sm break-all">{key}</p>
            <p className="mt-3 text-sm text-muted-foreground">
                ใครมีคีย์นี้สั่งซื้อด้วยเงินในกระเป๋าของบัญชีที่ผูกไว้ได้ ให้ใส่ในเซิร์ฟเวอร์ของเว็บเช่าเท่านั้น
            </p>
        </Modal>
    );
    return { pending, errs, issue, dialog };
}

/** ฟอร์มเพิ่มเว็บเช่า */
export function PartnerForm() {
    const id = useId();
    const { pending, errs, issue, dialog } = useNewKey();
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    return (
        <>
            <form
                className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-start"
                onSubmit={(e) => {
                    e.preventDefault();
                    issue(
                        () => createPartner({ name, email }),
                        () => {
                            setName("");
                            setEmail("");
                        },
                    );
                }}
            >
                <div className="space-y-1">
                    <Label htmlFor={`${id}-name`}>ชื่อเว็บเช่า</Label>
                    <Input id={`${id}-name`} value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} />
                    <FieldError>{errs.name?.[0]}</FieldError>
                </div>
                <div className="space-y-1">
                    <Label htmlFor={`${id}-email`}>อีเมลสมาชิกที่จ่ายเงิน</Label>
                    <Input id={`${id}-email`} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
                    <FieldError>{errs.email?.[0]}</FieldError>
                </div>
                <Button type="submit" loading={pending} className="sm:mt-7" data-guide="partners.create">
                    ออกคีย์
                </Button>
            </form>
            {dialog}
        </>
    );
}

/** ออกคีย์เพิ่มให้เว็บเดิม (ใช้ตอนเปลี่ยนคีย์) */
export function AddKeyButton({ id }: { id: string }) {
    const { pending, issue, dialog } = useNewKey();
    return (
        <>
            <Button type="button" size="sm" variant="outline" loading={pending} onClick={() => issue(() => addPartnerKey(id))}>
                ออกคีย์เพิ่ม
            </Button>
            {dialog}
        </>
    );
}
