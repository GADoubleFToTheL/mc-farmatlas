import { useMemo, useState, type ReactNode } from 'react';
import { toggleInList, updateFarmState } from '../../db/store';
import {
  breakdown,
  computeMaterials,
  containerItems,
  formatBreakdown,
  sortedItems,
  totalSlots,
} from '../../lib/materials';
import { displayName } from '../../lib/names';
import type { Farm } from '../../lib/schema';
import type { Structure } from '../../lib/structure';
import type { FarmState } from '../../lib/userdata';
import { Button, Segmented, cx } from '../../ui/controls';
import { ItemSlot } from '../viewer/ItemSlot';

function Row({
  item,
  checked,
  onToggle,
  name,
  count,
  detail,
}: {
  /** Item-ID für das Symbol. */
  item: string;
  checked: boolean;
  onToggle: () => void;
  name: string;
  count: string;
  detail?: string;
}) {
  return (
    <li className="border-t border-line">
      <label className="-mx-2 flex min-h-14 cursor-pointer items-center gap-3 rounded-lg px-2 py-2 hover:bg-surface has-checked:text-muted">
        <ItemSlot id={item} className={cx('size-10', checked && 'opacity-40')} />
        <span className={cx('min-w-0 flex-1 text-[15px] leading-5', checked && 'line-through')}>
          {name}
          {detail && <span className="block text-sm text-muted">{detail}</span>}
        </span>
        <span className="text-[15px] font-medium">{count}</span>
        <input type="checkbox" checked={checked} onChange={onToggle} className="size-5 shrink-0 accent-(--accent)" />
      </label>
    </li>
  );
}

function List({ title, note, children }: { title?: string; note?: string; children: ReactNode }) {
  return (
    <section>
      {title && <h2 className="mb-3 text-lg leading-6 font-medium">{title}</h2>}
      <ul className="sm:grid sm:grid-cols-2 sm:gap-x-10">{children}</ul>
      {note && <p className="border-t border-line pt-3 text-sm leading-5 text-muted">{note}</p>}
    </section>
  );
}

/**
 * Materialliste – gesamt oder für eine Ebene, umgerechnet in Stacks und
 * Shulkerkisten, zum Abhaken. Der Haken-Stand wird je Farm gespeichert.
 */
export function MaterialsPanel({
  farm,
  structure,
  farmState,
  layer,
  onLayerChange,
  fixedScope,
}: {
  farm: Farm;
  structure: Structure | null;
  farmState: FarmState;
  /** Nullbasierte Ebene für die Ansicht „pro Ebene“. */
  layer: number;
  onLayerChange?: (layer: number) => void;
  /** Im Bau-Modus fest auf die aktuelle Ebene. */
  fixedScope?: 'ebene';
}) {
  const [scopeState, setScope] = useState<'gesamt' | 'ebene'>('gesamt');
  const scope = fixedScope ?? scopeState;
  const scopeKey = scope === 'gesamt' ? 'gesamt' : String(layer + 1);

  const list = useMemo(
    () => (structure ? computeMaterials(structure, scope === 'gesamt' ? undefined : layer) : null),
    [structure, scope, layer],
  );

  const checked = new Set(farmState.checkedMaterials);
  const toggle = (key: string) =>
    updateFarmState(farm.id, { checkedMaterials: toggleInList(farmState.checkedMaterials, key) });
  const prefix = `${scopeKey}|`;
  const checkedHere = farmState.checkedMaterials.filter((k) => k.startsWith(prefix)).length;

  const items = list ? sortedItems(list) : [];
  const inContainers = useMemo(
    () =>
      structure
        ? [...containerItems(structure, scope === 'gesamt' ? undefined : layer)].sort((a, b) => b[1] - a[1])
        : [],
    [structure, scope, layer],
  );
  const showExtras = scope === 'gesamt' && farm.extras.length > 0;

  return (
    <div className="flex flex-col gap-8">
      {!fixedScope && structure && (
        <div className="-mb-4 flex flex-wrap items-center justify-between gap-2">
          <Segmented
            label="Umfang"
            value={scope}
            onChange={setScope}
            options={[
              { value: 'gesamt', label: 'Ganze Farm' },
              { value: 'ebene', label: 'Pro Ebene' },
            ]}
          />
          {scope === 'ebene' && (
            <label className="flex items-center gap-2 text-sm text-muted">
              Ebene
              <select value={layer} onChange={(e) => onLayerChange?.(Number(e.target.value))} className="h-11 rounded-lg bg-surface-2 px-3 text-ink">
                {Array.from({ length: structure.size.y }, (_, i) => (
                  <option key={i} value={i}>
                    {i + 1} von {structure.size.y}
                  </option>
                ))}
              </select>
            </label>
          )}
          {list && items.length > 0 && (
            <p className="w-full text-sm leading-5 text-muted">
              {items.reduce((sum, [, n]) => sum + n, 0).toLocaleString('de-DE')} Blöcke und Items, zusammen {totalSlots(list)}{' '}
              {totalSlots(list) === 1 ? 'Inventarplatz' : 'Inventarplätze'}
            </p>
          )}
        </div>
      )}

      {!structure && (
        <p className="text-sm leading-5 text-muted">Ohne Bauplan lässt sich die Materialliste nicht berechnen. Hier stehen nur die Angaben aus der Quelle.</p>
      )}

      {list && items.length === 0 && inContainers.length === 0 && list.fluids.water + list.fluids.lava === 0 && (
        <p className="text-sm text-muted">Für diese Ebene wird nichts gebraucht.</p>
      )}

      {items.length > 0 && (
        <List>
          {items.map(([item, count]) => {
            const key = `${prefix}${item}`;
            return (
              <Row
                key={key}
                item={item}
                checked={checked.has(key)}
                onToggle={() => toggle(key)}
                name={displayName(item)}
                count={String(count)}
                detail={formatBreakdown(breakdown(item, count)) || undefined}
              />
            );
          })}
        </List>
      )}

      {list && list.fluids.water + list.fluids.lava > 0 && (
        <List title="Wasser und Lava">
          {list.fluids.water > 0 && (
            <Row
              item="minecraft:water_bucket"
              checked={checked.has(`${prefix}fluid:water`)}
              onToggle={() => toggle(`${prefix}fluid:water`)}
              name="Wasserquellen"
              detail="Ein Eimer und eine unendliche Quelle genügen"
              count={String(list.fluids.water)}
            />
          )}
          {list.fluids.lava > 0 && (
            <Row
              item="minecraft:lava_bucket"
              checked={checked.has(`${prefix}fluid:lava`)}
              onToggle={() => toggle(`${prefix}fluid:lava`)}
              name="Lavaquellen"
              detail="Je Quelle ein Lavaeimer"
              count={String(list.fluids.lava)}
            />
          )}
        </List>
      )}

      {inContainers.length > 0 && (
        <List title="Kommt in die Behälter" note="Was in welchen Behälter gehört, zeigt der Bauplan beim Antippen des Behälters.">
          {inContainers.map(([item, count]) => {
            const key = `${prefix}inhalt:${item}`;
            return (
              <Row
                key={key}
                item={item}
                checked={checked.has(key)}
                onToggle={() => toggle(key)}
                name={displayName(item)}
                count={String(count)}
                detail={formatBreakdown(breakdown(item, count)) || undefined}
              />
            );
          })}
        </List>
      )}

      {showExtras && (
        <List title="Brauchst du außerdem">
          {farm.extras.map((extra, i) => {
            const key = `${prefix}extra:${i}`;
            return (
              <Row
                key={key}
                item={extra.item}
                checked={checked.has(key)}
                onToggle={() => toggle(key)}
                name={displayName(extra.item)}
                detail={extra.note ?? undefined}
                count={String(extra.count)}
              />
            );
          })}
        </List>
      )}

      {checkedHere > 0 && (
        <Button
          variant="ghost"
          className="-mx-4 self-start"
          onClick={() =>
            updateFarmState(farm.id, {
              checkedMaterials: farmState.checkedMaterials.filter((k) => !k.startsWith(prefix)),
            })
          }
        >
          Haken entfernen
        </Button>
      )}
    </div>
  );
}
