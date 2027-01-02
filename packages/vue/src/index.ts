import "@ac-grid/core";
import { defineComponent, h, onMounted, onUpdated, ref } from "vue";
import type { PropType, VNode, VNodeProps } from "vue";
import { syncGridProperties } from "@ac-grid/core";
import type { ColumnDef, FrameworkGridProps } from "@ac-grid/core";

export type AcGridProps<TData> = FrameworkGridProps<TData>;

declare const acGridBrand: unique symbol;

export interface AcGridComponent {
  readonly [acGridBrand]: true;
  new <TData = unknown>(props: AcGridProps<TData>): {
    $props: VNodeProps & AcGridProps<TData>;
  };
  name: "AcGrid";
}

declare module "vue" {
  export function h<TData>(
    type: AcGridComponent,
    props: VNodeProps & AcGridProps<TData>,
  ): VNode;
}

const AcGridImpl = defineComponent({
  name: "AcGrid",
  props: {
    data: { type: Array as PropType<unknown[]>, required: true },
    columns: {
      type: Array as PropType<ColumnDef<unknown, unknown>[]>,
      required: true,
    },
    gridProps: {
      type: Object as PropType<FrameworkGridProps<unknown>["gridProps"]>,
      default: () => ({}),
    },
    getContextMenuItems: {
      type: Function as PropType<FrameworkGridProps<unknown>["getContextMenuItems"]>,
    },
    getMainMenuItems: {
      type: Function as PropType<FrameworkGridProps<unknown>["getMainMenuItems"]>,
    },
  },
  setup(props) {
    const element = ref<HTMLElement | null>(null);
    const sync = () => {
      if (!element.value) return;
      syncGridProperties(element.value, {
        data: props.data,
        columns: props.columns,
        gridProps: props.gridProps,
        getContextMenuItems: props.getContextMenuItems,
        getMainMenuItems: props.getMainMenuItems,
      });
    };
    onMounted(sync);
    onUpdated(sync);
    return () => h("wsx-ac-grid", { ref: element });
  },
});

export const AcGrid: AcGridComponent =
  AcGridImpl as unknown as AcGridComponent;
