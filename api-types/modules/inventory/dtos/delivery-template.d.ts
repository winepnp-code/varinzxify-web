import { z } from 'zod';
export declare const fieldKey: z.ZodString;
export declare const deliveryTemplate: z.ZodObject<{
    fields: z.ZodArray<z.ZodObject<{
        key: z.ZodString;
        label: z.ZodString;
        required: z.ZodBoolean;
    }, z.core.$strip>>;
    text: z.ZodString;
}, z.core.$strip>;
export type DeliveryTemplate = z.infer<typeof deliveryTemplate>;
export declare const deliveryFields: z.ZodRecord<z.ZodString, z.ZodString>;
export declare function formatDelivery(template: DeliveryTemplate, values: z.infer<typeof deliveryFields>): {
    version: number;
    fields: {
        label: string;
        value: string;
    }[];
    text: string;
};
export declare const storedDelivery: z.ZodObject<{
    version: z.ZodLiteral<1>;
    fields: z.ZodArray<z.ZodObject<{
        label: z.ZodString;
        value: z.ZodString;
    }, z.core.$strip>>;
    text: z.ZodString;
}, z.core.$strip>;
