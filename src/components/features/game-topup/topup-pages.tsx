import { notFound } from "next/navigation";

import { ApiError } from "@/lib/api/client";
import { accountApi, gameTopupApi } from "@/lib/api/endpoints";
import { getActor } from "@/lib/auth";
import { channelDef } from "@/lib/channels";
import { requireChannel } from "@/lib/feature-guard";

import { BillPayForm } from "./bill-pay-form";
import {ProviderArt} from "./provider-art";
import { GameGrid } from "./game-grid";
import { GameTopupForm } from "./game-topup-form";

/**
 * หน้าของช่องทาง wePAY แบบใหม่ (ใช้ร่วมกัน):
 *   /mobile, /mobile/[slug]  = เติมเงินมือถือ (channel "mobile", API ?type=mobile)
 *   /cards,  /cards/[slug]   = บัตรเงินสด/บัตรเกม (channel "cards", API ?type=card)
 *   /bills,  /bills/[slug]   = จ่ายบิล (channel "bills", API ?type=bill) → ฟอร์ม BillPayForm (เลขอ้างอิง + ยอดบิล)
 * ข้อมูล: API GET /game-topup/games?type= และ /game-topup/games/:slug (varinzxify-api/src/modules/game-topup)
 * สั่งซื้อ: GameTopupForm → POST /game-topup/orders → ติดตามที่ /games/orders/[id]
 * ช่องทางปิดที่ /admin/settings/channels = 404 (requireChannel)
 */
const PAGES = {
    mobile: { channel: "mobile", type: "mobile", basePath: "/mobile", eyebrow: "Mobile Top-up" },
    cards: { channel: "cards", type: "card", basePath: "/cards", eyebrow: "Cash & Game Cards" },
    bills: { channel: "bills", type: "bill", basePath: "/bills", eyebrow: "Bill Payment" },
} as const;
type PageKey = keyof typeof PAGES;

/** หน้ารวมค่าย (/mobile, /cards) */
export async function TopupListPage({ page, focusSearch }: { page: PageKey; focusSearch?: boolean }) {
    const p = PAGES[page];
    await requireChannel(p.channel);
    const def = channelDef(p.channel);
    const data = await gameTopupApi.games(p.type).catch(() => ({ live: false, items: [] }));

    return (
        <div className="container-page pb-12">
            <header className="space-y-1 py-6">
                <p className="text-sm font-medium text-primary">{p.eyebrow}</p>
                <h1 className="text-3xl">{def.title ?? def.label}</h1>
                {def.subtitle && <p className="text-sm text-muted-foreground">{def.subtitle}</p>}
                {!data.live && data.items.length > 0 && (
                    <p role="status" className="rounded-xl bg-pastel-peach px-4 py-2 text-sm text-warning">
                        เปิดให้สั่งเร็ว ๆ นี้ · ดูรายการและราคาได้ก่อน ระบบอัตโนมัติกำลังเชื่อมต่อผู้ให้บริการ
                    </p>
                )}
            </header>
            <GameGrid games={data.items} kind={p.type} basePath={p.basePath} focusSearch={focusSearch} />
        </div>
    );
}

/** โหลดค่ายเดียว · ไม่พบ หรือเป็นคนละประเภทกับหน้า → 404 */
export async function loadTopupItem(page: PageKey, slug: string) {
    const want = page === "mobile" ? "mtopup" : page === "bills" ? "billpay" : "cashcard";
    try {
        const item = await gameTopupApi.game(slug);
        if (item.type !== want) notFound();
        return item;
    } catch (err) {
        if (err instanceof ApiError && err.status === 404) notFound();
        throw err;
    }
}

/** หน้าค่ายเดียว (/mobile/[slug], /cards/[slug]): เลือกยอด → เบอร์ (มือถือ) → จ่าย */
export async function TopupItemPage({ page, slug }: { page: PageKey; slug: string }) {
    const p = PAGES[page];
    await requireChannel(p.channel);
    const [item, actor] = await Promise.all([loadTopupItem(page, slug), getActor()]);
    const balance = actor
        ? await accountApi
              .wallet()
              .then((w) => w.balance_satang)
              .catch(() => null)
        : null;

    return (
        <div className="container-page max-w-4xl pb-12">
            <header className="flex items-center gap-4 py-6">
                <div className="relative aspect-square w-24 shrink-0 overflow-hidden rounded-2xl"><ProviderArt company={item.company_id} name={item.name}/></div><div>
                <p className="text-sm font-medium text-primary">{channelDef(p.channel).label}</p>
                <h1 className="text-3xl">{item.name}</h1>
                {item.description && <p className="text-sm text-muted-foreground">{item.description}</p>}
            </div></header>
            {item.input==="phone"&&<ol className="mb-5 grid gap-2 rounded-2xl bg-muted p-4 text-sm sm:grid-cols-3">
             <li>① เลือกยอดหรือแพ็กเสริม</li><li>② กรอกเบอร์ในเครือข่ายนี้</li><li>③ ตรวจเบอร์และยอดจ่ายก่อนยืนยัน</li>
            </ol>}
            {item.input === "bill" ? (
                <BillPayForm item={item} signedIn={Boolean(actor)} balanceSatang={balance} />
            ) : (
            <GameTopupForm
                game={{
                    slug: item.slug,
                    name: item.name,
                    live: item.live,
                    input: item.input,
                    servers: item.servers,
                    needsServer: item.needs_server,
                    uidHint: item.uid_hint,
                    packages: item.packages,
                }}
                basePath={p.basePath}
                signedIn={Boolean(actor)}
                balanceSatang={balance}
            />
            )}
        </div>
    );
}
