import type { Guide } from "../types";

/** คู่มือหลังบ้าน หัวข้อ "storefront" (ย้ายมาจาก page-guides.ts เดิม) · รวมที่ ../index.ts */
export const STOREFRONT_GUIDES: Guide[] = [
    {
        slug: "sections",
        audience: "admin",
        topic: "storefront",
        title: "ลำดับส่วนต่าง ๆ บนหน้าแรก",
        summary: "ลากเพื่อเรียงลำดับส่วนบนหน้าแรก",
        permission: "content.manage",
        pages: ["/admin/sections"],
        blocks: [
            {
                type: "step",
                text: "ลากเพื่อเรียงลำดับส่วนบนหน้าแรก",
                href: "/admin/sections",
            },
            {
                type: "step",
                text: "กดสวิตช์เพื่อซ่อน/แสดง",
            },
            {
                type: "step",
                text: "ดูพรีวิวด้านข้างก่อนบันทึก",
            },
        ],
    },
    {
        slug: "content",
        audience: "admin",
        topic: "storefront",
        title: "คำถามที่พบบ่อย (FAQ)",
        summary: "เพิ่ม แก้ และเรียงคำถามที่ลูกค้าถามบ่อย",
        permission: "content.manage",
        pages: ["/admin/r/faqs"],
        blocks: [
            {
                type: "step",
                text: "กด «เพิ่มใหม่» หรือเลือกคำถามที่ต้องการแก้",
                href: "/admin/r/faqs",
            },
            {
                type: "step",
                text: "แก้ข้อความแล้วบันทึก",
            },
            {
                type: "warning",
                text: "คำถามใน FAQ ถูกใช้ตอบลูกค้าโดยเลขาด้วย เขียนให้สั้นและชัด",
            },
        ],
    },
    {
        slug: "notifications",
        audience: "admin",
        topic: "storefront",
        title: "การแจ้งเตือน",
        summary: "เลือกกลุ่มลูกค้า",
        permission: "notifications.manage",
        pages: ["/admin/notifications"],
        blocks: [
            {
                type: "step",
                text: "เลือกกลุ่มลูกค้า",
                href: "/admin/notifications",
            },
            {
                type: "step",
                text: "เขียนข้อความแจ้งเตือน",
            },
            {
                type: "step",
                text: "ส่งทันทีหรือตั้งเวลา",
            },
            {
                type: "warning",
                text: "ส่งแล้วยกเลิกไม่ได้ ตรวจข้อความก่อนส่ง",
            },
        ],
    },
    {
        slug: "settings-store",
        audience: "admin",
        topic: "storefront",
        title: "ข้อมูลร้าน",
        summary: "ใส่ชื่อร้าน คำโปรย และโลโก้",
        permission: "settings.manage",
        pages: ["/admin/settings/store"],
        blocks: [
            {
                type: "step",
                text: "ใส่ชื่อร้าน คำโปรย และโลโก้",
                href: "/admin/settings/store",
            },
            {
                type: "step",
                text: "ดูพรีวิวด้านล่าง",
            },
            {
                type: "step",
                text: "ช่องทางติดต่ออยู่แท็บข้าง ๆ · แบนเนอร์และสีอยู่ในเมนูหมวดหน้าร้าน",
            },
        ],
    },
    {
        slug: "settings-theme",
        audience: "admin",
        topic: "storefront",
        title: "สี ฟอนต์ และธีม",
        summary: "เลือกชุดสีสำเร็จรูป หรือปรับสีเอง",
        pages: ["/admin/settings/theme"],
        blocks: [
            {
                type: "step",
                text: "เลือกชุดสีสำเร็จรูป หรือปรับสีเอง",
                href: "/admin/settings/theme",
            },
            {
                type: "step",
                text: "หัวข้อ พื้นหลังเว็บ: เลือกตามชุดสี หรือขาวล้วน แยกหน้าร้านกับหลังบ้านได้",
            },
            {
                type: "step",
                text: "ดูพรีวิวปุ่มและการ์ด",
            },
            {
                type: "step",
                text: "บันทึก",
            },
            {
                type: "warning",
                text: "ตรวจว่าตัวอักษรบนปุ่มยังอ่านง่าย (สีตัดกันพอ)",
            },
        ],
    },
    {
        slug: "settings-effects",
        audience: "admin",
        topic: "storefront",
        title: "ตกแต่งร้านด้วยเอฟเฟกต์",
        summary: "เลือกชุดตกแต่งสำเร็จรูป หรือปรับลายลอย พื้นหลัง และการฉลองเอง",
        keywords: ["เอฟเฟค", "เอฟเฟกต์", "ตกแต่ง", "หิมะ", "พลุ", "เทศกาล"],
        permission: "settings.manage",
        pages: ["/admin/settings/effects"],
        blocks: [
            {
                type: "step",
                text: "กดเลือกชุดตกแต่งที่ชอบ แล้วดูตัวอย่างด้านล่าง",
                href: "/admin/settings/effects",
            },
            {
                type: "step",
                text: "กด «ลองดู» เพื่อดูเอฟเฟกต์ฉลองตอนลูกค้าซื้อ เติมเงิน หรือแลกดาว",
            },
            {
                type: "step",
                text: "กดบันทึก หน้าร้านจึงเปลี่ยน",
            },
            {
                type: "warning",
                text: "ช่วงเทศกาลในปฏิทิน ลายเทศกาลจะขึ้นแทนลายลอยของชุด หมดช่วงแล้วกลับมาเอง",
            },
        ],
    },
    {
        slug: "settings-home-text",
        audience: "admin",
        topic: "storefront",
        title: "แบนเนอร์หลักและข้อความหน้าแรก",
        summary: "เลือกแบบแบนเนอร์: คลาสสิก / สไลด์โชว์เห็นภาพข้างๆ / สไลด์เต็มกว้าง",
        pages: ["/admin/settings/home_text"],
        blocks: [
            {
                type: "step",
                text: "เลือกแบบแบนเนอร์: คลาสสิก / สไลด์โชว์เห็นภาพข้างๆ / สไลด์เต็มกว้าง",
                href: "/admin/settings/home_text",
            },
            {
                type: "step",
                text: "แบบสไลด์: ตั้งเลื่อนอัตโนมัติ ความเร็ว และจะแสดงหัวข้อทับรูปไหม",
            },
            {
                type: "step",
                text: "เพิ่มรูปที่ «เพิ่ม/แก้รูปแบนเนอร์» (ตำแหน่ง Hero · 1 แบนเนอร์ = 1 สไลด์ · เรียงตามลำดับ)",
            },
            {
                type: "step",
                text: "อยากให้ลูกค้ากดแบนเนอร์แล้วไปหน้าอื่น ใส่ที่ช่อง «ลิงก์เมื่อกดแบนเนอร์» · ไม่บังคับ เว้นว่างได้",
            },
            {
                type: "step",
                text: "ดูพรีวิวด้านล่าง แล้วกดบันทึก",
            },
            {
                type: "warning",
                text: "รูปแนะนำแนวนอน 8:3 (1600×600px ตรงกับที่ระบบย่อให้) · มือถือแสดงแบบ 16:9 ขอบซ้ายขวาจะถูกตัด ให้ของสำคัญอยู่กลางรูป",
            },
            {
                type: "warning",
                text: "ยังไม่มีแบนเนอร์ Hero เลย หน้าแรกจะใช้แบบคลาสสิกกับข้อความสำรองไปก่อน",
            },
        ],
    },
    {
        slug: "settings-ui",
        audience: "admin",
        topic: "storefront",
        title: "หน้าตาและการเคลื่อนไหว",
        summary: "เลือกตัวโหลด ระดับการเคลื่อนไหว และตำแหน่งการแจ้งเตือน",
        pages: ["/admin/settings/ui"],
        blocks: [
            {
                type: "step",
                text: "เลือกตัวโหลด ระดับการเคลื่อนไหว และตำแหน่งการแจ้งเตือน",
                href: "/admin/settings/ui",
            },
            {
                type: "step",
                text: "ส่วน «ปุ่มลอยบนหน้าร้าน»: เลือกว่าจะแสดงบนจอคอม / มือถือ-แท็บเล็ต และให้ลูกค้ากดซ่อนได้ไหม",
            },
            {
                type: "step",
                text: "บันทึก แล้วเปิดหน้าร้านทั้งบนคอมและมือถือดูอีกครั้ง",
            },
            {
                type: "warning",
                text: "ปิดปุ่มลอยบนอุปกรณ์ไหน เพลงประจำร้านจะไม่เล่นบนอุปกรณ์นั้นด้วย",
            },
        ],
    },
    {
        slug: "settings-maintenance",
        audience: "admin",
        topic: "storefront",
        title: "ปิดปรับปรุง",
        summary: "เลือก «ปิดปรับปรุงทั้งร้าน» หรือ «งดรับออเดอร์ชั่วคราว»",
        permission: "settings.manage",
        pages: ["/admin/settings/maintenance"],
        blocks: [
            {
                type: "step",
                text: "เลือก «ปิดปรับปรุงทั้งร้าน» หรือ «งดรับออเดอร์ชั่วคราว»",
                href: "/admin/settings/maintenance",
            },
            {
                type: "step",
                text: "เขียนข้อความแจ้งลูกค้า",
            },
            {
                type: "step",
                text: "บันทึก",
            },
            {
                type: "warning",
                text: "อย่าลืมกลับมาปิดโหมดนี้ แถบสีแดงด้านบนหลังบ้านจะเตือนตลอด",
            },
        ],
    },
    {
        slug: "settings-music",
        audience: "admin",
        topic: "storefront",
        title: "เพลงประกอบหน้าร้าน",
        summary: "ใช้เพลงในตัวหรืออัปโหลดเพลงของร้าน ไม่มีโฆษณา ไม่มีวิดีโอ",
        permission: "settings.manage",
        pages: ["/admin/settings/music"],
        blocks: [
            {
                type: "step",
                text: "เลือกแหล่งเพลง “เพลงของร้าน” แล้วกดเพลงในตัว หรืออัปโหลดไฟล์ MP3 (ไม่เกิน 10 MB)",
                href: "/admin/settings/music",
            },
            {
                type: "step",
                text: "เลือกหน้าตาปุ่ม เช่น จิ้งจอกใส่หูฟัง",
            },
            {
                type: "step",
                text: "กดลองเล่นในพรีวิว แล้วบันทึก",
            },
            {
                type: "warning",
                text: "เบราว์เซอร์ส่วนใหญ่ห้ามมีเสียงก่อนลูกค้าแตะจอ เพลงจึงเริ่มตอนแตะครั้งแรก · ใช้เฉพาะเพลงที่ร้านมีสิทธิ์ใช้",
            },
        ],
    },
    {
        slug: "settings-features",
        audience: "admin",
        topic: "storefront",
        title: "เปิด/ปิดระบบ",
        summary: "ปิดฟีเจอร์ที่ร้านยังไม่ใช้ เช่น กระเป๋าเงิน สะสมดาว",
        permission: "settings.manage",
        pages: ["/admin/settings/features"],
        blocks: [
            {
                type: "step",
                text: "ปิดฟีเจอร์ที่ร้านยังไม่ใช้ เช่น กระเป๋าเงิน สะสมดาว",
                href: "/admin/settings/features",
            },
            {
                type: "step",
                text: "บันทึก เมนูหน้าร้านจะซ่อนตาม",
            },
        ],
    },
    {
        slug: "settings-channels",
        audience: "admin",
        topic: "storefront",
        title: "ช่องทางขาย",
        summary: "เปิดช่องทางขายที่ใช้ (ร้านค้า เติมเงิน เติมเกม ฟอนต์)",
        permission: "settings.manage",
        pages: ["/admin/settings/channels"],
        blocks: [
            {
                type: "step",
                text: "เปิดช่องทางขายที่ใช้ (ร้านค้า เติมเงิน เติมเกม ฟอนต์)",
                href: "/admin/settings/channels",
            },
            {
                type: "step",
                text: "เลือกช่องทางที่เป็นหน้าแรก",
            },
            {
                type: "warning",
                text: "ปิดช่องทางแล้ว หน้าของช่องทางนั้นจะขึ้น 404",
            },
        ],
    },
];
