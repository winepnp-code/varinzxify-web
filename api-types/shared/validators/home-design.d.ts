import { z } from 'zod';
export declare const HOME_TEMPLATES: readonly ['market', 'showcase', 'lavender', 'mint', 'berry', 'rose', 'pastel-sidebar'];
export declare const HOME_DESIGN_BLOCKS: readonly ['quick_actions', 'categories', 'apps', 'games', 'fonts'];
export declare const homeDesignSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    template: z.ZodLiteral<"original">;
}, z.core.$strict>, z.ZodObject<{
    template: z.ZodEnum<{
        berry: "berry";
        lavender: "lavender";
        market: "market";
        mint: "mint";
        "pastel-sidebar": "pastel-sidebar";
        rose: "rose";
        showcase: "showcase";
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
        purchase: "purchase";
        standard: "standard";
    }>>;
    items: z.ZodOptional<z.ZodNumber>;
    deals: z.ZodOptional<z.ZodNumber>;
    signup_image_path: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    signup_title: z.ZodOptional<z.ZodString>;
    signup_text: z.ZodOptional<z.ZodString>;
    topbar: z.ZodOptional<z.ZodArray<z.ZodObject<{
        label: z.ZodString;
        href: z.ZodUnion<readonly [z.ZodLiteral<"">, z.ZodString]>;
    }, z.core.$strict>>>;
    topbar_right: z.ZodOptional<z.ZodArray<z.ZodObject<{
        label: z.ZodString;
        href: z.ZodUnion<readonly [z.ZodLiteral<"">, z.ZodString]>;
    }, z.core.$strict>>>;
    header: z.ZodOptional<z.ZodEnum<{
        bar: "bar";
        stack: "stack";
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
