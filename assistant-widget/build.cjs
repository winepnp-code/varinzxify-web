// วิดเจ็ตไฟล์เดียว หน้าเดโมและหน้าร้านจึงใช้โค้ดชุดเดียวกัน
const fs = require("node:fs");
const path = require("node:path");
const { stripTypeScriptTypes } = require("node:module");
const read = file => fs.readFileSync(path.join(__dirname, file), "utf8");
const source = read("source.html");
const part = tag => {
    const block = source.match(new RegExp("<" + tag + ">([\\s\\S]*?)</" + tag + ">"));
    if (!block) throw new Error("Missing " + tag);
    return block[1].trim();
};
const css = part("style") + "\n" + read("plush.css");
const html = part("template");
const shared = stripTypeScriptTypes(read("plush.ts"))
    .replace(/^import roster .*$/m, "const roster = " + read("supabase-function/crew.json").trim() + ";")
    .replace(/^export /gm, "")
    .replace(/[ \t]+$/gm, "");
const output = `/*! VARINZXIFY Vixie Crew · สร้างด้วย node assistant-widget/build.cjs */
(function () {
    if (document.getElementById("vixie-assistant")) return;
    const script = document.currentScript;
    const BASE = script?.dataset.base || new URL(".", script.src).href;
    const host = document.createElement("div");
    host.id = "vixie-assistant";
    document.body.appendChild(host);
    const R = host.attachShadow({mode:"open"});
    R.innerHTML = ${JSON.stringify("<style>" + css + "</style>" + html)};
${shared}
${part("script")}
})();
`.replaceAll("\\r\\n", "\\n").replaceAll("\r\n", "\n");
new Function(output); // ตรวจ syntax ของไฟล์ที่รวมก่อนเขียน
fs.writeFileSync(path.join(__dirname, "../public/assistant/widget.js"), output);
