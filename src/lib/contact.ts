import type { ContactChannel, ContactType } from "@api/modules/settings/types/settings.type";

export type { ContactChannel, ContactType };

/** ชื่อและคำอธิบายของแต่ละช่องทาง (หลังบ้านใช้เลือก, หน้าร้านใช้แสดง) */
export const CONTACT_META: Record<ContactType, { label: string; icon: string; placeholder: string }> = {
    line: { label: "LINE", icon: "brand:line", placeholder: "@ไลน์ร้าน หรือ https://line.me/R/ti/p/@..." },
    facebook: { label: "Facebook", icon: "brand:facebook", placeholder: "https://facebook.com/..." },
    messenger: { label: "Messenger", icon: "brand:messenger", placeholder: "https://m.me/..." },
    instagram: { label: "Instagram", icon: "brand:instagram", placeholder: "https://instagram.com/..." },
    tiktok: { label: "TikTok", icon: "brand:tiktok", placeholder: "https://tiktok.com/@..." },
    discord: { label: "Discord", icon: "brand:discord", placeholder: "https://discord.gg/..." },
    telegram: { label: "Telegram", icon: "brand:telegram", placeholder: "https://t.me/..." },
    x: { label: "X (Twitter)", icon: "brand:x", placeholder: "https://x.com/..." },
    youtube: { label: "YouTube", icon: "brand:youtube", placeholder: "https://youtube.com/@..." },
    phone: { label: "โทรศัพท์", icon: "phone", placeholder: "0812345678" },
    email: { label: "อีเมล", icon: "mail", placeholder: "support@example.com" },
    website: { label: "เว็บไซต์", icon: "globe", placeholder: "https://..." },
    custom: { label: "อื่น ๆ", icon: "link", placeholder: "https://..." },
};

/** ลิงก์ที่กดแล้วเปิดช่องทางนั้นได้จริง */
export function channelHref(c: Pick<ContactChannel, "type" | "value">): string {
    const v = c.value.trim();
    if (c.type === "phone") return `tel:${v.replace(/[^\d+]/g, "")}`;
    if (c.type === "email") return v.startsWith("mailto:") ? v : `mailto:${v}`;
    if (c.type === "line" && !/^https?:\/\//.test(v))
        return `https://line.me/R/ti/p/${encodeURIComponent(v.startsWith("@") ? v : `@${v}`)}`;
    return /^https?:\/\//.test(v) ? v : `https://${v}`;
}

type Legacy = {
    channels?: ContactChannel[];
    line_oa?: string | null;
    line_url?: string | null;
    email?: string | null;
    facebook?: string | null;
    instagram?: string | null;
    tiktok?: string | null;
};

/** ช่องทางที่เปิดใช้ (รองรับค่ารูปแบบเดิม line_url/facebook/... ที่ยังไม่ได้ย้ายมาเป็นรายการ) */
export function contactChannels(contact: Legacy | null | undefined): ContactChannel[] {
    if (!contact) return [];
    if (contact.channels?.length) return contact.channels.filter((c) => c.enabled !== false);
    const out: ContactChannel[] = [];
    const add = (type: ContactType, value: string | null | undefined, label = CONTACT_META[type].label) => {
        if (value && !value.startsWith("[")) out.push({ type, label, value, enabled: true });
    };
    add("line", contact.line_url ?? contact.line_oa, contact.line_oa ? `LINE ${contact.line_oa}` : "LINE");
    add("facebook", contact.facebook);
    add("instagram", contact.instagram);
    add("tiktok", contact.tiktok);
    add("email", contact.email);
    return out;
}
