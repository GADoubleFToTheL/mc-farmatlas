import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { NotFoundPage } from '../../app/NotFoundPage';
import { useCatalog } from '../../data/farms';
import { updateFarmState, useFarmState } from '../../db/store';
import { stepsOfLayer, type FarmSummary } from '../../lib/catalog';
import { blockIndex, paletteIndexAt } from '../../lib/structure';
import { Button, Segmented, cx } from '../../ui/controls';
import { Icon } from '../../ui/Icon';
import { Sheet } from '../../ui/Sheet';
import { MaterialsPanel } from '../materials/MaterialsPanel';
import { TexturePrompt } from '../textures/TexturePrompt';
import { usePack } from '../textures/usePack';
import { BlockInfo } from '../viewer/BlockInfo';
import { LayerCanvas, type LayerCanvasHandle } from '../viewer/LayerCanvas';
import { LayerStepper } from '../viewer/LayerStepper';
import { LayerSteps } from '../viewer/LayerSteps';
import { Legend } from '../viewer/Legend';
import type { PickResult } from '../viewer/three/blockScene';
import { useBlueprint, type LoadedBlueprint } from '../viewer/useBlueprint';
import { useTiles } from '../viewer/useTiles';
import { buildLegend } from '../viewer/visuals';
import { useWakeLock } from './useWakeLock';

const Preview3D = lazy(() => import('../viewer/Preview3D'));

const EMPTY_FARM = { blueprint: null } as unknown as FarmSummary['farm'];

export function BuildPage() {
  const { id } = useParams();
  const summary = useCatalog().find(id);
  const farmState = useFarmState(id ?? '');
  const blueprint = useBlueprint(summary?.farm ?? EMPTY_FARM, farmState.orientation);
  if (!summary || !blueprint) return <NotFoundPage />;
  return <BuildMode key={summary.farm.id} summary={summary} blueprint={blueprint} />;
}

function firstOpenLayer(done: readonly number[], total: number): number {
  for (let i = 0; i < total; i++) if (!done.includes(i + 1)) return i;
  return total - 1;
}

const WAKE_TEXT = {
  aktiv: 'Bildschirm bleibt an',
  ersatz: 'Bildschirm bleibt an',
  aus: 'Bildschirm kann ausgehen',
} as const;

function BuildMode({ summary, blueprint }: { summary: FarmSummary; blueprint: LoadedBlueprint }) {
  const { farm } = summary;
  const { structure, visuals, start, contents, markers } = blueprint;
  const total = structure.size.y;
  const navigate = useNavigate();
  const farmState = useFarmState(farm.id);
  const wake = useWakeLock(true);
  const canvas = useRef<LayerCanvasHandle>(null);
  const pack = usePack();
  const tiles = useTiles(blueprint, pack.index);

  const [chosenLayer, setLayerRaw] = useState(() => firstOpenLayer(farmState.doneLayers, total));
  // Ein Import kann im anderen Fenster durch einen niedrigeren ersetzt worden sein.
  const layer = Math.min(chosenLayer, total - 1);
  const [mode, setMode] = useState<'3d' | '2d'>('3d');
  const [showBelow, setShowBelow] = useState(true);
  // In 3D: fertige Ebenen abdunkeln, damit die aktuelle hervorsticht
  const [dimDone, setDimDone] = useState(true);
  const [selected, setSelected] = useState<PickResult | null>(null);
  const [highlightKey, setHighlightKey] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);

  const setLayer = (next: number) => {
    setLayerRaw(Math.max(0, Math.min(total - 1, next)));
    setSelected(null);
  };

  const legend = useMemo(() => buildLegend(structure, visuals, layer), [structure, visuals, layer]);
  const highlight = useMemo(() => {
    const entry = legend.find((e) => e.visual.legendKey === highlightKey);
    return entry ? new Set(entry.paletteIndices) : null;
  }, [legend, highlightKey]);

  const done = farmState.doneLayers.includes(layer + 1);
  const doneCount = farmState.doneLayers.filter((l) => l <= total).length;
  const allDone = doneCount >= total;
  const steps = [...stepsOfLayer(farm, layer + 1), ...(allDone ? stepsOfLayer(farm, null) : [])];
  const selectedPalette = selected ? paletteIndexAt(structure, selected.x, selected.y, selected.z) : 0;

  const toggleDone = () => {
    const doneLayers = done ? farmState.doneLayers.filter((l) => l !== layer + 1) : [...farmState.doneLayers, layer + 1].sort((a, b) => a - b);
    updateFarmState(farm.id, { doneLayers });
    // Ist alles abgehakt, geht es zur obersten Ebene: Dort stehen die letzten Schritte.
    if (!done) setLayer(doneLayers.filter((l) => l <= total).length >= total ? total - 1 : layer + 1);
  };

  // Vollbild (wo der Browser es erlaubt; auf dem iPhone füllt die Ansicht ohnehin den Bildschirm)
  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement !== null);
    document.addEventListener('fullscreenchange', onChange);
    return () => {
      document.removeEventListener('fullscreenchange', onChange);
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    };
  }, []);
  const canFullscreen = typeof document.documentElement.requestFullscreen === 'function';
  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen().catch(() => undefined);
  };

  const iconButton = 'grid size-11 shrink-0 place-items-center rounded-lg hover:bg-surface-2';

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-bg pt-[env(safe-area-inset-top)]">
      <header className="flex items-center gap-1 px-1 py-1">
        <button type="button" className={iconButton} onClick={() => navigate(`/farm/${farm.id}/bauplan?ebene=${layer + 1}`, { replace: true })} aria-label="Bau-Modus beenden">
          <Icon name="close" className="size-6" />
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[15px] leading-5 font-medium">{farm.name}</h1>
          <p className={cx('text-xs leading-4', wake === 'aus' ? 'text-warn' : 'text-muted')}>
            {doneCount} von {total} Ebenen fertig · {WAKE_TEXT[wake]}
          </p>
        </div>
        {canFullscreen && (
          <button type="button" className={iconButton} onClick={toggleFullscreen} aria-pressed={fullscreen} aria-label="Vollbild umschalten">
            <Icon name="fullscreen" />
          </button>
        )}
      </header>
      {/* Ein Strich je Ebene: grün = fertig, hell = aktuelle Ebene */}
      <div
        className={cx('flex h-1.5', total <= 60 && 'gap-0.5')}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={doneCount}
        aria-label="Baufortschritt"
      >
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={cx('flex-1', i === layer ? 'bg-ink' : farmState.doneLayers.includes(i + 1) ? 'bg-accent' : 'bg-surface-2')} />
        ))}
      </div>

      {/* Handy quer: Plan und Text nebeneinander, sonst bliebe dem Plan nur ein schmaler Streifen. */}
      <div className="flex min-h-0 flex-1 flex-col [@media(max-height:30rem)]:flex-row">
        <div className="relative min-h-0 flex-1">
          <Segmented
            label="Ansicht"
            className="absolute top-3 left-3 z-10 shadow-md"
            value={mode}
            onChange={(m) => {
              setMode(m);
              setSelected(null);
            }}
            options={[
              { value: '3d', label: '3D' },
              { value: '2d', label: 'Raster' },
            ]}
          />
          {mode === '3d' ? (
            <Suspense fallback={<div className="sky absolute inset-0" data-dimension={farm.requirements.dimension[0]} />}>
              <div className="absolute inset-0">
                <Preview3D
                  structure={structure}
                  visuals={visuals}
                  dimension={farm.requirements.dimension[0]!}
                  pack={pack.index}
                  maxLayer={layer}
                  start={start}
                  dimBelow={dimDone}
                  ghostAbove
                  highlight={highlight}
                  selected={selected}
                  onPick={setSelected}
                  className="size-full"
                />
              </div>
            </Suspense>
          ) : (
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
              onSelect={(cell) => setSelected(cell ? { x: cell.x, y: layer, z: cell.z } : null)}
              onSwipe={(d) => setLayer(layer + d)}
              lockScroll
              // Unter dem Umschalter beginnen, sonst verdeckt er die Ecke oben links.
              className="absolute inset-x-0 top-17 block h-[calc(100%-4.25rem)] w-full"
            />
          )}
          <TexturePrompt dismissible className="absolute inset-x-2 bottom-2 z-10" />
          {highlightKey && highlight && (
            <button
              type="button"
              onClick={() => setHighlightKey(null)}
              className={cx('absolute z-10 inline-flex min-h-11 items-center gap-2 rounded-lg bg-surface-2 px-4 text-sm font-medium shadow-md', mode === '3d' ? 'top-17 left-3' : 'top-3 right-3')}
            >
              Hervorhebung aus
              <Icon name="close" className="size-4" />
            </button>
          )}
        </div>

        <div className="flex flex-col gap-3 px-3 pt-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] sm:mx-auto sm:w-full sm:max-w-2xl [@media(max-height:30rem)]:max-w-96 [@media(max-height:30rem)]:overflow-y-auto">
          {selected ? (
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
          ) : (
            (allDone || steps.length > 0) && (
              <div
                key={layer}
                tabIndex={0}
                role="region"
                aria-label="Bauschritte"
                className="-mb-3 flex max-h-[26dvh] flex-col gap-2 [@media(max-height:30rem)]:max-h-none [@media(max-height:30rem)]:flex-1 overflow-y-auto [mask-image:linear-gradient(black_calc(100%-1.25rem),transparent)] pb-5"
              >
                {allDone && (
                  <p className="text-[15px] leading-6 text-accent">
                    Alle Ebenen sind abgehakt.
                    {steps.length > 0 && ' Was nach dem letzten Block kommt, etwa Wasser, Pflanzen oder Tiere, steht in den letzten Schritten.'}
                  </p>
                )}
                <LayerSteps steps={steps} orientation={farmState.orientation} />
              </div>
            )
          )}

          <LayerStepper layer={layer} total={total} ground={structure.ground} onChange={setLayer} done={done} />

          <div className="flex gap-2">
            {mode === '3d' ? (
              <Button
                aria-pressed={dimDone}
                aria-label="Fertige Ebenen abdunkeln"
                title="Fertige Ebenen abdunkeln, damit die aktuelle hervorsticht"
                onClick={() => setDimDone(!dimDone)}
                className="h-13 px-3.5"
              >
                <Icon name="layers" className="size-6" />
              </Button>
            ) : (
              <Button
                aria-pressed={showBelow}
                aria-label={`Ebene darunter ${showBelow ? 'ausblenden' : 'einblenden'}`}
                onClick={() => setShowBelow(!showBelow)}
                className="h-13 px-3.5"
              >
                <Icon name="layers" className="size-6" />
              </Button>
            )}
            <Button onClick={() => setSheetOpen(true)} className="h-13">
              <Icon name="list" />
              Blöcke
            </Button>
            <Button variant={done ? 'secondary' : 'primary'} onClick={toggleDone} className="h-13 flex-1 text-base">
              <Icon name={done ? 'reset' : 'check'} />
              {done ? 'Doch nicht fertig' : 'Ebene fertig'}
            </Button>
          </div>
        </div>
      </div>

      <Sheet open={sheetOpen} onClose={() => setSheetOpen(false)} title={`Ebene ${layer + 1}`}>
        <h3 className="mb-3 text-[15px] font-medium">Das setzt du hier <span className="font-normal text-muted">(antippen hebt hervor)</span></h3>
        <Legend
          entries={legend}
          activeKey={highlightKey}
          tiles={tiles}
          onToggle={(e) => {
            setHighlightKey(highlightKey === e.visual.legendKey ? null : e.visual.legendKey);
            setSheetOpen(false);
          }}
        />
        <h3 className="mt-8 mb-3 text-[15px] font-medium">Das brauchst du dafür</h3>
        <MaterialsPanel farm={farm} structure={structure} farmState={farmState} layer={layer} fixedScope="ebene" />
      </Sheet>
    </div>
  );
}
