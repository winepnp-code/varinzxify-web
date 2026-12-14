import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { defineConfig } from "@playwright/test";
import base from "./playwright.flow.config";

const scratch = mkdtempSync(join(tmpdir(), "varinzxify-theme-collections-"));
const chunks = resolve(".next/dev/static/chunks");
const files = readdirSync(chunks);
const mockedFonts = join(scratch, "fonts.cjs");
const responses = Object.fromEntries([["kanit", "Kanit"], ["prompt", "Prompt"], ["ibm_plex_sans_thai", "IBM Plex Sans Thai"]].map(([slug, family]) => {
    const file = files.find((name) => name.includes(`google_${slug}_`) && name.endsWith(".single.css"))!;
    const css = readFileSync(join(chunks, file), "utf8").match(/@font-face\s*\{[^}]+\}/g)!
        .filter((face) => face.includes("../media/"))
        .map((face) => `/* ${face.includes("U+E01-E5B") ? "thai" : face.includes("U+0-FF") ? "latin" : "latin-ext"} */\n` +
            face.replace(/\.\.\/media\/([^"]+)/g, (_, font) => resolve(chunks, "../media", font).replaceAll("\\", "/").replace(/^[A-Z]:/i, "")))
        .join("\n");
    return [`https://fonts.googleapis.com/css2?family=${family!.replaceAll(" ", "+")}:wght@300;400;500;600;700&display=swap`, css];
}));
writeFileSync(mockedFonts, `module.exports = ${JSON.stringify(responses)};`);

const servers = Array.isArray(base.webServer) ? base.webServer : [];
export default defineConfig({
    ...base,
    webServer: servers.map((server, i) => i === 0 ? {
        ...server,
        command: "npx next start --port 3201",
        env: { ...server.env, LOCAL_DATA_DIR: join(scratch, "db") },
    } : {
        ...server,
        command: "npx next build --webpack && npx next start --port 3200",
        env: { ...server.env, NEXT_FONT_GOOGLE_MOCKED_RESPONSES: mockedFonts },
    }),
});
