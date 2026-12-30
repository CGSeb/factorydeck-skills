export const PAGE_SIZE = 100;

export function page<T>(rows: T[], cursor: (row: T) => string): { data: T[]; next: string | null } {
  const data = rows.slice(0, PAGE_SIZE);
  return { data, next: rows.length > PAGE_SIZE ? cursor(data[data.length - 1]) : null };
}
