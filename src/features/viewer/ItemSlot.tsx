import { useEffect, useState } from 'react';
import { blockColor } from '../../lib/blockstyle';
import { cx } from '../../ui/controls';
import { usePack } from '../textures/usePack';

/** Einfaches Symbol ohne Original-Texturen: ein Würfel in der Farbe des Blocks bzw. eine Erfahrungskugel. */
function Plain({ id }: { id: string }) {
  if (id === 'farmatlas:xp') {
    return (
      <svg viewBox="0 0 32 32" className="size-full">
        <circle cx="16" cy="16" r="9" fill="#7fc422" />
        <circle cx="16" cy="16" r="5.500" fill="#d9f25a" />
      </svg>
    );
  }
  const color = blockColor(id);
  return (
    <svg viewBox="0 0 32 32" className="size-full">
      <path d="m16 4 11 6v12l-11 6-11-6V10l11-6Z" fill={color} />
      <path d="m5 10 11 6v12L5 22V10Z" fillOpacity=".22" />
      <path d="m27 10-11 6v12l11-6V10Z" fillOpacity=".42" />
    </svg>
  );
}

/** Ein Platz wie im Inventar: Bild des Items, unten rechts die Anzahl. Der Name steht immer daneben. */
export function ItemSlot({ id, count, className = 'size-11' }: { id: string; count?: number; className?: string }) {
  const { index } = usePack();
  const [picture, setPicture] = useState<{ id: string; url: string | null } | null>(null);
  // Angaben wie „Dorfbewohner“ sind keine Items und haben kein Bild.
  const real = id.startsWith('minecraft:');

  useEffect(() => {
    if (!index || !real) return;
    let cancelled = false;
    void import('./three/pictures')
      .then(({ itemPicture }) => itemPicture(id, index))
      .then((url) => !cancelled && setPicture({ id, url }));
    return () => {
      cancelled = true;
    };
  }, [id, index, real]);

  const url = index && picture?.id === id ? picture.url : null;
  return (
    <span aria-hidden="true" className={cx('slot relative grid shrink-0 place-items-center p-1', className)}>
      {url ? (
        <img src={url} alt="" className="size-full object-contain [image-rendering:pixelated]" />
      ) : real || id === 'farmatlas:xp' ? (
        <Plain id={id} />
      ) : (
        <span className="text-base font-medium text-muted">{id[0]}</span>
      )}
      {count !== undefined && count > 1 && (
        <span className="absolute right-1 bottom-0.5 text-xs leading-none font-semibold text-white [text-shadow:1px_1px_0_#000,0_0_3px_#000]">{count}</span>
      )}
    </span>
  );
}
