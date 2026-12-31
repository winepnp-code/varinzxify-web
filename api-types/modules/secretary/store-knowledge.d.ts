import { channelService } from '../channels/channel.service';
import type { ProductDetail, ProductListItem } from '../products/types/product.type';
import type { StoreSettings } from '../settings/types/settings.type';
/** หน้าเว็บที่ AI พาลูกค้าไปได้ (นอกเหนือจากหน้าสินค้าที่ขายอยู่) ต้องไม่มี /admin */
export declare const PAGES: Record<string, string>;
type On = (key: keyof StoreSettings['features']) => boolean;
export declare const openPages: (on: On) => {
    [k: string]: string;
};
/** บรรทัดคู่มือที่อ้างหน้าที่ปิดอยู่ถูกตัดทั้งบรรทัด */
export declare const howTo: (on: On) => string[];
/** ข้อความที่ร้านเขียน → บรรทัดเดียว ตัดความยาว และตัดชื่อผู้ให้บริการเบื้องหลังออก */
export declare const publicText: (value: unknown, max?: number) => string;
type Channels = Awaited<ReturnType<typeof channelService.list>>['items'];
/** ลิงก์หน้าสินค้า · ช่องทางขายปิดอยู่ = null (ไม่บอก AI ว่ามี) — กติกาเดียวกับ store-guide.ts */
export declare function productHref(p: {
    kind: string;
    slug: string;
}, channels: Channels): string | null;
/** 1 บรรทัดต่อสินค้า เฉพาะช่องที่เห็นบนการ์ดสินค้า */
export declare function productLine(p: ProductListItem, href: string): string;
/** รายละเอียดสินค้า 1 ตัว: บอกได้แค่ "พร้อมขาย/หมด" ไม่บอกจำนวน */
export declare function productDetail(p: ProductDetail, href: string): string;
/** ความรู้รวมของร้าน (แคช 2 นาที ใช้ร่วมกันทุกคน จึงห้ามมีข้อมูลของลูกค้ารายใดเลย) */
export declare function storeKnowledge(): Promise<{
    text: string;
    links: Record<string, string>;
    products: {
        name: string;
        slug: string;
        href: string;
    }[];
}>;
export {};
