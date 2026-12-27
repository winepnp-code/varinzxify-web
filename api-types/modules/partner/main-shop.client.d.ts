/** เว็บนี้ส่งงานเติมเกมไปร้านหลักไหม */
export declare const mainShopOn: () => boolean;
/** ร้านหลักตอบปฏิเสธ (มีคำตอบแน่นอน) · เน็ตหลุด/หมดเวลา/ตอบไม่ใช่ JSON จะเป็น Error ธรรมดา = ยังไม่รู้ผล */
export declare class MainShopError extends Error {
    readonly status: number;
    readonly code: string;
    constructor(status: number, code: string, message: string);
}
export declare const mainShop: {
    order: (key: string, body: {
        package: string;
        player_uid: string;
        player_server?: string;
        reference: string;
    }) => Promise<{
        id: string;
        status: "processing" | "refunded" | "succeeded" | "unpaid";
        amount_satang: number;
    }>;
    status: (id: string) => Promise<{
        id: string;
        status: "processing" | "refunded" | "succeeded" | "unpaid";
        amount_satang: number;
    }>;
    /** รหัสแพ็กเกจ → ราคาที่ร้านหลักเก็บจากเว็บเช่านี้ (= ทุนจริง) */
    costs(): Promise<Map<string, number>>;
};
