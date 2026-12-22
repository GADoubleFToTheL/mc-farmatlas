import {
  DIFFICULTY_LABELS,
  SIZE_CLASS_LABELS,
  SORT_LABELS,
  type CatalogFilter,
  type SizeClass,
  type SortKey,
} from '../../lib/catalog';
import { toggleInList } from '../../db/store';
import { Button, Chip, Segmented } from '../../ui/controls';
import { Sheet } from '../../ui/Sheet';
import { resetCatalogFilters, setCatalogState, type CatalogState } from './catalogState';

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-6 last:mb-0">
      <h3 className="mb-2 text-sm font-medium">{title}</h3>
      {children}
    </section>
  );
}

function Toggle({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <label className="flex min-h-12 cursor-pointer items-center gap-3 border-t border-line first:border-t-0 has-disabled:opacity-50">
      <span className="flex-1 text-sm">{label}</span>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="size-5 shrink-0 accent-(--accent)"
      />
    </label>
  );
}

const CHIP = 'bg-surface-2 hover:brightness-110';

export function FilterSheet({
  open,
  onClose,
  state,
  edition,
  resultCount,
  versionLabel,
}: {
  open: boolean;
  onClose: () => void;
  state: CatalogState;
  edition: CatalogFilter['edition'];
  resultCount: number;
  /** Leer, wenn alle Editionen gezeigt werden. */
  versionLabel: string;
}) {
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Filter"
      footer={
        <div className="flex gap-2">
          <Button variant="ghost" onClick={resetCatalogFilters}>
            Zurücksetzen
          </Button>
          <Button variant="primary" className="flex-1" onClick={onClose}>
            {resultCount} {resultCount === 1 ? 'Farm' : 'Farmen'} anzeigen
          </Button>
        </div>
      }
    >
      <Group title="Edition">
        <Segmented
          label="Edition"
          className="w-full"
          value={edition}
          onChange={(e) => setCatalogState({ edition: e })}
          options={[
            { value: 'bedrock', label: 'Bedrock' },
            { value: 'java', label: 'Java' },
            { value: 'alle', label: 'Beide' },
          ]}
        />
      </Group>

      <Group title="Nur zeigen">
        <div>
          <Toggle checked={state.blueprintOnly} onChange={(blueprintOnly) => setCatalogState({ blueprintOnly })} label="Farmen mit Bauplan" />
          <Toggle checked={state.testedOnly} onChange={(testedOnly) => setCatalogState({ testedOnly })} label="Farmen, die im Spiel gemessen sind" />
          <Toggle
            checked={state.versionOnly}
            disabled={!versionLabel}
            onChange={(versionOnly) => setCatalogState({ versionOnly })}
            label={versionLabel ? `Für ${versionLabel} bestätigte Farmen` : 'Für meine Version bestätigte Farmen'}
          />
        </div>
      </Group>

      <Group title={`Schwierigkeit: höchstens ${DIFFICULTY_LABELS[state.maxDifficulty]}`}>
        <Segmented
          label="Höchste Schwierigkeit"
          className="w-full"
          value={String(state.maxDifficulty)}
          onChange={(n) => setCatalogState({ maxDifficulty: Number(n) })}
          options={['1', '2', '3', '4', '5'].map((n) => ({ value: n, label: n }))}
        />
      </Group>

      <Group title="Grundfläche">
        <div className="flex flex-wrap gap-2">
          {(Object.keys(SIZE_CLASS_LABELS) as SizeClass[]).map((s) => (
            <Chip
              key={s}
              active={state.sizeClasses.includes(s)}
              className={state.sizeClasses.includes(s) ? '' : CHIP}
              onClick={() => setCatalogState({ sizeClasses: toggleInList(state.sizeClasses, s) })}
            >
              {SIZE_CLASS_LABELS[s]}
            </Chip>
          ))}
        </div>
      </Group>

      <Group title="Musst du danebenstehen (AFK)?">
        <Segmented
          label="AFK nötig"
          className="w-full"
          value={state.afk}
          onChange={(afk) => setCatalogState({ afk })}
          options={[
            { value: 'egal', label: 'Egal' },
            { value: 'nicht-noetig', label: 'Nein' },
            { value: 'noetig', label: 'Ja' },
          ]}
        />
      </Group>

      <Group title="Sortieren nach">
        <Segmented
          label="Sortierung"
          className="w-full"
          value={state.sort}
          onChange={(sort) => setCatalogState({ sort })}
          options={(Object.keys(SORT_LABELS) as SortKey[]).map((k) => ({ value: k, label: SORT_LABELS[k] }))}
        />
      </Group>
    </Sheet>
  );
}
