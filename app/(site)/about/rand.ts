/** 名字算出来的伪随机数（0–1），服务端和浏览器一致 */
export function rand(seed: string, salt: number) {
  let h = 2166136261 ^ salt;
  for (const char of seed) {
    h ^= char.codePointAt(0)!;
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10000) / 10000;
}
