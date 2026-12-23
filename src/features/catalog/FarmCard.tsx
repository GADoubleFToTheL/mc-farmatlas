import { Link } from 'react-router-dom';
import { toggleFavorite } from '../../db/store';
import { DIFFICULTY_LABELS, splitName, yieldsOf, type FarmSummary } from '../../lib/catalog';
import { displayName } from '../../lib/names';
import { cx } from '../../ui/controls';
import { Icon } from '../../ui/Icon';
import { FarmPicture } from '../viewer/FarmPicture';
import { ItemSlot } from '../viewer/ItemSlot';

export function formatSize(size: { width: number; height: number; depth: number }): string {
  return `${size.width} × ${size.height} × ${size.depth}`;
}

export function formatPerHour(n: number): string {
  return `${n.toLocaleString('de-DE')} pro Stunde`;
}

function FavoriteButton({ farm, favorite, className }: { farm: FarmSummary['farm']; favorite: boolean; className?: string }) {
  return (
    <button
      type="button"
      onClick={() => toggleFavorite(farm.id)}
      aria-pressed={favorite}
      aria-label={favorite ? `${farm.name} aus den Favoriten entfernen` : `${farm.name} als Favorit merken`}
      className={cx('grid size-11 shrink-0 place-items-center', className)}
    >
      <Icon name="star" className={cx('size-5', favorite && 'text-warn')} filled={favorite} />
    </button>
  );
}

/** Farm mit Bauplan: großes Bild, darunter Name, Ertrag und Maße. */
export function FarmCard({ summary, favorite, doneLayers }: { summary: FarmSummary; favorite: boolean; doneLayers: number }) {
  const { farm, size } = summary;
  const { title, detail } = splitName(farm.name);
  const { measured, items } = yieldsOf(farm);
  const main = items[0];
  const total = size?.height ?? 0;
  const building = doneLayers > 0 && doneLayers < total;

  return (
    <article className="relative">
      <Link to={`/farm/${farm.id}`} className="group block rounded-xl">
        <div className="relative">
          <FarmPicture farm={farm} className="aspect-4/3 rounded-xl" />
          {building && (
            <div className="absolute inset-x-0 bottom-0 rounded-b-xl bg-black/65 px-2.5 pt-2 pb-2.5 text-xs text-white">
              {doneLayers} von {total} Ebenen fertig
              <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-white/25">
                <div className="h-full bg-accent" style={{ width: `${(doneLayers / total) * 100}%` }} />
              </div>
            </div>
          )}
        </div>
        <h3 className="mt-2.5 wrap-anywhere text-[15px] leading-5 font-medium group-hover:underline group-hover:decoration-muted group-hover:underline-offset-4">
          {title}
          {detail && <span className="block text-sm font-normal text-muted">{detail}</span>}
        </h3>
        {(main || measured) && (
          <p className="mt-1 flex items-start gap-1 text-sm">
            {measured && <Icon name="check" className="mt-0.5 size-4 shrink-0 text-accent" />}
            <span>
              {main?.perHour != null && measured ? `${main.perHour.toLocaleString('de-DE')} ` : ''}
              {main ? displayName(main.item) : 'im Spiel geprüft'}
              {main?.perHour != null && measured && <span className="text-muted"> pro Stunde</span>}
              {main && measured && <span className="sr-only"> (im Spiel geprüft)</span>}
            </span>
          </p>
        )}
        <p className="mt-0.5 text-sm text-muted">
          {DIFFICULTY_LABELS[farm.difficulty]}
          {size && ` · ${formatSize(size)}`}
        </p>
      </Link>
      <FavoriteButton farm={farm} favorite={favorite} className="absolute top-0 right-0 text-white [&_svg]:drop-shadow-[0_1px_2px_rgb(0_0_0/0.8)]" />
    </article>
  );
}

/** Farm ohne Bauplan: schmale Zeile mit dem wichtigsten Ertrag als Symbol. */
export function FarmRow({ summary, favorite, note }: { summary: FarmSummary; favorite: boolean; note: string | null }) {
  const { farm } = summary;
  const { title, detail } = splitName(farm.name);
  const names = farm.outputs.map(displayName);
  const outputs = names.length > 3 ? `${names.slice(0, 2).join(', ')} und ${names.length - 2} weitere` : names.join(', ');
  return (
    <article className="flex items-center border-b border-line">
      <Link to={`/farm/${farm.id}`} className="group flex min-h-18 min-w-0 flex-1 items-center gap-3 py-3">
        <ItemSlot id={farm.icon ?? farm.outputs[0] ?? '?'} />
        <span className="min-w-0 flex-1">
          <span className="block wrap-anywhere text-[15px] leading-5 font-medium group-hover:underline group-hover:decoration-muted group-hover:underline-offset-4">{title}</span>
          <span className="mt-0.5 block text-sm leading-5 text-muted">
            {[detail, note, outputs].filter(Boolean).join(' · ')}
          </span>
        </span>
      </Link>
      <FavoriteButton farm={farm} favorite={favorite} className="-mr-3 text-muted" />
    </article>
  );
}
