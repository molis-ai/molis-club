'use client';

const ORIGINAL = '/site/drop-agent/by-the-sea.pdf';

/** 示例 PDF 的内容。取不到就返回 null。 */
export async function original() {
  try {
    const file = await fetch(ORIGINAL);
    return file.ok ? new Uint8Array(await file.arrayBuffer()) : null;
  } catch {
    return null;
  }
}
/** 当场算 SHA-256。取不到加密接口时返回空串，页面就不显示印记。 */
export async function sha(bytes: Uint8Array<ArrayBuffer>) {
  try {
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
    return Array.from(hash, (b) => b.toString(16).padStart(2, '0')).join('');
  } catch {
    return '';
  }
}
/** 重新读一遍原件，再算一遍。 */
export async function digest() {
  const file = await original();
  return file ? sha(file) : '';
}

export const brief = (hex: string) => `${hex.slice(0, 8)}…${hex.slice(-6)}`;

/** 64 位十六进制排成 8×8，每格的大小就是那一位的值。 */
export function Mark({ hex }: { hex: string }) {
  return (
    <svg className="dp-mark" viewBox="0 0 48 48" aria-hidden="true">
      {Array.from(hex, (digit, i) => (
        <rect
          key={i}
          x={(i % 8) * 6 + 0.4}
          y={(i >> 3) * 6 + 0.4}
          width="5.2"
          height="5.2"
          rx=".9"
          style={{
            transform: `scale(${(0.21 + (parseInt(digit, 16) / 15) * 0.79).toFixed(3)})`,
          }}
        />
      ))}
    </svg>
  );
}
