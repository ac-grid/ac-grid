export interface TreeNodeInfo {
  id: string;
  depth: number;
  label: string;
  synthetic: boolean;
}

export type TreeDataPath<TData> = (data: TData) => string[];

interface PathNode<TData extends object> {
  path: string[];
  data?: TData;
  children: Map<string, PathNode<TData>>;
}

export interface TreeDataModel {
  rows: object[];
  getSubRows: (row: object) => object[] | undefined;
  getRowId: (row: object) => string;
  getNodeInfo: (row: object) => TreeNodeInfo | undefined;
}

/** Builds stable hierarchical rows from flat records and their paths. */
export function createTreeData<TData extends object>(
  rows: TData[],
  getDataPath: (data: TData) => string[],
): TreeDataModel {
  const root: PathNode<TData> = { path: [], children: new Map() };

  for (const data of rows) {
    const path = getDataPath(data);
    if (
      !Array.isArray(path) ||
      path.length === 0 ||
      path.some((part) => typeof part !== "string" || part.length === 0)
    ) {
      throw new TypeError(
        "getDataPath must return a non-empty array of non-empty strings",
      );
    }

    let node = root;
    for (const part of path) {
      let child = node.children.get(part);
      if (!child) {
        child = { path: [...node.path, part], children: new Map() };
        node.children.set(part, child);
      }
      node = child;
    }
    if (node.data)
      throw new Error(`Duplicate tree data path: ${JSON.stringify(path)}`);
    node.data = data;
  }

  const childRows = new WeakMap<object, object[]>();
  const rowIds = new WeakMap<object, string>();
  const nodeInfo = new WeakMap<object, TreeNodeInfo>();
  const buildRows = (nodes: Map<string, PathNode<TData>>): object[] =>
    Array.from(nodes.values(), (node) => {
      const row = node.data ?? {};
      const id = `tree:${JSON.stringify(node.path)}`;
      rowIds.set(row, id);
      nodeInfo.set(row, {
        id,
        depth: node.path.length - 1,
        label: node.path[node.path.length - 1],
        synthetic: node.data === undefined,
      });
      if (node.children.size > 0) childRows.set(row, buildRows(node.children));
      return row;
    });

  return {
    rows: buildRows(root.children),
    getSubRows: (row) => childRows.get(row),
    getRowId: (row) => rowIds.get(row) ?? "",
    getNodeInfo: (row) => nodeInfo.get(row),
  };
}
