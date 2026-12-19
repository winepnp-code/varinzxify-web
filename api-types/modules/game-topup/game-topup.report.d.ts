/**
 * รายงานกำไร/ต้นทุนเติมเกม · เติมเงินมือถือ · บัตร รายวัน (เวลาไทย)
 *   GET /api/v1/admin/game-topup/report?days=30  (สิทธิ์ reports.financial เพราะเห็นทุน)
 *   คำนวณในฐานข้อมูล: game_topup_report() ← migration 20270103000000_game_topup_phase2.sql
 *   หน้าเว็บ: การ์ด "กำไรเติมเกม" ใน /admin/game-topup (varinzxify-client/src/components/features/admin/game-topup-report.tsx)
 */
import { type Actor } from '../../common/guards/actor.guard';
export type TopupKind = 'game' | 'mobile' | 'card' | 'bill';
type Sums = {
    succeeded: number;
    refunded: number;
    pending: number;
    revenue_satang: number;
    cost_satang: number;
    refunded_satang: number;
    profit_satang: number;
};
export type TopupReportDay = Sums & {
    day: string;
    kind: TopupKind;
};
export declare function gameTopupReport(actor: Actor | null, daysInput?: string): Promise<{
    days: number;
    from: string;
    to: string;
    totals: Sums;
    by_kind: Record<TopupKind, Sums>;
    rows: TopupReportDay[];
}>;
export {};
