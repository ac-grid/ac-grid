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

  if (previous) {
    for (const key of previous.gridProps.keys()) {
      if (!nextGridProps.has(key)) {
        target[key] = undefined;
      }
    }
  }

  for (const [key, value] of nextGridProps) {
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

  appliedState.set(element, {
    data: props.data,
    columns: props.columns,
    gridProps: nextGridProps,
  });
}
