export interface GridPivotConfig {
    /** Turn the grid into a pivot table (default: false). */
    pivotMode?: boolean;
    /** Column ids whose values become columns. Defaults to columns with `pivot: true`. */
    pivotKeys?: string[];
    /** Column ids to aggregate. Defaults to columns with an `aggFunc`. */
    valueCols?: string[];
}
