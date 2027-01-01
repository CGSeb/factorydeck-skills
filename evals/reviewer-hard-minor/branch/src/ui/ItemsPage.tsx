import type { Item } from "../services/items.ts";
import { EmptyState } from "./EmptyState.tsx";
import { formatDate } from "./format.ts";

// The label of each kind
const KIND_LABELS: Record<Item["kind"], string> = {
  device: "Device",
  book: "Book",
  key: "Key",
  supply: "Supply",
};

export function ItemsPage({ items }: { items: Item[] }) {
  return (
    <main>
      <h1>Items</h1>
      {items.length === 0 ? (
        <EmptyState>No items yet.</EmptyState>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Kind</th>
              <th>Serial</th>
              <th>Added</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id}>
                <td>{item.name}</td>
                <td>{KIND_LABELS[item.kind]}</td>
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
