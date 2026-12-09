/** ป้ายภาษาไทยของการตั้งค่าแต่ละคีย์/ฟิลด์ (ฟอร์มสร้างจากชนิดค่าที่เก็บอยู่) */
export const SETTING_GROUPS = {
    store: [
        "store",
        "features",
        "channels",
        "maintenance",
        "theme",
        "ui",
        "effects",
        "contact",
        "payment_info",
        "product_display",
        "stock_push",
        "home_text",
        "legal",
    ],
    system: ["slip_verify", "tax", "game_topup", "mail_codes", "star_rules"],
} as const;

export const SETTING_META: Record<
    string,
    {
        title: string;
        hint?: string;
        fields: Record<string, string>;
        options?: Record<string, string[]>;
        long?: string[];
        /** ฟิลด์รูป: ใช้ตัวอัปโหลด (ย่อ/แปลง WebP) ตาม preset */
        images?: Record<string, "logo" | "favicon">;
    }
> = {
    store: {
        title: "ข้อมูลร้าน",
        fields: {
            name: "ชื่อร้าน",
            tagline: "คำโปรย",
            logo_path: "โลโก้ร้าน",
            favicon_path: "ไอคอนแท็บเบราว์เซอร์ (Favicon)",
        },
        images: { logo_path: "logo", favicon_path: "favicon" },
    },
    theme: {
        title: "สีและธีม",
        hint: "เลือกชุดสีสำเร็จรูป 8 แบบ หรือกำหนดสีเอง (สว่าง/มืด) · มีตัวอย่างก่อนบันทึก",
        fields: {},
    },
    ui: {
        title: "หน้าตา & การเคลื่อนไหว",
        hint: "เลือกตัวโหลด 20 แบบ ตำแหน่งการแจ้งเตือน ความนุ่มของแอนิเมชัน · สีตามธีมอัตโนมัติ · ลองก่อนบันทึก",
        fields: {},
    },
    effects: {
        title: "เอฟเฟคเทศกาล",
        hint: "เลือกเอฟเฟคประจำร้าน หรือกำหนดให้เปลี่ยนตามปฏิทินเทศกาลทุกปี",
        fields: {},
    },
    contact: {
        title: "ช่องทางติดต่อ",
        hint: "LINE Facebook TikTok Discord โทร อีเมล ฯลฯ ได้หลายช่องทาง พร้อมเลือกไอคอน",
        fields: {},
    },
    payment_info: {
        title: "ข้อมูลรับชำระเงิน",
        hint: "บัญชีรับโอนหลายบัญชีพร้อมไอคอนธนาคาร ลูกค้ากดคัดลอกเลขได้ · โน้ตกำกับสลิป (ไม่บังคับ) · ใช้ตรวจเลขบัญชีผู้รับในสลิปด้วย",
        fields: {
            bank_name: "ธนาคาร",
            account_name: "ชื่อบัญชี",
            account_no: "เลขบัญชี",
            promptpay_id: "พร้อมเพย์ (เบอร์/เลขผู้เสียภาษี)",
            promptpay: "เปิด PromptPay (Omise)",
            truemoney: "เปิด TrueMoney",
            bank_transfer: "เปิดโอนเงิน + แนบสลิป",
        },
    },
    product_display: {
        title: "การแสดงสินค้า",
        fields: {
            page_size: "สินค้าต่อหน้า",
            show_stock: "แสดงจำนวนคงเหลือ",
            show_sold: "แสดงยอดขาย",
            default_sort: "เรียงเริ่มต้น",
        },
        options: { default_sort: ["popular", "newest", "price_asc", "price_desc", "rating"] },
    },
    // ดันสินค้าค้างสต๊อก → ฐานข้อมูล clearance_list() (varinzxify-api/supabase/migrations/20261213000100_clearance.sql)
    // ช่องทางขาย: หน้านี้ใช้ ChannelsEditor (ไม่ใช้ฟอร์มทั่วไป) → lib/channels.ts
    channels: {
        title: "ช่องทางขาย / โหมดหน้าเว็บ",
        hint: "เลือกว่าหน้าเว็บมีโหมดไหนบ้าง (ร้านค้า · เติมเงิน · เติมเกม · ขายฟอนต์) และโหมดไหนเป็นหน้าแรก",
        fields: { home: "หน้าแรก", shop: "ร้านค้า", topup: "เติมเงิน", games: "เติมเกม", fonts: "ขายฟอนต์" },
    },
    stock_push: {
        title: "ดันขายสินค้าค้างสต๊อก",
        hint: "ของที่เติมแล้วขายไม่หมดภายในเที่ยงคืนวันนั้น = ค้างสต๊อก → แจ้งใน Dashboard + ขึ้นแนะนำหน้าแรก ติดป้าย และลดราคาให้อัตโนมัติ (ไม่ต่ำกว่าต้นทุน) · ขายหมดหรือเหลือน้อยกว่าขั้นต่ำ = กลับราคาปกติเอง",
        fields: {
            enabled: "เปิดดันขายหน้าร้าน (ปิด = แจ้งเตือนหลังบ้านอย่างเดียว)",
            min_units: "ค้างกี่ชิ้นขึ้นไปถึงนับว่าค้างสต๊อก",
            discount_percent: "ลดราคาอัตโนมัติ (%) · 0 = ไม่ลด แค่แนะนำ",
            title: "หัวข้อ Section หน้าแรก",
            subtitle: "ข้อความรอง Section",
            badge: "ป้ายบนการ์ดสินค้า",
            max_items: "แสดงกี่สินค้าใน Section (4–24)",
        },
    },
    maintenance: {
        title: "ปิดปรับปรุงร้าน / งดรับออเดอร์",
        hint: "ปิดปรับปรุง = ลูกค้าเห็นหน้าแจ้งปิด (ทีมงานยังเข้าได้) · งดรับออเดอร์ = ดูสินค้าได้แต่สั่งซื้อไม่ได้",
        fields: {
            enabled: "เปิดโหมดปิดปรับปรุงร้าน",
            message: "ข้อความหน้าปิดปรับปรุง",
            orders_paused: "งดรับออเดอร์ชั่วคราว",
            orders_message: "ข้อความแจ้งงดรับออเดอร์",
        },
        long: ["message", "orders_message"],
    },
    features: {
        title: "เปิด/ปิดระบบหน้าเว็บ",
        hint: "รีวิว ดาว VIP กระเป๋าเงิน คูปอง โปรโมชั่น FAQ ฯลฯ ซ่อนได้ทั้งหมด",
        fields: {
            reviews: "รีวิว",
            rewards: "สะสมดาว",
            membership: "สมาชิก VIP",
            referrals: "แนะนำเพื่อน",
            coupons: "คูปอง",
            flash_sale: "Flash Sale",
        },
    },
    home_text: { title: "ข้อความหน้าแรก", fields: { hero_title: "หัวข้อหลัก", hero_subtitle: "ข้อความรอง" } },
    legal: {
        title: "ข้อกำหนดและนโยบาย",
        fields: { terms_md: "ข้อกำหนดการใช้งาน (Markdown)", privacy_md: "นโยบายความเป็นส่วนตัว (Markdown)" },
        long: ["terms_md", "privacy_md"],
    },
    slip_verify: {
        title: "ตรวจสลิปอัตโนมัติ",
        hint: "คีย์ API ตั้งใน Environment Variables (SLIPOK_* / RDCW_*) ไม่เก็บในฐานข้อมูล",
        fields: {
            provider: "ผู้ให้บริการ",
            auto_approve: "อนุมัติอัตโนมัติเมื่อผ่านทุกเงื่อนไข",
            max_age_minutes: "สลิปเก่าได้ไม่เกิน (นาที)",
        },
        options: { provider: ["slipok", "rdcw", "none"] },
    },
    tax: {
        title: "ใบกำกับภาษี",
        hint: "ข้อมูลผู้ขายที่พิมพ์บนใบกำกับภาษี · ลูกค้าขอใบจากยอดเติมเงินที่ /account/tax-invoices แล้วตรวจที่ /admin/tax-requests · ไม่แสดงหน้าร้าน",
        fields: {
            vat_registered: "จดทะเบียน VAT",
            vat_rate: "อัตรา VAT (%)",
            request_days: "ขอได้ภายใน (วัน หลังเติมเงิน)",
            min_topup_satang: "ยอดเติมขั้นต่ำต่อรายการที่ขอได้ (สตางค์ · 100000 = 1,000 บาท)",
            prefix: "คำนำหน้าเลขที่",
            seller_name: "ชื่อผู้ขาย",
            seller_tax_id: "เลขผู้เสียภาษี",
            seller_branch: "สาขา",
            seller_address: "ที่อยู่",
        },
        long: ["seller_address"],
    },
    mail_codes: {
        title: "รับรหัสยืนยันจากอีเมล",
        hint: "หน้าร้าน /code (หรือ code.<โดเมน>) · ตั้งกล่องอีเมลที่ /admin/mail-codes · ปิด \"เปิดให้ทุกคน\" = เฉพาะลูกค้าที่ซื้อบัญชีอีเมลนั้น (ปลอดภัยกว่า)",
        fields: {
            enabled: "เปิดหน้ารับรหัส",
            public_access: "เปิดให้ทุกคนค้นได้โดยไม่ต้องเข้าสู่ระบบ",
            window_minutes: "แสดงเฉพาะอีเมลภายใน (นาที)",
            email_domains: "ตอนเปิดให้ทุกคน: จำกัดโดเมนอีเมล (คั่นด้วย , เช่น varinzxify.com)",
            netflix: "Netflix",
            disney_plus: "Disney+",
            trueid: "TrueID",
            chatgpt: "ChatGPT",
            hbo_max: "HBO Max",
            prime_video: "Prime Video",
        },
    },
    game_topup: {
        title: "เติมเกม (wePAY)",
        hint: "เปิดขายจริงได้เมื่อตั้งการเชื่อมต่อ wePAY ที่ /admin/game-topup แล้ว (บันทึกแล้วล็อก) · นำเข้าเกมที่หน้าเดียวกัน · ไม่แสดงหน้าร้าน",
        fields: {
            enabled: "เปิดขายเติมเกมจริง",
            markup_percent: "% กำไรจากราคาทุน (ใช้ตอนนำเข้า/อัปเดตเกม)",
            review_after_minutes: "รอผลจาก wePAY นานเกิน (นาที) → ส่งให้ทีมงานตรวจ",
        },
    },
    star_rules: {
        title: "กติกาสะสมดาว",
        fields: {
            satang_per_star: "ทุกกี่สตางค์ได้ 1 ดาว (10000 = 100 บาท)",
            expire_days: "ดาวหมดอายุใน (วัน)",
            review_stars: "ดาวต่อรีวิว (ทุกคะแนนเท่ากัน)",
            referral_stars: "ดาวแนะนำเพื่อน",
            card_slots: "ช่องบนการ์ดสะสม",
        },
    },
};
