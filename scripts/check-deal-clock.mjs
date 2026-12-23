// กันตัวนับถอยหลังหลังหัวข้อดีลหาย (เจ้าของสั่ง "อย่าทำหายอีก" 2026-12-24)
// ใช้ใน npm run typecheck (ต้องผ่านก่อน commit) · ถ้าเปลี่ยนโครงสร้างจริง ให้แก้กฎในไฟล์นี้พร้อมกัน
//   ทดสอบบนหน้าเว็บจริงด้วย e2e-flow/showcase.spec.ts (npm run e2e:flow)
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const read = (path) => readFileSync(fileURLToPath(new URL(`../src/${path}`, import.meta.url)), "utf8");

const rules = [
    {
        file: "components/features/home/shelf-tabs.tsx",
        why: 'DealClock ต้องเป็น role="timer" และแสดง ชม. : นาที : วินาที',
        ok: (t) => /export function DealClock/.test(t) && /role="timer"/.test(t) && /<b>\{seconds\}<\/b>/.test(t),
    },
    {
        file: "components/features/home/store-showcase.tsx",
        why: 'หัวข้อ "ดีลพิเศษวันนี้" ต้องมี <DealClock endsAt={headEnd} /> ต่อท้าย',
        ok: (t) => /id="deals-heading"[\s\S]{0,400}<DealClock endsAt=\{headEnd\} \/>/.test(t),
    },
    {
        file: "components/features/home/store-showcase.tsx",
        why: "ไม่มี Flash Sale/วันจบ ต้องนับถึงเที่ยงคืน (?? endOfTodayBangkok(now)) ตัวนับจึงขึ้นเสมอ",
        ok: (t) => /const headEnd = [\s\S]{0,300}\?\? endOfTodayBangkok\(now\);/.test(t) && /function endOfTodayBangkok\(/.test(t),
    },
    {
        file: "components/features/fonts/font-deals.tsx",
        why: 'หัวข้อ HOT "ดีลพิเศษ" ร้านฟอนต์ต้องมี DealClock ต่อท้าย (นับตาม Flash Sale ก่อน)',
        ok: (t) => /<DealClock endsAt=\{endsAt\} \/>/.test(t) && /flashSaleEndsAt \?\? soonestEnd\(deals\)/.test(t),
    },
];

const failed = rules.filter((rule) => !rule.ok(read(rule.file)));
if (failed.length) {
    console.error("check-deal-clock: ตัวนับถอยหลังดีลหาย/ถูกแก้ ↓");
    for (const { file, why } of failed) console.error(`  - src/${file}: ${why}`);
    process.exit(1);
}
console.log(`check-deal-clock: ok (${rules.length} กฎ)`);
