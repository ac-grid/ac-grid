import {
  AGGREGATION_FN_AVG,
  AGGREGATION_FN_COUNT,
  AGGREGATION_FN_SUM,
  type ColumnDef,
  createGrid,
  type CreateGridOptions,
  type ExportOptions,
  type GridElement,
  zhCN,
} from "@ac-grid/core";
import { setupIntegratedCharts, type ChartSpec, type GridChartHost } from "@ac-grid/charts";

import type { Person } from "./stories/makeData";

/** Multica `done` RFCs — manual validation order on demo-react (5198) */
export const RFC_VALIDATION_ORDER = [
  "0001",
  "0002",
  "0003",
  "0004",
  "0005",
  "0006",
  "0007",
  "0008",
  "0009",
  "0010",
  "0011",
  "0012",
  "0013",
  "0014",
  "0015",
  "0016",
  "0017",
  "0018",
  "0019",
  "0020",
  "0021",
  "0022",
  "0023",
  "0024",
  "0025",
  "0027",
  "0028",
  "0029",
  "0030",
  "0031",
  "0032",
  "0047",
  "0054",
  "0048",
  "0049",
  "0060",
] as const;

export type RfcValidationId = (typeof RFC_VALIDATION_ORDER)[number];

export const DEFAULT_RFC_ID: RfcValidationId = "0003";

export type GridHostElement = GridElement & {
  exportToCSV: (options?: ExportOptions) => void;
  setGlobalFilter?: (value: string) => void;
  clearFilters?: () => void;
  editingConfig?: unknown;
  expandAll?: () => void;
  collapseAll?: () => void;
  toggleGroup?: (rowId: string, isExpanded?: boolean) => void;
  setGrouping?: (columnIds: string[]) => void;
  applyTheme?: (name: string) => void;
  previewTheme?: (name: string) => void;
  cancelPreview?: () => void;
  getTheme?: () => string | null;
  getPreviewTheme?: () => string | null;
};

/** Window event carrying the TSV the grid copied (RFC-0023 demo sink). */
export const DEMO_CLIPBOARD_COPY_EVENT = "demo-clipboard-copy";
/** Text area the RFC-0023 demo grid pastes from. */
export const DEMO_CLIPBOARD_SOURCE_ID = "demo-clipboard-source";

export interface RfcValidationSpec {
  id: RfcValidationId;
  title: string;
  multicaIssue: string;
  hint: string;
  rowCount: number;
  showGlobalSearch: boolean;
  columns: ColumnDef<Person>[];
  buildOptions: (
    data: Person[],
    columns: ColumnDef<Person>[],
  ) => CreateGridOptions<Person>;
  afterMount?: (grid: GridHostElement) => void;
  /** Page has no grid (RFC-0030 is a standalone engine). */
  hideGrid?: boolean;
}

/** Deterministic three-level hierarchy rows for RFC-0020 (path encoded in userId). */
const RFC_0020_DATA: Person[] = [
  {
    userId: "Engineering",
    firstName: "Engineering",
    lastName: "Division",
    age: 12,
    visits: 420,
    progress: 85,
    status: "single",
  },
  {
    userId: "Engineering/Platform",
    firstName: "Platform",
    lastName: "Core Team",
    age: 6,
    visits: 210,
    progress: 90,
    status: "relationship",
  },
  {
    userId: "Engineering/Platform/Ada",
    firstName: "Ada",
    lastName: "Lovelace",
    age: 36,
    visits: 980,
    progress: 96,
    status: "complicated",
  },
  {
    userId: "Sales",
    firstName: "Sales",
    lastName: "Global",
    age: 8,
    visits: 310,
    progress: 72,
    status: "single",
  },
];

const PERSON_COLUMNS: ColumnDef<Person>[] = [
  {
    accessorKey: "firstName",
    id: "firstName",
    header: "First Name",
    size: 150,
    filterType: "text",
    enableSorting: true,
  },
  {
    accessorKey: "lastName",
    id: "lastName",
    header: "Last Name",
    size: 150,
    filterType: "text",
    enableSorting: true,
  },
  {
    accessorKey: "age",
    id: "age",
    header: "Age",
    size: 100,
    filterType: "number",
    enableSorting: true,
  },
  {
    accessorKey: "status",
    id: "status",
    header: "Status",
    size: 150,
    filterType: "text",
    enableSorting: true,
  },
  {
    accessorKey: "progress",
    id: "progress",
    header: "Progress",
    size: 120,
    filterType: "number",
  },
];

const RFC_0048_COLUMNS: ColumnDef<Person>[] = [
  PERSON_COLUMNS[0]!,
  { ...PERSON_COLUMNS[2]!, editor: "number" },
  { id: "birthDate", accessorKey: "userId", header: "Birth Date", editor: "date" },
];

export const RFC_VALIDATION_SPECS: Record<RfcValidationId, RfcValidationSpec> =
  {
    "0001": {
      id: "0001",
      title: "Architecture",
      multicaIssue: "ACG-3",
      hint: "架构验收页：Web Component、TypeScript 数据契约与 createGrid 入口。",
      rowCount: 10,
      showGlobalSearch: false,
      columns: PERSON_COLUMNS.slice(0, 3),
      buildOptions: (data, columns) => ({
        data,
        columns,
        sorting: { enabled: true },
      }),
    },
    "0002": {
      id: "0002",
      title: "Sorting",
      multicaIssue: "ACG-5",
      hint: "点击列头排序。Shift+点击多列排序。",
      rowCount: 50,
      showGlobalSearch: false,
      columns: PERSON_COLUMNS.slice(0, 4),
      buildOptions: (data, columns) => ({
        data,
        columns,
        className: "h-full w-full",
        sorting: { enabled: true },
      }),
    },
    "0003": {
      id: "0003",
      title: "Filtering",
      multicaIssue: "ACG-6",
      hint: "下方全局搜索，或点表头漏斗图标打开列过滤弹窗。",
      rowCount: 50,
      showGlobalSearch: true,
      columns: PERSON_COLUMNS.slice(0, 4),
      buildOptions: (data, columns) => ({
        data,
        columns,
        className: "h-full w-full",
        filtering: { enabled: true },
      }),
    },
    "0004": {
      id: "0004",
      title: "Column resizing",
      multicaIssue: "ACG-7",
      hint: "拖动列边框调整宽度；双击边框可自动适应内容。",
      rowCount: 50,
      showGlobalSearch: false,
      columns: PERSON_COLUMNS.slice(0, 4),
      buildOptions: (data, columns) => ({
        data,
        columns,
        className: "h-full w-full",
        resizing: {
          enabled: true,
          defaultColumnWidth: 150,
          minColumnWidth: 60,
        },
      }),
    },
    "0005": {
      id: "0005",
      title: "Virtual scrolling",
      multicaIssue: "ACG-8",
      hint: "10,000 行虚拟滚动；快速滚动应流畅，DOM 行数保持较少。",
      rowCount: 10_000,
      showGlobalSearch: false,
      columns: PERSON_COLUMNS.slice(0, 3),
      buildOptions: (data, columns) => ({
        data,
        columns,
        className: "h-full w-full",
        virtualization: {
          enabled: true,
          rowHeight: 35,
          overscan: 5,
        },
      }),
    },
    "0006": {
      id: "0006",
      title: "Pagination",
      multicaIssue: "ACG-9",
      hint: "使用底部分页控件切换页码、修改每页条数。",
      rowCount: 200,
      showGlobalSearch: false,
      columns: PERSON_COLUMNS.slice(0, 4),
      buildOptions: (data, columns) => ({
        data,
        columns,
        className: "h-full w-full",
        pagination: {
          enabled: true,
          pageSize: 20,
          pageSizeOptions: [10, 20, 50],
        },
      }),
    },
    "0007": {
      id: "0007",
      title: "Row selection",
      multicaIssue: "ACG-10",
      hint: "勾选行复选框；表头复选框全选当前页。",
      rowCount: 50,
      showGlobalSearch: false,
      columns: PERSON_COLUMNS.slice(0, 4),
      buildOptions: (data, columns) => ({
        data,
        columns,
        className: "h-full w-full",
        selection: {
          enabled: true,
          mode: "multiple",
          enableCheckbox: true,
        },
      }),
    },
    "0008": {
      id: "0008",
      title: "Column pinning",
      multicaIssue: "ACG-11",
      hint: "左右滚动时 First Name 固定左侧，Progress 固定右侧。",
      rowCount: 50,
      showGlobalSearch: false,
      columns: [
        ...PERSON_COLUMNS,
        {
          id: "visits",
          accessorKey: "visits",
          header: "Visits",
          size: 120,
        },
        {
          id: "email",
          accessorFn: (row) => `${row.firstName.toLowerCase()}@example.com`,
          header: "Email",
          size: 220,
        },
      ],
      buildOptions: (data, columns) => ({
        data,
        columns,
        className: "h-full w-full",
        pinning: {
          enabled: true,
          initialState: {
            left: ["selection", "firstName"],
            right: ["progress"],
          },
        },
        selection: {
          enabled: true,
          mode: "multiple",
          enableCheckbox: true,
        },
      }),
    },
    "0009": {
      id: "0009",
      title: "Cell editing",
      multicaIssue: "ACG-12",
      hint: "双击单元格进入编辑；Enter 保存，Esc 取消。",
      rowCount: 50,
      showGlobalSearch: false,
      columns: PERSON_COLUMNS.slice(0, 4),
      buildOptions: (data, columns) => ({
        data,
        columns,
        className: "h-full w-full",
      }),
      afterMount: (grid) => {
        grid.editingConfig = {
          enabled: true,
          mode: "doubleClick",
        };
      },
    },
    "0014": {
      id: "0014",
      title: "Data export",
      multicaIssue: "ACG-17",
      hint: "Click export button to download CSV file.",
      rowCount: 50,
      showGlobalSearch: false,
      columns: PERSON_COLUMNS.slice(0, 4),
      buildOptions: (data, columns) => ({
        data,
        columns,
        className: "h-full w-full",
      }),
      afterMount: (grid) => {
        // Add export button
        const btn = document.createElement("button");
        btn.textContent = "Export CSV";
        btn.onclick = () => grid.exportToCSV({ fileName: "test.csv" });
        grid.parentElement?.appendChild(btn);
      },
    },
    "0025": {
      id: "0025", title: "Excel export", multicaIssue: "DEV-28",
      hint: "Download the grid as an Excel workbook.", rowCount: 10, showGlobalSearch: false,
      columns: PERSON_COLUMNS.slice(0, 4),
      buildOptions: (data, columns) => ({ data, columns, className: "h-full w-full" }),
      afterMount: (grid) => {
        const btn = document.createElement("button");
        btn.textContent = "Export Excel";
        btn.onclick = () => { void grid.exportDataAsExcel(); };
        grid.parentElement?.appendChild(btn);
      },
    },
    "0011": {
      id: "0011",
      title: "Advanced themes",
      multicaIssue: "ACG-20",
      hint: "主题预览/取消预览/应用：悬停式预览不持久化，取消后恢复；应用后持久。",
      rowCount: 10,
      showGlobalSearch: false,
      columns: PERSON_COLUMNS.slice(0, 4),
      buildOptions: (data, columns) => ({
        data,
        columns,
        className: "h-full w-full",
        theme: "light",
        themeTransition: true,
        themeTransitionDuration: 150,
      }),
    },
    "0012": {
      id: "0012",
      title: "Keyboard navigation",
      multicaIssue: "DEV-179",
      hint: "Use arrow keys and Tab to move between cells; Enter edits and Escape cancels.",
      rowCount: 50,
      showGlobalSearch: false,
      columns: PERSON_COLUMNS.slice(0, 4),
      buildOptions: (data, columns) => ({
        data,
        columns,
        className: "h-full w-full",
        enableKeyboardNavigation: true,
        keyboardNavigationMode: "cell",
        selection: { enabled: true, mode: "multiple" },
      }),
      afterMount: (grid) => {
        grid.editingConfig = { enabled: true, mode: "doubleClick", editTrigger: "enter" };
      },
    },
    "0010": {
      id: "0010",
      title: "Grouping & Aggregation",
      multicaIssue: "ACG-21",
      hint: "行分组与数据聚合：支持单列/多列分组、展开/折叠以及 count/sum/avg 聚合计算。",
      rowCount: 50,
      showGlobalSearch: false,
      columns: [
        {
          id: "status",
          accessorKey: "status",
          header: "Status",
          size: 160,
          enableGrouping: true,
        },
        {
          id: "firstName",
          accessorKey: "firstName",
          header: "First Name",
          size: 150,
          enableGrouping: true,
          aggregationFn: AGGREGATION_FN_COUNT,
          aggregatedCell: ({ getValue }) => `${getValue<number>()} members`,
        },
        {
          id: "age",
          accessorKey: "age",
          header: "Age (Average)",
          size: 130,
          aggregationFn: AGGREGATION_FN_AVG,
          aggregatedCell: ({ getValue }) =>
            `avg ${Math.round(getValue<number>() || 0)}`,
        },
        {
          id: "visits",
          accessorKey: "visits",
          header: "Visits (Total)",
          size: 140,
          aggregationFn: AGGREGATION_FN_SUM,
          aggregatedCell: ({ getValue }) =>
            `sum ${(getValue<number>() || 0).toLocaleString()}`,
        },
        {
          id: "progress",
          accessorKey: "progress",
          header: "Progress",
          size: 120,
        },
      ],
      buildOptions: (data, columns) => ({
        data,
        columns,
        className: "h-full w-full",
        grouping: {
          enabled: true,
          initialGrouping: ["status"],
          initialExpanded: true,
        },
      }),
    },
    "0013": {
      id: "0013",
      title: "Accessibility",
      multicaIssue: "DEV-16",
      hint: "Grid exposes role=grid, labelled headers, aria-sort and a live status region; click First Name to sort.",
      rowCount: 10,
      showGlobalSearch: false,
      columns: PERSON_COLUMNS.slice(0, 3),
      buildOptions: (data, columns) => ({
        data,
        columns,
        sorting: { enabled: true },
      }),
    },
    "0015": {
      id: "0015",
      title: "Internationalization",
      multicaIssue: "ACG-18",
      hint: "国际化验收页：分页控件文案由 zh-CN 语言包提供。",
      rowCount: 40,
      showGlobalSearch: false,
      columns: PERSON_COLUMNS.slice(0, 3),
      buildOptions: (data, columns) => ({
        data,
        columns,
        className: "h-full w-full",
        pagination: { enabled: true, pageSize: 10, pageSizeOptions: [10, 20] },
        i18n: { locale: "zh-CN", messages: zhCN.messages },
      }),
    },
    "0016": {
      id: "0016",
      title: "Theme system",
      multicaIssue: "ACG-4",
      hint: "主题基础验收页：同一 Grid 在主题变量下渲染，切换主题由宿主应用控制。",
      rowCount: 20,
      showGlobalSearch: false,
      columns: PERSON_COLUMNS.slice(0, 4),
      buildOptions: (data, columns) => ({
        data,
        columns,
        className: "h-full w-full",
      }),
    },
    "0019": {
      id: "0019",
      title: "Custom components",
      multicaIssue: "ACG-13",
      hint: "自定义组件验收页：自定义表头与空数据遮罩由组件注册 API 提供。",
      rowCount: 5,
      showGlobalSearch: false,
      columns: [
        {
          ...PERSON_COLUMNS[0],
          headerComponent: () => {
            const el = document.createElement("strong");
            el.textContent = "Custom Name";
            return el;
          },
        },
        ...PERSON_COLUMNS.slice(1, 3),
      ],
      buildOptions: (data, columns) => ({
        data,
        columns,
        components: {
          noRowsOverlayComponent: () => "No matching rows",
        },
      }),
    },
    "0020": {
      id: "0020",
      title: "Tree Data",
      multicaIssue: "DEV-22",
      hint: "树形数据：通过 getDataPath 构建三层树结构，初始折叠，支持展开/折叠与按 depth 缩进。",
      rowCount: RFC_0020_DATA.length,
      showGlobalSearch: false,
      columns: [
        {
          accessorKey: "lastName",
          id: "lastName",
          header: "Team / Role",
          size: 160,
        },
        {
          accessorKey: "age",
          id: "age",
          header: "Age",
          size: 100,
        },
      ],
      buildOptions: (_data, columns) => ({
        data: RFC_0020_DATA,
        columns,
        className: "h-full w-full",
        treeData: true,
        getDataPath: (person) => person.userId.split("/"),
        autoGroupColumnDef: {
          id: "org",
          header: "Organization",
          size: 220,
        },
      }),
    },
    "0021": {
      id: "0021",
      title: "Master/Detail",
      multicaIssue: "DEV-23",
      hint: "展开主行查看子表格；仅 single 状态的行没有展开按钮。",
      rowCount: 200,
      showGlobalSearch: false,
      columns: PERSON_COLUMNS.slice(0, 4),
      buildOptions: (data, columns) => ({
        data,
        columns,
        className: "h-full w-full",
        virtualization: { enabled: true, rowHeight: 33 },
        masterDetail: true,
        isRowMaster: (person) => person.status !== "single",
        detailRowHeight: 150,
        detailCellRenderer: ({ data: person }) => {
          const detail = createGrid({
            data: [1, 2].map((order) => ({
              userId: `${person.userId}-${order}`,
              order: `Order ${order} of ${person.firstName}`,
              total: person.visits + order,
            })),
            columns: [
              { accessorKey: "order", header: "Order", size: 260 },
              { accessorKey: "total", header: "Total", size: 120 },
            ],
            ariaLabel: `Orders of ${person.firstName}`,
          });
          detail.style.display = "block";
          detail.style.height = "100%";
          return detail;
        },
      }),
    },
    "0022": {
      id: "0022",
      title: "Range selection",
      multicaIssue: "ACG-24",
      hint: "拖拽或 Shift+点击单元格选择矩形范围。",
      rowCount: 10,
      showGlobalSearch: false,
      columns: PERSON_COLUMNS.slice(0, 3),
      buildOptions: (data, columns) => ({
        data,
        columns,
        rangeSelection: { enabled: true },
      }),
    },
    "0023": {
      id: "0023",
      title: "Clipboard",
      multicaIssue: "ACG-25",
      hint: "点选单元格后 Ctrl/Cmd+C 复制为 TSV；点选起始格后 Ctrl/Cmd+V 从右侧文本框粘贴。",
      rowCount: 10,
      showGlobalSearch: false,
      columns: PERSON_COLUMNS.slice(0, 3),
      buildOptions: (data, columns) => ({
        data,
        columns,
        className: "h-full w-full",
        clipboard: {
          enabled: true,
          suppressClipboardApi: true,
          copyToClipboard: (text) => {
            window.dispatchEvent(
              new CustomEvent(DEMO_CLIPBOARD_COPY_EVENT, { detail: text }),
            );
          },
          readFromClipboard: () =>
            (
              document.getElementById(
                DEMO_CLIPBOARD_SOURCE_ID,
              ) as HTMLTextAreaElement | null
            )?.value ?? "",
        },
      }),
      afterMount: (grid) => {
        grid.editingConfig = { enabled: true, mode: "doubleClick" };
      },
    },
    "0018": {
      id: "0018",
      title: "Grid state API",
      multicaIssue: "DEV-20",
      hint: "点击按钮调用 setState / resetState；下方输出 getState() 的 JSON。",
      rowCount: 10,
      showGlobalSearch: false,
      columns: PERSON_COLUMNS.slice(0, 3),
      buildOptions: (data, columns) => ({
        data,
        columns,
        pagination: { enabled: true, pageSize: 5, pageSizeOptions: [5, 10] },
      }),
      afterMount: (host) => {
        const grid = host as GridHostElement & {
          getState: () => unknown;
          setState: (state: unknown) => void;
          resetState: () => void;
        };
        const output = document.createElement("pre");
        output.setAttribute("data-testid", "grid-state-output");
        const show = () => { output.textContent = JSON.stringify(grid.getState()); };
        const add = (label: string, testId: string, run: () => void) => {
          const button = document.createElement("button");
          button.type = "button";
          button.textContent = label;
          button.setAttribute("data-testid", testId);
          button.onclick = () => { run(); show(); };
          host.parentElement?.appendChild(button);
        };
        add("Sort by age", "state-set-sort", () => grid.setState({ sorting: [{ id: "age", desc: false }] }));
        add("Reset state", "state-reset", () => grid.resetState());
        add("Read state", "state-read", () => {});
        host.parentElement?.appendChild(output);
        show();
      },
    },
    "0028": {
      id: "0028",
      title: "Advanced filtering",
      multicaIssue: "DEV-30",
      hint: "Status: set filter. Last Name: virtualized set filter. First Name: multi filter. Age: number range. Joined: date range.",
      rowCount: 1000,
      showGlobalSearch: false,
      columns: [
        { ...PERSON_COLUMNS[0]!, filter: "multi", filterParams: { filters: ["text", "set"] } },
        { ...PERSON_COLUMNS[1]!, filter: "agSetColumnFilter" },
        PERSON_COLUMNS[2]!,
        { ...PERSON_COLUMNS[3]!, filter: "set" },
        { id: "joined", accessorKey: "userId", header: "Joined", size: 150, filter: "date" },
      ],
      buildOptions: (data, columns) => ({
        // Deterministic dates in January 2026, and one distinct last name per row.
        data: data.map((person, index) => ({
          ...person,
          lastName: `${person.lastName} ${index}`,
          userId: `2026-01-${String((index % 28) + 1).padStart(2, "0")}`,
        })),
        columns,
        className: "h-full w-full",
        filtering: { enabled: true },
        statusBar: { statusPanels: ["rowCount"] },
      }),
    },
    "0027": {
      id: "0027",
      title: "Tool panels and status bar",
      multicaIssue: "DEV-29",
      hint: "右侧面板切换列显示、按列过滤、选择聚合函数；底部状态栏显示行数与聚合摘要。",
      rowCount: 1000,
      showGlobalSearch: false,
      columns: PERSON_COLUMNS.slice(0, 4),
      buildOptions: (data, columns) => ({
        data,
        columns,
        className: "h-full w-full",
        filtering: { enabled: true },
        virtualization: { enabled: true, rowHeight: 35 },
        sideBar: true,
        statusBar: { statusPanels: ["rowCount", "aggregation"] },
      }),
    },
    "0024": {
      id: "0024",
      title: "Pivot mode",
      multicaIssue: "DEV-27",
      hint: "按姓氏分行，按状态透视成列并汇总访问量；姓氏列左固定，访问量生成列右固定。可导出 CSV。",
      rowCount: 4,
      showGlobalSearch: false,
      columns: [
        { accessorKey: "lastName", header: "Last name", pin: "left" },
        { accessorKey: "status", header: "Status", pivot: true },
        { accessorKey: "visits", header: "Visits", aggFunc: "sum", pin: "right" },
      ],
      // Fixed records, so the pivot totals are known.
      buildOptions: (data, columns) => ({
        data: [
          { ...data[0]!, userId: "p1", lastName: "Chen", status: "single", visits: 3 },
          { ...data[1]!, userId: "p2", lastName: "Chen", status: "single", visits: 4 },
          { ...data[2]!, userId: "p3", lastName: "Chen", status: "complicated", visits: 5 },
          { ...data[3]!, userId: "p4", lastName: "Diaz", status: "single", visits: 6 },
        ],
        columns,
        className: "h-full w-full",
        pinning: { enabled: true },
        grouping: { enabled: true, initialGrouping: ["lastName"] },
        pivot: { pivotMode: true },
      }),
    },
    "0031": {
      id: "0031",
      title: "Server-side row model",
      multicaIssue: "DEV-33",
      hint: "1000 行只按块从模拟服务端读取；滚动加载后续块，点击 Age 表头由服务端排序。",
      rowCount: 1000,
      showGlobalSearch: false,
      columns: PERSON_COLUMNS.slice(0, 3),
      buildOptions: (data, columns) => ({
        data: [],
        columns,
        className: "h-full w-full",
        sorting: { enabled: true },
        virtualization: { enabled: true, rowHeight: 35 },
        rowModelType: "serverSide",
        cacheBlockSize: 50,
        serverSideDatasource: {
          getRows: ({ request, success }) => {
            const [sort] = request.sortModel;
            const rows = sort
              ? [...data].sort((a, b) => {
                  const key = sort.id as keyof Person;
                  return String(a[key]).localeCompare(String(b[key]), undefined, { numeric: true }) * (sort.desc ? -1 : 1);
                })
              : data;
            setTimeout(() => success({ rowData: rows.slice(request.startRow, request.endRow), rowCount: rows.length }), 100);
          },
        },
      }),
    },
    "0032": {
      id: "0032",
      title: "AI toolkit",
      multicaIssue: "DEV-34",
      hint: "假 provider 返回固定建议：有效建议过滤并排序；引用不存在的列时整体拒绝。发给 provider 的内容不含行数据。",
      rowCount: 4,
      showGlobalSearch: false,
      columns: PERSON_COLUMNS.slice(0, 3),
      buildOptions: (data, columns) => ({
        // Fixed records, so the filtered and sorted result is known.
        data: [
          { ...data[0]!, firstName: "Ada", age: 36 },
          { ...data[1]!, firstName: "Bo", age: 22 },
          { ...data[2]!, firstName: "Cy", age: 51 },
          { ...data[3]!, firstName: "Di", age: 29 },
        ],
        columns,
        className: "h-full w-full",
        sorting: { enabled: true },
        filtering: { enabled: true },
      }),
    },
    "0029": {
      id: "0029",
      title: "Integrated charts",
      multicaIssue: "ACG-29",
      hint: "拖选姓名和年龄单元格，再创建柱状图；图表按所选行显示年龄。",
      rowCount: 10,
      showGlobalSearch: false,
      columns: PERSON_COLUMNS.slice(0, 3),
      buildOptions: (data, columns) => ({
        data,
        columns,
        rangeSelection: { enabled: true },
        enableCharts: true,
      }),
      afterMount: (host) => {
        const grid = host as unknown as GridChartHost;
        const charts = setupIntegratedCharts(grid, {
          container: "dock",
          adapter: {
            render: (container, spec: ChartSpec) => {
              const values = spec.series[0]?.values.map(Number) ?? [];
              const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
              svg.setAttribute("viewBox", `0 0 ${spec.labels.length * 64} 180`);
              svg.setAttribute("role", "img");
              svg.setAttribute("aria-label", "Selected ages");
              const max = Math.max(...values, 1);
              values.forEach((value, index) => {
                const bar = document.createElementNS("http://www.w3.org/2000/svg", "rect");
                bar.setAttribute("x", String(index * 64 + 12));
                bar.setAttribute("y", String(140 - value / max * 110));
                bar.setAttribute("width", "40");
                bar.setAttribute("height", String(value / max * 110));
                bar.setAttribute("data-label", String(spec.labels[index]));
                bar.setAttribute("data-value", String(value));
                svg.appendChild(bar);
              });
              container.appendChild(svg);
              return { destroy: () => svg.remove() };
            },
          },
        });
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = "Create range chart";
        button.setAttribute("data-testid", "create-range-chart");
        button.onclick = () => charts.createRangeChart({
          type: "bar",
          categoryColumn: "firstName",
          seriesColumns: ["age"],
        });
        host.parentElement?.appendChild(button);
      },
    },
    "0017": {
      id: "0017",
      title: "Framework bindings",
      multicaIssue: "DEV-19",
      hint: "使用 @ac-grid/react 的 <AcGrid> 渲染数据与列，点击按钮更新 props 并保留同一 wsx-ac-grid 实例。",
      rowCount: 0,
      hideGrid: true,
      showGlobalSearch: false,
      columns: [],
      buildOptions: (data, columns) => ({
        data,
        columns,
        className: "h-full w-full",
      }),
    },
    "0030": {
      id: "0030",
      title: "Formulas",
      multicaIssue: "ACG-32",
      hint: "公式引擎验收页（独立引擎，未接入 Grid）：在 raw 框输入数字或 =公式，右侧显示引擎增量重算的结果。",
      rowCount: 0,
      hideGrid: true,
      showGlobalSearch: false,
      columns: [],
      buildOptions: (data, columns) => ({
        data,
        columns,
        className: "h-full w-full",
      }),
    },
    "0047": {
      id: "0047",
      title: "Sorting disabled",
      multicaIssue: "ACG-47",
      hint: "sorting.enabled=false：点击列头不应排序，也不显示排序指示器。",
      rowCount: 50,
      showGlobalSearch: false,
      columns: PERSON_COLUMNS.slice(0, 4),
      buildOptions: (data, columns) => ({
        data,
        columns,
        className: "h-full w-full",
        sorting: { enabled: false },
      }),
    },
    "0048": {
      id: "0048",
      title: "Enter edit focus and value",
      multicaIssue: "RFC-0048",
      hint: "按 Enter 编辑 text、number、date 单元格，输入框应聚焦且保留原值。",
      rowCount: 1,
      showGlobalSearch: false,
      columns: RFC_0048_COLUMNS,
      buildOptions: (data) => ({
        data: data.slice(0, 1).map((person) => ({ ...person, userId: "2026-11-08" })),
        columns: RFC_0048_COLUMNS,
        className: "h-full w-full",
        enableKeyboardNavigation: true,
      }),
      afterMount: (grid) => {
        grid.editingConfig = { enabled: true, editTrigger: "enter" };
      },
    },
    "0049": {
      id: "0049",
      title: "Enter edit trigger without keyboard navigation",
      multicaIssue: "RFC-0049",
      hint: "Enter 与 both 触发器在关闭键盘导航时仍可启动编辑。",
      rowCount: 10,
      showGlobalSearch: false,
      columns: PERSON_COLUMNS.slice(0, 4),
      buildOptions: (data, columns) => ({
        data,
        columns,
        className: "h-full w-full",
        enableKeyboardNavigation: false,
      }),
      afterMount: (grid) => {
        grid.editingConfig = { enabled: true, editTrigger: "both" };
      },
    },
    "0054": {
      id: "0054",
      title: "Pagination i18n live update",
      multicaIssue: "DEV-196",
      hint: "分页控件连接后赋值自定义 i18n 会更新文案；空赋值保留当前 manager，不赋值时显示默认文案。",
      rowCount: 50,
      showGlobalSearch: false,
      columns: PERSON_COLUMNS.slice(0, 4),
      buildOptions: (data, columns) => ({
        data,
        columns,
        className: "h-full w-full",
        pagination: { enabled: true, pageSize: 10, pageSizeOptions: [10, 20] },
      }),
    },
    "0060": {
      id: "0060",
      title: "Editing render replay",
      multicaIssue: "DEV-423",
      hint: "双击编辑后立即按 Esc：即使表格仍在渲染，编辑框也应关闭。",
      rowCount: 50,
      showGlobalSearch: false,
      columns: PERSON_COLUMNS.slice(0, 4),
      buildOptions: (data, columns) => ({
        data,
        columns,
        className: "h-full w-full",
      }),
      afterMount: (grid) => {
        grid.editingConfig = { enabled: true, mode: "doubleClick" };
      },
    },
  };

export function parseRfcIdFromUrl(search: string): RfcValidationId {
  const raw = new URLSearchParams(search).get("rfc");
  if (raw && RFC_VALIDATION_ORDER.includes(raw as RfcValidationId)) {
    return raw as RfcValidationId;
  }
  return DEFAULT_RFC_ID;
}

export function getAdjacentRfcId(
  current: RfcValidationId,
  direction: "prev" | "next",
): RfcValidationId | null {
  const index = RFC_VALIDATION_ORDER.indexOf(current);
  if (index < 0) {
    return null;
  }
  const nextIndex = direction === "prev" ? index - 1 : index + 1;
  if (nextIndex < 0 || nextIndex >= RFC_VALIDATION_ORDER.length) {
    return null;
  }
  return RFC_VALIDATION_ORDER[nextIndex];
}
