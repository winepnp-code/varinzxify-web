"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { MessageCircleQuestion, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";

import { createTicket } from "@/app/actions/shop";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { FieldError, Label } from "@/components/ui/label";
import { toast } from "@/components/ui/overlay";
import { SuccessState } from "@/components/ui/states";
import { ticketInput } from "@/lib/validators/forms";

const TYPES = [
    { value: "warranty", label: "เคลมตามประกัน", hint: "ของที่ซื้อใช้ไม่ได้", icon: ShieldCheck },
    { value: "support", label: "สอบถาม / แจ้งปัญหา", hint: "เติมเงิน บัญชี เรื่องอื่น ๆ", icon: MessageCircleQuestion },
] as const;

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
        return (
            <SuccessState title="ส่งเรื่องเรียบร้อย" hint={`เลขที่รายการ ${done} ทีมงานจะแจ้งผลทางการแจ้งเตือนและอีเมล`}>
                <Link href="/account/claims" className={buttonVariants({ variant: "soft", size: "sm" })}>
                    ดูเรื่องที่แจ้งไว้
                </Link>
            </SuccessState>
        );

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
            <fieldset data-guide="support.type">
                <legend className="mb-2 font-medium">ประเภท</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                    {TYPES.map(({ value, label, hint, icon: Icon }) => (
                        <label
                            key={value}
                            className="flex cursor-pointer items-center gap-3 rounded-xl border border-border p-3 transition-colors hover:border-primary/60 has-[:checked]:border-primary has-[:checked]:bg-secondary/60 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring"
                        >
                            <input type="radio" value={value} {...register("type")} className="sr-only" />
                            <Icon className="size-5 shrink-0 text-primary" aria-hidden="true" />
                            <span className="min-w-0">
                                <span className="block text-sm font-medium">{label}</span>
                                <span className="block text-xs text-muted-foreground">{hint}</span>
                            </span>
                        </label>
                    ))}
                </div>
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
                    rows={4}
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
