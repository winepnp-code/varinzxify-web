export declare function runWepayBalance(): Promise<{
    checked: boolean;
    reason: string;
    balance?: undefined;
    alerted?: undefined;
} | {
    reason?: undefined;
    checked: boolean;
    balance: number;
    alerted: boolean;
}>;
