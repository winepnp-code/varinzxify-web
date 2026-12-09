// Keeps the client a pure UI: it may talk to the backend only over HTTP (src/lib/api).
// varinzxify-api (alias @api/*) may appear in `import type` only (erased at build); any runtime import fails the check.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../src", import.meta.url));
const API = String.raw`(?:@api\/|(?:\.\.\/)+varinzxify-api)`;
const BACKEND = new RegExp(String.raw`from\s+["'](${API}[^"']*)["']`);
const DYNAMIC = new RegExp(String.raw`import\(\s*["']${API}[^"']*["']\s*\)`, "g");
const problems = [];

function walk(dir) {
    for (const name of readdirSync(dir)) {
        const full = join(dir, name);
        if (statSync(full).isDirectory()) walk(full);
        else if (/\.(tsx?|mjs|js)$/.test(name)) check(full);
    }
}

function check(file) {
    // join multi-line import statements so `import type {\n ...\n} from` is seen whole
    const text = readFileSync(file, "utf8");
    const statements = text.match(/^\s*(?:import|export)\b[^;]*?from\s+["'][^"']+["']/gm) ?? [];
    for (const st of statements) {
        const m = st.match(BACKEND);
        if (m && !/^\s*(?:import|export)\s+type\b/.test(st))
            problems.push(`${relative(root, file)}: runtime import of ${m[1]}`);
    }
    for (const d of text.match(DYNAMIC) ?? []) problems.push(`${relative(root, file)}: dynamic ${d}`);
}

walk(root);
if (problems.length) {
    console.error(
        "varinzxify-client must reach the backend through the API (src/lib/api), not by importing it:\n  " +
            problems.join("\n  "),
    );
    process.exit(1);
}
console.log("check:boundaries ok — varinzxify-client has no runtime imports of varinzxify-api");
