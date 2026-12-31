import type { GuideAudience } from "./types";

/**
 * หัวข้อคู่มือ (ชิปกรองบนหน้าคู่มือ) · รหัสต้องตรงกับ HELP_TOPICS ฝั่ง API (varinzxify-api/src/modules/help/dtos/help.dto.ts)
 * icon = ชื่อไอคอน lucide (components/ui/icon.tsx)
 */
export const TOPICS: Record<GuideAudience, { key: string; label: string; icon: string }[]> = {
    admin: [
        { key: "start", label: "เริ่มต้นร้าน", icon: "rocket" },
        { key: "sales", label: "ออเดอร์และการเงิน", icon: "receipt" },
        { key: "products", label: "สินค้าและสต๊อก", icon: "package" },
        { key: "channels", label: "บริการเฉพาะ", icon: "gamepad-2" },
        { key: "customers", label: "ลูกค้า", icon: "users" },
        { key: "storefront", label: "หน้าร้าน", icon: "store" },
        { key: "system", label: "ระบบและทีมงาน", icon: "settings" },
        { key: "integrations", label: "เชื่อมต่อภายนอก", icon: "link" },
    ],
    customer: [
        { key: "buy", label: "สั่งซื้อและรับสินค้า", icon: "shopping-cart" },
        { key: "topup", label: "เติมเงิน", icon: "wallet" },
        { key: "claim", label: "แจ้งปัญหาและเคลม", icon: "shield-check" },
        { key: "account", label: "บัญชีของฉัน", icon: "key-round" },
    ],
};

export const topicLabel = (audience: GuideAudience, key: string) =>
    TOPICS[audience].find((t) => t.key === key)?.label ?? key;
