import { AppIcon } from "./app-icon";

/** ไอคอนหมวดหมู่ (ชื่อเก็บใน categories.icon เลือกจากหลังบ้าน) */
export function CategoryIcon({ name, className }: { name: string | null; className?: string }) {
    return <AppIcon name={name} className={className} />;
}
