import { lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { blockIndex, paletteIndexAt } from '../../lib/structure';
import { composeOrientation, isIdentity, NO_ORIENTATION, type Orientation } from '../../lib/transform';
import type { Dimension } from '../../lib/schema';
import { Button, Fold, Section, Segmented } from '../../ui/controls';
import { Icon } from '../../ui/Icon';
import { TexturePrompt } from '../textures/TexturePrompt';
import { usePack } from '../textures/usePack';
import { BlockInfo } from './BlockInfo';
import { LayerCanvas, type LayerCanvasHandle } from './LayerCanvas';
import { LayerStepper } from './LayerStepper';
import { Legend, SymbolHelp } from './Legend';
import type { PickResult } from './three/blockScene';
import type { LoadedBlueprint } from './useBlueprint';
import { useTiles } from './useTiles';
import { buildLegend } from './visuals';

// three.js ist groß – erst laden, wenn die 3D-Ansicht geöffnet wird.
const Preview3D = lazy(() => import('./Preview3D'));

/** Ebenen-Viewer mit Bedienelementen, Blockinfo und Legende. */
export function BlueprintView({
  blueprint,
  dimension,
  layer,
  onLayerChange,
  startWhole,
  doneLayers,
  stepsForLayer,
  orientation,
  onOrientationChange,
  children,
}: {
  blueprint: LoadedBlueprint;
  dimension: Dimension;
  /** Nullbasiert. */
  layer: number;
  onLayerChange: (layer: number) => void;
  /** Beim Öffnen die ganze Farm zeigen statt der gewählten Ebene. */
  startWhole: boolean;
  doneLayers: readonly number[];
  stepsForLayer: string[];
  orientation: Orientation;
  onOrientationChange: (orientation: Orientation) => void;
  /** Weitere aufklappbare Bereiche, z. B. der Export. */
  children?: ReactNode;
}) {
  const { structure, visuals, start, contents, markers } = blueprint;
  const canvas = useRef<LayerCanvasHandle>(null);
  const pack = usePack();
  const tiles = useTiles(blueprint, pack.index);
  const [showBelow, setShowBelow] = useState(true);
  const [symbols, setSymbols] = useState(true);
  const [selected, setSelected] = useState<PickResult | null>(null);
  const [highlightKey, setHighlightKey] = useState<string | null>(null);
  const [mode, setMode] = useState<'2d' | '3d'>('3d');
  // 3D: ganze Farm zeigen oder nur bis zur gewählten Ebene (Rest angedeutet)
  const [whole, setWhole] = useState(startWhole);
  const total = structure.size.y;

  const showAll = mode === '3d' && whole;
  const legend = useMemo(() => buildLegend(structure, visuals, showAll ? undefined : layer), [structure, visuals, showAll, layer]);
  const highlight = useMemo(() => {
    const entry = legend.find((e) => e.visual.legendKey === highlightKey);
    return entry ? new Set(entry.paletteIndices) : null;
  }, [legend, highlightKey]);

  // Auswahl verwerfen, wenn sie nach einem Ebenenwechsel nicht mehr sichtbar ist.
  useEffect(() => {
    setSelected((s) => (s && (mode === '2d' ? s.y !== layer : !whole && s.y > layer) ? null : s));
  }, [layer, mode, whole]);
  useEffect(() => setSelected(null), [structure]);

  const change = (next: number) => onLayerChange(Math.max(0, Math.min(total - 1, next)));
  const aspect = (structure.size.z + 1) / (structure.size.x + 1);
  const selectedPalette = selected ? paletteIndexAt(structure, selected.x, selected.y, selected.z) : 0;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Segmented
          label="Ansicht"
          value={mode}
          onChange={setMode}
          options={[
            { value: '3d', label: '3D' },
            { value: '2d', label: 'Raster' },
          ]}
        />
        {mode === '3d' && (
          <Segmented
            label="Umfang der 3D-Ansicht"
            value={whole ? 'ganz' : 'ebene'}
            onChange={(v) => setWhole(v === 'ganz')}
            options={[
              { value: 'ganz', label: 'Ganze Farm' },
              { value: 'ebene', label: 'Ebenen' },
            ]}
          />
        )}
      </div>

      <TexturePrompt />

      {mode === '2d' ? (
        <LayerCanvas
          ref={canvas}
          structure={structure}
          visuals={visuals}
          layer={layer}
          showBelow={showBelow}
          start={start}
          selected={selected && selected.y === layer ? { x: selected.x, z: selected.z } : null}
          highlight={highlight}
          markers={markers}
          tiles={tiles}
          symbols={symbols}
          onSelect={(cell) => setSelected(cell ? { x: cell.x, y: layer, z: cell.z } : null)}
          onSwipe={(d) => change(layer + d)}
          className="block w-full rounded-xl border border-line"
          style={{ height: `clamp(240px, min(${Math.round(aspect * 100)}vw, ${structure.size.z * 56 + 44}px), 62dvh)` }}
        />
      ) : (
        <Suspense fallback={<div className="sky -mx-4 h-[56dvh] min-h-72 sm:mx-0 sm:rounded-xl" data-dimension={dimension} />}>
          <Preview3D
            structure={structure}
            visuals={visuals}
            dimension={dimension}
            pack={pack.index}
            maxLayer={whole ? total - 1 : layer}
            ghostAbove={!whole}
            start={start}
            highlight={highlight}
            selected={selected}
            onPick={setSelected}
            className="-mx-4 h-[56dvh] min-h-72 sm:mx-0 sm:rounded-xl"
          />
        </Suspense>
      )}

      {!showAll && <LayerStepper layer={layer} total={total} onChange={change} done={doneLayers.includes(layer + 1)} />}

      {selected && (
        <BlockInfo
          visual={visuals[selectedPalette] ?? null}
          icon={tiles?.icon(selectedPalette)}
          note={structure.paletteNotes?.[selectedPalette]}
          content={contents.get(blockIndex(structure.size, selected.x, selected.y, selected.z))}
          cell={selected}
          layer={selected.y}
          start={start}
          onClose={() => setSelected(null)}
        />
      )}

      {mode === '2d' && (
        <div className="-mx-2 flex flex-wrap">
          <Button variant="ghost" aria-pressed={showBelow} onClick={() => setShowBelow(!showBelow)}>
            Ebene darunter {showBelow ? 'an' : 'aus'}
          </Button>
          {tiles && (
            <Button variant="ghost" aria-pressed={symbols} onClick={() => setSymbols(!symbols)}>
              Pfeile {symbols ? 'an' : 'aus'}
            </Button>
          )}
          <Button variant="ghost" onClick={() => canvas.current?.resetZoom()}>
            Zoom zurücksetzen
          </Button>
        </div>
      )}

      {!showAll && stepsForLayer.length > 0 && (
        <div className="max-w-prose text-[15px] leading-6">
          {stepsForLayer.map((s) => (
            <p key={s}>{s}</p>
          ))}
          {!isIdentity(orientation) && <p className="mt-1 text-sm leading-5 text-warn">Du hast den Bauplan gedreht oder gespiegelt: Himmelsrichtungen im Text gelten für das Original.</p>}
        </div>
      )}

      <Section title={showAll ? 'Alle Blöcke' : `Blöcke auf Ebene ${layer + 1}`} aside="antippen hebt hervor" className="mt-4">
        <Legend
          entries={legend}
          activeKey={highlightKey}
          tiles={tiles}
          onToggle={(e) => setHighlightKey(highlightKey === e.visual.legendKey ? null : e.visual.legendKey)}
        />
      </Section>

      <div className="mt-4">
        <Fold title={isIdentity(orientation) ? 'Drehen und spiegeln' : `Gedreht um ${orientation.rot * 90}°${orientation.mirror ? ', gespiegelt' : ''}`}>
          <div className="flex flex-wrap gap-2">
            <Button aria-label="Bauplan nach links drehen" onClick={() => onOrientationChange(composeOrientation(orientation, 'ccw'))}>
              <Icon name="reset" />
              Links
            </Button>
            <Button aria-label="Bauplan nach rechts drehen" onClick={() => onOrientationChange(composeOrientation(orientation, 'cw'))}>
              <Icon name="turn" />
              Rechts
            </Button>
            <Button aria-pressed={orientation.mirror} onClick={() => onOrientationChange(composeOrientation(orientation, 'mirror'))}>
              <Icon name="mirror" />
              Spiegeln
            </Button>
            {!isIdentity(orientation) && (
              <Button variant="ghost" onClick={() => onOrientationChange(NO_ORIENTATION)}>
                Zurücksetzen
              </Button>
            )}
          </div>
          <p className="mt-3 max-w-prose text-sm leading-5 text-muted">
            Damit die Farm bei dir in die passende Richtung zeigt. Alle Blöcke drehen mit, Norden bleibt im Raster oben.
          </p>
          {orientation.mirror && (
            <p className="mt-1 max-w-prose text-sm leading-5 text-warn">Gespiegelte Redstone-Schaltungen verhalten sich in seltenen Fällen anders als das Original.</p>
          )}
        </Fold>
        {children}
        <Fold title="Bedienung und Symbole">
          <p className="mb-4 max-w-prose text-sm leading-5 text-muted">
            {mode === '3d'
              ? 'Ziehen dreht, zwei Finger oder Mausrad zoomen, Antippen zeigt den Block. Der gelbe Rahmen ist der Startblock, von dem aus gezählt wird. Der Boden unter der Farm gehört nicht zum Bauplan.'
              : 'Wischen wechselt die Ebene, zwei Finger zoomen, Doppeltipp vergrößert (am PC: Doppelklick oder Strg + Mausrad). Das Lineal zählt vom Startblock aus.'}
          </p>
          <SymbolHelp />
        </Fold>
      </div>
    </div>
  );
}
