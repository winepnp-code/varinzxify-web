import type { LowStockItem } from './types/inventory.type';
export declare const inventoryRepository: {
    insertMany(rows: {
        variant_id: string;
        secret_ciphertext: string;
        account_expires_at: string | null;
        batch_label: string | null;
        created_by: string;
    }[]): Promise<number>;
    lowStock(): Promise<LowStockItem[]>;
    /** ข้อมูลส่งมอบของ order item — ใช้หลังตรวจความเป็นเจ้าของแล้วเท่านั้น */
    deliveredFor(orderItemId: string): Promise<{
        item: {
            id: string;
            delivered_at: string | null;
            order: {
                user_id: string | null;
                email: string;
                status: string;
            };
            variant: {
                name: string;
                product: {
                    name: string;
                };
            };
        };
        secrets: {
            secret_ciphertext: string;
            account_expires_at: string | null;
            structured_delivery: boolean;
        }[];
    }>;
};
