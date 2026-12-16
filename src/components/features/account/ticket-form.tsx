"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";

import { createTicket } from "@/app/actions/shop";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { FieldError, Label } from "@/components/ui/label";
import { toast } from "@/components/ui/overlay";
import { SuccessState } from "@/components/ui/states";
import { ticketInput } from "@/lib/validators/forms";

type Form = z.input<typeof ticketInput>;

export default function TicketForm({ items }: { items: { id: string; order_id: string; label: string }[] }) {
    const [done, setDone] = useState<string | null>(null);
    const {
        register,
        handleSubmit,
        watch,
        formState: { errors, isSubmitting },
    } = useForm<Form>({
        resolver: zodResolver(ticketInput),
        // มีรายการเคลมได้รายการเดียว → เลือกให้เลย ลูกค้าไม่ต้องกดเลือกเอง
        defaultValues: {
            type: items.length ? "warranty" : "support",
            order_item_id: items.length === 1 ? items[0]!.id : undefined,
        },
    });
    const type = watch("type");

    if (done)
        return <SuccessState title="ส่งเรื่องเรียบร้อย" hint={`เลขที่รายการ ${done} ทีมงานจะแจ้งผลทางการแจ้งเตือนและอีเมล`} />;

    return (
        <form
            noValidate
            className="flex flex-col gap-5 rounded-xl border border-border bg-card p-5"
            onSubmit={handleSubmit(async (data) => {
                const res = await createTicket(data);
                // สำเร็จ → แทนฟอร์มด้วยหน้าสำเร็จ (มีเลขที่รายการ), ไม่สำเร็จ → toast
                if (res.ok) setDone(res.data.ticket_no);
                else toast.error(res.message);
            })}
        >
            {/* data-guide = จุดที่คู่มือเคลม "พาไปดู" ชี้ (src/content/guides/customer/claim.ts) */}
            <fieldset className="flex gap-2" data-guide="support.type">
                <legend className="mb-2 font-medium">ประเภท</legend>
                {(["warranty", "support"] as const).map((t) => (
                    <label
                        key={t}
                        className="flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm has-[:checked]:border-primary has-[:checked]:bg-secondary/60"
                    >
                        <input type="radio" value={t} {...register("type")} className="accent-[var(--primary)]" />
                        {t === "warranty" ? "เคลมตามประกัน" : "สอบถาม / แจ้งปัญหา"}
                    </label>
                ))}
            </fieldset>

            {type === "warranty" && (
                <div className="flex flex-col gap-2">
                    <Label htmlFor="order_item_id">รายการที่ต้องการเคลม</Label>
                    <select
                        id="order_item_id"
                        {...register("order_item_id")}
                        className="h-12 rounded-md border border-input bg-card px-4"
                    >
                        <option value="">เลือกรายการ</option>
                        {items.map((i) => (
                            <option key={i.id} value={i.id}>
                                {i.label}
                            </option>
                        ))}
                    </select>
                    {!items.length && (
                        <p className="text-sm text-muted-foreground">
                            ยังไม่มีรายการที่อยู่ในระยะประกัน · มีปัญหาอื่นเลือก «สอบถาม / แจ้งปัญหา» ได้
                        </p>
                    )}
                    <FieldError>{errors.order_item_id?.message}</FieldError>
                </div>
            )}

            <div className="flex flex-col gap-2">
                <Label htmlFor="subject">หัวข้อ</Label>
                <Input id="subject" {...register("subject")} aria-invalid={Boolean(errors.subject)} />
                <FieldError>{errors.subject?.message}</FieldError>
            </div>
            <div className="flex flex-col gap-2">
                <Label htmlFor="body">รายละเอียด</Label>
                <Textarea
                    id="body"
                    rows={5}
                    placeholder="อธิบายปัญหา เช่น ขึ้นข้อความอะไร ใช้อุปกรณ์อะไร"
                    {...register("body")}
                    aria-invalid={Boolean(errors.body)}
                />
                <FieldError>{errors.body?.message}</FieldError>
            </div>
            <Button type="submit" size="lg" loading={isSubmitting}>
                ส่งเรื่อง
            </Button>
        </form>
    );
}
