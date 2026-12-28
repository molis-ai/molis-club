'use client';
import { useEffect, useState } from 'react';

export { useReducedMotion, useVisible } from '../../motion';

/** 手机版式（≤860px）。服务端与水合时为 false，样式层另有同一断点的媒体查询兜底 */
export function usePhone() {
  const [phone, setPhone] = useState(false);
  useEffect(() => {
    const media = matchMedia('(max-width: 860px)');
    const sync = () => setPhone(media.matches);
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);
  return phone;
}
