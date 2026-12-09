import { z } from 'zod';
/** ช่องทางติดต่อที่รองรับ (ไอคอนแบรนด์ฝั่งเว็บ) */
export declare const CONTACT_TYPES: readonly ['line', 'facebook', 'messenger', 'instagram', 'tiktok', 'discord', 'telegram', 'x', 'youtube', 'phone', 'email', 'website', 'custom'];
/** เอฟเฟคเทศกาลที่หน้าเว็บวาดได้ */
export declare const EFFECTS: readonly ['snow', 'sakura', 'hearts', 'fireworks', 'lanterns', 'water', 'krathong', 'halloween', 'confetti', 'stars'];
/** ตำแหน่ง toast และระดับการเคลื่อนไหว (ใช้ใน setting key "ui") */
export declare const TOAST_POSITIONS: readonly ['top', 'bottom', 'top-right', 'bottom-right'];
export declare const MOTION_LEVELS: readonly ['full', 'calm', 'off'];
export declare const settingSchemas: {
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
        route_progress: z.ZodDefault<z.ZodBoolean>;
        overlay_blur: z.ZodDefault<z.ZodBoolean>;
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
        schedule: z.ZodArray<z.ZodObject<{
            effect: z.ZodEnum<{
                confetti: "confetti";
                fireworks: "fireworks";
                halloween: "halloween";
                hearts: "hearts";
                krathong: "krathong";
                lanterns: "lanterns";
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
        prefix: z.ZodString;
        seller_name: z.ZodString;
        seller_tax_id: z.ZodString;
        seller_branch: z.ZodString;
        seller_address: z.ZodString;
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
