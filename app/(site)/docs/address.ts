import { useSyncExternalStore } from 'react';
import { isAddress } from './outline';

// 手册的位置全靠地址里的锚点。页面里的链接会触发 hashchange，
// 顶栏的链接由路由器改写历史记录、不发事件，所以再听一次 Navigation API 和点击。
type Navigation = EventTarget;
const navigation = () =>
  (window as { navigation?: Navigation }).navigation ?? null;

function observe(notify: () => void) {
  const later = () => {
    window.setTimeout(notify);
    window.setTimeout(notify, 120);
  };
  window.addEventListener('hashchange', notify);
  window.addEventListener('popstate', notify);
  document.addEventListener('click', later);
  navigation()?.addEventListener('currententrychange', notify);
  return () => {
    window.removeEventListener('hashchange', notify);
    window.removeEventListener('popstate', notify);
    document.removeEventListener('click', later);
    navigation()?.removeEventListener('currententrychange', notify);
  };
}

let settled = '';
function current() {
  const id = window.location.hash.slice(1);
  if (!id || isAddress(id)) settled = id;
  return settled;
}

/** 服务器上还不知道地址，返回 null；没有锚点时是空字符串，也就是封面。 */
export const useAddress = () =>
  useSyncExternalStore<string | null>(observe, current, () => null);

/** 回到封面。留下一条历史记录，后退还能回到刚才那一节。 */
export function openCover() {
  window.location.hash = '';
  window.history.replaceState(
    window.history.state,
    '',
    window.location.pathname + window.location.search,
  );
}
