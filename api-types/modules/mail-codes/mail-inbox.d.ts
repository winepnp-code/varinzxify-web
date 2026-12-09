export type InboxRow = {
    id: string;
    host: string;
    port: number;
    secure: boolean;
    username: string;
    password_enc: string;
    mailbox: string;
    locked: boolean;
    locked_at: string | null;
    updated_at: string;
};
/** อีเมล 1 ฉบับ (เฉพาะส่วนที่ใช้หารหัส) */
export type MailMessage = {
    from: string;
    subject: string;
    text: string;
    html: string;
    date: Date;
};
export type MailQuery = {
    email: string;
    since: Date;
};
export type MailSource = (q: MailQuery) => Promise<MailMessage[]>;
export declare function inboxRow(): Promise<InboxRow | null>;
export declare function setMailSourceForTest(fn: MailSource | null): void;
/** อ่านอีเมลล่าสุดที่ส่งถึง q.email ตั้งแต่ q.since (สูงสุด 15 ฉบับล่าสุด) */
export declare function searchMail(q: MailQuery): Promise<MailMessage[]>;
/** ทดสอบเชื่อมต่อ: ล็อกอิน + เปิดกล่อง → จำนวนอีเมลในกล่อง */
export declare function testInbox(): Promise<{
    ok: boolean;
    message: string;
}>;
