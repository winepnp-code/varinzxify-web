import type { OnlineTopupMethod } from "@/components/features/account/wallet-online-topup";

export const topupOptions = [
    { id: "gift", label: "TrueMoney Wallet (อั่งเปา)" },
    { id: "bank", label: "โอนธนาคารและแนบสลิป" },
    { id: "promptpay", label: "PromptPay QR" },
    { id: "truemoney", label: "TrueMoney Wallet" },
] as const;

export function availableTopupOptions(enabled: Record<OnlineTopupMethod, boolean> & { gift?: boolean }, bank: boolean) {
    return topupOptions.filter(({ id }) => (id === "bank" ? bank : enabled[id] === true));
}
