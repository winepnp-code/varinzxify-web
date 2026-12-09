import type { CartOwner } from '../../modules/cart';
import { type Actor } from '../guards/actor.guard';
/**
 * Trusted callers (the web storefront's server) authenticate with X-Internal-Key = INTERNAL_API_KEY.
 * Only for them do we accept X-Client-Ip, so rate limits apply to the real shopper and not the web server.
 * Anyone else gets the IP from the platform's own headers.
 */
export declare function isInternalCall(headers: Headers): boolean;
export declare function requestIp(headers: Headers): string;
export declare class RequestContext {
    readonly request: Request;
    readonly params: Record<string, string>;
    readonly url: URL;
    readonly ip: string;
    private actorPromise?;
    private bodyPromise?;
    constructor(request: Request, params: Record<string, string>);
    /** Query string as a plain object (what the services' list/filter methods take) */
    get query(): Record<string, string>;
    /** Signed-in user from Authorization: Bearer <supabase access token>, verified with Supabase; null if anonymous */
    actor(): Promise<Actor | null>;
    body<T = unknown>(): Promise<T>;
    text(): Promise<string>;
    /** Anonymous cart token from X-Cart-Token, if well-formed */
    cartToken(): string | null;
    /** Cart owner: the signed-in user, otherwise the anonymous cart token */
    cartOwner(): Promise<CartOwner | null>;
    /** Cart owner that must exist: signed in, or an X-Cart-Token was sent */
    requireCartOwner(): Promise<CartOwner>;
    /** Path parameter that the route pattern guarantees exists */
    param(name: string): string;
}
