// ตรวจคู่มือไม่ตกยุค: ทุก target ("พาไปดู") ใน src/content/guides ต้องมีจุด data-guide="..." หรือ guide="..." อยู่จริงในหน้าเว็บ
// ใช้ใน npm run typecheck · ถ้าเปลี่ยน/ลบปุ่ม ให้แก้ target ในคู่มือด้วย
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const src = fileURLToPath(new URL("../src", import.meta.url));
const guidesDir = join(src, "content", "guides");

function files(dir) {
    return readdirSync(dir).flatMap((name) => {
        const full = join(dir, name);
        if (statSync(full).isDirectory()) return files(full);
        return /\.tsx?$/.test(name) ? [full] : [];
    });
}

// target ที่คู่มือใช้ → ไฟล์ที่อ้าง
const targets = new Map();
for (const file of files(guidesDir)) {
    for (const m of readFileSync(file, "utf8").matchAll(/target:\s*"([^"]+)"/g)) {
        targets.set(m[1], relative(src, file));
    }
}

// จุดที่มีอยู่จริงในหน้าเว็บ (ไม่นับโฟลเดอร์คู่มือเอง)
const found = new Set();
for (const file of files(src)) {
    if (file.startsWith(guidesDir)) continue;
    const text = readFileSync(file, "utf8");
    for (const m of text.matchAll(/(?:data-guide|guide)=["']([^"']+)["']/g)) found.add(m[1]);
    // แบบมีเงื่อนไข เช่น data-guide={first ? "categories.move" : undefined} (ใส่เฉพาะแถวแรก)
    for (const m of text.matchAll(/(?:data-guide|guide)=\{[^}]*?["']([a-z0-9][a-z0-9._-]*)["'][^}]*\}/g)) found.add(m[1]);
}

const missing = [...targets].filter(([t]) => !found.has(t));
if (missing.length) {
    console.error("คู่มือชี้ไปจุดที่ไม่มีในหน้าเว็บ (เพิ่ม data-guide หรือแก้ target):");
    for (const [t, file] of missing) console.error(`  - ${t}  (${file})`);
    process.exit(1);
}
console.log(`check-guides: ok (${targets.size} จุดพาไปดู)`);
