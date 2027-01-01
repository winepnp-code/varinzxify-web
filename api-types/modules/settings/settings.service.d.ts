import { type Actor } from '../../common/guards/actor.guard';
import type { SiteSection } from '../../database';
export declare const settingsService: {
    /** ค่าตั้งค่าหน้าร้าน (เฉพาะที่เป็นสาธารณะ) */
    getPublic: () => Promise<{
        home_design?: import("../../shared/validators/home-design").HomeDesign;
        auth_providers?: {
            google: boolean;
            discord: boolean;
            facebook: boolean;
        };
        store: {
            name: string;
            tagline: string;
            logo_path: string | null;
            favicon_path: string | null;
        };
        theme: {
            preset?: string;
            primary: string;
            accent?: string;
            background: string;
            mode: 'light' | 'dark';
            white_store?: boolean;
            white_admin?: boolean;
            radius?: number;
            heading_font?: import("../../shared/validators/theme-fonts").ThemeFont;
            body_font?: import("../../shared/validators/theme-fonts").ThemeFont;
            logo_anim?: import(".").LogoAnimSettings;
        };
        contact: {
            hours: string | null;
            channels?: import(".").ContactChannel[];
            floating?: boolean;
            line_oa?: string | null;
            line_url?: string | null;
            email?: string | null;
            facebook?: string | null;
            instagram?: string | null;
            tiktok?: string | null;
        };
        effects?: import(".").EffectsSettings;
        ui?: import(".").UiSettings;
        stock_push?: import(".").StockPushSettings;
        music?: import(".").MusicSettings;
        channels?: import(".").ChannelSettings;
        payment_info: {
            bank_name: string;
            account_name: string;
            account_no: string;
            promptpay_id?: string;
            promptpay: boolean;
            truemoney: boolean;
            bank_transfer: boolean;
            wallet_gift?: boolean;
            wallet_credit?: import("../wallet/credit-rules").CreditRules;
            accounts?: import(".").PaymentAccount[];
            slip_note?: string;
            slip_note_order_no?: boolean;
        };
        star_rules: {
            satang_per_star: number;
            expire_days: number;
            review_stars: number;
            referral_stars: number;
            card_slots: number;
            min_net_profit_percent?: number;
            min_use_stars?: number;
            use_floor_percent?: number;
            hold_days?: number;
            vat_percent?: number;
            fee_percent?: number;
        };
        features: {
            reviews: boolean;
            rewards: boolean;
            membership: boolean;
            referrals: boolean;
            coupons: boolean;
            flash_sale: boolean;
            wallet?: boolean;
            promotions?: boolean;
            support?: boolean;
            faq?: boolean;
            order_lookup?: boolean;
            favorites?: boolean;
        };
        maintenance?: {
            enabled: boolean;
            message: string;
            orders_paused: boolean;
            orders_message: string;
        };
        product_display: {
            page_size: number;
            home_shelves?: 'separate' | 'bestsellers' | 'featured' | 'combined';
            show_stock: boolean;
            show_sold: boolean;
            default_sort: string;
        };
        legal: {
            terms_md: string;
            privacy_md: string;
        };
        home_text: {
            hero_title: string;
            hero_subtitle: string;
            hero_style?: import(".").HeroStyle;
            hero_autoplay?: boolean;
            hero_interval?: number;
            hero_caption?: boolean;
        };
        mail_codes?: {
            enabled: boolean;
            public_access: boolean;
            window_minutes: number;
            email_domains: string;
        } & Record<string, boolean | number | string>;
        premium?: {
            direct_promptpay: boolean;
            direct_card: boolean;
        };
        discord_gift_available: boolean;
        robux_available: boolean;
    }>;
    /** ไทม์ไลน์ร้าน: ซื้อ (ชื่อปิดบางส่วน) สินค้าใหม่ ปรับราคา เติมสต๊อก — แคชสั้น ใกล้เคียงเรียลไทม์ */
    activity: (limit?: number) => Promise<{
        id: string;
        kind: 'purchase' | 'product_new' | 'product_update' | 'restock';
        actor_masked: string | null;
        title: string;
        detail: string | null;
        created_at: string;
        product: {
            slug: string;
        } | null;
    }[]>;
    /** ตัวเลขสถิติร้าน (สมาชิก สินค้า สต๊อก ขายแล้ว) */
    stats: () => Promise<{
        members: number;
        products: number;
        in_stock: number;
        sold: number;
    }>;
    /** ลำดับและสถานะเปิด/ปิด Section หน้าแรก */
    getSections: () => Promise<SiteSection[]>;
    /** อ่านค่าตั้งค่าหนึ่งคีย์ (รวมคีย์ที่ไม่สาธารณะ) — หลังบ้านเท่านั้น */
    getOne(actor: Actor | null, key: string): Promise<Record<string, unknown>>;
    updateSetting(actor: Actor | null, key: string, value: unknown): Promise<{
        enabled: boolean;
        allow_customer: boolean;
        manual_effect?: "bears" | "bows" | "bubble_burst" | "bubbles" | "butterflies" | "cats" | "christmas_tree" | "clouds" | "coins" | "confetti" | "fireworks" | "flowers" | "foxes" | "halloween" | "heart_pulse" | "hearts" | "krathong" | "lanterns" | "mix" | "moon" | "paws" | "pets" | "rabbits" | "royal" | "sakura" | "snow" | "stars" | "water" | null | undefined;
        floating?: {
            enabled: boolean;
            effect: "bears" | "bows" | "bubble_burst" | "bubbles" | "butterflies" | "cats" | "christmas_tree" | "clouds" | "coins" | "confetti" | "fireworks" | "flowers" | "foxes" | "halloween" | "heart_pulse" | "hearts" | "krathong" | "lanterns" | "mix" | "moon" | "paws" | "pets" | "rabbits" | "royal" | "sakura" | "snow" | "stars" | "water";
        } | undefined;
        style?: {
            palette: "custom" | "pastel" | "theme";
            color: string;
            size: number;
            speed: number;
            count: number;
            opacity: number;
            direction: "diagonal" | "down" | "left" | "natural" | "random" | "right" | "up";
            area: "edges" | "everywhere" | "top";
        } | undefined;
        click?: {
            enabled: boolean;
            effect: "bears" | "bows" | "bubble_burst" | "bubbles" | "butterflies" | "cats" | "christmas_tree" | "clouds" | "coins" | "confetti" | "fireworks" | "flowers" | "foxes" | "halloween" | "heart_pulse" | "hearts" | "krathong" | "lanterns" | "mix" | "moon" | "paws" | "pets" | "rabbits" | "royal" | "sakura" | "snow" | "stars" | "water";
        } | undefined;
        trail?: {
            enabled: boolean;
            effect: "bears" | "bows" | "bubble_burst" | "bubbles" | "butterflies" | "cats" | "christmas_tree" | "clouds" | "coins" | "confetti" | "fireworks" | "flowers" | "foxes" | "halloween" | "heart_pulse" | "hearts" | "krathong" | "lanterns" | "mix" | "moon" | "paws" | "pets" | "rabbits" | "royal" | "sakura" | "snow" | "stars" | "water";
        } | undefined;
        background?: {
            enabled: boolean;
            pattern: "bows" | "clouds" | "dots" | "flowers" | "foxes" | "hearts" | "paws" | "royal" | "snow" | "stars";
            opacity: number;
        } | undefined;
        celebrate?: {
            purchase: {
                enabled: boolean;
                effect: "bears" | "bows" | "bubble_burst" | "bubbles" | "butterflies" | "cats" | "christmas_tree" | "clouds" | "coins" | "confetti" | "fireworks" | "flowers" | "foxes" | "halloween" | "heart_pulse" | "hearts" | "krathong" | "lanterns" | "mix" | "moon" | "paws" | "pets" | "rabbits" | "royal" | "sakura" | "snow" | "stars" | "water";
            };
            topup: {
                enabled: boolean;
                effect: "bears" | "bows" | "bubble_burst" | "bubbles" | "butterflies" | "cats" | "christmas_tree" | "clouds" | "coins" | "confetti" | "fireworks" | "flowers" | "foxes" | "halloween" | "heart_pulse" | "hearts" | "krathong" | "lanterns" | "mix" | "moon" | "paws" | "pets" | "rabbits" | "royal" | "sakura" | "snow" | "stars" | "water";
            };
            reward: {
                enabled: boolean;
                effect: "bears" | "bows" | "bubble_burst" | "bubbles" | "butterflies" | "cats" | "christmas_tree" | "clouds" | "coins" | "confetti" | "fireworks" | "flowers" | "foxes" | "halloween" | "heart_pulse" | "hearts" | "krathong" | "lanterns" | "mix" | "moon" | "paws" | "pets" | "rabbits" | "royal" | "sakura" | "snow" | "stars" | "water";
            };
        } | undefined;
        scope?: "home" | "store" | undefined;
        schedule: {
            effect: "bears" | "bows" | "bubble_burst" | "bubbles" | "butterflies" | "cats" | "christmas_tree" | "clouds" | "coins" | "confetti" | "fireworks" | "flowers" | "foxes" | "halloween" | "heart_pulse" | "hearts" | "krathong" | "lanterns" | "mix" | "moon" | "paws" | "pets" | "rabbits" | "royal" | "sakura" | "snow" | "stars" | "water";
            from: string;
            to: string;
            label: string;
        }[];
    } | {
        enabled: boolean;
        chat_id: string;
        on_order_paid: boolean;
        on_low_stock: boolean;
        on_claim: boolean;
        on_delivery_failed: boolean;
        on_paid_no_stock: boolean;
        on_report: boolean;
        on_tax_request: boolean;
        on_topup: boolean;
        on_system: boolean;
        on_storage: boolean;
        on_game_review: boolean;
        on_wepay_balance: boolean;
        on_nethinat_balance: boolean;
        nethinat_low_balance_baht: number;
        on_line_order_paid: boolean;
        on_line_order_failed: boolean;
        on_order_game: boolean;
        on_order_font: boolean;
        on_preorder: boolean;
        on_order_issue: boolean;
        on_staff_login: boolean;
        on_site_change: boolean;
        on_deploy: boolean;
    } | {
        template: "original";
    } | {
        template: "berry" | "lavender" | "market" | "mint" | "pastel-sidebar" | "rose" | "showcase";
        primary?: string | undefined;
        accent?: string | undefined;
        background?: string | undefined;
        font?: "kanit" | "prompt" | "store" | undefined;
        card?: "compact" | "cover" | "purchase" | "standard" | undefined;
        items?: number | undefined;
        deals?: number | undefined;
        signup_image_path?: string | null | undefined;
        signup_title?: string | undefined;
        signup_text?: string | undefined;
        topbar?: {
            label: string;
            href: string;
        }[] | undefined;
        topbar_right?: {
            label: string;
            href: string;
        }[] | undefined;
        header?: "bar" | "stack" | undefined;
        blocks?: ("apps" | "categories" | "fonts" | "games" | "quick_actions")[] | undefined;
    } | {
        google: boolean;
        discord: boolean;
        facebook: boolean;
    } | {
        loader: string;
        toast_position: "bottom" | "bottom-right" | "top" | "top-right";
        toast_duration: number;
        motion: "calm" | "full" | "off";
        button_effect: "classic" | "icon" | "lift" | "press" | "pulse" | "shine" | "tint" | "trace";
        check_effect: "bounce" | "native" | "outline" | "rounded";
        menu_icon: "classic" | "compact" | "cross" | "offset";
        menu_motion: "fold" | "pop" | "slide" | "stagger";
        route_progress: boolean;
        overlay_blur: boolean;
        floating_desktop: boolean;
        floating_mobile: boolean;
        floating_hide: boolean;
        tab_bar: "classic" | "glass" | "matte";
    } | {
        enabled: boolean;
        source: "file" | "melody" | "youtube";
        audio_url: string | null;
        audio_title: string;
        instrument: string;
        floating_notes: boolean;
        tint: string;
        pages: "all" | "home" | "shop";
        melody: string;
        panel: string;
        style: string;
        autoplay: boolean;
        cover_path: string | null;
        cover_url: string | null;
        note_color: string;
        disc_color: string;
        position: "bottom-left" | "bottom-right";
        default_volume: number;
        loop: boolean;
        shuffle: boolean;
        playlist: {
            video_id: string;
            title: string;
        }[];
        songs: {
            src: string;
            title: string;
        }[];
        festive: {
            label: string;
            from: string;
            to: string;
            playlist: {
                video_id: string;
                title: string;
            }[];
        }[];
    } | {
        enabled: boolean;
        min_units: number;
        discount_percent: number;
        title: string;
        subtitle: string;
        badge: string;
        max_items: number;
    } | {
        home: "bills" | "cards" | "fonts" | "games" | "line-stickers" | "mobile" | "shop" | "topup";
        shop: boolean;
        topup: boolean;
        games: boolean;
        fonts: boolean;
        mobile: boolean;
        cards: boolean;
        bills: boolean;
        'line-stickers': boolean;
        header_tabs?: string[] | undefined;
        home_chips?: string[] | undefined;
    } | {
        name: string;
        tagline: string;
        logo_path: string | null;
        favicon_path: string | null;
    } | {
        preset: string;
        primary: string;
        accent?: string | undefined;
        background: string;
        mode: "dark" | "light";
        white_store: boolean;
        white_admin: boolean;
        radius: number;
        heading_font: "anuphan" | "bai-jamjuree" | "ibm-plex-sans-thai" | "kanit" | "noto-sans-thai" | "prompt" | "sarabun";
        body_font: "anuphan" | "bai-jamjuree" | "ibm-plex-sans-thai" | "kanit" | "noto-sans-thai" | "prompt" | "sarabun";
        logo_anim: {
            enabled: boolean;
            style: "letters" | "mask" | "sweep";
            loop: boolean;
            speed: number;
            hold: number;
            hover: boolean;
        };
    } | {
        hours: string | null;
        channels: {
            type: "custom" | "discord" | "email" | "facebook" | "instagram" | "line" | "messenger" | "phone" | "telegram" | "tiktok" | "website" | "x" | "youtube";
            label: string;
            value: string;
            icon?: string | undefined;
            enabled: boolean;
        }[];
        floating: boolean;
        line_oa?: string | null | undefined;
        line_url?: string | null | undefined;
        email?: string | null | undefined;
        facebook?: string | null | undefined;
        instagram?: string | null | undefined;
        tiktok?: string | null | undefined;
    } | {
        bank_name: string;
        account_name: string;
        account_no: string;
        promptpay_id?: string | undefined;
        promptpay: boolean;
        truemoney: boolean;
        bank_transfer: boolean;
        wallet_gift?: boolean | undefined;
        wallet_credit?: {
            min_satang: number;
            max_satang: number;
            presets: number[];
            bank_fee_bps: number;
            qr_fee_bps: number;
            gift_fee_bps: number;
            qr_provider: "feelfreepay" | "feelfreepay_sandbox" | "fluxgate" | "omise";
            receiver_name: string;
        } | undefined;
        accounts: {
            bank: "baac" | "bay" | "bbl" | "cimb" | "ghb" | "gsb" | "ibank" | "icbc" | "kbank" | "kkp" | "ktb" | "lhb" | "other" | "promptpay" | "scb" | "tcrb" | "tisco" | "truemoney" | "ttb" | "uob";
            account_name: string;
            account_no: string;
            note: string;
            enabled: boolean;
        }[];
        slip_note: string;
        slip_note_order_no: boolean;
    } | {
        satang_per_star: number;
        expire_days: number;
        review_stars: number;
        referral_stars: number;
        card_slots: number;
        min_net_profit_percent: number;
        min_use_stars: number;
        use_floor_percent: number;
        hold_days: number;
        vat_percent: number;
        fee_percent: number;
    } | {
        reviews: boolean;
        rewards: boolean;
        membership: boolean;
        referrals: boolean;
        coupons: boolean;
        flash_sale: boolean;
        wallet: boolean;
        promotions: boolean;
        support: boolean;
        faq: boolean;
        order_lookup: boolean;
        favorites: boolean;
    } | {
        enabled: boolean;
        message: string;
        orders_paused: boolean;
        orders_message: string;
    } | {
        page_size: number;
        home_shelves: "bestsellers" | "combined" | "featured" | "separate";
        show_stock: boolean;
        show_sold: boolean;
        default_sort: "newest" | "popular" | "price_asc" | "price_desc" | "rating";
    } | {
        terms_md: string;
        privacy_md: string;
    } | {
        hero_title: string;
        hero_subtitle: string;
        hero_style: "carousel" | "classic" | "fullwidth";
        hero_autoplay: boolean;
        hero_interval: number;
        hero_caption: boolean;
    } | {
        provider: "none" | "rdcw" | "slipok";
        auto_approve: boolean;
        max_age_minutes: number;
    } | {
        vat_registered: boolean;
        vat_rate: number;
        request_days: number;
        same_month_only: boolean;
        prefix: string;
        seller_name: string;
        seller_tax_id: string;
        seller_branch: string;
        seller_address: string;
        seller_phone: string;
        seller_email: string;
        min_topup_satang: number;
        abbreviated_auto: boolean;
    } | {
        enabled: boolean;
        markup_percent: number;
        review_after_minutes: number;
        low_balance_baht: number;
    } | {
        enabled: boolean;
        public_access: boolean;
        window_minutes: number;
        email_domains: string;
        netflix: boolean;
        disney_plus: boolean;
        trueid: boolean;
        chatgpt: boolean;
        hbo_max: boolean;
        prime_video: boolean;
    } | {
        direct_promptpay: boolean;
        direct_card: boolean;
    } | {
        remind_days: number;
        remind_email: boolean;
        report_enabled: boolean;
        report_emails: string;
        report_frequency: "daily" | "weekly";
    } | {
        enabled: boolean;
        slip_days: number;
        audit_days: number;
        log_days: number;
    }>;
    updateSections(actor: Actor | null, input: unknown): Promise<{
        key: "activity_timeline" | "announcement" | "best_sellers" | "clearance" | "contact_footer" | "faq" | "featured" | "header" | "hero" | "live_ticker" | "mobile_nav" | "new_arrivals" | "popular_categories" | "promo_banner" | "quick_actions" | "reviews" | "shop_stats" | "special_offers" | "star_rewards" | "vip_membership";
        enabled: boolean;
        sort: number;
    }[]>;
    /** ประกาศ แบนเนอร์ FAQ — ข้อมูลเนื้อหาหน้าร้าน */
    getContent: () => Promise<{
        announcements: {
            id: string;
            message: string;
            link: string | null;
            image_path: string | null;
        }[];
        banners: {
            id: string;
            placement: 'hero' | 'promo';
            title: string;
            subtitle: string | null;
            image_path: string | null;
            link: string | null;
        }[];
        faqs: {
            id: string;
            question: string;
            answer: string;
        }[];
        plans: {
            code: string;
            name: string;
            price_satang: number;
            duration_days: number | null;
            discount_percent: number;
            star_multiplier: number;
            perks: string[];
        }[];
        rewards: {
            id: string;
            name: string;
            description: string | null;
            stars_cost: number;
            reward_type: string;
            stock: number | null;
        }[];
    }>;
};
