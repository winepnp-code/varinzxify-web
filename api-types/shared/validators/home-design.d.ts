import { z } from 'zod';
export declare const HOME_TEMPLATES: readonly ['lavender', 'mint', 'berry', 'rose', 'pastel-sidebar'];
export declare const HOME_DESIGN_BLOCKS: readonly ['quick_actions', 'categories', 'apps', 'games', 'fonts'];
export declare const homeDesignSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    template: z.ZodLiteral<"original">;
}, z.core.$strict>, z.ZodObject<{
    template: z.ZodEnum<{
        berry: "berry";
        lavender: "lavender";
        mint: "mint";
        "pastel-sidebar": "pastel-sidebar";
        rose: "rose";
    }>;
    primary: z.ZodOptional<z.ZodString>;
    accent: z.ZodOptional<z.ZodString>;
    background: z.ZodOptional<z.ZodString>;
    font: z.ZodOptional<z.ZodEnum<{
        kanit: "kanit";
        prompt: "prompt";
        store: "store";
    }>>;
    card: z.ZodOptional<z.ZodEnum<{
        compact: "compact";
        cover: "cover";
        standard: "standard";
    }>>;
    blocks: z.ZodOptional<z.ZodArray<z.ZodEnum<{
        apps: "apps";
        categories: "categories";
        fonts: "fonts";
        games: "games";
        quick_actions: "quick_actions";
    }>>>;
}, z.core.$strict>], "template">;
export type HomeDesign = z.infer<typeof homeDesignSchema>;
export type HomeTemplate = (typeof HOME_TEMPLATES)[number];
export type HomeDesignBlock = (typeof HOME_DESIGN_BLOCKS)[number];
