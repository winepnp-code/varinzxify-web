"use client";

import { LogOut } from "lucide-react";
import { useActionState } from "react";

import { signOut } from "@/app/actions/account";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/label";

export function SignOutButton({ className }: { className?: string }) {
    const [error, action, pending] = useActionState(signOut, null);

    return (
        <form action={action} className="space-y-2">
            <Button type="submit" variant="outline" loading={pending} className={className}>
                <LogOut aria-hidden="true" /> ออกจากระบบ
            </Button>
            <FieldError>{error}</FieldError>
        </form>
    );
}
