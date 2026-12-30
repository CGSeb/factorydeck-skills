export function clean(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

export function sameEmail(value: string): string {
  return value.trim().toLowerCase();
}
