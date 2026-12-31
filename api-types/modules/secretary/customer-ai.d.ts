import { type Provider } from './secretary-provider';
export type PageLink = {
    label: string;
    href: string;
};
export declare const REFUSAL: {
    answer: string;
    links: PageLink[];
};
export declare const asksInternal: (message: string) => boolean;
/** สินค้าที่ลูกค้าพูดถึง (ข้อความล่าสุดก่อน แล้วค่อยย้อนบทสนทนา) สูงสุด 3 ตัว */
export declare function mentioned<T extends {
    name: string;
}>(products: T[], message: string, previous: string[]): T[];
/** ตรวจคำตอบของโมเดล: ไม่ผ่าน = null · ผ่าน = ข้อความล้วน + ลิงก์ที่มีอยู่จริงบนหน้าร้าน */
export declare function safeReply(raw: string, pages: Record<string, string>, knownText: string): {
    answer: string;
    links: PageLink[];
} | null;
/** ถามโมเดล 1 ครั้ง (ผู้เรียกจัดการโควตา) · null = ใช้คู่มือร้านแทน */
export declare function askCustomerAi(provider: Exclude<Provider, 'guide'>, input: {
    message: string;
    previous: string[];
    persona: string;
}): Promise<{
    answer: string;
    links: PageLink[];
} | null>;
