import { useEffect, useState } from "react";
import type { Item } from "../services/items.ts";
import { ItemsPage } from "./ItemsPage.tsx";

export function App({ token }: { token: string }) {
  const [items, setItems] = useState<Item[] | "loading" | "failed">("loading");
  useEffect(() => {
    fetch("/api/items", { headers: { authorization: `Bearer ${token}` } })
      .then((response) => (response.ok ? response.json() : Promise.reject(response)))
      .then(({ data }) => setItems(data), () => setItems("failed"));
  }, [token]);
  if (items === "loading") return <p>Loading…</p>;
  if (items === "failed") return <p role="alert">Try again in a moment.</p>;
  return <ItemsPage items={items} />;
}
