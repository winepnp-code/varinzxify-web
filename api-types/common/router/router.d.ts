import { type LIMITS } from '../guards/rate-limit.guard';
import { RequestContext } from './request-context';
export type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
export interface RouteOptions {
    /** HTTP status on success (default 200; 201 for created) */
    status?: number;
    /** Cache-Control header (default: no-store, private) */
    cache?: string;
    /** Per-route rate limit bucket, keyed by user when signed in, otherwise by IP */
    rate?: keyof typeof LIMITS;
    /** Handler returns { items, meta }: send items as data and meta alongside */
    paged?: boolean;
}
export type Handler = (ctx: RequestContext) => Promise<unknown>;
export interface Route extends RouteOptions {
    method: Method;
    pattern: string;
    segments: string[];
    handler: Handler;
}
export declare const PUBLIC_CACHE: (seconds: number) => string;
/** ?limit= as a positive integer, capped at 50 */
export declare const limitParam: (v: string | undefined, fallback: number) => number;
/** Build routes for one area: r.get("/orders/:id", handler) */
export declare function routes(prefix?: string): {
    list: Route[];
    get: (pattern: string, handler: Handler, options?: RouteOptions) => void;
    post: (pattern: string, handler: Handler, options?: RouteOptions) => void;
    put: (pattern: string, handler: Handler, options?: RouteOptions) => void;
    patch: (pattern: string, handler: Handler, options?: RouteOptions) => void;
    delete: (pattern: string, handler: Handler, options?: RouteOptions) => void;
};
export type Resolved = {
    route: Route;
    params: Record<string, string>;
} | {
    route: null;
    allowed: string[];
};
/** Find the route for METHOD + path segments; if the path exists under other methods, list them */
export declare function resolve(table: Route[], method: string, path: string[]): Resolved;
export declare function sortRoutes(all: Route[]): Route[];
export declare function createRouter(all: Route[]): (request: Request, path: string[]) => Promise<Response>;
