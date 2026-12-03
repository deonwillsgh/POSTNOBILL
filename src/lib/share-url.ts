export function profileShareUrl(username: string): string {
  return `https://postnobill.app/${encodeURIComponent(username)}`;
}
