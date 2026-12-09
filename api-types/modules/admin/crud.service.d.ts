import { type Actor } from '../../common/guards/actor.guard';
import { toCsv } from './csv';
export { toCsv };
export declare const crudService: {
    list(actor: Actor | null, key: string, params: Record<string, unknown>): Promise<{
        items: Record<string, unknown>[];
        meta: {
            page: number;
            pageSize: number;
            total: number;
            totalPages: number;
        };
    }>;
    get(actor: Actor | null, key: string, id: string): Promise<Record<string, unknown>>;
    save(actor: Actor | null, key: string, input: unknown, id?: string): Promise<{
        id: string;
    }>;
    /** สวิตช์ในตาราง: เปลี่ยนค่า boolean ช่องเดียว (เฉพาะฟิลด์ที่ตั้ง toggle ไว้) */
    toggle(actor: Actor | null, key: string, id: string, input: unknown): Promise<{
        id: string;
    }>;
    remove(actor: Actor | null, key: string, id: string): Promise<void>;
    exportCsv(actor: Actor | null, key: string, params: Record<string, unknown>): Promise<string>;
};
