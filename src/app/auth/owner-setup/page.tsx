import type { Metadata } from "next";
import { redirect } from "next/navigation";

import MfaSettings from "@/components/features/account/mfa-settings";
import { requireActor } from "@/lib/auth";
import { getSettings } from "@/lib/data";

export const metadata: Metadata = { title: "ยืนยันเจ้าของร้าน", robots: { index: false } };

export default async function OwnerSetupPage() {
    const actor = await requireActor("/auth/owner-setup");
    if (actor.roles.includes("super_admin") && !actor.mfaRequired) redirect("/admin");
    if (!actor.ownerInvitePending) redirect("/account/settings?mfa=required");

    return (
        <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center gap-5 px-5 py-10">
            <p className="font-medium text-primary">{(await getSettings()).store.name} · เจ้าของร้าน</p>
            <h1 className="text-2xl font-semibold">ยืนยันตัวตนเพื่อเข้าหลังบ้าน</h1>
            <p className="break-all text-sm text-muted-foreground">{actor.email}</p>
            <MfaSettings ownerSetup />
        </main>
    );
}
