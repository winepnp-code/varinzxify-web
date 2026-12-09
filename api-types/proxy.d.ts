import { type NextRequest, NextResponse } from 'next/server';
export declare function proxy(request: NextRequest): Promise<NextResponse<unknown>>;
export declare const config: {
    matcher: string[];
};
