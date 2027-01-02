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
});
