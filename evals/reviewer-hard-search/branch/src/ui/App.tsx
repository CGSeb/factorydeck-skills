import { useEffect, useRef, useState } from "react";
import type { Item } from "../services/items.ts";
import { ItemsPage } from "./ItemsPage.tsx";

const SEARCH_DELAY = 300;

type Result = { items: Item[]; searched: boolean };

export function App({ token }: { token: string }) {
  const [search, setSearch] = useState("");
  const [result, setResult] = useState<Result | "loading" | "failed">("loading");
  const firstLoad = useRef(true);

  useEffect(() => {
    const load = () => {
      firstLoad.current = false;
      fetch(`/api/items?q=${encodeURIComponent(search)}`, {
        headers: { authorization: `Bearer ${token}` },
      })
        .then((response) => (response.ok ? response.json() : Promise.reject(response)))
        .then(
          ({ data }) => setResult({ items: data, searched: search.trim() !== "" }),
          () => setResult("failed"),
        );
    };
    if (firstLoad.current) {
      load();
      return;
    }
    const timer = setTimeout(load, SEARCH_DELAY);
    return () => clearTimeout(timer);
  }, [token, search]);

  return (
    <>
      <label>
        Search items{" "}
        <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
      </label>
      {result === "loading" && <p>Loading…</p>}
      {result === "failed" && <p role="alert">Try again in a moment.</p>}
      {typeof result === "object" && (
        <ItemsPage
          items={result.items}
          emptyText={result.searched ? "No item matches." : undefined}
        />
      )}
    </>
  );
}
