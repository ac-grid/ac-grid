import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import ExcelJS from 'exceljs';
import { createGrid } from '../src/utils/create-grid';
import type { ExcelExportParams } from '../src/types/export';

beforeAll(async () => { await import('../src/components/Grid.wsx'); });
afterEach(() => { document.body.innerHTML = ''; vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('Grid API Excel export options', () => {
  it('exports all, selected, and visible rows and filters columns in grid order', async () => {
    const grid = createGrid({
      container: document.body,
      data: [
        { userId: '0', name: 'Ada', city: 'London', score: 10 },
        { userId: '1', name: 'Bea', city: 'Paris', score: 20 },
        { userId: '2', name: 'Cal', city: 'Rome', score: 30 },
      ],
      columns: [
        { accessorKey: 'name', header: 'Name' },
        { accessorKey: 'city', header: 'City' },
        { accessorKey: 'score', header: 'Score' },
      ],
      selection: { enabled: true, mode: 'multiple' },
      pagination: { enabled: true, pageSize: 2 },
    });
    grid.selectRow('1');
    let blob: Blob | undefined;
    vi.stubGlobal('URL', { createObjectURL: vi.fn((value: Blob) => { blob = value; return 'blob:test'; }), revokeObjectURL: vi.fn() });
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    const workbookRows = async (options?: ExcelExportParams) => {
      blob = undefined;
      await grid.exportDataAsExcel(options);
      expect(blob).toBeDefined();
      const buffer = await new Promise<ArrayBuffer>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as ArrayBuffer);
        reader.onerror = reject;
        reader.readAsArrayBuffer(blob!);
      });
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(buffer as never);
      return workbook.worksheets[0].getSheetValues().slice(1).map(row => (row as unknown[]).slice(1));
    };

    expect(await workbookRows()).toEqual([
      ['selection', 'Name', 'City', 'Score'], [undefined, 'Ada', 'London', 10], [undefined, 'Bea', 'Paris', 20], [undefined, 'Cal', 'Rome', 30],
    ]);
    expect(await workbookRows({ exportMode: 'selected' })).toEqual([
      ['selection', 'Name', 'City', 'Score'], [undefined, 'Bea', 'Paris', 20],
    ]);
    expect(await workbookRows({ exportMode: 'visible', columns: ['score', 'name'] })).toEqual([
      ['Name', 'Score'], ['Ada', 10], ['Bea', 20],
    ]);
    grid.deselectAll();
    expect(await workbookRows({ exportMode: 'selected', columns: ['city'] })).toEqual([['City']]);
  });
});
