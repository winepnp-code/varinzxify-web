"use server";

import { storefrontApi } from "@/lib/api/endpoints";
import { demoMode } from "@/lib/data";

type SiteUpdates = Awaited<ReturnType<typeof storefrontApi.updates>>;

const EMPTY: SiteUpdates = { items: [], unread_count: 0 };

export async function getSiteUpdates(): Promise<SiteUpdates> {
    return demoMode ? EMPTY : storefrontApi.updates();
}

export async function markSiteUpdateRead(id: string) {
    if (demoMode) return { id, read_at: new Date().toISOString() };
    return storefrontApi.markUpdateRead(id);
}

export async function markAllSiteUpdatesRead() {
    if (demoMode) return { marked: 0 };
    return storefrontApi.markAllUpdatesRead();
}
