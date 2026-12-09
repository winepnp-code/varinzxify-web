/** รายชื่อเอฟเฟคเทศกาล (ต้องตรงกับ EFFECTS ใน API settings.dto) */
export const EFFECT_LIST = [
    { key: "snow", label: "หิมะ" },
    { key: "sakura", label: "ซากุระ" },
    { key: "hearts", label: "หัวใจ" },
    { key: "fireworks", label: "พลุ" },
    { key: "lanterns", label: "โคมแดง" },
    { key: "water", label: "สาดน้ำสงกรานต์" },
    { key: "krathong", label: "กระทง" },
    { key: "halloween", label: "ฮาโลวีน" },
    { key: "confetti", label: "กระดาษสี" },
    { key: "stars", label: "ดาวระยิบ" },
] as const;

export type EffectKey = (typeof EFFECT_LIST)[number]["key"];

export interface EffectsConfig {
    enabled: boolean;
    allow_customer: boolean;
    manual_effect?: EffectKey | null;
    schedule: { effect: EffectKey; from: string; to: string; label: string }[];
}

export const DEFAULT_EFFECTS: EffectsConfig = { enabled: false, allow_customer: true, schedule: [] };

const shopDate = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Bangkok", month: "2-digit", day: "2-digit" });

/** เทศกาลของวันนี้ตามตาราง (รองรับช่วงข้ามปี เช่น 12-28 → 01-03) */
export function scheduledEffect(config: EffectsConfig, now = new Date()) {
    const md = shopDate.format(now).replace("/", "-");
    return (
        config.schedule.find((s) => (s.from <= s.to ? md >= s.from && md <= s.to : md >= s.from || md <= s.to)) ?? null
    );
}
