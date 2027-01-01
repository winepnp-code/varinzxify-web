import type { ReactNode } from "react";

import { type AccountCard, AccountNav } from "@/components/features/account/account-nav";
import { getAccountProfile } from "@/lib/account-profile";
import { channelOn } from "@/lib/channels";
import { accountApi } from "@/lib/api/endpoints";
import { canAccessBackOffice, requireActor } from "@/lib/auth";
import { demoMode, getSettings } from "@/lib/data";
import { hiddenAccountSections, isOn } from "@/lib/features";
import { avatarUrl } from "@/lib/storage-url";

/** Customer Dashboard — ลูกค้าเข้าถึงเฉพาะข้อมูลของตนเอง (ตรวจที่ service + RLS) */
export default async function AccountLayout({ children }: { children: ReactNode }) {
    const settings = await getSettings();
    // การ์ดโปรไฟล์เริ่มโหลดพร้อมการตรวจผู้ใช้ ไม่ต่อคิวกัน · ไม่มีสิทธิ์ = API ตอบ 401 และ requireActor พาไปล็อกอิน
    const card = demoMode ? null : loadCard(isOn(settings.features, "membership"));
    const actor = await requireActor("/account");
    return (
        // data-wide-page = ยืดเต็มตามความกว้างจอ (styles/globals.css)
        <div data-wide-page className="container-page flex flex-wrap gap-6 pb-10 pt-8 lg:flex-nowrap lg:items-start">
            <AccountNav
                hidden={[
                    ...hiddenAccountSections(settings.features, actor),
                    // คลังฟอนต์แสดงเมื่อเปิดช่องทางขายฟอนต์ (lib/channels.ts)
                    ...(channelOn(settings, "fonts") ? [] : ["fonts"]),
                ]}
                showBackOffice={canAccessBackOffice(actor)}
                card={
                    demoMode
                        ? null
                        : profileCard(
                              await card,
                              isOn(settings.features, "membership"),
                              actor.roles.includes("super_admin")
                                  ? "super_admin"
                                  : actor.roles.includes("admin")
                                    ? "admin"
                                    : null,
                          )
                }
            />
            <div className="min-w-0 flex-[999_1_560px]">{children}</div>
        </div>
    );
}

/** การ์ดโปรไฟล์ด้านบนเมนู → GET /me/profile + /memberships/current (โหลดไม่ได้ = ไม่แสดงการ์ด หน้าอื่นยังใช้ได้) */
const loadCard = (membership: boolean) =>
    Promise.all([getAccountProfile(), membership ? accountApi.membership() : null]).catch(() => null);

function profileCard(
    loaded: Awaited<ReturnType<typeof loadCard>>,
    membership: boolean,
    staffRole: AccountCard["staffRole"],
): AccountCard | null {
    if (!loaded) return null;
    const [p, vip] = loaded;
    const tier = membership ? { label: vip ? `สมาชิก ${vip.plan.name}` : "สมาชิกทั่วไป", vip: !!vip } : null;
    return {
        name: p.display_name || p.username || "สมาชิก",
        username: p.username,
        email: p.email,
        avatar: avatarUrl(p.avatar_path),
        staffRole,
        tier: staffRole && !vip ? null : tier,
    };
}
