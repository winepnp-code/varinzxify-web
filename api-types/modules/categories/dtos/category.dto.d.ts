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
