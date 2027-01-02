// Export types for AC Grid (RFC-0014)

export type ExportMode = 'all' | 'selected' | 'visible';

export interface ExportOptions {
  // 文件名
  fileName?: string;
  // 导出范围
  exportMode?: ExportMode;
  // 包含表头
  includeHeaders?: boolean;
  // 列过滤
  columns?: string[];
  // 自定义格式化
  formatter?: (value: any, columnId: string) => string;
}

export interface ExportColumn {
  id: string;
  header: string;
}

export interface ExcelColumnStyle {
  width?: number;
  bold?: boolean;
  italic?: boolean;
  fontColor?: string;
  fillColor?: string;
  numberFormat?: string;
  alignment?: 'left' | 'center' | 'right';
}

export interface ExcelFormula { $formula: string; result?: string | number | boolean; }
export interface ExcelSheet {
  name: string;
  columns: ExportColumn[];
  data: Record<string, unknown>[];
  columnStyles?: Record<string, ExcelColumnStyle>;
  merges?: string[];
}
export interface ExcelExportParams extends ExportOptions {
  sheetName?: string;
  columnStyles?: Record<string, ExcelColumnStyle>;
  merges?: string[];
  sheets?: ExcelSheet[];
}
