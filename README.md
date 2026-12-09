# varinzxify-web — หน้าเว็บร้าน varinzxify

หน้าบ้านของร้านขายสินค้าดิจิทัล varinzxify: **หน้าร้านลูกค้า + หน้าจอแอดมิน** (`/admin`)
Next.js 16 · React 19 · TypeScript 7 · Tailwind 4 · shadcn/ui · motion

เป็น UI อย่างเดียว ไม่มี business logic และไม่ต่อฐานข้อมูลเอง ทุกข้อมูลมาจาก
**[varinzxify-api](https://github.com/winepnp-code/varinzxify-api)** ผ่าน HTTP (`src/lib/api/`)

```
src/app/(main|auth)/        หน้าร้าน + บัญชีลูกค้า, เข้าสู่ระบบ/สมัคร
src/app/admin/              หน้าจอแอดมิน (สิทธิ์ตรวจซ้ำที่ API ทุกครั้ง)
src/components/features/    คอมโพเนนต์แยกตามเรื่อง
src/components/ui/          ชุด UI กลาง: ตัวโหลด 20 แบบ, toast, Modal, Drawer, Popover (ดู CLAUDE.md)
src/lib/api/                จุดเดียวที่เรียก varinzxify-api
src/lib/validators/         Zod schema ของฟอร์ม (สำเนาจาก api)
api-types/                  ชนิดข้อมูลของ API (.d.ts สร้างอัตโนมัติ ห้ามแก้เอง)
```

## เริ่มใช้งาน

ต้องมี Node.js 26

```bash
npm install -g npm@12.2.3
npm install
cp .env.example .env.local     # ใส่ NEXT_PUBLIC_API_URL ฯลฯ (ไม่ตั้ง = โหมดตัวอย่าง ดูหน้าเว็บได้เลย)
npm run dev                    # http://localhost:3000
```

แนะนำให้โคลนคู่กับ API ไว้ในโฟลเดอร์เดียวกัน:

```
varinzxify/
├─ varinzxify-client/   ← repo นี้ (varinzxify-web)
└─ varinzxify-api/      ← repo varinzxify-api
```

แบบนี้ชนิดข้อมูลจะอ่านจากโค้ด API ตรงๆ ถ้าโคลน repo นี้อย่างเดียว จะใช้สำเนาใน `api-types/` แทน
(ตั้งไว้ใน `tsconfig.json` → `paths` `@api/*`)

## คำสั่ง

| คำสั่ง | ทำอะไร |
| --- | --- |
| `npm run dev` | รันหน้าเว็บ |
| `npm run typecheck` | ตรวจว่าไม่ import โค้ด API แบบ runtime + ตรวจ TypeScript |
| `npm run build` | build production |
| `npm run e2e` | ทดสอบหน้าเว็บ (Playwright) ครั้งแรกรัน `npx playwright install` |
| `npm run format` | จัดรูปแบบโค้ด (prettier) |

## Deploy (Vercel)

สร้างโปรเจกต์จาก repo นี้ ใส่ env ตาม `.env.example` (`INTERNAL_API_KEY` ต้องตรงกับฝั่ง API)
