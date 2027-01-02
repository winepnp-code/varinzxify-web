# varinzxify-web: กฎการทำงาน (AI อ่านทุกครั้ง)

repo นี้ = หน้าบ้าน (หน้าร้าน + หน้าจอแอดมิน) คู่กับ https://github.com/winepnp-code/varinzxify-api
ถ้าทำงานในโฟลเดอร์รวม `varinzxify/` ให้อ่าน `../CLAUDE.md` ด้วย (วิธี commit/push ของทั้งโปรเจกต์)

## กฎหลัก
- ก่อน commit: `npm run typecheck` → `npm run build` ต้องผ่าน ไม่ผ่านห้าม commit · ห้าม commit `.env.local`
- ข้อความ commit เขียนตามความจริง 2 ส่วน: "สิ่งที่เจ้าของสั่ง:" และ "สิ่งที่ทำจริง:" (รวมบัคที่เจอ/สิ่งที่ยังไม่ได้ทำ)
- โค้ดเรียบง่าย คอมเมนต์ภาษาไทยบอกว่าใช้ทำอะไร เชื่อมไปไหน · อธิบายงานให้เจ้าของเป็นภาษาไทย
- หน้าเว็บเรียก API ผ่าน `src/lib/api/` เท่านั้น ห้าม import โค้ด API แบบ runtime (`check-boundaries.mjs` ตรวจ)
- `api-types/` สร้างอัตโนมัติจากฝั่ง API ห้ามแก้เอง

## ชุด UI "Varinz Motion Kit" (ใช้ของกลางเสมอ ห้ามทำซ้ำเอง)
อยู่ใน `src/components/ui/`
- **แจ้งผล** ใช้ `toast.success / error / info / warning / loading / promise` และ `toast.result(res, "ข้อความสำเร็จ")` สำหรับ ActionResult
  import จาก `@/components/ui/overlay` ห้ามทำ `useState(msg)` + `<span role="status">` แบบเดิม
  (ข้อความ validation ที่ผูกกับช่องกรอก ยังแสดงใต้ช่องได้)
- **ถามยืนยัน** ใช้ `if (await confirm({ title, description, danger: true }))` ห้ามใช้ `window.confirm` หรือปุ่มกด 2 ครั้ง
- **กล่อง/แผง** ได้แก่ `Modal` (กลางจอ), `Sheet side="left|right|bottom"` (Drawer / Bottom Sheet), `Popover`, `Tip` (tooltip แทน `title=`)
  ทั้งหมด import จาก `@/components/ui/overlay` · เมนูมือถือใช้ `components/layout/mobile-nav.tsx`
- **กำลังโหลด** ใช้ `<Button loading={pending}>`, `<Loader />` (แบบที่แอดมินเลือก), `Skeleton*` (`ui/skeleton.tsx`), `PageLoading` (`ui/page-loading.tsx`) ใน `loading.tsx`
- **ตัวโหลดแบบใหม่** เพิ่ม 1 รายการใน `ui/loaders/registry.ts` + CSS `.vz-ld-<key>` ใน `ui/loaders/loaders.css` (ใน `@layer components`) ไม่ต้องแก้ API
- **สี** ใช้ token ธีมเท่านั้น (`primary`, `accent`, `success`, `warning`, `destructive`, `pastel-*`, `card`, `muted`) ห้ามใส่สีตายตัว เช่น `emerald-700` เพื่อให้เปลี่ยนตามธีม/โหมดมืดที่แอดมินตั้ง
- **ค่าตั้ง** อยู่ใน setting key `ui` (หลังบ้าน → ตั้งค่า → หน้าตา & การเคลื่อนไหว) อ่านด้วย `useUi()` ถ้าจะเพิ่มช่องใหม่ ให้ใส่ `.default()` ใน `settings.dto.ts` ฝั่ง API และ `DEFAULT_UI` ใน `lib/ui-settings.ts`
- CSS ของ overlay/loader ต้องอยู่ใน `@layer components` (ไม่งั้นทับคลาส Tailwind อย่าง `fixed`)

## ความเร็ว (เหตุผลและตัวเลขทุกหน้าอยู่ที่ `docs/SPEED.md`)
- หน้าใหม่: เริ่มดึงข้อมูลก่อนแล้วค่อยรอตรวจสิทธิ์ ใช้ `staffData()` / `memberData()` จาก `src/lib/auth.ts` (เฉพาะการอ่าน) · ข้อมูลที่ไม่ขึ้นต่อกันใช้ `Promise.all`
- โครงหน้าและเมนูห้ามรอตัวเลขประกอบ · ฟอร์มในรายการยาวให้สร้างตอนกดเปิด
- ห้ามลบสคริปต์ `$RT` ใน `src/app/layout.tsx` · อัปเกรด Next/React แล้วต้องเช็กว่ายังได้ผล

## แผนระบบในอนาคต
- แผนและสัญญา API ทุกระบบอยู่ที่ repo API: `../varinzxify-api/docs/ROADMAP.md` (https://github.com/winepnp-code/varinzxify-api/blob/main/docs/ROADMAP.md) อ่านก่อนทำหน้าเว็บของระบบใหม่
