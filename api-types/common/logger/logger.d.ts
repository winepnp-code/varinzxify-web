export declare const logger: {
    debug: (msg: string, ctx?: Record<string, unknown>) => void | false;
    info: (msg: string, ctx?: Record<string, unknown>) => void;
    warn: (msg: string, ctx?: Record<string, unknown>) => void;
    error: (msg: string, ctx?: Record<string, unknown>) => void;
};
