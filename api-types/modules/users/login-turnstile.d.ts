/** ชื่อ action ต้องตรงกับ useTurnstile() ฝั่งหน้าเว็บ (varinzxify-client/src/components/features/auth/turnstile.tsx) */
export type TurnstileAction = 'login' | 'register' | 'recover';
export declare function verifyTurnstile(token: string | undefined, action: TurnstileAction): Promise<void>;
export declare const verifyUsernameLogin: (token?: string) => Promise<void>;
