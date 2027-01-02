import { describe, expect, it, vi } from 'vitest';
import ExcelJS from 'exceljs';
import { exportExcel } from '../src/utils/excel';

describe('Excel export', () => {
  it('downloads a workbook with sheets, styles, formulas and merges', async () => {
    let blob: Blob | undefined;
    vi.stubGlobal('URL', { createObjectURL: vi.fn((value: Blob) => { blob = value; return 'blob:test'; }), revokeObjectURL: vi.fn() });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    await exportExcel([{ amount: 2, total: { $formula: 'A2*2', result: 4 } }], [{ id: 'amount', header: 'Amount' }, { id: 'total', header: 'Total' }], {
      columnStyles: { amount: { width: 20, bold: true, numberFormat: '0.00' } },
      sheets: [{ name: 'Extra', columns: [{ id: 'x', header: 'X' }], data: [{ x: 'value' }], merges: ['A2:B2'] }],
    });
    expect(click).toHaveBeenCalled();
    const buffer = await new Promise<ArrayBuffer>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result as ArrayBuffer); reader.onerror = reject; reader.readAsArrayBuffer(blob!); });
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer as never);
    expect(workbook.worksheets.map(sheet => sheet.name)).toEqual(['Sheet1', 'Extra']);
    expect(workbook.worksheets[0].getCell('A2').value).toBe(2);
    expect(workbook.worksheets[0].getCell('B2').value).toEqual({ formula: 'A2*2', result: 4 });
    expect(workbook.worksheets[0].getColumn(1).width).toBe(20);
    expect(workbook.worksheets[1].getCell('B2').isMerged).toBe(true);
    click.mockRestore(); vi.unstubAllGlobals();
  });
  it('rejects duplicate names', async () => {
    await expect(exportExcel([], [], { sheets: [{ name: 'sheet1', columns: [], data: [] }] })).rejects.toThrow('duplicate');
  });
  it('writes requested workbook options into the downloaded file', async () => {
    let blob: Blob | undefined;
    vi.stubGlobal('URL', { createObjectURL: vi.fn((value: Blob) => { blob = value; return 'blob:test'; }), revokeObjectURL: vi.fn() });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    try {
      await exportExcel([{ value: 7 }], [{ id: 'value', header: 'Value' }], {
        fileName: 'report.xlsx', sheetName: 'Report', includeHeaders: false,
        formatter: value => `formatted ${value}`,
        columnStyles: { value: { width: 24, bold: true, italic: true, fontColor: 'FFFF0000', fillColor: 'FF00FF00', numberFormat: '0.00', alignment: 'center' } },
        merges: ['A1:B1'],
      });
      expect(click.mock.instances[0].download).toBe('report.xlsx');
      const buffer = await new Promise<ArrayBuffer>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result as ArrayBuffer); reader.onerror = reject; reader.readAsArrayBuffer(blob!); });
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(buffer as never);
      const sheet = workbook.getWorksheet('Report')!;
      expect(sheet.getCell('A1').value).toBe('formatted 7');
      expect(sheet.getCell('B1').isMerged).toBe(true);
      expect(sheet.getColumn(1).width).toBe(24);
      expect(sheet.getCell('A1').font).toMatchObject({ bold: true, italic: true, color: { argb: 'FFFF0000' } });
      expect(sheet.getCell('A1').fill).toMatchObject({ fgColor: { argb: 'FF00FF00' } });
      expect(sheet.getCell('A1').numFmt).toBe('0.00');
      expect(sheet.getCell('A1').alignment?.horizontal).toBe('center');
    } finally {
      click.mockRestore();
      vi.unstubAllGlobals();
    }
  });
  it('leaves width and number format at their defaults when a style omits them', async () => {
    let blob: Blob | undefined;
    vi.stubGlobal('URL', { createObjectURL: vi.fn((value: Blob) => { blob = value; return 'blob:test'; }), revokeObjectURL: vi.fn() });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    try {
      await exportExcel([{ value: 7 }], [{ id: 'value', header: 'Value' }], { columnStyles: { value: { bold: true } } });
      const buffer = await new Promise<ArrayBuffer>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result as ArrayBuffer); reader.onerror = reject; reader.readAsArrayBuffer(blob!); });
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(buffer as never);
      const sheet = workbook.worksheets[0]!;
      expect(sheet.getCell('A2').font).toMatchObject({ bold: true });
      expect(sheet.getCell('A2').numFmt).toBeUndefined();
      expect(sheet.getColumn(1).width).toBe(9); // Excel's default, not a custom width
    } finally {
      click.mockRestore();
      vi.unstubAllGlobals();
    }
  });
});
