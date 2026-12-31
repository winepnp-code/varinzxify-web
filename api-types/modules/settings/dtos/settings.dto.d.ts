import { z } from 'zod';
export type EffectsSettings = z.infer<typeof settingSchemas.effects>;
/** ช่องทางติดต่อที่รองรับ (ไอคอนแบรนด์ฝั่งเว็บ) */
export declare const CONTACT_TYPES: readonly ['line', 'facebook', 'messenger', 'instagram', 'tiktok', 'discord', 'telegram', 'x', 'youtube', 'phone', 'email', 'website', 'custom'];
/**
 * ธนาคาร/วอลเล็ตที่แอดมินเลือกได้ในบัญชีรับเงิน → ไอคอนและชื่อไทยอยู่ฝั่งเว็บ
 * (varinzxify-client/src/lib/banks.ts) ต้องมีรหัสครบเท่ากัน
 */
export declare const BANK_CODES: readonly ['kbank', 'scb', 'bbl', 'ktb', 'bay', 'ttb', 'gsb', 'baac', 'ghb', 'uob', 'cimb', 'kkp', 'lhb', 'tisco', 'icbc', 'ibank', 'tcrb', 'promptpay', 'truemoney', 'other'];
/** เอฟเฟคเทศกาลที่หน้าเว็บวาดได้ */
export declare const EFFECTS: readonly ['snow', 'christmas_tree', 'sakura', 'hearts', 'fireworks', 'lanterns', 'water', 'krathong', 'halloween', 'confetti', 'stars', 'bows', 'butterflies', 'bubbles', 'flowers', 'pets', 'moon', 'clouds', 'royal', 'mix', 'heart_pulse', 'cats', 'rabbits', 'bears', 'paws', 'bubble_burst', 'foxes', 'coins'];
/** ลายพื้นหลังจาง ๆ หลังเนื้อหาหน้าร้าน (effects.background) → varinzxify-client/src/components/effects/store-pattern.tsx */
export declare const BACKGROUND_PATTERNS: readonly ['dots', 'hearts', 'stars', 'flowers', 'paws', 'foxes', 'clouds', 'bows', 'snow', 'royal'];
/** ตำแหน่ง toast และระดับการเคลื่อนไหว (ใช้ใน setting key "ui") */
export declare const TOAST_POSITIONS: readonly ['top', 'bottom', 'top-right', 'bottom-right'];
export declare const MOTION_LEVELS: readonly ['full', 'calm', 'off'];
/** แบบแบนเนอร์หลักหน้าแรก (setting "home_text".hero_style) */
export declare const HERO_STYLES: readonly ['classic', 'carousel', 'fullwidth'];
/** แบบแอนิเมชันโลโก้หัวเว็บ: 01 เผยซ้ายไปขวา · 02 ทีละตัวอักษร · 03 แสงวิ่งผ่าน (theme.logo_anim.style) */
export declare const LOGO_ANIM_STYLES: readonly ['mask', 'letters', 'sweep'];
export declare const BUTTON_EFFECTS: readonly ['classic', 'lift', 'shine', 'press', 'trace', 'icon', 'tint', 'pulse'];
export declare const CHECK_EFFECTS: readonly ['native', 'rounded', 'outline', 'bounce'];
export declare const MENU_ICONS: readonly ['classic', 'cross', 'offset', 'compact'];
export declare const MENU_MOTIONS: readonly ['slide', 'fold', 'pop', 'stagger'];
/** แถบเมนูล่างมือถือ: classic = แบบเดิม · matte = ทึบ · glass = กระจก (2 แบบหลังมีวงกลมลอยในรอยเว้า) */
export declare const TAB_BARS: readonly ['classic', 'matte', 'glass'];
/** กล่องเพลงประจำร้าน (setting key "music") → หน้าเว็บ components/music/ (MusicDock) */
export declare const MUSIC_POSITIONS: readonly ['bottom-left', 'bottom-right'];
/**
 * แหล่งเพลง: file = ลิงก์ไฟล์เสียงโดยตรง (MP3/OGG ไม่มีวิดีโอ) · youtube = รายการ YouTube (วิดีโอเด้งตอนเล่น)
 * melody = เมโลดี้ในตัว (เว็บสร้างเสียงเองด้วย Web Audio ไม่ต้องมีลิงก์) ← components/music/melodies.ts
 */
export declare const MUSIC_SOURCES: readonly ['file', 'youtube', 'melody'];
/** หน้าที่แสดงกล่องเพลง: ทุกหน้า / หน้าแรก / หน้าสินค้า+หมวดหมู่ */
export declare const MUSIC_PAGES: readonly ['all', 'home', 'shop'];
export declare const settingSchemas: {
    readonly home_design: z.ZodDiscriminatedUnion<[z.ZodObject<{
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
    readonly auth_providers: z.ZodObject<{
        google: z.ZodDefault<z.ZodBoolean>;
        discord: z.ZodDefault<z.ZodBoolean>;
        facebook: z.ZodDefault<z.ZodBoolean>;
    }, z.core.$strip>;
    readonly ui: z.ZodObject<{
        loader: z.ZodDefault<z.ZodString>;
        toast_position: z.ZodDefault<z.ZodEnum<{
            bottom: "bottom";
            "bottom-right": "bottom-right";
            top: "top";
            "top-right": "top-right";
        }>>;
        toast_duration: z.ZodDefault<z.ZodNumber>;
        motion: z.ZodDefault<z.ZodEnum<{
            calm: "calm";
            full: "full";
            off: "off";
        }>>;
        button_effect: z.ZodDefault<z.ZodEnum<{
            classic: "classic";
            icon: "icon";
            lift: "lift";
            press: "press";
            pulse: "pulse";
            shine: "shine";
            tint: "tint";
            trace: "trace";
        }>>;
        check_effect: z.ZodDefault<z.ZodEnum<{
            bounce: "bounce";
            native: "native";
            outline: "outline";
            rounded: "rounded";
        }>>;
        menu_icon: z.ZodDefault<z.ZodEnum<{
            classic: "classic";
            compact: "compact";
            cross: "cross";
            offset: "offset";
        }>>;
        menu_motion: z.ZodDefault<z.ZodEnum<{
            fold: "fold";
            pop: "pop";
            slide: "slide";
            stagger: "stagger";
        }>>;
        route_progress: z.ZodDefault<z.ZodBoolean>;
        overlay_blur: z.ZodDefault<z.ZodBoolean>;
        floating_desktop: z.ZodDefault<z.ZodBoolean>;
        floating_mobile: z.ZodDefault<z.ZodBoolean>;
        floating_hide: z.ZodDefault<z.ZodBoolean>;
        tab_bar: z.ZodDefault<z.ZodEnum<{
            classic: "classic";
            glass: "glass";
            matte: "matte";
        }>>;
    }, z.core.$strip>;
    readonly music: z.ZodObject<{
        enabled: z.ZodDefault<z.ZodBoolean>;
        source: z.ZodDefault<z.ZodEnum<{
            file: "file";
            melody: "melody";
            youtube: "youtube";
        }>>;
        audio_url: z.ZodDefault<z.ZodNullable<z.ZodURL>>;
        audio_title: z.ZodDefault<z.ZodString>;
        instrument: z.ZodDefault<z.ZodString>;
        floating_notes: z.ZodDefault<z.ZodBoolean>;
        tint: z.ZodDefault<z.ZodString>;
        pages: z.ZodDefault<z.ZodEnum<{
            all: "all";
            home: "home";
            shop: "shop";
        }>>;
        melody: z.ZodDefault<z.ZodString>;
        panel: z.ZodDefault<z.ZodString>;
        style: z.ZodDefault<z.ZodString>;
        autoplay: z.ZodDefault<z.ZodBoolean>;
        cover_path: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        cover_url: z.ZodDefault<z.ZodNullable<z.ZodURL>>;
        note_color: z.ZodDefault<z.ZodString>;
        disc_color: z.ZodDefault<z.ZodString>;
        position: z.ZodDefault<z.ZodEnum<{
            "bottom-left": "bottom-left";
            "bottom-right": "bottom-right";
        }>>;
        default_volume: z.ZodDefault<z.ZodNumber>;
        loop: z.ZodDefault<z.ZodBoolean>;
        shuffle: z.ZodDefault<z.ZodBoolean>;
        playlist: z.ZodDefault<z.ZodArray<z.ZodObject<{
            video_id: z.ZodString;
            title: z.ZodDefault<z.ZodString>;
        }, z.core.$strip>>>;
        festive: z.ZodDefault<z.ZodArray<z.ZodObject<{
            label: z.ZodDefault<z.ZodString>;
            from: z.ZodString;
            to: z.ZodString;
            playlist: z.ZodDefault<z.ZodArray<z.ZodObject<{
                video_id: z.ZodString;
                title: z.ZodDefault<z.ZodString>;
            }, z.core.$strip>>>;
        }, z.core.$strip>>>;
    }, z.core.$strip>;
    readonly stock_push: z.ZodObject<{
        enabled: z.ZodDefault<z.ZodBoolean>;
        min_units: z.ZodDefault<z.ZodNumber>;
        discount_percent: z.ZodDefault<z.ZodNumber>;
        title: z.ZodDefault<z.ZodString>;
        subtitle: z.ZodDefault<z.ZodString>;
        badge: z.ZodDefault<z.ZodString>;
        max_items: z.ZodDefault<z.ZodNumber>;
    }, z.core.$strip>;
    readonly channels: z.ZodObject<{
        home: z.ZodDefault<z.ZodEnum<{
            bills: "bills";
            cards: "cards";
            fonts: "fonts";
            games: "games";
            "line-stickers": "line-stickers";
            mobile: "mobile";
            shop: "shop";
            topup: "topup";
        }>>;
        shop: z.ZodDefault<z.ZodBoolean>;
        topup: z.ZodDefault<z.ZodBoolean>;
        games: z.ZodDefault<z.ZodBoolean>;
        fonts: z.ZodDefault<z.ZodBoolean>;
        mobile: z.ZodDefault<z.ZodBoolean>;
        cards: z.ZodDefault<z.ZodBoolean>;
        bills: z.ZodDefault<z.ZodBoolean>;
        'line-stickers': z.ZodDefault<z.ZodBoolean>;
        header_tabs: z.ZodOptional<z.ZodArray<z.ZodString>>;
        home_chips: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strip>;
    readonly store: z.ZodObject<{
        name: z.ZodString;
        tagline: z.ZodString;
        logo_path: z.ZodNullable<z.ZodString>;
        favicon_path: z.ZodNullable<z.ZodString>;
    }, z.core.$strip>;
    readonly theme: z.ZodObject<{
        preset: z.ZodDefault<z.ZodString>;
        primary: z.ZodString;
        accent: z.ZodOptional<z.ZodString>;
        background: z.ZodString;
        mode: z.ZodEnum<{
            dark: "dark";
            light: "light";
        }>;
        radius: z.ZodDefault<z.ZodNumber>;
        heading_font: z.ZodDefault<z.ZodEnum<{
            anuphan: "anuphan";
            "bai-jamjuree": "bai-jamjuree";
            "ibm-plex-sans-thai": "ibm-plex-sans-thai";
            kanit: "kanit";
            "noto-sans-thai": "noto-sans-thai";
            prompt: "prompt";
            sarabun: "sarabun";
        }>>;
        body_font: z.ZodDefault<z.ZodEnum<{
            anuphan: "anuphan";
            "bai-jamjuree": "bai-jamjuree";
            "ibm-plex-sans-thai": "ibm-plex-sans-thai";
            kanit: "kanit";
            "noto-sans-thai": "noto-sans-thai";
            prompt: "prompt";
            sarabun: "sarabun";
        }>>;
        logo_anim: z.ZodDefault<z.ZodObject<{
            enabled: z.ZodDefault<z.ZodBoolean>;
            style: z.ZodDefault<z.ZodEnum<{
                letters: "letters";
                mask: "mask";
                sweep: "sweep";
            }>>;
            loop: z.ZodDefault<z.ZodBoolean>;
            speed: z.ZodDefault<z.ZodNumber>;
            hold: z.ZodDefault<z.ZodNumber>;
            hover: z.ZodDefault<z.ZodBoolean>;
        }, z.core.$strip>>;
    }, z.core.$strip>;
    readonly contact: z.ZodObject<{
        hours: z.ZodNullable<z.ZodString>;
        channels: z.ZodDefault<z.ZodArray<z.ZodObject<{
            type: z.ZodEnum<{
                custom: "custom";
                discord: "discord";
                email: "email";
                facebook: "facebook";
                instagram: "instagram";
                line: "line";
                messenger: "messenger";
                phone: "phone";
                telegram: "telegram";
                tiktok: "tiktok";
                website: "website";
                x: "x";
                youtube: "youtube";
            }>;
            label: z.ZodString;
            value: z.ZodString;
            icon: z.ZodOptional<z.ZodString>;
            enabled: z.ZodDefault<z.ZodBoolean>;
        }, z.core.$strip>>>;
        floating: z.ZodDefault<z.ZodBoolean>;
        line_oa: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        line_url: z.ZodOptional<z.ZodNullable<z.ZodURL>>;
        email: z.ZodOptional<z.ZodNullable<z.ZodEmail>>;
        facebook: z.ZodOptional<z.ZodNullable<z.ZodURL>>;
        instagram: z.ZodOptional<z.ZodNullable<z.ZodURL>>;
        tiktok: z.ZodOptional<z.ZodNullable<z.ZodURL>>;
    }, z.core.$strip>;
    readonly effects: z.ZodObject<{
        enabled: z.ZodBoolean;
        allow_customer: z.ZodBoolean;
        manual_effect: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
            bears: "bears";
            bows: "bows";
            bubble_burst: "bubble_burst";
            bubbles: "bubbles";
            butterflies: "butterflies";
            cats: "cats";
            christmas_tree: "christmas_tree";
            clouds: "clouds";
            coins: "coins";
            confetti: "confetti";
            fireworks: "fireworks";
            flowers: "flowers";
            foxes: "foxes";
            halloween: "halloween";
            heart_pulse: "heart_pulse";
            hearts: "hearts";
            krathong: "krathong";
            lanterns: "lanterns";
            mix: "mix";
            moon: "moon";
            paws: "paws";
            pets: "pets";
            rabbits: "rabbits";
            royal: "royal";
            sakura: "sakura";
            snow: "snow";
            stars: "stars";
            water: "water";
        }>>>;
        floating: z.ZodOptional<z.ZodObject<{
            enabled: z.ZodBoolean;
            effect: z.ZodEnum<{
                bears: "bears";
                bows: "bows";
                bubble_burst: "bubble_burst";
                bubbles: "bubbles";
                butterflies: "butterflies";
                cats: "cats";
                christmas_tree: "christmas_tree";
                clouds: "clouds";
                coins: "coins";
                confetti: "confetti";
                fireworks: "fireworks";
                flowers: "flowers";
                foxes: "foxes";
                halloween: "halloween";
                heart_pulse: "heart_pulse";
                hearts: "hearts";
                krathong: "krathong";
                lanterns: "lanterns";
                mix: "mix";
                moon: "moon";
                paws: "paws";
                pets: "pets";
                rabbits: "rabbits";
                royal: "royal";
                sakura: "sakura";
                snow: "snow";
                stars: "stars";
                water: "water";
            }>;
        }, z.core.$strip>>;
        style: z.ZodOptional<z.ZodObject<{
            palette: z.ZodEnum<{
                custom: "custom";
                pastel: "pastel";
                theme: "theme";
            }>;
            color: z.ZodString;
            size: z.ZodNumber;
            speed: z.ZodNumber;
            count: z.ZodNumber;
            opacity: z.ZodNumber;
            direction: z.ZodEnum<{
                diagonal: "diagonal";
                down: "down";
                left: "left";
                natural: "natural";
                random: "random";
                right: "right";
                up: "up";
            }>;
            area: z.ZodEnum<{
                edges: "edges";
                everywhere: "everywhere";
                top: "top";
            }>;
        }, z.core.$strip>>;
        click: z.ZodOptional<z.ZodObject<{
            enabled: z.ZodBoolean;
            effect: z.ZodEnum<{
                bears: "bears";
                bows: "bows";
                bubble_burst: "bubble_burst";
                bubbles: "bubbles";
                butterflies: "butterflies";
                cats: "cats";
                christmas_tree: "christmas_tree";
                clouds: "clouds";
                coins: "coins";
                confetti: "confetti";
                fireworks: "fireworks";
                flowers: "flowers";
                foxes: "foxes";
                halloween: "halloween";
                heart_pulse: "heart_pulse";
                hearts: "hearts";
                krathong: "krathong";
                lanterns: "lanterns";
                mix: "mix";
                moon: "moon";
                paws: "paws";
                pets: "pets";
                rabbits: "rabbits";
                royal: "royal";
                sakura: "sakura";
                snow: "snow";
                stars: "stars";
                water: "water";
            }>;
        }, z.core.$strip>>;
        trail: z.ZodOptional<z.ZodObject<{
            enabled: z.ZodBoolean;
            effect: z.ZodEnum<{
                bears: "bears";
                bows: "bows";
                bubble_burst: "bubble_burst";
                bubbles: "bubbles";
                butterflies: "butterflies";
                cats: "cats";
                christmas_tree: "christmas_tree";
                clouds: "clouds";
                coins: "coins";
                confetti: "confetti";
                fireworks: "fireworks";
                flowers: "flowers";
                foxes: "foxes";
                halloween: "halloween";
                heart_pulse: "heart_pulse";
                hearts: "hearts";
                krathong: "krathong";
                lanterns: "lanterns";
                mix: "mix";
                moon: "moon";
                paws: "paws";
                pets: "pets";
                rabbits: "rabbits";
                royal: "royal";
                sakura: "sakura";
                snow: "snow";
                stars: "stars";
                water: "water";
            }>;
        }, z.core.$strip>>;
        background: z.ZodOptional<z.ZodObject<{
            enabled: z.ZodBoolean;
            pattern: z.ZodEnum<{
                bows: "bows";
                clouds: "clouds";
                dots: "dots";
                flowers: "flowers";
                foxes: "foxes";
                hearts: "hearts";
                paws: "paws";
                royal: "royal";
                snow: "snow";
                stars: "stars";
            }>;
            opacity: z.ZodNumber;
        }, z.core.$strip>>;
        celebrate: z.ZodOptional<z.ZodObject<{
            purchase: z.ZodObject<{
                enabled: z.ZodBoolean;
                effect: z.ZodEnum<{
                    bears: "bears";
                    bows: "bows";
                    bubble_burst: "bubble_burst";
                    bubbles: "bubbles";
                    butterflies: "butterflies";
                    cats: "cats";
                    christmas_tree: "christmas_tree";
                    clouds: "clouds";
                    coins: "coins";
                    confetti: "confetti";
                    fireworks: "fireworks";
                    flowers: "flowers";
                    foxes: "foxes";
                    halloween: "halloween";
                    heart_pulse: "heart_pulse";
                    hearts: "hearts";
                    krathong: "krathong";
                    lanterns: "lanterns";
                    mix: "mix";
                    moon: "moon";
                    paws: "paws";
                    pets: "pets";
                    rabbits: "rabbits";
                    royal: "royal";
                    sakura: "sakura";
                    snow: "snow";
                    stars: "stars";
                    water: "water";
                }>;
            }, z.core.$strip>;
            topup: z.ZodObject<{
                enabled: z.ZodBoolean;
                effect: z.ZodEnum<{
                    bears: "bears";
                    bows: "bows";
                    bubble_burst: "bubble_burst";
                    bubbles: "bubbles";
                    butterflies: "butterflies";
                    cats: "cats";
                    christmas_tree: "christmas_tree";
                    clouds: "clouds";
                    coins: "coins";
                    confetti: "confetti";
                    fireworks: "fireworks";
                    flowers: "flowers";
                    foxes: "foxes";
                    halloween: "halloween";
                    heart_pulse: "heart_pulse";
                    hearts: "hearts";
                    krathong: "krathong";
                    lanterns: "lanterns";
                    mix: "mix";
                    moon: "moon";
                    paws: "paws";
                    pets: "pets";
                    rabbits: "rabbits";
                    royal: "royal";
                    sakura: "sakura";
                    snow: "snow";
                    stars: "stars";
                    water: "water";
                }>;
            }, z.core.$strip>;
            reward: z.ZodObject<{
                enabled: z.ZodBoolean;
                effect: z.ZodEnum<{
                    bears: "bears";
                    bows: "bows";
                    bubble_burst: "bubble_burst";
                    bubbles: "bubbles";
                    butterflies: "butterflies";
                    cats: "cats";
                    christmas_tree: "christmas_tree";
                    clouds: "clouds";
                    coins: "coins";
                    confetti: "confetti";
                    fireworks: "fireworks";
                    flowers: "flowers";
                    foxes: "foxes";
                    halloween: "halloween";
                    heart_pulse: "heart_pulse";
                    hearts: "hearts";
                    krathong: "krathong";
                    lanterns: "lanterns";
                    mix: "mix";
                    moon: "moon";
                    paws: "paws";
                    pets: "pets";
                    rabbits: "rabbits";
                    royal: "royal";
                    sakura: "sakura";
                    snow: "snow";
                    stars: "stars";
                    water: "water";
                }>;
            }, z.core.$strip>;
        }, z.core.$strip>>;
        scope: z.ZodOptional<z.ZodEnum<{
            home: "home";
            store: "store";
        }>>;
        schedule: z.ZodArray<z.ZodObject<{
            effect: z.ZodEnum<{
                bears: "bears";
                bows: "bows";
                bubble_burst: "bubble_burst";
                bubbles: "bubbles";
                butterflies: "butterflies";
                cats: "cats";
                christmas_tree: "christmas_tree";
                clouds: "clouds";
                coins: "coins";
                confetti: "confetti";
                fireworks: "fireworks";
                flowers: "flowers";
                foxes: "foxes";
                halloween: "halloween";
                heart_pulse: "heart_pulse";
                hearts: "hearts";
                krathong: "krathong";
                lanterns: "lanterns";
                mix: "mix";
                moon: "moon";
                paws: "paws";
                pets: "pets";
                rabbits: "rabbits";
                royal: "royal";
                sakura: "sakura";
                snow: "snow";
                stars: "stars";
                water: "water";
            }>;
            from: z.ZodString;
            to: z.ZodString;
            label: z.ZodString;
        }, z.core.$strip>>;
    }, z.core.$strip>;
    readonly payment_info: z.ZodObject<{
        bank_name: z.ZodString;
        account_name: z.ZodString;
        account_no: z.ZodString;
        promptpay_id: z.ZodOptional<z.ZodString>;
        promptpay: z.ZodBoolean;
        truemoney: z.ZodBoolean;
        bank_transfer: z.ZodBoolean;
        wallet_gift: z.ZodOptional<z.ZodBoolean>;
        wallet_credit: z.ZodOptional<z.ZodObject<{
            min_satang: z.ZodDefault<z.ZodNumber>;
            max_satang: z.ZodDefault<z.ZodNumber>;
            presets: z.ZodDefault<z.ZodArray<z.ZodNumber>>;
            bank_fee_bps: z.ZodDefault<z.ZodNumber>;
            qr_fee_bps: z.ZodDefault<z.ZodNumber>;
            gift_fee_bps: z.ZodDefault<z.ZodNumber>;
            qr_provider: z.ZodDefault<z.ZodEnum<{
                feelfreepay: "feelfreepay";
                feelfreepay_sandbox: "feelfreepay_sandbox";
                fluxgate: "fluxgate";
                omise: "omise";
            }>>;
            receiver_name: z.ZodDefault<z.ZodString>;
        }, z.core.$strip>>;
        accounts: z.ZodDefault<z.ZodArray<z.ZodPipe<z.ZodObject<{
            bank: z.ZodEnum<{
                baac: "baac";
                bay: "bay";
                bbl: "bbl";
                cimb: "cimb";
                ghb: "ghb";
                gsb: "gsb";
                ibank: "ibank";
                icbc: "icbc";
                kbank: "kbank";
                kkp: "kkp";
                ktb: "ktb";
                lhb: "lhb";
                other: "other";
                promptpay: "promptpay";
                scb: "scb";
                tcrb: "tcrb";
                tisco: "tisco";
                truemoney: "truemoney";
                ttb: "ttb";
                uob: "uob";
            }>;
            account_name: z.ZodString;
            account_no: z.ZodString;
            note: z.ZodDefault<z.ZodString>;
            enabled: z.ZodDefault<z.ZodBoolean>;
        }, z.core.$strip>, z.ZodTransform<{
            bank: "baac" | "bay" | "bbl" | "cimb" | "ghb" | "gsb" | "ibank" | "icbc" | "kbank" | "kkp" | "ktb" | "lhb" | "other" | "promptpay" | "scb" | "tcrb" | "tisco" | "truemoney" | "ttb" | "uob";
            account_name: string;
            account_no: string;
            note: string;
            enabled: boolean;
        }, {
            bank: "baac" | "bay" | "bbl" | "cimb" | "ghb" | "gsb" | "ibank" | "icbc" | "kbank" | "kkp" | "ktb" | "lhb" | "other" | "promptpay" | "scb" | "tcrb" | "tisco" | "truemoney" | "ttb" | "uob";
            account_name: string;
            account_no: string;
            note: string;
            enabled: boolean;
        }>>>>;
        slip_note: z.ZodDefault<z.ZodString>;
        slip_note_order_no: z.ZodDefault<z.ZodBoolean>;
    }, z.core.$strip>;
    readonly star_rules: z.ZodObject<{
        satang_per_star: z.ZodNumber;
        expire_days: z.ZodNumber;
        review_stars: z.ZodNumber;
        referral_stars: z.ZodNumber;
        card_slots: z.ZodNumber;
    }, z.core.$strip>;
    readonly features: z.ZodObject<{
        reviews: z.ZodBoolean;
        rewards: z.ZodBoolean;
        membership: z.ZodBoolean;
        referrals: z.ZodBoolean;
        coupons: z.ZodBoolean;
        flash_sale: z.ZodBoolean;
        wallet: z.ZodDefault<z.ZodBoolean>;
        promotions: z.ZodDefault<z.ZodBoolean>;
        support: z.ZodDefault<z.ZodBoolean>;
        faq: z.ZodDefault<z.ZodBoolean>;
        order_lookup: z.ZodDefault<z.ZodBoolean>;
        favorites: z.ZodDefault<z.ZodBoolean>;
    }, z.core.$strip>;
    readonly maintenance: z.ZodObject<{
        enabled: z.ZodBoolean;
        message: z.ZodDefault<z.ZodString>;
        orders_paused: z.ZodDefault<z.ZodBoolean>;
        orders_message: z.ZodDefault<z.ZodString>;
    }, z.core.$strip>;
    readonly product_display: z.ZodObject<{
        page_size: z.ZodNumber;
        home_shelves: z.ZodDefault<z.ZodEnum<{
            bestsellers: "bestsellers";
            combined: "combined";
            featured: "featured";
            separate: "separate";
        }>>;
        show_stock: z.ZodBoolean;
        show_sold: z.ZodBoolean;
        default_sort: z.ZodEnum<{
            newest: "newest";
            popular: "popular";
            price_asc: "price_asc";
            price_desc: "price_desc";
            rating: "rating";
        }>;
    }, z.core.$strip>;
    readonly legal: z.ZodObject<{
        terms_md: z.ZodString;
        privacy_md: z.ZodString;
    }, z.core.$strip>;
    readonly home_text: z.ZodObject<{
        hero_title: z.ZodString;
        hero_subtitle: z.ZodString;
        hero_style: z.ZodDefault<z.ZodEnum<{
            carousel: "carousel";
            classic: "classic";
            fullwidth: "fullwidth";
        }>>;
        hero_autoplay: z.ZodDefault<z.ZodBoolean>;
        hero_interval: z.ZodDefault<z.ZodNumber>;
        hero_caption: z.ZodDefault<z.ZodBoolean>;
    }, z.core.$strip>;
    readonly slip_verify: z.ZodObject<{
        provider: z.ZodEnum<{
            none: "none";
            rdcw: "rdcw";
            slipok: "slipok";
        }>;
        auto_approve: z.ZodBoolean;
        max_age_minutes: z.ZodNumber;
    }, z.core.$strip>;
    readonly tax: z.ZodObject<{
        vat_registered: z.ZodBoolean;
        vat_rate: z.ZodNumber;
        request_days: z.ZodNumber;
        same_month_only: z.ZodDefault<z.ZodBoolean>;
        prefix: z.ZodString;
        seller_name: z.ZodString;
        seller_tax_id: z.ZodString;
        seller_branch: z.ZodString;
        seller_address: z.ZodString;
        seller_phone: z.ZodDefault<z.ZodString>;
        seller_email: z.ZodDefault<z.ZodString>;
        min_topup_satang: z.ZodDefault<z.ZodNumber>;
        abbreviated_auto: z.ZodDefault<z.ZodBoolean>;
    }, z.core.$strip>;
    readonly game_topup: z.ZodObject<{
        enabled: z.ZodDefault<z.ZodBoolean>;
        markup_percent: z.ZodDefault<z.ZodNumber>;
        review_after_minutes: z.ZodDefault<z.ZodNumber>;
        low_balance_baht: z.ZodDefault<z.ZodNumber>;
    }, z.core.$strip>;
    readonly mail_codes: z.ZodObject<{
        enabled: z.ZodDefault<z.ZodBoolean>;
        public_access: z.ZodDefault<z.ZodBoolean>;
        window_minutes: z.ZodDefault<z.ZodNumber>;
        email_domains: z.ZodDefault<z.ZodString>;
        netflix: z.ZodDefault<z.ZodBoolean>;
        disney_plus: z.ZodDefault<z.ZodBoolean>;
        trueid: z.ZodDefault<z.ZodBoolean>;
        chatgpt: z.ZodDefault<z.ZodBoolean>;
        hbo_max: z.ZodDefault<z.ZodBoolean>;
        prime_video: z.ZodDefault<z.ZodBoolean>;
    }, z.core.$strip>;
    readonly premium: z.ZodObject<{
        direct_promptpay: z.ZodDefault<z.ZodBoolean>;
        direct_card: z.ZodDefault<z.ZodBoolean>;
    }, z.core.$strip>;
    readonly premium_ops: z.ZodObject<{
        remind_days: z.ZodDefault<z.ZodNumber>;
        remind_email: z.ZodDefault<z.ZodBoolean>;
        report_enabled: z.ZodDefault<z.ZodBoolean>;
        report_emails: z.ZodDefault<z.ZodString>;
        report_frequency: z.ZodDefault<z.ZodEnum<{
            daily: "daily";
            weekly: "weekly";
        }>>;
    }, z.core.$strip>;
    readonly telegram: z.ZodObject<{
        enabled: z.ZodDefault<z.ZodBoolean>;
        chat_id: z.ZodDefault<z.ZodString>;
        on_order_paid: z.ZodDefault<z.ZodBoolean>;
        on_low_stock: z.ZodDefault<z.ZodBoolean>;
        on_claim: z.ZodDefault<z.ZodBoolean>;
        on_delivery_failed: z.ZodDefault<z.ZodBoolean>;
        on_paid_no_stock: z.ZodDefault<z.ZodBoolean>;
        on_report: z.ZodDefault<z.ZodBoolean>;
        on_tax_request: z.ZodDefault<z.ZodBoolean>;
        on_topup: z.ZodDefault<z.ZodBoolean>;
        on_system: z.ZodDefault<z.ZodBoolean>;
        on_storage: z.ZodDefault<z.ZodBoolean>;
        on_game_review: z.ZodDefault<z.ZodBoolean>;
        on_wepay_balance: z.ZodDefault<z.ZodBoolean>;
        on_nethinat_balance: z.ZodDefault<z.ZodBoolean>;
        nethinat_low_balance_baht: z.ZodDefault<z.ZodNumber>;
        on_line_order_paid: z.ZodDefault<z.ZodBoolean>;
        on_line_order_failed: z.ZodDefault<z.ZodBoolean>;
        on_order_game: z.ZodDefault<z.ZodBoolean>;
        on_order_font: z.ZodDefault<z.ZodBoolean>;
        on_preorder: z.ZodDefault<z.ZodBoolean>;
        on_order_issue: z.ZodDefault<z.ZodBoolean>;
        on_staff_login: z.ZodDefault<z.ZodBoolean>;
        on_site_change: z.ZodDefault<z.ZodBoolean>;
        on_deploy: z.ZodDefault<z.ZodBoolean>;
    }, z.core.$strip>;
    readonly retention: z.ZodObject<{
        enabled: z.ZodDefault<z.ZodBoolean>;
        slip_days: z.ZodDefault<z.ZodNumber>;
        audit_days: z.ZodDefault<z.ZodNumber>;
        log_days: z.ZodDefault<z.ZodNumber>;
    }, z.core.$strip>;
};
export declare const sectionsUpdate: z.ZodArray<z.ZodObject<{
    key: z.ZodEnum<{
        activity_timeline: "activity_timeline";
        announcement: "announcement";
        best_sellers: "best_sellers";
        clearance: "clearance";
        contact_footer: "contact_footer";
        faq: "faq";
        featured: "featured";
        header: "header";
        hero: "hero";
        live_ticker: "live_ticker";
        mobile_nav: "mobile_nav";
        new_arrivals: "new_arrivals";
        popular_categories: "popular_categories";
        promo_banner: "promo_banner";
        quick_actions: "quick_actions";
        reviews: "reviews";
        shop_stats: "shop_stats";
        special_offers: "special_offers";
        star_rewards: "star_rewards";
        vip_membership: "vip_membership";
    }>;
    enabled: z.ZodBoolean;
    sort: z.ZodNumber;
}, z.core.$strip>>;
