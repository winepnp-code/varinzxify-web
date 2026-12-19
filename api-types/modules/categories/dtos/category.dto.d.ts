import { z } from 'zod';
export declare const categoryUpsert: z.ZodObject<{
    slug: z.ZodString;
    name: z.ZodString;
    kind: z.ZodDefault<z.ZodEnum<{
        app: "app";
        game: "game";
    }>>;
    icon: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    image_path: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    sort: z.ZodDefault<z.ZodNumber>;
    active: z.ZodDefault<z.ZodBoolean>;
}, z.core.$strip>;
export declare const categoryCreate: z.ZodObject<{
    name: z.ZodString;
    slug: z.ZodString;
    kind: z.ZodDefault<z.ZodEnum<{
        app: "app";
        bill: "bill";
        card: "card";
        font: "font";
        game: "game";
        mobile: "mobile";
    }>>;
    parent_id: z.ZodDefault<z.ZodNullable<z.ZodString>>;
}, z.core.$strip>;
export declare const categoryMove: z.ZodObject<{
    parent_id: z.ZodNullable<z.ZodString>;
}, z.core.$strip>;
export declare const categoryReorder: z.ZodObject<{
    ids: z.ZodArray<z.ZodString>;
    featured: z.ZodDefault<z.ZodBoolean>;
}, z.core.$strip>;
export declare const categoryFlags: z.ZodObject<{
    featured: z.ZodOptional<z.ZodBoolean>;
    discount_percent: z.ZodOptional<z.ZodNumber>;
}, z.core.$strip>;
export type CategoryCreate = z.infer<typeof categoryCreate>;
export type CategoryFlags = z.infer<typeof categoryFlags>;
