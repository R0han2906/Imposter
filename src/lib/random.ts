/**
 * Cryptographically strong uniform picks. Uses rejection sampling so every index
 * is equally likely (no modulo bias), with a Math.random fallback for runtimes
 * without WebCrypto.
 */
export function randomIndex(length: number): number {
  if (length <= 1) return 0;
  const c = globalThis.crypto;
  if (c?.getRandomValues) {
    const range = Math.floor(0x100000000 / length) * length;
    const buf = new Uint32Array(1);
    let x = 0;
    do {
      c.getRandomValues(buf);
      x = buf[0];
    } while (x >= range);
    return x % length;
  }
  return Math.floor(Math.random() * length);
}

export function shuffle<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = randomIndex(i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function pick<T>(items: readonly T[]): T {
  return items[randomIndex(items.length)];
}
