import { z } from 'zod';
import { type DeliveryTemplate } from './delivery-template';
export declare const inventoryRow: z.ZodObject<{
    secret: z.ZodString;
    account_expires_at: z.ZodOptional<z.ZodISODate>;
}, z.core.$strip>;
export declare const inventoryImport: z.ZodObject<{
    variant_id: z.ZodUUID;
    batch_label: z.ZodOptional<z.ZodString>;
    rows: z.ZodArray<z.ZodUnion<readonly [z.ZodObject<{
        fields: z.ZodRecord<z.ZodString, z.ZodString>;
        account_expires_at: z.ZodOptional<z.ZodISODate>;
    }, z.core.$strip>, z.ZodObject<{
        secret: z.ZodString;
        account_expires_at: z.ZodOptional<z.ZodISODate>;
    }, z.core.$strip>]>>;
}, z.core.$strip>;
export type InventoryImportInput = z.input<typeof inventoryImport>;
export declare function parseStructuredInventoryCsv(text: string, template: DeliveryTemplate): InventoryImportInput['rows'];
/**
 * แปลง CSV (หัวคอลัมน์ secret[,account_expires_at]) เป็นแถว — รองรับค่าที่ครอบด้วย " และ "" ภายใน
 * ไม่ใช้ไลบรารีเพื่อลด dependency; ไฟล์ใหญ่กว่า 5,000 แถวให้แบ่งนำเข้า
 */
export declare function parseInventoryCsv(text: string): {
    rows: z.infer<typeof inventoryRow>[];
    errors: {
        line: number;
        message: string;
    }[];
};
