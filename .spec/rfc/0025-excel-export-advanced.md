# RFC-0025: Excel 高级导出

**Status:** Draft
**状态**: 📝 草稿  
**版本**: 1.2.0  
**作者**: Albert Li  
**日期**: 2026-06-28  
**相关 RFC**: [0014](completed/0014-data-export.md)

## Summary

在 RFC-0014 CSV 基础上，支持带样式、合并单元格、多 Sheet 的 `.xlsx` 导出。

## 概述

在 RFC-0014 CSV 基础上，支持带样式、合并单元格、多 Sheet 的 `.xlsx` 导出，对标 AG Grid Enterprise Excel Export。

## 设计目标


### 非目标

- ❌ Excel 导入
- ❌ 宏/VBA
- Pivoted or grouped row data reshaping for export.

## API 设计

`GridApi.exportDataAsExcel(params?: ExcelExportParams): Promise<void>` exports XLSX.
`ExcelExportParams` extends `ExportOptions` with `sheetName`, `columnStyles`,
optional additional `sheets`, and explicit A1 merge ranges for each sheet.
Defaults are `export.xlsx`, `Sheet1`, all rows and columns in grid order, with
headers. Additional sheets have explicit name, data, and columns. Sheet names
must be valid and unique. Styles support width, font emphasis and color, fill
color, number format, and horizontal alignment. Formula cells use
`{ $formula, result? }` and are written for Excel to calculate.

## 实现细节

Core owns the API and loads the optional ExcelJS peer only when called. If it
is absent the returned promise rejects with an installation hint. XML export,
import, and macros are out of scope.

## 参考资料

- [AG Grid Excel Export](https://www.ag-grid.com/javascript-data-grid/excel-export/)
- [PARITY_MATRIX](../PARITY_MATRIX.md)
