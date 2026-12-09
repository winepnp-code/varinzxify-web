import type { ReactNode } from "react";

import { AccountNav } from "@/components/features/account/account-nav";
import { canAccessBackOffice, requireActor } from "@/lib/auth";
import { getSettings } from "@/lib/data";
import { hiddenAccountSections } from "@/lib/features";

/** Customer Dashboard — ลูกค้าเข้าถึงเฉพาะข้อมูลของตนเอง (ตรวจที่ service + RLS) */
export default async function AccountLayout({ children }: { children: ReactNode }) {
    const [actor, settings] = await Promise.all([requireActor("/account"), getSettings()]);
    return (
        <div className="container-page flex flex-wrap gap-8 pb-10 pt-8">
            <AccountNav hidden={hiddenAccountSections(settings.features)} showBackOffice={canAccessBackOffice(actor)} />
            <div className="min-w-0 flex-[999_1_560px]">{children}</div>
        </div>
    );
}
