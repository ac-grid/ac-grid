import type { FrameworkGridProps } from "../types/framework-bindings";

interface AppliedState {
  data: unknown;
  columns: unknown;
  gridProps: Map<string, unknown>;
}

const appliedState = new WeakMap<HTMLElement, AppliedState>();

export function syncGridProperties<TData>(
  element: HTMLElement,
  props: FrameworkGridProps<TData>,
): void {
  const target = element as unknown as Record<string, unknown>;
  const previous = appliedState.get(element);
  const nextGridProps = new Map<string, unknown>();

  if (props.gridProps) {
    for (const [key, value] of Object.entries(props.gridProps)) {
      if (key === "data" || key === "columns") continue;
      nextGridProps.set(key, value);
    }
  }

  if (props.getContextMenuItems) nextGridProps.set("getContextMenuItems", props.getContextMenuItems);
  if (props.getMainMenuItems) nextGridProps.set("getMainMenuItems", props.getMainMenuItems);

  const hasNextTreeData = nextGridProps.has("treeData");
  const nextTreeData = nextGridProps.get("treeData");
  const hadPrevTreeData = Boolean(previous?.gridProps.has("treeData"));
  const prevTreeData = previous?.gridProps.get("treeData");
  const treeDataChanged =
    hasNextTreeData &&
    (!previous || !hadPrevTreeData || !Object.is(prevTreeData, nextTreeData));

  // Disable or remove treeData before clearing getDataPath so Grid.updateTable() never sees treeData=true without getDataPath.
  if (!nextTreeData) {
    if (hadPrevTreeData && !hasNextTreeData) {
      target.treeData = undefined;
    } else if (treeDataChanged) {
      target.treeData = nextTreeData;
    }
  }

  if (previous) {
    for (const key of previous.gridProps.keys()) {
      if (key === "treeData") continue;
      if (!nextGridProps.has(key)) {
        target[key] = undefined;
      }
    }
  }

  for (const [key, value] of nextGridProps) {
    if (key === "treeData") continue;
    if (
      !previous ||
      !previous.gridProps.has(key) ||
      !Object.is(previous.gridProps.get(key), value)
    ) {
      target[key] = value;
    }
  }

  if (!previous || !Object.is(previous.data, props.data)) {
    target.data = props.data;
  }

  if (!previous || !Object.is(previous.columns, props.columns)) {
    target.columns = props.columns;
  }

  // Enable treeData only after getDataPath, autoGroupColumnDef, data, and columns are applied.
  if (nextTreeData && treeDataChanged) {
    target.treeData = nextTreeData;
  }

  appliedState.set(element, {
    data: props.data,
    columns: props.columns,
    gridProps: nextGridProps,
  });
}
