# ผู้ช่วยหน้าเว็บ "Vixie Crew"

วิดเจ็ตแชตลอยมุมขวาล่างของหน้าร้าน ตอบคำถามลูกค้าด้วย AI · อ่านอย่างเดียว ไม่มีสิทธิ์แก้ไขเว็บ

| ไฟล์ | หน้าที่ |
| --- | --- |
| `source.html` | ซอร์สหลัก (หน้าเดโม + วิดเจ็ต) เปิดดู/ทดสอบได้ด้วย static server |
| `build.cjs` | `node assistant-widget/build.cjs` → สร้าง `public/assistant/widget.js` (ตัดส่วนเดโม ห่อด้วย Shadow DOM) |
| `../public/assistant/chars/` | รูปตัวละคร (ย่อเหลือสูง 360px) |
| `supabase-function/index.ts` | สำเนาโค้ด Edge Function `assistant-chat` (Supabase project `exqqfuszwkqkahktofkd`) |
| `src/app/(main)/layout.tsx` | โหลดด้วย afterInteractive เฉพาะร้านหลัก ปิดอัตโนมัติเมื่อกำหนด RENTAL_TENANT หรือ RENTAL_PORTAL เพื่อแยกประวัติแชต |

## กฎของผู้ช่วย (เจ้าของร้านกำหนด)
- ตอบได้เฉพาะ: รายละเอียดสินค้าที่ขาย · ลูกเล่น/ฟีเจอร์ของเว็บ · ช่องทางติดต่อ/แจ้งเคลม · เอฟเฟกต์ที่ลูกค้ากดเอง
- ห้ามเปิดเผยข้อมูลเชิงลึก/ภายใน (ยอดขาย จำนวนสมาชิก สต๊อกภายใน ต้นทุน ระบบหลังบ้าน ข้อมูลลูกค้าคนอื่น)
- ไม่มี tool ใด ๆ: สั่งซื้อ คืนเงิน แก้บัญชี หรือแก้เว็บไม่ได้

## ตั้งค่า
- Supabase secrets ของ project ข้างบน: `ANTHROPIC_API_KEY` (จำเป็น), `MODEL` (ไม่ใส่ = claude-opus-5-5, ใส่ `claude-haiku-5-5` เพื่อประหยัด)
- ข้อมูลสินค้า/โปรเพิ่มเติม: ตาราง `assistant_knowledge` (topic, content, active) — ฟังก์ชันอ่านทุก 1 ชม.
- CSP ของเว็บ (`next.config.ts`) ไม่ต้องแก้: สคริปต์/รูปมาจากโดเมนเดียวกัน (`'self'`) และเรียก `https://*.supabase.co` ได้อยู่แล้ว
