export const DAY = 24 * 60 * 60 * 1000;

export function now(): string {
  return new Date().toISOString();
}

export function today(): string {
  return now().slice(0, 10);
}

export function daysBefore(days: number): string {
  return new Date(Date.now() - days * DAY).toISOString();
}

export function isDay(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
}
