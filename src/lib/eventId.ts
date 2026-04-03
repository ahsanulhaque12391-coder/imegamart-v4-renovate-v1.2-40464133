/** Generate a unique event ID for deduplication between client-side pixel and server-side CAPI */
export function generateEventId(): string {
  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).substring(2, 10);
  return `${ts}_${rand}`;
}
