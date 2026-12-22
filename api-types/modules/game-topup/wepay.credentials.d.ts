export type WepayCredentials = {
    source: 'env' | 'admin';
    username: string;
    password: string;
    callbackSecret: string;
    serverIp: string | null;
    locked: boolean;
};
export type CredentialRow = {
    provider: string;
    username: string;
    password_enc: string;
    callback_secret_enc: string;
    server_ip: string | null;
    locked: boolean;
    locked_at: string | null;
    locked_by: string | null;
    updated_at: string;
};
/** ตั้งค่าผ่าน env อยู่ไหม (ถ้าใช่ หลังบ้านแก้ไม่ได้) */
export declare const wepayFromEnv: () => boolean;
/** ห้ามส่งค่าตั้งผิดชนิดที่อาจมีข้อมูลลับกลับไปในช่อง IP */
export declare function registeredIpValue(ip: string | null | undefined): string | null;
/** ตัวตรวจ VPS อ่านเฉพาะ IP จากแหล่งเดียวกับการ์ด wePAY โดยไม่โหลดรหัสผ่าน */
export declare function registeredWepayIp(): Promise<string | null>;
/** เรียกหลังบันทึก/ปลดล็อก (และในเทสต์) */
export declare function clearWepayCredentialsCache(): void;
export declare function credentialRow(): Promise<CredentialRow | null>;
/** ข้อมูลเชื่อมต่อที่ใช้งานอยู่ → null = ยังไม่ได้ตั้ง/ตั้งไม่ครบ */
export declare function wepayCredentials(): Promise<WepayCredentials | null>;
