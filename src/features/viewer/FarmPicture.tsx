import { useEffect, useRef, useState } from 'react';
import type { Farm } from '../../lib/schema';
import { cx } from '../../ui/controls';
import { usePack } from '../textures/usePack';
import type { PictureSize } from './three/pictures';

/**
 * Schaubild der fertigen Farm vor dem Himmel ihrer Dimension (Oberwelt, Nether, Ende).
 * Wird erst gezeichnet, wenn es in die Nähe des sichtbaren Bereichs kommt.
 */
export function FarmPicture({ farm, size = 'karte', alt = '', className }: { farm: Farm; size?: PictureSize; alt?: string; className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const pack = usePack();
  const [near, setNear] = useState(size === 'gross');
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (near || !host.current) return;
    const observer = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && setNear(true), { rootMargin: '400px' });
    observer.observe(host.current);
    return () => observer.disconnect();
  }, [near]);

  useEffect(() => {
    // Solange das Texturpaket lädt, nicht erst mit einfachen Farben zeichnen.
    if (!near || pack.status === 'laedt') return;
    let cancelled = false;
    void import('./three/pictures')
      .then(({ farmPicture }) => farmPicture(farm, pack.index, size))
      .then((next) => !cancelled && setUrl(next));
    return () => {
      cancelled = true;
    };
  }, [near, farm, size, pack.status, pack.index]);

  return (
    <div ref={host} data-dimension={farm.requirements.dimension[0]} className={cx('sky overflow-hidden', className)}>
      {url && <img src={url} alt={alt} decoding="async" className="size-full object-contain" />}
    </div>
  );
}
