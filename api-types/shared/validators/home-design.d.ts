import { z } from 'zod';
export declare const HOME_TEMPLATES: readonly ['market', 'showcase', 'giftbox', 'bento', 'picks', 'stage', 'digital', 'lavender', 'mint', 'berry', 'rose', 'pastel-sidebar'];
export declare const HOME_DESIGN_BLOCKS: readonly ['quick_actions', 'categories', 'promos', 'apps', 'games', 'fonts', 'mobile', 'cards', 'bills', 'line-stickers', 'discord-gifts', 'topup', 'ready', 'popular', 'newest', 'deals', 'featured'];
export declare const HOME_CHANNEL_TILES: readonly ['apps', 'games', 'fonts', 'mobile', 'cards', 'bills', 'line-stickers', 'discord-gifts', 'topup'];
export declare const HOME_ARTS: readonly ['giftbox', 'foxphone', 'cakestand', 'cinema', 'music', 'work', 'fonts', 'foxtablet', 'foxbox', 'foxlaptop', 'foxwave', 'store', 'party', 'games', 'foxcrown', 'vip', 'rewards'];
export declare const homeDesignSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    template: z.ZodLiteral<"original">;
}, z.core.$strict>, z.ZodObject<{
    template: z.ZodEnum<{
        bento: "bento";
        berry: "berry";
        digital: "digital";
        giftbox: "giftbox";
        lavender: "lavender";
        market: "market";
        mint: "mint";
        "pastel-sidebar": "pastel-sidebar";
        picks: "picks";
        rose: "rose";
        showcase: "showcase";
        stage: "stage";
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
    blocks: z.ZodOptional<z.ZodArray<z.ZodUnion<readonly [z.ZodEnum<{
        apps: "apps";
        bills: "bills";
        cards: "cards";
        categories: "categories";
        deals: "deals";
        "discord-gifts": "discord-gifts";
        featured: "featured";
        fonts: "fonts";
        games: "games";
        "line-stickers": "line-stickers";
        mobile: "mobile";
        newest: "newest";
        popular: "popular";
        promos: "promos";
        quick_actions: "quick_actions";
        ready: "ready";
        topup: "topup";
    }>, z.ZodString]>>>;
    tiles: z.ZodOptional<z.ZodArray<z.ZodUnion<readonly [z.ZodEnum<{
        apps: "apps";
        bills: "bills";
        cards: "cards";
        "discord-gifts": "discord-gifts";
        fonts: "fonts";
        games: "games";
        "line-stickers": "line-stickers";
        mobile: "mobile";
        topup: "topup";
    }>, z.ZodString]>>>;
    hero: z.ZodOptional<z.ZodEnum<{
        banners: "banners";
        starter: "starter";
    }>>;
    hero_art: z.ZodOptional<z.ZodEnum<{
        cakestand: "cakestand";
        cinema: "cinema";
        fonts: "fonts";
        foxbox: "foxbox";
        foxcrown: "foxcrown";
        foxlaptop: "foxlaptop";
        foxphone: "foxphone";
        foxtablet: "foxtablet";
        foxwave: "foxwave";
        games: "games";
        giftbox: "giftbox";
        music: "music";
        party: "party";
        rewards: "rewards";
        store: "store";
        vip: "vip";
        work: "work";
    }>>;
}, z.core.$strict>], "template">;
export type HomeDesign = z.infer<typeof homeDesignSchema>;
export type HomeTemplate = (typeof HOME_TEMPLATES)[number];
export type HomeDesignBlock = (typeof HOME_DESIGN_BLOCKS)[number];
export type HomeArt = (typeof HOME_ARTS)[number];
