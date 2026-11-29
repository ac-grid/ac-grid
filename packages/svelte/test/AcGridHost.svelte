<script lang="ts">
  import AcGrid from "../src/AcGrid.svelte";
  import type { ColumnDef, GridConfiguration } from "@ac-grid/core";

  interface Person {
    id: number;
    name: string;
  }

  let data = $state<Person[]>([]);
  let columns = $state<ColumnDef<Person>[]>([]);
  let gridProps = $state<GridConfiguration | undefined>(undefined);

  export function update(next: {
    data: Person[];
    columns: ColumnDef<Person>[];
    gridProps?: GridConfiguration;
  }) {
    data = next.data;
    columns = next.columns;
    gridProps = next.gridProps;
  }
</script>

<AcGrid {data} {columns} {gridProps} />
