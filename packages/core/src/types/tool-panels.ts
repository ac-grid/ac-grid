/** Built-in tool panels (RFC-0027). */
export type ToolPanelDef = "columns" | "filters" | "aggregation";

/** Built-in status bar panels (RFC-0027). */
export type StatusPanelDef = "rowCount" | "aggregation";

export interface SideBarDef {
    toolPanels: ToolPanelDef[];
    /** Panel that is open on first render. */
    defaultToolPanel?: ToolPanelDef;
    /** Hide the side bar until `setSideBarVisible(true)`. */
    hiddenByDefault?: boolean;
}

export interface StatusBarDef {
    statusPanels: StatusPanelDef[];
}
