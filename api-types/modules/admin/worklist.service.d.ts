import { type Actor } from '../../common/guards/actor.guard';
/**
 * รายการงานค้างใน Dashboard — คำนวณสดจากข้อมูลจริงทุกครั้ง จัดการเสร็จแล้วหายเอง (ไม่มีสถานะ "ทำแล้ว" ให้ค้าง)
 * แต่ละหมวดแสดงเฉพาะพนักงานที่มีสิทธิ์จัดการหมวดนั้น
 */
export type WorkTone = 'danger' | 'warning' | 'info' | 'success' | 'neutral';
export interface WorkItem {
    id: string;
    title: string;
    detail: string | null;
    href: string;
    status: string;
    tone: WorkTone;
    at: string | null;
}
export interface WorkSection {
    key: WorkSectionKey;
    title: string;
    hint: string;
    icon: string;
    href: string;
    total: number;
    items: WorkItem[];
}
export type WorkSectionKey = 'approvals' | 'to_deliver' | 'made_to_order' | 'preorder' | 'low_stock' | 'stuck_stock' | 'best_sellers' | 'storage';
export interface WorkCounts {
    slips: number;
    topups: number;
    reviews: number;
    redemptions: number;
    tickets: number;
    claims: number;
    to_deliver: number;
    made_to_order: number;
    preorder: number;
    low_stock: number;
    /** แพ็กเกจที่ค้างสต๊อก (เติมแล้วขายไม่หมดภายในเที่ยงคืน ← clearance_list ในฐานข้อมูล) */
    stuck_stock: number;
    /** คำขอใบกำกับภาษีรอตรวจ (tax_requests.status = pending ← modules/invoices/tax.service.ts) */
    tax_requests: number;
    /** งานเติมเกมที่ต้องให้ทีมงานตรวจ (game_delivery_jobs.status = review ← modules/game-topup) */
    game_review: number;
    /** แอปพรีเมียม: เคลมรอตรวจ + งานคิวล้มเหลว + จ่ายแล้วรอส่ง (← modules/premium worklist) */
    premium: number;
}
export declare const worklistService: {
    lowStockExamples(actor: Actor): Promise<{
        name: string;
        available: number;
        preorder: boolean;
    }[]>;
    /** จำนวนงานค้าง (ป้ายตัวเลขบนเมนู) — คิวที่ไม่มีสิทธิ์เป็น 0 */
    counts(actor: Actor | null): Promise<WorkCounts>;
    list(actor: Actor | null): Promise<WorkSection[]>;
};
