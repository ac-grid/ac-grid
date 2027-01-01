import { type GridVirtualizationConfig, type VirtualizerState } from "../types/virtualization";

export class Virtualizer {
    private config: GridVirtualizationConfig;
    private scrollTop: number = 0;
    private containerHeight: number = 0;
    private totalCount: number = 0;
    private offsets?: number[];

    constructor(config: GridVirtualizationConfig) {
        this.config = config;
    }

    updateConfig(config: GridVirtualizationConfig) {
        this.config = { ...this.config, ...config };
    }

    /** `offsets` (item tops plus total height) switches from fixed to variable row heights. */
    updateState(scrollTop: number, containerHeight: number, totalCount: number, offsets?: number[]) {
        this.offsets = offsets;
        this.scrollTop = scrollTop;
        this.containerHeight = containerHeight;
        this.totalCount = totalCount;
    }

    getVirtualState(): VirtualizerState {
        const rowHeight = this.config.rowHeight ?? 35;
        const overscan = this.config.overscan ?? 5;
        const totalHeight = this.offsets?.[this.totalCount] ?? this.totalCount * rowHeight;

        // RFC-0005：未启用或容器高度未测量时，不裁剪行，但总高度仍为 totalCount * rowHeight
        if (!this.config.enabled || this.containerHeight === 0) {
            return {
                scrollTop: this.scrollTop,
                containerHeight: this.containerHeight,
                totalHeight,
                visibleRange: { start: 0, end: this.totalCount }
            };
        }

        if (this.offsets) {
            return {
                scrollTop: this.scrollTop,
                containerHeight: this.containerHeight,
                totalHeight,
                visibleRange: this.getOffsetRange(this.offsets, overscan),
            };
        }

        const startIndex = Math.max(0, Math.floor(this.scrollTop / rowHeight) - overscan);
        const visibleCount = Math.ceil(this.containerHeight / rowHeight);
        let endIndex = Math.min(
            this.totalCount,
            startIndex + visibleCount + 2 * overscan,
        );

        // When scrollTop exceeds content (e.g. after filter shrink), clamp the window
        let clampedStart = startIndex;
        if (clampedStart >= this.totalCount && this.totalCount > 0) {
            clampedStart = Math.max(0, this.totalCount - visibleCount - 2 * overscan);
            endIndex = this.totalCount;
        }

        return {
            scrollTop: this.scrollTop,
            containerHeight: this.containerHeight,
            totalHeight,
            visibleRange: {
                start: clampedStart,
                end: Math.max(clampedStart, endIndex),
            },
        };
    }

    private getOffsetRange(offsets: number[], overscan: number) {
        // Index of the item covering `position`: the last offset <= position.
        const indexAt = (position: number) => {
            let low = 0;
            let high = Math.max(0, this.totalCount - 1);
            while (low < high) {
                const middle = Math.ceil((low + high) / 2);
                if (offsets[middle] <= position) low = middle;
                else high = middle - 1;
            }
            return low;
        };
        const maxScrollTop = Math.max(0, offsets[this.totalCount] - this.containerHeight);
        const top = Math.min(this.scrollTop, maxScrollTop);
        return {
            start: Math.max(0, indexAt(top) - overscan),
            end: Math.min(this.totalCount, indexAt(top + this.containerHeight - 1) + 1 + overscan),
        };
    }
}
