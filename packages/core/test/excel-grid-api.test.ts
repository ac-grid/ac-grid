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
      ['Name', 'City', 'Score'], ['Ada', 'London', 10], ['Bea', 'Paris', 20], ['Cal', 'Rome', 30],
    ]);
    expect(await workbookRows({ exportMode: 'selected' })).toEqual([
      ['Name', 'City', 'Score'], ['Bea', 'Paris', 20],
    ]);
    expect(await workbookRows({ exportMode: 'visible', columns: ['score', 'name'] })).toEqual([
      ['Name', 'Score'], ['Ada', 10], ['Bea', 20],
    ]);
    grid.setState({ columnOrder: ['score', 'city', 'name'] });
    expect(await workbookRows({ columns: ['name', 'score'] })).toEqual([
      ['Score', 'Name'], [10, 'Ada'], [20, 'Bea'], [30, 'Cal'],
    ]);
    grid.deselectAll();
    expect(await workbookRows({ exportMode: 'selected', columns: ['city'] })).toEqual([['City']]);
  });

  it('exports tree data according to all, selected, and visible row modes', async () => {
    const grid = createGrid({
      container: document.body,
      data: [{ name: 'Root', path: ['Root'] }, { name: 'Child', path: ['Root', 'Child'] }],
      columns: [{ accessorKey: 'name', header: 'Name' }],
      treeData: true,
      getDataPath: (row: { path: string[] }) => row.path,
      selection: { enabled: true, mode: 'multiple' },
    });
    let blob: Blob | undefined;
    vi.stubGlobal('URL', { createObjectURL: vi.fn((value: Blob) => { blob = value; return 'blob:test'; }), revokeObjectURL: vi.fn() });
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    const rows = async (options?: ExcelExportParams) => {
      await grid.exportDataAsExcel(options);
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
    expect(await rows()).toEqual([['Name'], ['Root'], ['Child']]);
    grid.selectRow('tree:["Root","Child"]');
    expect(await rows({ exportMode: 'selected' })).toEqual([['Name'], ['Child']]);
    expect(await rows({ exportMode: 'visible' })).toEqual([['Name'], ['Root']]);
  });

  it('exports leaf columns under grouped headers', async () => {
    const grid = createGrid({
      container: document.body,
      data: [{ a: 'x', b: 1 }],
      columns: [{ header: 'Group', columns: [{ accessorKey: 'a', header: 'A' }, { accessorKey: 'b', header: 'B' }] }],
    });
    let blob: Blob | undefined;
    vi.stubGlobal('URL', { createObjectURL: vi.fn((value: Blob) => { blob = value; return 'blob:test'; }), revokeObjectURL: vi.fn() });
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    await grid.exportDataAsExcel();
    const buffer = await new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = reject;
      reader.readAsArrayBuffer(blob!);
    });
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer as never);
    expect(workbook.worksheets[0].getSheetValues().slice(1).map(row => (row as unknown[]).slice(1))).toEqual([['A', 'B'], ['x', 1]]);
  });
});
