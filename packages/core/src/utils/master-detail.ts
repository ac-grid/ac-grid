/** One rendered body entry: a data row, or the detail panel that follows it (RFC-0021). */
export interface FlatRow<TRow> {
    type: "master" | "detail";
    row: TRow;
}

export interface DetailLayout<TRow> {
    items: FlatRow<TRow>[];
    /** Top of each item in pixels, followed by the total height. */
    offsets: number[];
}

/** Interleaves detail panels after their master rows. `detailHeight` returns undefined for collapsed rows. */
export function buildDetailLayout<TRow>(
    rows: TRow[],
    rowHeight: number,
    detailHeight: (row: TRow) => number | undefined,
): DetailLayout<TRow> {
    const items: FlatRow<TRow>[] = [];
    const offsets = [0];
    const push = (type: FlatRow<TRow>["type"], row: TRow, height: number) => {
        items.push({ type, row });
        offsets.push(offsets[offsets.length - 1] + height);
    };
    for (const row of rows) {
        push("master", row, rowHeight);
        const height = detailHeight(row);
        if (height !== undefined) push("detail", row, height);
    }
    return { items, offsets };
}
