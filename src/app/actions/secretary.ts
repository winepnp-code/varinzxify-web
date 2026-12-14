"use server";

import { ApiError } from "@/lib/api/client";
import { secretaryApi } from "@/lib/api/endpoints";
import type { SalesPeriod, SecretaryMessage, SecretarySettings } from "@/lib/secretary";

async function result<T>(request: Promise<T>) {
    try {
        return { ok: true as const, data: await request };
    } catch (error) {
        return {
            ok: false as const,
            error: error instanceof ApiError ? error.message : "เลขายังตอบไม่ได้ในตอนนี้ ลองใหม่อีกครั้งนะคะ",
        };
    }
}

// ฝั่ง API เป็นผู้ตรวจสิทธิ์แต่ละการกระทำ แม้มีการเรียก Server Action โดยตรง
export async function askSecretary(input: SecretaryMessage, admin: boolean) {
    return result(admin ? secretaryApi.adminChat(input) : secretaryApi.customerChat(input));
}

export async function saveSecretary(input: SecretarySettings) {
    return result(secretaryApi.update(input));
}

export async function testSecretaryGemini() {
    return result(secretaryApi.testGemini());
}

export async function readSecretaryWork() {
    return result(secretaryApi.work());
}

export async function readSecretaryFinancial(period: SalesPeriod = "today") {
    return result(secretaryApi.financial(period));
}
