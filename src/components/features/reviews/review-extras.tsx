import { MessageSquareReply, Pin } from "lucide-react";

/** คำตอบจากร้านใต้รีวิว */
export function ReviewReply({ reply, storeName }: { reply: string | null | undefined; storeName: string }) {
    if (!reply) return null;
    return (
        <div className="flex gap-2 rounded-lg border-l-4 border-primary bg-muted/60 p-3 text-sm">
            <MessageSquareReply className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
            <p>
                <b className="font-medium text-primary">ร้าน {storeName} ตอบกลับ:</b>{" "}
                <span className="whitespace-pre-line">{reply}</span>
            </p>
        </div>
    );
}

export function PinnedBadge({ pinned }: { pinned?: boolean }) {
    if (!pinned) return null;
    return (
        <span className="flex w-fit items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
            <Pin className="size-3" aria-hidden="true" /> รีวิวแนะนำ
        </span>
    );
}
