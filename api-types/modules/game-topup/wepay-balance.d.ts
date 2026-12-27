export declare function runWepayBalance(): Promise<{
    checked: boolean;
    reason: string;
    error?: undefined;
    balance?: undefined;
    alerted?: undefined;
} | {
    checked: boolean;
    reason: string;
    error: string;
    alerted: boolean;
    balance?: undefined;
} | {
    reason?: undefined;
    error?: undefined;
    checked: boolean;
    balance: number;
    alerted: boolean;
}>;
