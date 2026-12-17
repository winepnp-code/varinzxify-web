export declare const voice: (id: string) => string | undefined;
export declare function productQuery(message: string, previous: string[]): string;
/** ดึงข้อมูลสาธารณะตามช่องทางที่ร้านเปิด ไม่เดาราคาและจำนวนจากคำตอบของโมเดล */
export declare function storeGuide(message: string, previous: string[]): Promise<{
    answer: string;
    links: {
        label: string;
        href: string;
    }[];
} | null>;
