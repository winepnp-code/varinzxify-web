import Link from "next/link";

import { secretaryApi } from "@/lib/api/endpoints";
import { getActor } from "@/lib/auth";
import { demoMode, getSettings } from "@/lib/data";
import { isOn } from "@/lib/features";

import SecretaryChat from "./chat";

export default async function CustomerSecretary({ page }: { page: "/support" | "/faq" }) {
    if (demoMode) return null;
    const [config, actor, settings] = await Promise.all([
        secretaryApi.customer().catch(() => null),
        getActor(),
        getSettings(),
    ]);
    if (!config?.enabled) return null;

    return (
        // @container: กล่องแชตกว้างพอ → ตัวละครอยู่ซ้าย ช่องพิมพ์อยู่ขวา (chat.tsx)
        <div className="@container mb-5">
            {actor ? (
                <SecretaryChat
                    name={config.name}
                    canAskAi={config.ai}
                    external={config.external}
                    dailyLimit={config.user_daily_limit}
                    supportHref={
                        isOn(settings.features, "support")
                            ? page === "/support"
                                ? "#support-form"
                                : "/support"
                            : undefined
                    }
                />
            ) : (
                <Link
                    className="block rounded-xl border border-border bg-card p-4 text-sm font-medium text-primary"
                    href="/login?next=%2Ffaq"
                >
                    เข้าสู่ระบบเพื่อคุยกับผู้ช่วย
                </Link>
            )}
        </div>
    );
}
