import type { ReactNode } from "react";

import { publicImageUrl } from "@/lib/storage-url";

/**
 * ชิ้นส่วนที่ใช้ร่วมกันของหน้าใบเสร็จ (account/receipts) ใบกำกับภาษี (account/tax-invoices) และหน้าตรวจสอบ (/verify)
 *   หน้าตาคู่กับ PDF: varinzxify-api/src/modules/invoices/document-pdf.ts
 */

export const money = (satang: number) =>
    (satang / 100).toLocaleString("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const documentDate = (iso: string) =>
    new Date(iso).toLocaleDateString("th-TH", { dateStyle: "long", timeZone: "Asia/Bangkok" });

/** โลโก้ร้านบนหน้าตรวจสอบเอกสาร /verify (ตัวใบเสร็จ/ใบกำกับไม่มีโลโก้ · ร้านยังไม่ตั้งโลโก้ = ไม่แสดง) */
export function DocumentLogo({ store }: { store: { name: string; logo_path: string | null } }) {
    const logo = publicImageUrl(store.logo_path);
    if (!logo) return null;
    // eslint-disable-next-line @next/next/no-img-element -- ใช้ตอนพิมพ์ด้วย ต้องเป็นรูปต้นฉบับ
    return <img src={logo} alt={store.name} className="h-14 w-auto max-w-28 shrink-0 object-contain" />;
}

/** ป้าย + ค่า 1 บรรทัด (ค่าว่าง = ไม่แสดง) */
export function Detail({ label, children }: { label: string; children: ReactNode }) {
    if (!children) return null;
    return (
        <div>
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="whitespace-pre-line break-words">{children}</dd>
        </div>
    );
}

type Seller = {
    seller_name: string;
    seller_tax_id: string;
    seller_branch: string;
    seller_address: string;
    seller_phone?: string;
    seller_email?: string;
};
export function SellerDetails({ seller }: { seller: Seller }) {
    return (
        <dl className="space-y-2 text-sm">
            <Detail label="ที่อยู่">{seller.seller_address}</Detail>
            <Detail label="เลขประจำตัวผู้เสียภาษี">
                {seller.seller_tax_id && `${seller.seller_tax_id}${seller.seller_branch && ` (${seller.seller_branch})`}`}
            </Detail>
            <Detail label="โทร">
                {seller.seller_phone && <a href={`tel:${seller.seller_phone}`}>{seller.seller_phone}</a>}
            </Detail>
            <Detail label="อีเมล">
                {seller.seller_email && <a href={`mailto:${seller.seller_email}`}>{seller.seller_email}</a>}
            </Detail>
        </dl>
    );
}

/** QR ตรวจสอบเอกสาร → /verify/<id> */
export function VerifyQr({ verify }: { verify: { url: string; qr: string } }) {
    return (
        <a href={verify.url} className="flex items-center gap-4 text-sm">
            {/* พื้นขาวเสมอ ไม่งั้นโหมดมืดสแกนไม่ติด */}
            {/* eslint-disable-next-line @next/next/no-img-element -- data URL จาก API */}
            <img src={verify.qr} alt="QR ตรวจสอบเอกสาร" width={88} height={88} className="rounded-lg bg-white" />
            <span>
                <span className="block font-medium">สแกนเพื่อตรวจสอบเอกสาร</span>
                <span className="text-xs text-muted-foreground">ยืนยันว่าเอกสารนี้ออกโดยร้านจริง</span>
            </span>
        </a>
    );
}
