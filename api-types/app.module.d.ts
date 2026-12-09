/** Every /api/v1 endpoint, one controller per module. Webhooks and cron live in src/app/api. */
export declare const ROUTES: import("./common/router/router").Route[];
export declare const dispatch: (request: Request, path: string[]) => Promise<Response>;
