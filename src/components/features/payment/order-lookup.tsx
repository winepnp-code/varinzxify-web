"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";

import { lookupOrder } from "@/app/actions/shop";
import { OrderList } from "@/components/features/account/order-list";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError, Label } from "@/components/ui/label";
import { orderLookup } from "@/lib/validators/forms";

type Form = z.input<typeof orderLookup>;
type Found = Extract<Awaited<ReturnType<typeof lookupOrder>>, { ok: true }>["data"];

export default function OrderLookup() {
    const [found, setFound] = useState<Found | null>(null);
    const [error, setError] = useState<string | null>(null);
    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<Form>({ resolver: zodResolver(orderLookup) });

    const onSubmit = async (data: Form) => {
        setError(null);
        const res = await lookupOrder(data);
        if (res.ok) setFound(res.data);
        else (setFound(null), setError(res.message));
    };

    return (
        <div className="flex flex-col gap-6">
            <form
                onSubmit={handleSubmit(onSubmit)}
                className="grid gap-4 rounded-xl border border-border bg-card p-5 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
                noValidate
            >
                <div className="flex flex-col gap-2">
                    <Label htmlFor="order_no">เลขคำสั่งซื้อ</Label>
                    <Input
                        id="order_no"
                        placeholder="VZX261208XXXXXX"
                        autoCapitalize="characters"
                        {...register("order_no")}
                        aria-invalid={Boolean(errors.order_no)}
                    />
                    <FieldError>{errors.order_no?.message}</FieldError>
                </div>
                <div className="flex flex-col gap-2">
                    <Label htmlFor="lookup_email">อีเมล</Label>
                    <Input
                        id="lookup_email"
                        type="email"
                        autoComplete="email"
                        {...register("email")}
                        aria-invalid={Boolean(errors.email)}
                    />
                    <FieldError>{errors.email?.message}</FieldError>
                </div>
                <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting && <Loader2 className="animate-spin" aria-hidden="true" />}ค้นหา
                </Button>
            </form>
            <FieldError>{error}</FieldError>
            {found && <OrderList orders={[found]} />}
        </div>
    );
}
