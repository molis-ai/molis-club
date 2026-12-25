// 录音机里那段声音：清晨窗外的鸟，由浏览器当场算出来，没有用录音素材。

export const RATE = 24_000;
export const SECONDS = 8;

/** 同一段录音，每次听都一样 */
const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

/** 每一声：从第几秒开始、多长、起音和落音的高低、响度 */
type Note = [at: number, long: number, from: number, to: number, loud: number];

const song = (): Note[] => {
  const any = seeded(20_261_225);
  const notes: Note[] = [];
  // 近处那只：三声短哨接一串颤音，隔一会儿又来一遍
  for (const start of [0.55, 3.35, 6.1]) {
    for (let i = 0; i < 3; i++)
      notes.push([start + i * 0.24, 0.15, 3300 + i * 260, 4300, 0.62]);
    for (let i = 0; i < 9; i++)
      notes.push([start + 0.8 + i * 0.066, 0.048, 5200, 3900 - i * 45, 0.5]);
  }
  // 远处那只应一声
  for (const start of [2.2, 5.0])
    for (let i = 0; i < 4; i++)
      notes.push([start + i * 0.17 + any() * 0.02, 0.1, 2700, 2350, 0.17]);
  return notes;
};

export function record(): Float32Array<ArrayBuffer> {
  const out = new Float32Array(RATE * SECONDS);
  const any = seeded(77);
  // 花园里的底噪：很轻的风
  let wind = 0;
  for (let i = 0; i < out.length; i++) {
    wind += (any() * 2 - 1 - wind) * 0.05;
    out[i] = wind * (0.05 + 0.025 * Math.sin((i / RATE) * 0.9));
  }
  for (const [at, long, from, to, loud] of song()) {
    let turn = 0;
    const size = Math.round(long * RATE);
    const start = Math.round(at * RATE);
    for (let i = 0; i < size && start + i < out.length; i++) {
      const k = i / size;
      turn += ((from + (to - from) * k * k) / RATE) * Math.PI * 2;
      const shape = Math.sin(Math.PI * Math.min(1, k * 1.25)) ** 2;
      const tail = k > 0.4 ? 1 - (k - 0.4) * 0.6 : 1;
      out[start + i]! +=
        (Math.sin(turn) + 0.18 * Math.sin(turn * 2)) * shape * tail * loud;
    }
  }
  return out;
}

/** 每一格里最响的一下，画波形用 */
export function peaks(sound: Float32Array, bars: number): number[] {
  const step = sound.length / bars;
  return Array.from({ length: bars }, (_, i) => {
    let top = 0;
    for (let n = Math.floor(i * step); n < (i + 1) * step; n++)
      top = Math.max(top, Math.abs(sound[n]!));
    return top;
  });
}

/** 截下来的那一段，写成真的 WAV（单声道，16 位） */
export function wav(sound: Float32Array, from: number, to: number): Blob {
  const cut = sound.subarray(Math.round(from * RATE), Math.round(to * RATE));
  const bytes = new DataView(new ArrayBuffer(44 + cut.length * 2));
  const word = (at: number, text: string) => {
    for (let i = 0; i < text.length; i++)
      bytes.setUint8(at + i, text.charCodeAt(i));
  };
  word(0, 'RIFF');
  bytes.setUint32(4, 36 + cut.length * 2, true);
  word(8, 'WAVEfmt ');
  bytes.setUint32(16, 16, true);
  bytes.setUint16(20, 1, true);
  bytes.setUint16(22, 1, true);
  bytes.setUint32(24, RATE, true);
  bytes.setUint32(28, RATE * 2, true);
  bytes.setUint16(32, 2, true);
  bytes.setUint16(34, 16, true);
  word(36, 'data');
  bytes.setUint32(40, cut.length * 2, true);
  cut.forEach((value, i) => {
    const v = Math.max(-1, Math.min(1, value));
    bytes.setInt16(44 + i * 2, v * 32_767, true);
  });
  return new Blob([bytes.buffer], { type: 'audio/wav' });
}
