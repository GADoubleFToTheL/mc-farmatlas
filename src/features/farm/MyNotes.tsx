import { useEffect, useRef, useState } from 'react';
import { updateFarmState } from '../../db/store';
import { DIMENSION_LABELS } from '../../lib/catalog';
import { DIMENSIONS } from '../../lib/schema';
import type { FarmState } from '../../lib/userdata';
import { Section } from '../../ui/controls';

type Coord = 'x' | 'y' | 'z';

/** Eigene Notizen und der Standort der Farm in der eigenen Welt – bleibt auf dem Gerät. */
export function MyNotes({ farmState }: { farmState: FarmState }) {
  const { farmId } = farmState;
  const [notes, setNotes] = useState(farmState.notes);
  const [coords, setCoords] = useState<Record<Coord, string>>({
    x: farmState.location ? String(farmState.location.x) : '',
    y: farmState.location ? String(farmState.location.y) : '',
    z: farmState.location ? String(farmState.location.z) : '',
  });
  const [dimension, setDimension] = useState(farmState.location?.dimension ?? 'overworld');
  const timer = useRef(0);

  // Notizen kurz nach der letzten Eingabe speichern – und sicher beim Verlassen der Seite.
  const pending = useRef<string | null>(null);
  const flush = () => {
    window.clearTimeout(timer.current);
    if (pending.current !== null) {
      updateFarmState(farmId, { notes: pending.current });
      pending.current = null;
    }
  };
  useEffect(() => flush, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Übernehmen, was ein zweites Fenster gespeichert hat (siehe catchUp in db/store.ts).
  useEffect(() => {
    if (pending.current === null) setNotes(farmState.notes);
  }, [farmState.notes]);
  const place = farmState.location;
  useEffect(() => {
    // Steht schon dieselbe Zahl im Feld, etwa „000“ mitten im Tippen, bleibt es, wie es ist.
    setCoords((c) =>
      place && (['x', 'y', 'z'] as const).every((k) => c[k] !== '' && Number(c[k]) === place[k])
        ? c
        : { x: String(place?.x ?? ''), y: String(place?.y ?? ''), z: String(place?.z ?? '') },
    );
    if (place) setDimension(place.dimension);
  }, [place?.x, place?.y, place?.z, place?.dimension]); // eslint-disable-line react-hooks/exhaustive-deps

  const onNotes = (value: string) => {
    setNotes(value);
    pending.current = value;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(flush, 600);
  };

  const saveLocation = (next: Record<Coord, string>, dim: string) => {
    const values = (['x', 'y', 'z'] as const).map((k) => next[k].trim());
    if (values.every((v) => v === '')) {
      updateFarmState(farmId, { location: null });
      return;
    }
    const numbers = values.map((v) => Number(v));
    if (values.some((v) => v === '') || numbers.some((n) => !Number.isInteger(n))) return;
    updateFarmState(farmId, { location: { x: numbers[0]!, y: numbers[1]!, z: numbers[2]!, dimension: dim } });
  };

  const incomplete =
    (['x', 'y', 'z'] as const).some((k) => coords[k].trim() !== '') &&
    (['x', 'y', 'z'] as const).some((k) => !/^-?\d+$/.test(coords[k].trim()));

  return (
    <Section title="Meine Notizen">
      <label className="block">
        <span className="sr-only">Notizen zu dieser Farm</span>
        <textarea
          value={notes}
          onChange={(e) => onNotes(e.target.value)}
          onBlur={flush}
          rows={2}
          maxLength={4000}
          placeholder="Änderungen, Ertrag, offene Punkte"
          className="w-full rounded-lg bg-surface p-3 text-[15px] leading-6 placeholder:text-muted"
        />
      </label>

      <h3 className="mt-3 mb-2 text-sm font-medium">Wo steht sie in meiner Welt?</h3>
      <div className="grid grid-cols-3 gap-2">
        {(['x', 'y', 'z'] as const).map((k) => (
          <label key={k} className="block">
            <span className="text-xs text-muted">{k.toUpperCase()}</span>
            <input
              value={coords[k]}
              inputMode="text"
              autoComplete="off"
              placeholder="–"
              onChange={(e) => {
                const next = { ...coords, [k]: e.target.value.replace(/[^\d-]/g, '') };
                setCoords(next);
                saveLocation(next, dimension);
              }}
              className="mt-1 h-11 w-full rounded-lg bg-surface px-3"
            />
          </label>
        ))}
      </div>
      <label className="mt-2 block">
        <span className="text-xs text-muted">Dimension</span>
        <select
          value={dimension}
          onChange={(e) => {
            setDimension(e.target.value);
            saveLocation(coords, e.target.value);
          }}
          className="mt-1 h-11 w-full rounded-lg bg-surface px-3"
        >
          {DIMENSIONS.map((d) => (
            <option key={d} value={d}>
              {DIMENSION_LABELS[d]}
            </option>
          ))}
        </select>
      </label>
      {incomplete && <p className="mt-1.5 text-xs text-warn">Gespeichert wird, sobald X, Y und Z ganze Zahlen sind.</p>}
      <p className="mt-2 text-xs text-muted">Bleibt auf diesem Gerät und steckt im Backup.</p>
    </Section>
  );
}
