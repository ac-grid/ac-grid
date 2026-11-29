import { h } from "vue";
import type { ColumnDef } from "@ac-grid/core";
import { AcGrid } from "./index";
import type { AcGridProps } from "./index";

interface Person {
  id: number;
  name: string;
}

interface Product {
  sku: string;
  price: number;
}

declare const rows: Person[];
declare const personColumns: ColumnDef<Person>[];
declare const productColumns: ColumnDef<Product>[];

export const props: AcGridProps<Person> = {
  data: rows,
  columns: personColumns,
};

export const validVnode = h(AcGrid, {
  data: rows,
  columns: personColumns,
  gridProps: { sortingConfig: { enabled: true } },
});

// @ts-expect-error columns typed for Product must not match Person[] data
export const invalidVnode = h(AcGrid, {
  data: rows,
  columns: productColumns,
});
