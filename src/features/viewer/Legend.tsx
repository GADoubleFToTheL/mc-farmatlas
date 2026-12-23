import { cx } from '../../ui/controls';
import { Swatch } from './Swatch';
import type { TileSet } from './three/tiles';
import type { LegendEntry } from './visuals';

/** Legende mit Anzahl; Antippen hebt die Blöcke im Raster hervor. */
export function Legend({
  entries,
  activeKey,
  onToggle,
  tiles,
}: {
  tiles?: TileSet | null;
  entries: LegendEntry[];
  activeKey: string | null;
  onToggle: (entry: LegendEntry) => void;
}) {
  if (entries.length === 0) return <p className="border-t border-line py-3 text-sm text-muted">Diese Ebene ist leer.</p>;
  return (
    <ul className="sm:grid sm:grid-cols-2 sm:gap-x-10">
      {entries.map((entry) => {
        const active = activeKey === entry.visual.legendKey;
        return (
          <li key={entry.visual.legendKey} className="border-t border-line">
            <button
              type="button"
              aria-pressed={active}
              onClick={() => onToggle(entry)}
              className={cx('-mx-2 flex min-h-14 w-[calc(100%+1rem)] items-center gap-3 rounded-lg px-2 py-2 text-left', active ? 'bg-surface-2' : 'hover:bg-surface')}
            >
              <span className="slot grid size-10 shrink-0 place-items-center">
                <Swatch visual={entry.visual} icon={tiles?.icon(entry.visual.paletteIndex)} />
              </span>
              <span className="min-w-0 flex-1 text-[15px] leading-5">
                {entry.visual.title}
                {active && <span className="block text-sm text-accent">hervorgehoben</span>}
              </span>
              <span className="text-[15px] font-medium">{entry.count}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** Erklärung der Symbole – eigene Darstellung, keine Minecraft-Texturen. */
export function SymbolHelp() {
  const rows: Array<[string, string]> = [
    ['↑ ← ↓ →', 'Ausrichtung des Blocks (Norden ist oben)'],
    ['⊙ / ⊗', 'zeigt nach oben / nach unten'],
    ['roter Punkt', 'Beobachter: Signalausgang (Rückseite)'],
    ['Zahl im roten Kreis', 'Repeater: Verzögerung in Ticks'],
    ['halb gefüllt oder O / U', 'obere bzw. untere Stufe'],
    ['Rahmen im Blau', 'Wasserquelle – gestreift heißt fließend'],
    ['gelber Rahmen', 'Startblock, hier beginnst du'],
    ['weiße Raute', 'Behälter mit Inhalt – antippen zeigt, was hineingehört'],
    ['blass', 'Ebene darunter (zur Orientierung)'],
  ];
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm leading-5">
      {rows.map(([symbol, meaning]) => (
        <div key={symbol} className="contents">
          <dt>{symbol}</dt>
          <dd className="text-muted">{meaning}</dd>
        </div>
      ))}
    </dl>
  );
}
