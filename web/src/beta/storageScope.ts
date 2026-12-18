/** The public guest preview shares the web origin, not its saved preferences or games. */
export function browserStorageKey(key: string): string {
  return import.meta.env.BASE_URL === '/beta-khach/' ? `wc-public-guest:${key}` : key;
}
