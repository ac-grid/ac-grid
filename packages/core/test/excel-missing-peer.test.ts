import { describe, expect, it, vi } from 'vitest';

describe('Excel optional peer', () => {
  it('rejects with an installation hint when the optional peer cannot load', async () => {
    vi.resetModules();
    vi.doMock('exceljs', () => { throw new Error('module missing'); });
    try {
      const { exportExcel: withoutPeer } = await import('../src/utils/excel');
      await expect(withoutPeer([], [], {})).rejects.toThrow('npm install exceljs');
    } finally {
      vi.doUnmock('exceljs');
      vi.resetModules();
    }
  });
});
