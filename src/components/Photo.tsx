import sizes from '../lib/photo-sizes.json';
import { withBase } from '../lib/base';
import { edit } from '../editor/flag';

const SIZES = sizes as unknown as Record<string, [number, number]>;

/**
 * A photo from /media/photos/ is served in two sizes (name.webp 1600 px, name-sm.webp 640 px):
 * the browser picks the right one. Any other picture (e.g. an editor upload) is shown as is.
 */
export default function Photo({ src, alt, className, sizes: sz = '(min-width: 1024px) 50vw, 100vw', priority = false, style }: {
  src: string; alt: string; className?: string; sizes?: string; priority?: boolean; style?: React.CSSProperties;
}) {
  const preview = edit.active ? edit.previews[src] : undefined; // a photo chosen in the editor, not yet published
  const m = preview ? null : src.match(/\/media\/(photos|uploads)\/([\w-]+)\.webp$/);
  const dim = m ? SIZES[m[2]] : undefined;
  return (
    <img
      src={preview ?? src}
      data-src={edit.active ? src : undefined}
      srcSet={m ? `${withBase(`/media/${m[1]}/${m[2]}-sm.webp`)} 560w, ${src} 1400w` : undefined}
      sizes={m ? sz : undefined}
      alt={alt}
      width={dim?.[0]}
      height={dim?.[1]}
      loading={priority ? 'eager' : 'lazy'}
      decoding={priority ? 'sync' : 'async'}
      fetchPriority={priority ? 'high' : undefined}
      className={className}
      style={style}
    />
  );
}

export const ratioOf = (src: string): number => {
  const m = src.match(/\/media\/photos\/([\w-]+)\.webp$/);
  const d = m ? SIZES[m[1]] : undefined;
  return d ? d[0] / d[1] : 4 / 3;
};
