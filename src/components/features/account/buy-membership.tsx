"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { buyMembership } from "@/app/actions/shop";
import { Button, buttonVariants } from "@/components/ui/button";
import { toast } from "@/components/ui/overlay";
import { cn } from "@/lib/utils";

const LABEL = { promptpay: "PromptPay", truemoney: "TrueMoney", bank_transfer: "โอนธนาคาร" } as const;

export default function BuyMembership({
    planCode,
    loggedIn,
    methods,
}: {
    planCode: string;
    loggedIn: boolean;
    methods: (keyof typeof LABEL)[];
}) {
    const router = useRouter();
    const [method, setMethod] = useState(methods[0]);
    const [pending, start] = useTransition();

    if (!loggedIn) {
        return (
            <Link
                href={`/login?next=/membership`}
                className={cn(buttonVariants(), "w-full bg-background text-foreground hover:bg-background/90")}
            >
                เข้าสู่ระบบเพื่อสมัคร
            </Link>
        );
    }
    return (
        <div className="flex flex-col gap-2">
            <label className="text-sm">
                <span className="sr-only">ช่องทางชำระเงิน</span>
                <select
                    value={method}
                    onChange={(e) => setMethod(e.target.value as keyof typeof LABEL)}
                    className="h-11 w-full rounded-full bg-background/10 px-4 ring-1 ring-background/25"
                >
                    {methods.map((m) => (
                        <option key={m} value={m} className="text-foreground">
                            {LABEL[m]}
                        </option>
                    ))}
                </select>
            </label>
            <Button
                className="w-full bg-background text-foreground hover:bg-background/90"
                loading={pending}
                disabled={!method}
                onClick={() =>
                    start(async () => {
                        const res = await buyMembership({ plan_code: planCode, payment_method: method! });
                        // สำเร็จ → ไปหน้าชำระเงิน, ไม่สำเร็จ → แจ้งเป็น toast
                        if (res.ok) router.push(res.data.redirect);
                        else toast.error(res.message);
                    })
                }
            >
                สมัครเลย
            </Button>
        </div>
    );
}
