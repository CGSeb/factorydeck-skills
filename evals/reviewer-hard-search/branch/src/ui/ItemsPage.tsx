import type { Item } from "../services/items.ts";
import { EmptyState } from "./EmptyState.tsx";
import { formatDate } from "./format.ts";

type Props = { items: Item[]; emptyText?: string };

export function ItemsPage({ items, emptyText = "No items yet." }: Props) {
  return (
    <main>
      <h1>Items</h1>
      {items.length === 0 ? (
        <EmptyState>{emptyText}</EmptyState>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Serial</th>
              <th>Added</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id}>
                <td>{item.name}</td>
                <td>{item.serial ?? "–"}</td>
                <td>{formatDate(item.added_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}
