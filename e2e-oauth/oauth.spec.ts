import { createHash, randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { json } from "node:stream/consumers";

import { expect, test } from "@playwright/test";
import { stringFromBase64URL } from "@supabase/ssr";

import { FLOW } from "../playwright.flow.config";
import { authOrigin } from "../playwright.oauth.config";

const localAuth = `http://localhost:${FLOW.api}/local-supabase/auth/v1`;
const callback = `http://localhost:${FLOW.web}/auth/callback`;

// จำลองเฉพาะบริการภายนอกบน loopback ให้ SDK สร้าง PKCE จริง แล้วให้ API ร้านตรวจ session ของฐานทดสอบ
const codes = new Map<string, string>();
const auth = createServer(async (req, res) => {
    const url = new URL(req.url!, authOrigin);
    res.setHeader("Content-Type", "application/json");
    if (url.pathname === "/auth/v1/settings") {
        return res.end(JSON.stringify({ external: { google: true, discord: true, facebook: true } }));
    }
    if (url.pathname === "/auth/v1/authorize") {
        const code = randomUUID();
        const challenge = url.searchParams.get("code_challenge");
        if (challenge && url.searchParams.get("code_challenge_method") === "s256") codes.set(code, challenge);
        return res.writeHead(302, { location: `${callback}?code=${code}` }).end();
    }
    if (url.pathname === "/auth/v1/token" && url.searchParams.get("grant_type") === "pkce") {
        const { auth_code, code_verifier } = (await json(req)) as { auth_code: string; code_verifier: string };
        const challenge = codes.get(auth_code);
        codes.delete(auth_code);
        if (!challenge || createHash("sha256").update(code_verifier).digest("base64url") !== challenge) {
            return res.writeHead(400).end(JSON.stringify({ error_code: "bad_code_verifier" }));
        }
        const signup = await fetch(`${localAuth}/signup`, {
            method: "POST",
            headers: { apikey: "local-anon", "Content-Type": "application/json" },
            body: JSON.stringify({ email: `${auth_code}@e2e.local`, password: randomUUID() }),
        });
        const session = await signup.json();
        return res.writeHead(signup.status).end(
            JSON.stringify({
                ...session,
                provider_token: "test-provider",
                provider_refresh_token: "test-provider-refresh",
            }),
        );
    }
    if (url.pathname === "/auth/v1/user") {
        const user = await fetch(`${localAuth}/user`, {
            headers: { apikey: "local-anon", authorization: req.headers.authorization ?? "" },
        });
        return res.writeHead(user.status).end(await user.text());
    }
    res.writeHead(404).end("{}");
});

test.beforeAll(async () => {
    await new Promise<void>((resolve, reject) => {
        auth.once("error", reject);
        auth.listen(Number(new URL(authOrigin).port), "127.0.0.1", resolve);
    });
});
test.afterAll(async () => {
    await new Promise<void>((resolve) => auth.close(() => resolve()));
});

for (const name of ["Google", "Discord", "Facebook"]) {
    for (const path of ["/login", "/register"]) {
        test(`${path} → ${name} → เปิดบัญชีด้วย session ที่ API ยืนยันได้`, async ({ page, context }) => {
            const login = path === "/login";
            const next = login ? "/account?tab=app#history" : "/account";
            await page.goto(login ? `/login?next=${encodeURIComponent(next)}` : path);
            if (login) await page.getByRole("checkbox", { name: /ให้ฉันอยู่ในระบบ/ }).uncheck();
            const start = page.waitForRequest(`${authOrigin}/auth/v1/authorize?*`);
            const returned = page.waitForResponse(`${callback}?*`);
            await page.getByRole("button", { name, exact: true }).click();
            const params = new URL((await start).url()).searchParams;
            expect(params.get("provider")).toBe(name.toLowerCase());
            expect(params.get("redirect_to")).toBe(callback);
            const response = await returned;
            expect(response.headers()["cache-control"]).toContain("no-store");
            const code = new URL(response.url()).searchParams.get("code");
            await expect(page).toHaveURL(next);
            await expect(page.locator("aside").getByText(`${code}@e2e.local`)).toBeVisible();
            await expect(page.getByRole("heading", { name: "ตั้งชื่อผู้ใช้ของคุณ" })).toBeVisible();
            const cookies = await context.cookies();
            expect(cookies.some((c) => c.name === "vzx_oauth_return")).toBe(false);
            const session = cookies.find((c) => /^sb-.*-auth-token$/.test(c.name));
            expect(session?.expires === -1).toBe(login);
            const stored = JSON.parse(stringFromBase64URL(session!.value.slice("base64-".length)));
            expect("provider_token" in stored || "provider_refresh_token" in stored).toBe(false);
        });
    }
}

test("สมัครด้วย Google ผ่านลิงก์ชวนเพื่อน → คนชวนเห็นเพื่อนในหน้าชวนเพื่อน", async ({ page, request, browser }) => {
    const email = `inviter_${randomUUID().slice(0, 8)}@e2e.local`;
    const signup = await request.post(`${localAuth}/signup`, {
        headers: { apikey: "local-anon" },
        data: { email, password: "E2ePass8" },
    });
    const headers = { Authorization: `Bearer ${(await signup.json()).access_token}` };
    const mine = async () =>
        (await (await request.get(`http://localhost:${FLOW.api}/api/v1/me/referrals`, { headers })).json()).data;
    const { code, friends } = await mine();
    expect(friends).toHaveLength(0);
    await page.goto(`/register?ref=${code}`);
    await expect(page.getByText("สมัครผ่านลิงก์ชวนเพื่อน")).toBeVisible();
    await page.getByRole("button", { name: "Google", exact: true }).click();
    await expect(page).toHaveURL("/account");
    expect((await mine()).friends).toMatchObject([{ status: "saving" }]);
    await page.goto("/account/referrals");
    await expect(page.getByRole("heading", { name: "เครดิตสมาชิกใหม่ของคุณ" })).toBeVisible();

    // สมัครเองโดยไม่มีลิงก์ = ไม่มีคนชวน
    const other = await (await browser.newContext()).newPage();
    await other.goto("/register");
    await other.getByRole("button", { name: "Google", exact: true }).click();
    await expect(other).toHaveURL("/account");
    expect((await mine()).friends).toHaveLength(1);
    await other.context().close();
});

test("ยกเลิกที่ผู้ให้บริการ กลับหน้าสมัครโดยไม่ส่งรายละเอียดต่อ", async ({ page, context }) => {
    await page.route(`${authOrigin}/auth/v1/authorize?*`, (route) =>
        route.fulfill({
            status: 302,
            headers: { location: `${callback}?error=access_denied#error_description=private` },
        }),
    );
    await page.goto("/register");
    await page.getByRole("button", { name: "Google", exact: true }).click();
    await expect(page).toHaveURL(/\/register\?error=oauth_failed#?$/);
    expect((await context.cookies()).some((c) => c.name === "vzx_oauth_return")).toBe(false);
});

test("แลกรหัสไม่ผ่าน ลองใหม่ได้โดยยังกลับไปหน้าเดิม", async ({ page, context }) => {
    await page.route(
        `${authOrigin}/auth/v1/authorize?*`,
        (route) => route.fulfill({ status: 302, headers: { location: `${callback}?code=expired` } }),
        { times: 1 },
    );
    await page.goto("/login?next=%2Faccount%3Ftab%3Dapp");
    const discord = page.getByRole("button", { name: "Discord", exact: true });
    await discord.click();
    await expect(page).toHaveURL(/\/login\?error=oauth_failed&next=%2Faccount%3Ftab%3Dapp#?$/);
    expect((await context.cookies()).some((c) => /^sb-.*-auth-token$/.test(c.name))).toBe(false);
    await discord.click();
    await expect(page).toHaveURL("/account?tab=app");
});
