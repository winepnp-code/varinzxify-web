import { notFound } from "next/navigation";

import ChannelsEditor from "@/components/features/admin/channels-editor";
import ContactEditor from "@/components/features/admin/contact-editor";
import EffectsEditor from "@/components/features/admin/effects-editor";
import FeaturesEditor from "@/components/features/admin/features-editor";
import PaymentInfoEditor from "@/components/features/admin/payment-info-editor";
import SettingForm from "@/components/features/admin/setting-form";
import { SETTING_META } from "@/components/features/admin/settings-meta";
import ThemeEditor from "@/components/features/admin/theme-editor";
import UiEditor from "@/components/features/admin/ui-editor";
import { AdminHeader } from "@/components/features/admin/ui";
import { adminApi } from "@/lib/api/endpoints";
import { getSettings } from "@/lib/data";
import { isOn } from "@/lib/features";
import { requireStaff } from "@/lib/auth";
import { isSettingKey, settingPermission } from "@/lib/validators/access";

export default async function AdminSettingKey({ params }: { params: Promise<{ key: string }> }) {
    const { key } = await params;
    if (!isSettingKey(key) || !SETTING_META[key]) notFound();
    await requireStaff(settingPermission(key));
    const value = (await adminApi.setting(key)) as Record<string, unknown>;
    const meta = SETTING_META[key]!;
    const editor =
        key === "theme" ? (
            <ThemeEditor value={value} />
        ) : key === "effects" ? (
            <EffectsEditor value={value} />
        ) : key === "features" ? (
            <FeaturesEditor value={value as Record<string, boolean>} />
        ) : key === "contact" ? (
            <ContactEditor value={value} />
        ) : key === "payment_info" ? (
            // บัญชีรับโอน + ไอคอนธนาคาร + โน้ตสลิป (components/features/admin/payment-info-editor.tsx)
            <PaymentInfoEditor value={value as never} />
        ) : key === "channels" ? (
            // ช่องทางขาย / โหมดหน้าเว็บ: เปิดปิด + เลือกหน้าแรก (components/features/admin/channels-editor.tsx)
            <ChannelsEditor value={value} walletOn={isOn((await getSettings()).features, "wallet")} />
        ) : key === "ui" ? (
            // หน้าตา & การเคลื่อนไหว: ตัวโหลด, toast, overlay (components/features/admin/ui-editor.tsx)
            <UiEditor value={value} />
        ) : (
            <SettingForm settingKey={key} value={value} meta={meta} />
        );
    return (
        <div
            className={
                key === "theme" || key === "ui"
                    ? "max-w-6xl"
                    : key === "contact" ||
                        key === "effects" ||
                        key === "features" ||
                        key === "payment_info" ||
                        key === "channels"
                      ? "max-w-4xl"
                      : "max-w-2xl"
            }
        >
            <AdminHeader title={meta.title} subtitle={meta.hint} />
            {editor}
        </div>
    );
}
