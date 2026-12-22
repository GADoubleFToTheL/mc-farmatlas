import { useLayoutEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { NotFoundPage } from '../../app/NotFoundPage';
import { useCatalog } from '../../data/farms';
import { deleteLocalFarm, toggleFavorite, updateFarmState, useFarmState, useSettings } from '../../db/store';
import { CATEGORY_LABELS, EDITION_LABELS, formatVersions, splitName, versionFit, type FarmSummary } from '../../lib/catalog';
import { Button, cx } from '../../ui/controls';
import { Icon } from '../../ui/Icon';
import { MaterialsPanel } from '../materials/MaterialsPanel';
import { BlueprintView } from '../viewer/BlueprintView';
import { useBlueprint } from '../viewer/useBlueprint';
import { isIdentity } from '../../lib/transform';
import { ExportCard } from './ExportCard';
import { FarmInfo } from './FarmInfo';
import { MyNotes } from './MyNotes';

const TABS = [
  { id: 'info', label: 'Info' },
  { id: 'bauplan', label: 'Bauplan' },
  { id: 'material', label: 'Material' },
] as const;

/** Höhe der festen Kopfzeile (`h-14` in Layout). */
const HEADER_HEIGHT = 56;

const FORMAT_NAMES = { litematic: '.litematic', schem: '.schem', nbt: '.nbt', mcstructure: '.mcstructure' } as const;

function MissingBlueprint({ farm }: { farm: FarmSummary['farm'] }) {
  const guide = farm.sources[0]!;
  return (
    <div className="rounded-xl bg-surface p-4">
      <h2 className="text-lg leading-6 font-medium">Kein Bauplan in der App</h2>
      <p className="mt-1.5 max-w-prose text-sm leading-5 text-muted">
        Für dieses Design gibt es keine frei verwendbare Vorlage, und geraten wird hier nicht. Bau die Farm nach der Anleitung des
        Erstellers – oder importiere seine Datei, dann hast du auch hier Ebenen, 3D-Ansicht und Materialliste.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <a
          href={guide.url}
          target="_blank"
          rel="noreferrer noopener"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-medium text-accent-ink hover:brightness-110"
        >
          <Icon name="external" />
          Anleitung öffnen
        </a>
        <Link
          to={`/import?fuer=${encodeURIComponent(farm.id)}`}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-surface-2 px-4 text-sm font-medium hover:brightness-110"
        >
          <Icon name="upload" />
          Datei importieren
        </Link>
      </div>
    </div>
  );
}

/** Hinweise zu einem lokalen Import: Herkunft, Warnungen, Löschen. */
function ImportNotice({ summary }: { summary: FarmSummary }) {
  const navigate = useNavigate();
  const [confirm, setConfirm] = useState(false);
  const local = summary.local;
  if (!local) return null;
  const { info } = local;
  const edition = EDITION_LABELS[info.edition];

  const remove = async () => {
    await deleteLocalFarm(local.recordId);
    if (local.kind === 'eigen') navigate('/', { replace: true });
    else setConfirm(false);
  };

  return (
    <section className="rounded-xl bg-surface p-4">
      <h2 className="text-lg leading-6 font-medium">{local.kind === 'eigen' ? 'Dein Import' : 'Bauplan aus deinem Import'}</h2>
      <p className="mt-1.5 text-sm leading-relaxed">
        Aus <span className="break-all">{info.fileName}</span> · {FORMAT_NAMES[info.format]} ·{' '}
        {info.blockCount.toLocaleString('de-DE')} Blöcke
        {info.mcVersion && ` · gespeichert mit ${edition} ${info.mcVersionExact ? '' : 'ca. '}${info.mcVersion}`}
        {info.author && ` · Ersteller laut Datei: ${info.author}`}. Liegt nur auf diesem Gerät.
      </p>
      {info.warnings.map((w) => (
        <p key={w} className="mt-2 flex gap-2 text-sm leading-relaxed">
          <Icon name="warn" className="mt-0.5 size-4 shrink-0 text-warn" />
          {w}
        </p>
      ))}
      <div className="mt-3 flex flex-wrap gap-2">
        {confirm ? (
          <>
            <Button onClick={() => void remove()} className="text-danger">
              Wirklich löschen
            </Button>
            <Button variant="ghost" onClick={() => setConfirm(false)}>
              Abbrechen
            </Button>
          </>
        ) : (
          <Button variant="ghost" onClick={() => setConfirm(true)}>
            {local.kind === 'eigen' ? 'Import löschen' : 'Importierten Bauplan entfernen'}
          </Button>
        )}
      </div>
    </section>
  );
}

export function FarmPage() {
  const { id, tab: tabParam } = useParams();
  const summary = useCatalog().find(id);
  if (!summary) return <NotFoundPage />;
  return <FarmPageContent key={summary.farm.id} summary={summary} tab={tabParam} />;
}

function FarmPageContent({ summary, tab: tabParam }: { summary: FarmSummary; tab: string | undefined }) {
  const { farm } = summary;
  const { title, detail } = splitName(farm.name);
  const navigate = useNavigate();
  const [search, setSearch] = useSearchParams();
  const settings = useSettings();
  const farmState = useFarmState(farm.id);
  const blueprint = useBlueprint(farm, farmState.orientation);

  // Ohne Bauplan bleiben nur die Reiter, in denen auch etwas steht.
  const tabs = TABS.filter((t) => t.id === 'info' || summary.hasBlueprint || (t.id === 'material' && farm.extras.length > 0));
  const tab = tabs.find((t) => t.id === tabParam)?.id ?? 'info';
  const total = blueprint?.structure.size.y ?? 1;
  const layer = Math.max(0, Math.min(total - 1, (Number(search.get('ebene')) || 1) - 1));
  const setLayer = (next: number) => setSearch({ ebene: String(next + 1) }, { replace: true });

  const fit = versionFit(farm, settings.edition, settings.versions[settings.edition]);
  const stepsForLayer = farm.steps.filter((s) => s.layers?.includes(layer + 1)).map((s) => s.text);
  const doneCount = farmState.doneLayers.filter((l) => l <= total).length;

  // Beim Reiterwechsel den neuen Inhalt von oben zeigen, ohne den Kopf wieder einzublenden.
  const head = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const top = head.current!.offsetTop + head.current!.offsetHeight + 16 - HEADER_HEIGHT;
    if (window.scrollY > top) window.scrollTo(0, top);
  }, [tab]);

  return (
    <div className="flex flex-col gap-4">
      <div ref={head} className="flex items-start gap-1">
        <Link to="/" aria-label="Zurück zur Übersicht" className="-ml-3 grid size-11 shrink-0 place-items-center rounded-lg hover:bg-surface-2">
          <Icon name="back" className="size-6" />
        </Link>
        <div className="min-w-0 flex-1 pt-1.5">
          <h1 className="text-2xl leading-8 font-medium break-words hyphens-auto">{title}</h1>
          <p className="text-sm leading-5 text-muted">{[detail, CATEGORY_LABELS[farm.category]].filter(Boolean).join(' · ')}</p>
        </div>
        <button
          type="button"
          onClick={() => toggleFavorite(farm.id)}
          aria-pressed={farmState.favorite}
          aria-label={farmState.favorite ? 'Aus den Favoriten entfernen' : 'Als Favorit merken'}
          className={cx('-mr-3 grid size-11 shrink-0 place-items-center rounded-lg', farmState.favorite ? 'text-warn' : 'text-muted hover:text-ink')}
        >
          <Icon name="star" className="size-6" filled={farmState.favorite} />
        </button>
      </div>

      {tabs.length > 1 && (
        <nav aria-label="Ansicht" className="sticky top-14 z-20 -mx-4 flex border-b border-line bg-bg px-4 sm:mx-0 sm:px-0">
          {tabs.map((t) => (
            <Link
              key={t.id}
              to={{ pathname: t.id === 'info' ? `/farm/${farm.id}` : `/farm/${farm.id}/${t.id}`, search: search.toString() }}
              replace
              aria-current={tab === t.id ? 'page' : undefined}
              className={cx(
                '-mb-px flex min-h-12 flex-1 items-center justify-center border-b-2 text-[15px] font-medium sm:flex-none sm:px-6',
                tab === t.id ? 'border-ink text-ink' : 'border-transparent text-muted hover:text-ink',
              )}
            >
              {t.label}
            </Link>
          ))}
        </nav>
      )}

      {tab === 'info' && (
        <FarmInfo
          summary={summary}
          myEdition={settings.edition}
          onOpenPlan={() => navigate(`/farm/${farm.id}/bauplan`, { replace: true })}
          onOpenLayer={(l) => navigate({ pathname: `/farm/${farm.id}/bauplan`, search: `?ebene=${l + 1}` }, { replace: true })}
          notice={
            <>
              {!blueprint && <MissingBlueprint farm={farm} />}
              {fit !== 'passt' && (
                <p className="flex gap-3 rounded-xl bg-surface p-4 text-sm leading-5">
                  <Icon name="warn" className="size-5 shrink-0 text-warn" />
                  {fit === 'andere-edition'
                    ? `Diese Farm ist nicht für ${EDITION_LABELS[settings.edition]} gemacht.`
                    : `Für ${EDITION_LABELS[settings.edition]} ${settings.versions[settings.edition]} ist diese Farm nicht bestätigt, nur für ${formatVersions(farm.editions[settings.edition]!)}.`}
                </p>
              )}
              <ImportNotice summary={summary} />
            </>
          }
          notes={<MyNotes farmState={farmState} />}
        />
      )}

      {tab === 'bauplan' && blueprint && (
        <BlueprintView
          blueprint={blueprint}
          dimension={farm.requirements.dimension[0]!}
          layer={layer}
          onLayerChange={setLayer}
          startWhole={!search.has('ebene')}
          doneLayers={farmState.doneLayers}
          stepsForLayer={stepsForLayer}
          orientation={farmState.orientation}
          onOrientationChange={(orientation) => updateFarmState(farm.id, { orientation })}
        >
          <ExportCard
            structure={blueprint.structure}
            name={farm.name}
            bedrockVersion={settings.versions.bedrock}
            rotated={!isIdentity(farmState.orientation)}
          />
        </BlueprintView>
      )}

      {tab === 'material' && (
        <MaterialsPanel
          farm={farm}
          structure={blueprint?.structure ?? null}
          farmState={farmState}
          layer={layer}
          onLayerChange={setLayer}
        />
      )}

      {blueprint && (
        <div className="sticky bottom-0 z-10 -mx-4 border-t border-line bg-bg px-4 sm:mx-0 sm:px-0 pt-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">
          <Button variant="primary" className="h-13 w-full text-base sm:mx-auto sm:flex sm:w-96" onClick={() => navigate(`/farm/${farm.id}/bauen`)}>
            <Icon name="hammer" />
            {doneCount > 0 ? `Weiterbauen (${doneCount} von ${total} Ebenen fertig)` : 'Bau-Modus starten'}
          </Button>
        </div>
      )}
    </div>
  );
}
