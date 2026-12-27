"use server";

import { revalidatePath } from "next/cache";

import { partnerApi } from "@/lib/api/endpoints";

import { run } from "./result";

/** Server Action หน้า /admin/partners → API varinzxify-api/src/modules/partner/partner.admin.ts */
function changed<T>(fn: () => Promise<T>) {
    return run(async () => {
        const result = await fn();
        revalidatePath("/admin/partners");
        return result;
    });
}

export async function createPartner(input: { name: string; email: string }) {
    return changed(() => partnerApi.create(input));
}

export async function addPartnerKey(id: string) {
    return changed(() => partnerApi.addKey(id));
}

export async function revokePartnerKey(keyId: string) {
    return changed(() => partnerApi.revokeKey(keyId));
}

export async function setPartnerActive(id: string, active: boolean) {
    return changed(() => partnerApi.setActive(id, active));
}
