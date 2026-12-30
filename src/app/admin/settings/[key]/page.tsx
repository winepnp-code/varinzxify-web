import { notFound, redirect } from "next/navigation";

import AuthProvidersEditor from "@/components/features/admin/auth-providers-editor";
import ChannelsEditor from "@/components/features/admin/channels-editor";
import ContactEditor from "@/components/features/admin/contact-editor";
import EffectsEditor from "@/components/features/admin/effects-editor";
import FeaturesEditor from "@/components/features/admin/features-editor";
import HeroBannerEditor from "@/components/features/admin/hero-banner-editor";
import HomeDesignEditor from "@/components/features/admin/home-design-editor";
import MusicEditor from "@/components/features/admin/music-editor";
import SettingForm from "@/components/features/admin/setting-form";
import StorefrontHub from "@/components/features/admin/storefront-hub";
import { SETTING_META } from "@/components/features/admin/settings-meta";
import DiscordAlert from "@/components/features/admin/discord-alert";
import TelegramTest from "@/components/features/admin/telegram-test";
import ThemeEditor from "@/components/features/admin/theme-editor";
import UiEditor from "@/components/features/admin/ui-editor";
import { PreviewPlacement } from "@/components/features/admin/admin-preview";
import { SETTING_DESTINATIONS } from "@/components/features/admin/preview-destinations";
import { AdminHeader } from "@/components/features/admin/ui";
import { adminApi, premiumApi } from "@/lib/api/endpoints";
import { getContent, getSections, getSettings } from "@/lib/data";
import { publicImageUrl } from "@/lib/storage-url";
import { homeChannel, topupClosed } from "@/lib/channels";
import { isOn } from "@/lib/features";
import { requireStaff } from "@/lib/auth";
import { connectedProviders } from "@/lib/supabase/providers";
import { parseHomeDesign } from "@/lib/home-design";
import { normalizeTheme } from "@/lib/theme";
import { isSettingKey, settingPermission } from "@/lib/validators/access";

/** เว็บเช่า: ตัดช่องแจ้งเตือนเรื่องเติมเกม/wePAY ออกจากฟอร์ม Telegram */
const WEPAY_ALERTS = ["on_order_game", "on_game_review", "on_wepay_balance"];
function withoutWepay(meta: (typeof SETTING_META)[string], closed: boolean) {
    if (!closed || !meta.fields.on_wepay_balance) return meta;
    return { ...meta, fields: Object.fromEntries(Object.entries(meta.fields).filter(([k]) => !WEPAY_ALERTS.includes(k))) };
}

export default async function AdminSettingKey({ params }: { params: Promise<{ key: string }> }) {
    const { key } = await params;
    if (!isSettingKey(key) || !SETTING_META[key]) notFound();
    // เรื่องเงินรวมอยู่ที่ศูนย์การเงินหน้าเดียว (ลิงก์เดิมยังใช้ได้)
    if (key === "payment_info") redirect("/admin/money#accounts");
    // ตั้งค่าใบกำกับภาษีอยู่ในหน้าภาษีหน้าเดียว
    if (key === "tax") redirect("/admin/tax?tab=settings");
    const actor = await requireStaff(settingPermission(key));
    const closed = topupClosed(await getSettings()); // เว็บเช่าไม่มี wePAY
    if (closed && key === "game_topup") notFound();
    const value = (await adminApi.setting(key)) as Record<string, unknown>;
    const meta = withoutWepay(SETTING_META[key]!, closed);
    const home = key === "home_text" ? await loadHomeContext() : undefined;
    const [telegram, discord] =
        key === "telegram" ? await Promise.all([premiumApi.telegramToken(), premiumApi.discordAlert()]) : [];
    const editor =
        key === "home_design" ? (
            await homeDesignEditor(value)
        ) : key === "theme" ? (
            <ThemeEditor value={value} store={await themeStore()} />
        ) : key === "auth_providers" ? (
            <AuthProvidersEditor
                value={value as Partial<{ google: boolean; discord: boolean; facebook: boolean }>}
                connected={await connectedProviders()}
            />
        ) : key === "effects" ? (
            <EffectsEditor value={value} theme={(await getSettings()).theme} />
        ) : key === "features" ? (
            <FeaturesEditor value={value as Record<string, boolean>} />
        ) : key === "contact" ? (
            <ContactEditor value={value} />
        ) : key === "channels" ? (
            // ช่องทางขาย / โหมดหน้าเว็บ: เปิดปิด + เลือกหน้าแรก (components/features/admin/channels-editor.tsx)
            <ChannelsEditor
                value={value}
                walletOn={isOn((await getSettings()).features, "wallet")}
                features={(await getSettings()).features}
                closed={(await getSettings()).closed_channels}
            />
        ) : key === "music" ? (
            // เพลงประจำร้าน: ไฟล์เสียง (เครื่องดนตรี 6 แบบ) หรือ YouTube + พรีวิวกดเล่นได้ (components/features/admin/music-editor.tsx)
            <MusicEditor value={value as never} />
        ) : key === "home_text" ? (
            // แบนเนอร์หลัก: เลือกแบบ (คลาสสิก/สไลด์เห็นภาพข้างๆ/เต็มกว้าง) + พรีวิว (components/features/admin/hero-banner-editor.tsx)
            await heroEditor(value)
        ) : key === "ui" ? (
            // หน้าตา & การเคลื่อนไหว: ตัวโหลด, toast, overlay (components/features/admin/ui-editor.tsx)
            <UiEditor value={value} />
        ) : (
            <SettingForm settingKey={key} value={value} meta={meta} home={home} />
        );
    return (
        <div
            className={
                key === "home_design" ? "w-full" :
                key === "store" || key === "theme" || key === "ui" || key === "music" || key === "home_text"
                    ? "max-w-6xl"
                    : key === "contact" ||
                        key === "effects" ||
                        key === "features" ||
                        key === "channels"
                      ? "max-w-4xl"
                      : "max-w-2xl"
            }
        >
            <AdminHeader title={meta.title} subtitle={key === "store" ? "จัดการสิ่งที่ลูกค้าเห็นบนเว็บได้จากหน้านี้" : meta.hint} />
            {key === "store" ? (
                <>
                    <StorefrontHub permissions={actor.permissions} />
                    <section
                        id="store-identity"
                        className="max-w-3xl scroll-mt-24"
                        aria-labelledby="store-identity-title"
                    >
                        <h2 id="store-identity-title" className="mb-3 text-lg font-semibold">
                            ชื่อร้าน คำโปรย และโลโก้
                        </h2>
                        {editor}
                    </section>
                </>
            ) : (
                <>
                    {SETTING_DESTINATIONS[key] && <PreviewPlacement destinations={SETTING_DESTINATIONS[key]} />}
                    {telegram && (
                        <TelegramTest
                            initial={telegram}
                            chatId={String(value.chat_id ?? "")}
                            enabled={value.enabled === true}
                        />
                    )}
                    {discord && <DiscordAlert initial={discord} />}
                    {editor}
                </>
            )}
        </div>
    );
}

/** ชื่อร้าน + รูปโลโก้จริง สำหรับตัวอย่างแอนิเมชันโลโก้ในหน้าธีม (theme-editor.tsx) */
async function themeStore() {
    const { store } = await getSettings();
    return { name: store.name, logo: publicImageUrl(store.logo_path) };
}

async function homeDesignEditor(value: unknown) {
    const settings = await getSettings();
    return (
        <HomeDesignEditor
            initial={parseHomeDesign(value)}
            theme={normalizeTheme(settings.theme)}
            redirectLabel={homeChannel(settings)?.label}
        />
    );
}

/** หน้าแบนเนอร์หลัก: ส่งแบนเนอร์ hero ที่เปิดอยู่ไปพรีวิว + บอกว่าส่วน hero เปิดอยู่ไหม */
async function heroEditor(value: Record<string, unknown>) {
    const [{ banners }, sections] = await Promise.all([getContent(), getSections()]);
    return (
        <HeroBannerEditor
            value={value}
            slides={banners.filter((b) => b.placement === "hero")}
            sectionOn={sections.some((s) => s.key === "hero" && s.enabled)}
        />
    );
}

async function loadHomeContext() {
    const [{ banners }, sections, settings] = await Promise.all([getContent(), getSections(), getSettings()]);
    const hero = banners.find((banner) => banner.placement === "hero");
    return {
        visible: sections.some((section) => section.key === "hero" && section.enabled),
        title: hero?.title,
        subtitle: hero?.subtitle,
        buttonTarget: hero?.link,
        redirectLabel: homeChannel(settings)?.label,
    };
}
