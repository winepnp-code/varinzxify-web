import "server-only";

import { cache } from "react";

import { accountApi } from "@/lib/api/endpoints";

// หน้าร้านและหน้าบัญชีใช้โปรไฟล์คำขอเดียวกัน
export const getAccountProfile = cache(() => accountApi.profile());
