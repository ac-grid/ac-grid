import type { ExportColumn, ExcelExportParams, ExcelSheet } from '../types/export';
import type { CellValue } from 'exceljs';

export async function exportExcel(data: Record<string, unknown>[], columns: ExportColumn[], options: ExcelExportParams): Promise<void> {
  const sheets: ExcelSheet[] = [{ name: options.sheetName ?? 'Sheet1', data, columns, columnStyles: options.columnStyles, merges: options.merges }, ...(options.sheets ?? [])];
  const names = new Set<string>();
  for (const sheet of sheets) {
    if (!sheet.name || sheet.name.length > 31 || /[\\/*?:\[\]]/.test(sheet.name) || sheet.name.startsWith("'") || sheet.name.endsWith("'") || names.has(sheet.name.toLowerCase())) {
      throw new Error(`Invalid or duplicate Excel sheet name: ${sheet.name}`);
    }
    names.add(sheet.name.toLowerCase());
  }
  let excel: typeof import('exceljs');
  try { excel = await import('exceljs'); } catch { throw new Error('Excel export requires exceljs. Install it with npm install exceljs.'); }
  const workbook = new excel.Workbook();
  workbook.calcProperties.fullCalcOnLoad = true;
  for (const sheet of sheets) {
    const ws = workbook.addWorksheet(sheet.name);
    sheet.columns.forEach((col, i) => {
      const style = sheet.columnStyles?.[col.id];
      if (!style) return;
      const column = ws.getColumn(i + 1);
      if (style.width !== undefined) column.width = style.width;
      column.font = { bold: style.bold, italic: style.italic, color: style.fontColor ? { argb: style.fontColor } : undefined };
      if (style.fillColor) column.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: style.fillColor } };
      if (style.numberFormat) column.numFmt = style.numberFormat;
      if (style.alignment) column.alignment = { horizontal: style.alignment };
    });
    if (options.includeHeaders !== false) ws.addRow(sheet.columns.map(col => col.header));
    for (const row of sheet.data) ws.addRow(sheet.columns.map(col => {
      const value = row[col.id];
      if (value && typeof value === 'object' && '$formula' in value) {
        const formula = value as { $formula: string; result?: string | number | boolean };
        return { formula: formula.$formula.replace(/^=/, ''), result: formula.result };
      }
      return (options.formatter ? options.formatter(value, col.id) : value) as CellValue;
    }));
    for (const range of sheet.merges ?? []) ws.mergeCells(range);
  }
  const bytes = await workbook.xlsx.writeBuffer();
  const blob = new Blob([bytes as BlobPart], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url; link.download = options.fileName ?? 'export.xlsx';
  document.body.appendChild(link); link.click(); link.remove(); URL.revokeObjectURL(url);
}
