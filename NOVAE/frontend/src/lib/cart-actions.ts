// Serializes reads and writes so a slow initial refresh cannot overwrite a saved cart.
export function createCartQueue(onPending: (pending: number) => void) {
  let tail: Promise<unknown> = Promise.resolve();
  let pending = 0;
  return function enqueue<T>(operation: () => Promise<T>): Promise<T> {
    onPending(++pending);
    const result = tail.then(operation);
    tail = result.catch(() => undefined);
    return result.finally(() => onPending(--pending));
  };
}

// Never navigate away from a failed/unfinished cart write.
export async function buyNow(add: () => Promise<boolean>, navigate: (path: string) => void) {
  if (await add()) navigate('/checkout');
}

export function checkoutRequestId(source: Pick<Crypto, 'getRandomValues'> = globalThis.crypto): string {
  // getRandomValues is available on HTTP LAN origins where randomUUID is not.
  const bytes = source.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, n => n.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`;
}
