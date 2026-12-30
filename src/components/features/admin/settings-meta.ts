/** ป้ายภาษาไทยของการตั้งค่าแต่ละคีย์/ฟิลด์ (ฟอร์มสร้างจากชนิดค่าที่เก็บอยู่) */
export const SETTING_GROUPS = {
    store: [
        "store",
        "auth_providers",
        "features",
        "channels",
        "maintenance",
        "theme",
        "ui",
        "effects",
        "music",
        "contact",
        "payment_info",
        "product_display",
        "stock_push",
        "home_text",
        "home_design",
        "legal",
    ],
    system: [
        "slip_verify",
        "tax",
        "game_topup",
        "mail_codes",
        "premium",
        "premium_ops",
        "telegram",
        "retention",
        "star_rules",
    ],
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
    home_design: {
        title: "รูปแบบหน้าแรก",
        hint: "เลือกเทมเพลต ปรับสี ฟอนต์ และบล็อก แล้วดูตัวอย่างก่อนเผยแพร่",
        fields: {},
    },
    auth_providers: {
        title: "สมัครสมาชิกและเข้าสู่ระบบ",
        hint: "เปิดวิธีเข้าสู่ระบบด้วย Google, Discord หรือ Facebook",
        fields: {
            google: "Google",
            discord: "Discord",
            facebook: "Facebook",
        },
    },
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
        title: "สี ฟอนต์ และธีม",
        hint: "เลือกฟอนต์หัวข้อ ฟอนต์ข้อความ และชุดสี ดูตัวอย่างได้ก่อนบันทึก",
        fields: {},
    },
    ui: {
        title: "หน้าตา & การเคลื่อนไหว",
        hint: "เลือกตัวโหลด 20 แบบ ตำแหน่งการแจ้งเตือน ความนุ่มของแอนิเมชัน · สีตามธีมอัตโนมัติ · ลองก่อนบันทึก",
        fields: {},
    },
    music: {
        title: "เพลงประกอบหน้าร้าน",
        hint: "ปุ่มเพลงเล็กมุมจอหน้าร้าน · ใช้ลิงก์ไฟล์เสียง (MP3/OGG) กับปุ่มเครื่องดนตรี หรือรายการ YouTube · ลูกค้ากดเล่น/พัก/ซ่อนเองได้",
        fields: {},
    },
    effects: {
        title: "ตกแต่งร้าน (เอฟเฟกต์)",
        hint: "เลือกชุดตกแต่งสำเร็จรูปกดครั้งเดียว หรือปรับลายลอย พื้นหลัง คลิก และการฉลองเองได้",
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
            home_shelves: "ชั้นสินค้าในหน้าแรก",
            show_stock: "แสดงจำนวนคงเหลือ",
            show_sold: "แสดงยอดขาย",
            default_sort: "เรียงเริ่มต้น",
        },
        options: { default_sort: ["popular", "newest", "price_asc", "price_desc", "rating"], home_shelves: ["separate", "bestsellers", "featured", "combined"] },
    },
    // ดันสินค้าค้างสต๊อก → ฐานข้อมูล clearance_list() (varinzxify-api/supabase/migrations/20261213000100_clearance.sql)
    // ช่องทางขาย: หน้านี้ใช้ ChannelsEditor (ไม่ใช้ฟอร์มทั่วไป) → lib/channels.ts
    channels: {
        title: "ช่องทางขาย / โหมดหน้าเว็บ",
        hint: "เลือกว่าหน้าเว็บมีโหมดไหนบ้าง (ร้านค้า · เติมเงิน · เติมเกม · ขายฟอนต์ · มือถือ · บัตร) และโหมดไหนเป็นหน้าแรก",
        fields: {
            home: "หน้าแรก",
            shop: "ร้านค้า",
            topup: "เติมเงิน",
            games: "เติมเกม",
            fonts: "ขายฟอนต์",
            mobile: "เติมเงินมือถือ",
            cards: "บัตรเงินสด / บัตรเกม",
            bills: "จ่ายบิล",
        },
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
    home_text: {
        title: "แบนเนอร์หลัก & ข้อความหน้าแรก",
        hint: "เลือกแบบแบนเนอร์ (คลาสสิก / สไลด์เห็นภาพข้างๆ / เต็มกว้าง) พร้อมพรีวิว",
        fields: { hero_title: "หัวข้อหลัก", hero_subtitle: "ข้อความรอง" },
    },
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
        hint: "ข้อมูลบริษัทที่พิมพ์บนใบกำกับภาษี · ใบเสร็จธรรมดาใช้แค่ชื่อร้านกับเลขผู้เสียภาษี · ตัวแทนจำหน่ายขอใบเต็มรูปที่ /account/tax-invoices ลูกค้าปลีกให้ทีมงานออกให้ · ยอดต่ำกว่าขั้นต่ำทีมงานตรวจก่อน · ไม่แสดงหน้าร้าน",
        fields: {
            vat_registered: "จดทะเบียน VAT",
            vat_rate: "อัตรา VAT (%)",
            same_month_only: "ขอใบเต็มรูปได้เฉพาะเดือนที่จ่าย (พ้นเดือนทีมงานเปิดให้เป็นรายใบได้)",
            request_days: "ขอได้ภายใน (วัน หลังชำระเงิน · ใช้เมื่อปิดข้อบน)",
            min_topup_satang: "ยอดขั้นต่ำที่ออกใบเต็มรูปให้บริษัททันที (สตางค์ · 100000 = 1,000 บาท) ต่ำกว่านี้ทีมงานตรวจก่อน",
            prefix: "คำนำหน้าเลขที่",
            seller_name: "ชื่อผู้ขาย",
            seller_tax_id: "เลขผู้เสียภาษี",
            seller_branch: "สาขา",
            seller_address: "ที่อยู่",
            seller_phone: "เบอร์โทรบนเอกสาร (ไม่บังคับ)",
            seller_email: "อีเมลบนเอกสาร (ไม่บังคับ)",
        },
        long: ["seller_address"],
    },
    mail_codes: {
        title: "รับรหัสยืนยันจากอีเมล",
        hint: 'หน้าร้าน /code (หรือ code.<โดเมน>) · ตั้งกล่องอีเมลที่ /admin/mail-codes · ปิด "เปิดให้ทุกคน" = เฉพาะลูกค้าที่ซื้อบัญชีอีเมลนั้น (ปลอดภัยกว่า)',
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
        hint: "เปิดขายจริงได้เมื่อตั้งการเชื่อมต่อ wePAY ที่ศูนย์การเงินแล้ว (บันทึกแล้วล็อก) · นำเข้าเกมที่หน้าเดียวกัน · ไม่แสดงหน้าร้าน",
        fields: {
            enabled: "เปิดขายเติมเกมจริง",
            markup_percent: "% กำไรจากราคาทุน (ใช้ตอนนำเข้า/อัปเดตเกม)",
            review_after_minutes: "รอผลจาก wePAY นานเกิน (นาที) → ส่งให้ทีมงานตรวจ",
            low_balance_baht: "แจ้งเตือนเมื่อยอดเงิน wePAY ต่ำกว่า (บาท · 0 = ไม่แจ้ง)",
        },
    },
    // แอปพรีเมียม ระยะ 3 (API modules/premium/README.md)
    premium: {
        title: "แอปพรีเมียม: จ่ายตรง QR/บัตร",
        hint: "เปิดให้ลูกค้าจ่ายรายออเดอร์โดยไม่ใช้ยอดเงิน · ต้องตั้ง OMISE_SECRET_KEY ที่ API (บัตรต้องมี NEXT_PUBLIC_OMISE_PUBLIC_KEY ที่หน้าเว็บด้วย) · ตัดสต๊อกตอนเงินเข้า ของไม่พอ = ขึ้นงานค้างให้ส่งเมื่อเติมของหรือคืนเงิน",
        fields: {
            direct_promptpay: "เปิดจ่ายด้วย QR พร้อมเพย์",
            direct_card: "เปิดจ่ายด้วยบัตรเครดิต/เดบิต",
        },
    },
    premium_ops: {
        title: "แอปพรีเมียม: แจ้งหมดอายุ + รายงาน",
        hint: "แจ้งลูกค้าก่อนสิทธิ์หมด (ในเว็บ + อีเมล) ให้ต่ออายุหรือซื้อซ้ำ · รายงานยอดขาย/ต้นทุน/กำไรส่งทางอีเมลและ Telegram เวลา 08:00 · ดูรายงานเต็มที่ /admin/premium?tab=report",
        fields: {
            remind_days: "แจ้งลูกค้าก่อนสิทธิ์หมด (วัน)",
            remind_email: "ส่งอีเมลแจ้งด้วย (ปิด = แจ้งในเว็บอย่างเดียว)",
            report_enabled: "ส่งรายงานอัตโนมัติ",
            report_emails: "อีเมลผู้รับรายงาน (คั่นด้วย ,)",
            report_frequency: "ความถี่ (daily = ทุกวัน · weekly = ทุกวันจันทร์)",
        },
        options: { report_frequency: ["daily", "weekly"] },
    },
    telegram: {
        title: "แจ้งเตือนร้าน (Telegram / Discord)",
        hint: "เชื่อมช่องทางที่ต้องการ แล้วเลือกเรื่องที่จะแจ้งในฟอร์มด้านล่าง ใช้ร่วมกันทั้งสองช่องทาง",
        fields: {
            enabled: "เปิดแจ้งเตือน Telegram",
            chat_id: "Chat id (ตัวเลข เช่น -100123… หรือ @ชื่อช่อง)",
            on_order_paid: "ขายแล้ว: แอปพรีเมียม / สินค้าทั่วไป / สมาชิก",
            on_order_game: "ขายแล้ว: เติมเกม / เติมเงินมือถือ / บัตรเงินสด",
            on_order_font: "ขายแล้ว: ฟอนต์",
            on_preorder: "พรีออเดอร์ใหม่ + ส่งของพรีออเดอร์แล้ว",
            on_order_issue: "ออเดอร์ที่จ่ายแล้วล้มเหลว / คืนเงิน / ยกเลิก",
            on_low_stock: "สต๊อกใกล้หมด/หมด",
            on_claim: "ลูกค้าแจ้งเคลม",
            on_delivery_failed: "งานส่งไม่สำเร็จ (ครบ 5 ครั้ง)",
            on_paid_no_stock: "เงินเข้าแต่ของไม่พอ",
            on_report: "รายงานประจำวัน/สัปดาห์",
            on_tax_request: "คำขอใบกำกับภาษีใหม่ / แก้แล้วรอตรวจ",
            on_topup: "เติมเงิน: สลิปรอตรวจ เงินเข้ากระเป๋า ทีมงานเพิ่ม/หักเงิน",
            on_storage: "พื้นที่เก็บข้อมูลใกล้เต็ม (≥ 80%)",
            on_game_review: "เติมเกม/มือถือ/บัตร รอทีมงานตรวจ",
            on_wepay_balance: "ยอดเงิน wePAY ต่ำกว่าที่ตั้ง / เช็กยอดไม่ได้",
            on_nethinat_balance: "เครดิต Nethinat ใกล้หมด",
            nethinat_low_balance_baht: "เตือนเมื่อเครดิต Nethinat เหลือไม่เกิน (บาท · 0 = ปิด)",
            on_line_order_paid: "ออเดอร์ LINE ใหม่ที่ชำระแล้ว",
            on_line_order_failed: "ชำระหรือส่งออเดอร์ LINE ไม่สำเร็จ / ต้องตรวจสอบ",
            on_system: "เว็บล่ม / ระบบมีปัญหา / กลับมาปกติ",
            on_deploy: "อัปเดตเวอร์ชันระบบ (deploy ใหม่)",
            on_staff_login: "แอดมินหรือพนักงานเข้าสู่ระบบ",
            on_site_change: "ทีมงานแก้ไขหน้าเว็บ (สินค้า ค่าตั้ง สิทธิ์)",
        },
    },
    // ลบสลิป/ประวัติเก่าอัตโนมัติ → varinzxify-api/src/modules/admin/retention.service.ts (ดูยอดที่จะลบที่หน้าพื้นที่เก็บข้อมูล)
    retention: {
        title: "ลบสลิปและประวัติเก่าอัตโนมัติ",
        hint: "ทำวันละครั้งตอนตี 3 · ลบเฉพาะไฟล์รูปสลิปที่ตรวจแล้ว (ข้อมูลการชำระเงินยังอยู่ครบ) · ไม่ลบคำสั่งซื้อ การเงิน ใบกำกับภาษี · สลิปเติมเงินที่ขอใบกำกับภาษีเก็บไว้เสมอ",
        fields: {
            enabled: "เปิดลบอัตโนมัติ",
            slip_days: "ลบรูปสลิปที่ตรวจแล้วเมื่อเก่ากว่า (วัน · ขั้นต่ำ 30)",
            audit_days: "ลบประวัติการดำเนินการของทีมงานเมื่อเก่ากว่า (วัน · ขั้นต่ำ 90)",
            log_days: "ลบคิวงานที่เสร็จ แจ้งเตือนที่อ่านแล้ว ประวัติค้นรหัส/ดึงราคา เมื่อเก่ากว่า (วัน · ขั้นต่ำ 7)",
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
