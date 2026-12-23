import { Icon } from '../../ui/Icon';
import { cx } from '../../ui/controls';

/** Wo die Ebene liegt. Vom Boden aus zählt nur, wer weiß, wie tief die Farm darin steckt. */
function place(layer: number, total: number, ground: number | undefined): string {
  if (!ground) return layer === 0 ? 'unterste Ebene' : layer === total - 1 ? 'oberste Ebene' : `${layer} über der untersten`;
  if (layer < ground) return `im Boden, ${ground - layer} tief`;
  return layer === ground ? 'steht auf dem Boden' : `${layer - ground} über dem Boden`;
}

/** Große ±-Tasten zum Wechseln der Ebene. */
export function LayerStepper({
  layer,
  total,
  ground,
  onChange,
  done = false,
  className,
}: {
  /** Nullbasiert. */
  layer: number;
  total: number;
  /** So viele der untersten Ebenen liegen im Boden (`structure.ground`). */
  ground: number | undefined;
  onChange: (layer: number) => void;
  done?: boolean;
  className?: string;
}) {
  const button =
    'grid h-13 w-16 shrink-0 place-items-center rounded-lg bg-surface-2 text-ink transition-colors hover:brightness-110 disabled:opacity-30';
  return (
    <div className={cx('flex items-center gap-2', className)}>
      <button type="button" className={button} disabled={layer <= 0} onClick={() => onChange(layer - 1)} aria-label="Ebene tiefer">
        <Icon name="minus" className="size-6" />
      </button>
      <div className="min-w-0 flex-1 text-center" aria-live="polite">
        <p className="text-lg leading-6 font-medium">
          Ebene {layer + 1} <span className="font-normal text-muted">von {total}</span>
        </p>
        <p className={cx('text-sm leading-5', done ? 'text-accent' : 'text-muted')}>
          {done ? 'fertig gebaut' : place(layer, total, ground)}
        </p>
      </div>
      <button
        type="button"
        className={button}
        disabled={layer >= total - 1}
        onClick={() => onChange(layer + 1)}
        aria-label="Ebene höher"
      >
        <Icon name="plus" className="size-6" />
      </button>
    </div>
  );
}
