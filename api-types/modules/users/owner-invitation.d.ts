import { type Actor } from '../../common/guards/actor.guard';
export declare function dispatchOwnerInvitation(body: unknown): Promise<{
    sent: boolean;
}>;
export declare function pendingOwnerInvitation(actor: Actor): Promise<boolean>;
export declare function acceptOwnerInvitation(actor: Actor | null): Promise<{
    accepted: boolean;
}>;
