import type { ThemeValue } from "@/lib/theme";
import {
    type HomeDesign,
    type HomeDesignBlock,
    homeDesignSchema,
    type HomeTemplate,
} from "@/lib/validators/home-design";

type CustomDesign = Exclude<HomeDesign, { template: "original" }>;
export type ResolvedHomeDesign = Required<CustomDesign>;

const retailBlocks: HomeDesignBlock[] = ["quick_actions", "categories", "apps", "games", "fonts"];

export const HOME_PRESETS = {
    lavender: {
        name: "ม่วงละมุน",
        description: "การ์ดหมวดหลักเหนือแถวสินค้า",
        primary: "#6941ae",
        accent: "#9062cb",
        background: "#faf7fd",
        card: "standard",
        blocks: retailBlocks,
    },
    mint: {
        name: "มิ้นต์–ลาเวนเดอร์",
        description: "การ์ดหมวดสีสลับและเติมเกมขึ้นก่อน",
        primary: "#6847ad",
        accent: "#138475",
        background: "#f4fcfa",
        card: "cover",
        blocks: ["quick_actions", "categories", "games", "apps", "fonts"],
    },
    berry: {
        name: "ชมพูเข้ม",
        description: "แถบกระโดดไปยังแอป เกม และฟอนต์",
        primary: "#a62556",
        accent: "#cc5277",
        background: "#fff6f7",
        card: "standard",
        blocks: retailBlocks,
    },
    rose: {
        name: "ชมพูโรส",
        description: "แอป เกม และฟอนต์อยู่ในสามคอลัมน์",
        primary: "#8a315d",
        accent: "#bd605d",
        background: "#fff7f5",
        card: "compact",
        blocks: retailBlocks,
    },
    "pastel-sidebar": {
        name: "พาสเทลเมนูข้าง",
        description: "เมนูหมวดด้านซ้ายใต้แบนเนอร์",
        primary: "#4d50a8",
        accent: "#a04983",
        background: "#faf8ff",
        card: "compact",
        blocks: ["categories", "quick_actions", "apps", "games", "fonts"],
    },
} satisfies Record<
    HomeTemplate,
    Pick<ResolvedHomeDesign, "primary" | "accent" | "background" | "card" | "blocks"> & {
        name: string;
        description: string;
    }
>;

export const HOME_BLOCK_LABELS: Record<HomeDesignBlock, string> = {
    quick_actions: "เมนูลัด",
    categories: "เมนูหมวด",
    apps: "แอปพรีเมียม",
    games: "เติมเกม",
    fonts: "ฟอนต์",
};

export function parseHomeDesign(value: unknown): HomeDesign {
    const result = homeDesignSchema.safeParse(value);
    return result.success ? result.data : { template: "original" };
}

export function resolveHomeDesign(design: CustomDesign, storeTheme: ThemeValue): ResolvedHomeDesign {
    const preset = HOME_PRESETS[design.template];
    const dark = storeTheme.mode === "dark";
    return {
        template: design.template,
        primary: design.primary ?? preset.primary,
        accent: design.accent ?? preset.accent,
        background: design.background ?? (dark ? storeTheme.background : preset.background),
        font: design.font ?? "store",
        card: design.card ?? preset.card,
        blocks: design.blocks ?? preset.blocks,
    };
}
