/** CSV แบบ UTF-8 BOM (เปิดใน Excel ภาษาไทยได้) และกัน formula injection */
export declare function toCsv(rows: Record<string, unknown>[], columns: {
    name: string;
    label: string;
}[]): string;
