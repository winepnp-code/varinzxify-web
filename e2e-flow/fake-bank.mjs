/** โหลดก่อน API ใน e2e (playwright.flow.config.ts): คำขอไป FluxGate วิ่งไปธนาคารจำลองในเครื่องที่เทสต์เปิดเอง */
const real = globalThis.fetch;
globalThis.fetch = (input, init) =>
    real(typeof input === "string" ? input.replace(/^https:\/\/fluxgate\.online\//, "http://127.0.0.1:3203/") : input, init);
