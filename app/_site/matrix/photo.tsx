import { mediaOf } from '../ui';

// 只把选定的图片送进演示，不把全站图库带到客户端。
export function Photo({
  name,
  sizes,
  eager = false,
}: {
  name: Parameters<typeof mediaOf>[0];
  sizes: string;
  eager?: boolean;
}) {
  const photo = mediaOf(name);
  return (
    <img
      alt=""
      src={photo.src}
      width={photo.width}
      height={photo.height}
      srcSet={photo.srcset.map(([src, w]) => src + ' ' + w + 'w').join(', ')}
      sizes={sizes}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : undefined}
      decoding="async"
      draggable={false}
    />
  );
}
