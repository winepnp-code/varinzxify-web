import { type Actor } from '../../common/guards/actor.guard';
import { type HelpBlock } from './dtos/help.dto';
/**
 * บทความคู่มือที่ร้านเขียนเพิ่มเอง (ตาราง help_articles)
 * หน้าเว็บรวมกับคู่มือในโค้ด: varinzxify-client/src/content/guides/ → หน้า /help และ /admin/help
 */
export type HelpArticle = {
    id: string;
    slug: string;
    audience: 'admin' | 'customer';
    topic: string;
    title: string;
    summary: string;
    keywords: string[];
    blocks: HelpBlock[];
    status: 'draft' | 'published';
    sort: number;
    updated_at: string;
};
export declare const helpService: {
    /** บทความที่เผยแพร่แล้ว · ลูกค้า = ใครก็อ่านได้ · แอดมิน = ทีมงานเท่านั้น */
    listPublished(actor: Actor | null, rawAudience: string | undefined): Promise<HelpArticle[]>;
    /** หลังบ้าน: ทุกบทความรวมฉบับร่าง (/admin/help/articles) */
    listAll(actor: Actor | null): Promise<HelpArticle[]>;
    get(actor: Actor | null, rawId: string): Promise<HelpArticle>;
    create(actor: Actor | null, body: unknown): Promise<HelpArticle>;
    update(actor: Actor | null, rawId: string, body: unknown): Promise<HelpArticle>;
    remove(actor: Actor | null, rawId: string): Promise<{
        id: string;
    }>;
};
