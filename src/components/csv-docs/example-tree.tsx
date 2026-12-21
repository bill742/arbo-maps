import {
  EXAMPLE_COLUMNS,
  EXAMPLE_PERIOD,
  EXAMPLE_ROWS,
  formatAmount,
} from "./example-data";

interface ExampleNode {
  children: ExampleNode[];
  name: string;
  total: number;
}

const ROOT_NAMES: Record<string, string> = {
  expense: "Expenses",
  revenue: "Revenue",
};

/**
 * Builds one tree per Type from the example rows, adding each row's amount
 * for the example period to every node on its path. This mirrors what the
 * importer does, so the diagram can't disagree with the table above it.
 * @returns The expense and revenue trees
 */
const buildExampleTrees = (): ExampleNode[] => {
  const levelIndexes = EXAMPLE_COLUMNS.flatMap((column, index) =>
    column.role === "level" ? [index] : []
  );
  const periodIndex = EXAMPLE_COLUMNS.findIndex(
    (column) => column.name === EXAMPLE_PERIOD
  );
  const roots = new Map<string, ExampleNode>();

  for (const row of EXAMPLE_ROWS) {
    const amount = Number(row[periodIndex]);
    const rootName = ROOT_NAMES[row[0]];
    let node = roots.get(rootName) ?? {
      children: [],
      name: rootName,
      total: 0,
    };
    roots.set(rootName, node);
    node.total += amount;

    for (const name of levelIndexes.map((index) => row[index])) {
      if (!name) break;
      let child = node.children.find((item) => item.name === name);
      if (!child) {
        child = { children: [], name, total: 0 };
        node.children.push(child);
      }
      child.total += amount;
      node = child;
    }
  }

  return [...roots.values()];
};

/**
 * One node of the diagram and, nested below it, its children.
 * @param node - The node to show
 * @returns A list item with the node's name and total
 */
const TreeItem = ({ node }: { node: ExampleNode }) => (
  <li>
    <div className="flex items-baseline justify-between gap-4 py-1">
      <span className="text-foreground">{node.name}</span>
      <span className="text-foreground font-mono text-sm">
        {formatAmount(node.total)}
      </span>
    </div>
    {node.children.length > 0 && (
      <ul className="border-border ms-2 border-s ps-4">
        {node.children.map((child) => (
          <TreeItem key={child.name} node={child} />
        ))}
      </ul>
    )}
  </li>
);

TreeItem.displayName = "TreeItem";

/**
 * How the example rows become trees, with computed totals.
 * @returns The trees as nested lists
 */
const ExampleTree = () => (
  <figure className="border-border bg-card rounded-lg border p-4">
    <ul aria-label={`Example rows as trees, ${EXAMPLE_PERIOD} totals`}>
      {buildExampleTrees().map((tree) => (
        <TreeItem key={tree.name} node={tree} />
      ))}
    </ul>
    <figcaption className="text-muted-foreground mt-3 text-sm">
      {EXAMPLE_PERIOD} amounts. Only the bottom rows come from the file; every
      total above them is added up for you.
    </figcaption>
  </figure>
);

ExampleTree.displayName = "ExampleTree";

export default ExampleTree;
