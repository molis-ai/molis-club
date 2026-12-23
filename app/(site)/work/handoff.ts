// 两次交接都只传递屏幕上已经出现的内容。坐标相对固定窗口，忽略纸面进出时的变换。
function center(node: HTMLElement, surface: HTMLElement) {
  let x = node.offsetWidth / 2;
  let y = node.offsetHeight / 2;
  let current: HTMLElement | null = node;
  while (current && current !== surface) {
    x += current.offsetLeft;
    y += current.offsetTop;
    current = current.offsetParent as HTMLElement | null;
  }
  return current === surface ? { x, y } : null;
}

type Scene = { beat: number; prompt: string };
export function handoff(
  layer: HTMLSpanElement | null,
  previous: Scene,
  next: Scene,
) {
  const surface = layer?.parentElement;
  if (
    !surface ||
    !layer ||
    !layer.animate ||
    layer.ownerDocument.defaultView?.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches
  )
    return;
  const forward = next.beat > previous.beat;
  const [left, right] = forward ? [previous, next] : [next, previous];
  // 跳章、甩动和重播都不用追赶途中略过的步骤。
  const request = left.beat === 1 && right.beat === 2;
  if (!request && !(left.beat === 5 && right.beat === 6)) return;
  const first = surface.querySelector<HTMLElement>(
    request ? '.m-ww-input' : '[data-finding]',
  );
  const last = surface.querySelector<HTMLElement>(
    request ? '[data-request]' : '[data-decision]',
  );
  const text = last?.textContent;
  if (
    !first ||
    !last ||
    !text ||
    text !== (request ? left.prompt : first.textContent)
  )
    return;
  const [source, target] = forward ? [first, last] : [last, first];
  const start = center(source, surface);
  const end = center(target, surface);
  if (!start || !end || (request && surface.offsetWidth < 710)) return;
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const height = Math.min(Math.abs(dx) * 0.12, surface.offsetHeight * 0.085);
  layer.textContent = text;
  // 同一条短弧可以在任一方向中断，不占用页面的滚动进度。
  const flight = layer.animate(
    Array.from({ length: 17 }, (_, i) => {
      const t = i / 16;
      const k = t * t * (3 - 2 * t);
      const lift = 4 * k * (1 - k);
      const x = start.x + dx * k;
      const y = start.y + dy * k - height * lift;
      return {
        transform:
          'translate3d(' +
          x +
          'px,' +
          y +
          'px,0) translate(-50%,-50%) scale(' +
          (0.9 + lift * 0.1) +
          ')',
        opacity: Math.min(1, 5 * t, 4 * (1 - t)),
      };
    }),
    { duration: 480 },
  );
  flight.onfinish = () => {
    layer.textContent = '';
  };
  const arrival = target.animate([{ opacity: 0.18 }, { opacity: 1 }], {
    delay: 310,
    duration: 190,
    fill: 'backwards',
    easing: 'ease-out',
  });
  return () => {
    flight.cancel();
    arrival.cancel();
    layer.textContent = '';
  };
}
