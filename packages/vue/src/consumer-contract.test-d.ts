import { h } from "vue";
import type { ColumnDef } from "@ac-grid/core";
import { AcGrid } from "./index";
import type { AcGridProps } from "./index";

interface Person {
  id: number;
  name: string;
}

declare const rows: Person[];
declare const columns: ColumnDef<Person>[];

export const props: AcGridProps<Person> = { data: rows, columns };
export const vnode = h(AcGrid, {
  data: rows,
  columns,
  gridProps: { sortingConfig: { enabled: true } },
});
