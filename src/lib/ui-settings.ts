import type { UiSettings } from "@api/modules/settings/types/settings.type";

/**
 * ค่าตั้ง "หน้าตา & การเคลื่อนไหว" (setting key = "ui")
 * ที่มา: API /settings → getSettings() (lib/data.ts) → layout.tsx → UiProvider
 * แก้ได้ที่หลังบ้าน /admin/settings/ui (components/features/admin/ui-editor.tsx)
 * ใช้ได้ทั้งฝั่งเซิร์ฟเวอร์และเบราว์เซอร์ (ไม่มีโค้ดเฉพาะฝั่งใดฝั่งหนึ่ง)
 */
export type { UiSettings };

/** ค่าเริ่มต้น: ต้องตรงกับ settingSchemas.ui ฝั่ง API */
export const DEFAULT_UI: UiSettings = {
    loader: "orbit",
    toast_position: "top",
    toast_duration: 4000,
    motion: "full",
    button_effect: "classic",
    check_effect: "native",
    menu_icon: "classic",
    menu_motion: "slide",
    route_progress: true,
    overlay_blur: true,
    floating_desktop: true,
    floating_mobile: true,
    floating_hide: true,
    tab_bar: "classic",
};

/** เติมค่าที่ขาดด้วยค่าเริ่มต้น (ร้านเก่าที่ยังไม่มีแถว ui หรือมีช่องไม่ครบ) */
export function normalizeUi(ui: Partial<UiSettings> | null | undefined): UiSettings {
    return { ...DEFAULT_UI, ...(ui ?? {}) };
}
