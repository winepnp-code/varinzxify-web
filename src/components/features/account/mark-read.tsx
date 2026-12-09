"use client";

import { useTransition } from "react";

import { markNotificationsRead } from "@/app/actions/account";
import { Button } from "@/components/ui/button";

export default function MarkReadButton() {
    const [pending, start] = useTransition();
    return (
        <Button
            variant="outline"
            size="sm"
            disabled={pending}
            onClick={() => start(async () => void (await markNotificationsRead()))}
        >
            ทำเครื่องหมายว่าอ่านทั้งหมด
        </Button>
    );
}
