/** รายชื่อเอฟเฟคเทศกาล (ต้องตรงกับ EFFECTS ใน API settings.dto) */
export const EFFECT_LIST = [
    { key: "snow", label: "หิมะ", emoji: "❄️" },
    { key: "sakura", label: "ซากุระ", emoji: "🌸" },
    { key: "hearts", label: "หัวใจ", emoji: "💖" },
    { key: "fireworks", label: "พลุ", emoji: "🎆" },
    { key: "lanterns", label: "โคมแดง & เหรียญทอง", emoji: "🏮" },
    { key: "water", label: "สาดน้ำสงกรานต์", emoji: "💦" },
    { key: "krathong", label: "กระทง & โคมลอย", emoji: "🪷" },
    { key: "halloween", label: "ฮาโลวีน", emoji: "🎃" },
    { key: "confetti", label: "กระดาษสี", emoji: "🎉" },
    { key: "stars", label: "ดาวระยิบ", emoji: "✨" },
] as const;

export type EffectKey = (typeof EFFECT_LIST)[number]["key"];

export interface EffectsConfig {
    enabled: boolean;
    allow_customer: boolean;
    schedule: { effect: EffectKey; from: string; to: string; label: string }[];
}

export const DEFAULT_EFFECTS: EffectsConfig = { enabled: false, allow_customer: true, schedule: [] };

/** เทศกาลของวันนี้ตามตาราง (รองรับช่วงข้ามปี เช่น 12-28 → 01-03) */
export function scheduledEffect(config: EffectsConfig, now = new Date()) {
    const md = `${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    return (
        config.schedule.find((s) => (s.from <= s.to ? md >= s.from && md <= s.to : md >= s.from || md <= s.to)) ?? null
    );
}
