import { useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useCatalog } from '../../data/farms';
import { useAllFarmStates, useFavorites, useSettings } from '../../db/store';
import {
  CATEGORY_LABELS,
  countActiveFilters,
  EDITION_LABELS,
  groupFarms,
  matchesFilter,
  sortFarms,
  versionNote,
  type CatalogFilter,
  type FarmSummary,
  type GroupKey,
} from '../../lib/catalog';
import { CATEGORIES } from '../../lib/schema';
import { toggleInList } from '../../db/store';
import { Button, Chip } from '../../ui/controls';
import { Icon } from '../../ui/Icon';
import { TexturePrompt } from '../textures/TexturePrompt';
import { resetCatalogFilters, setCatalogState, useCatalogState } from './catalogState';
import { FarmCard, FarmRow } from './FarmCard';
import { FilterSheet } from './FilterSheet';

/** So viele Zeilen zeigt eine lange Gruppe, bevor man sie aufklappt. */
const PREVIEW_ROWS = 8;

export function CatalogPage() {
  const state = useCatalogState();
  const settings = useSettings();
  const favorites = useFavorites();
  const farmStates = useAllFarmStates();
  const catalog = useCatalog();
  const [filterOpen, setFilterOpen] = useState(false);

  const edition = state.edition ?? settings.edition;
  const filter: CatalogFilter = useMemo(
    () => ({ ...state, edition, myVersions: settings.versions }),
    [state, edition, settings.versions],
  );
  const results = useMemo(
    () => sortFarms(catalog.summaries.filter((s) => matchesFilter(s, filter, favorites)), state.sort),
    [catalog, filter, favorites, state.sort],
  );
  const doneLayers = (id: string) => farmStates.get(id)?.doneLayers.length ?? 0;
  const groups = groupFarms(results, filter, doneLayers);
  const noFavorites = state.favoritesOnly && favorites.size === 0;
  // Kategorien und Favoriten stehen sichtbar in der Leiste und zählen am Filter-Knopf nicht mit.
  const hiddenFilters = countActiveFilters({ ...filter, categories: [], favoritesOnly: false }) + (state.edition && state.edition !== settings.edition ? 1 : 0);
  const version = edition === 'alle' ? '' : `${EDITION_LABELS[edition]} ${settings.versions[edition]}`;

  const heading: Record<GroupKey, { title: string; text: string }> = {
    'im-bau': { title: 'Im Bau', text: 'Hier hast du schon angefangen' },
    bauplan: { title: 'Zum Nachbauen', text: 'Mit Bauplan und Materialliste. Ein Haken heißt: auf dem offiziellen Server geprüft.' },
    anleitung: { title: 'Nur mit Anleitung', text: 'Kein freier Bauplan, aber ein Video oder Artikel zum Nachbauen' },
    'andere-version': { title: `Für ${version} nicht bestätigt`, text: 'Kann mit einem Update kaputtgegangen sein. Zuletzt bestätigte stehen oben.' },
  };

  return (
    <div className="flex flex-col gap-4">
      <h1 className="sr-only">Farm-Übersicht</h1>

      <div className="flex gap-2">
        <label className="relative block min-w-0 flex-1">
          <span className="sr-only">Farmen durchsuchen</span>
          <Icon name="search" className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={state.query}
            onChange={(e) => setCatalogState({ query: e.target.value })}
            placeholder="Eisen, XP, Weizen"
            autoComplete="off"
            enterKeyHint="search"
            className="h-12 w-full rounded-lg bg-surface pr-3 pl-11 text-base placeholder:text-muted"
          />
        </label>
        <Button onClick={() => setFilterOpen(true)} className="h-12 px-3.5">
          <Icon name="filter" />
          Filter
          {hiddenFilters > 0 && <span className="grid min-w-5 place-items-center rounded bg-accent px-1 text-xs leading-5 text-accent-ink">{hiddenFilters}</span>}
        </Button>
      </div>

      <div role="group" aria-label="Kategorie" className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:flex-wrap sm:gap-1.5">
        <Chip
          active={state.categories.length === 0 && !state.favoritesOnly}
          onClick={() => setCatalogState({ categories: [], favoritesOnly: false })}
        >
          Alle
        </Chip>
        <Chip active={state.favoritesOnly} onClick={() => setCatalogState({ favoritesOnly: !state.favoritesOnly })}>
          <Icon name="star" className="size-4.5" filled={state.favoritesOnly} />
          Favoriten
        </Chip>
        {CATEGORIES.map((c) => (
          <Chip key={c} active={state.categories.includes(c)} onClick={() => setCatalogState({ categories: toggleInList(state.categories, c) })}>
            {CATEGORY_LABELS[c]}
          </Chip>
        ))}
      </div>

      <TexturePrompt dismissible />

      <p className="sr-only" aria-live="polite">
        {results.length} {results.length === 1 ? 'Farm' : 'Farmen'} gefunden
      </p>

      {groups.map(({ key, farms }) => (
        <section key={key} className="mt-3 mb-5">
          <div className="mb-4">
            <h2 className="flex items-baseline gap-2 text-xl leading-7 font-medium">
              {heading[key].title}
              <span className="text-base font-normal text-muted">{farms.length}</span>
            </h2>
            <p className="mt-0.5 text-sm leading-5 text-muted">{heading[key].text}</p>
          </div>
          {key === 'im-bau' || key === 'bauplan' ? (
            <div className="grid grid-cols-2 gap-x-3 gap-y-6 md:grid-cols-3 md:gap-x-5 lg:grid-cols-4">
              {farms.map((s) => (
                <FarmCard key={s.farm.id} summary={s} favorite={favorites.has(s.farm.id)} doneLayers={doneLayers(s.farm.id)} />
              ))}
            </div>
          ) : (
            <RowGroup farms={farms} expanded={state.expanded.includes(key)} onExpand={() => setCatalogState({ expanded: [...state.expanded, key] })}>
              {(s) => <FarmRow key={s.farm.id} summary={s} favorite={favorites.has(s.farm.id)} note={versionNote(s.farm, filter)} />}
            </RowGroup>
          )}
        </section>
      ))}

      {results.length === 0 && (
        <div className="py-12 text-center">
          <p className="text-lg font-medium">{noFavorites ? 'Noch keine Favoriten' : 'Keine Farm gefunden'}</p>
          <p className="mt-1 text-sm text-muted">
            {noFavorites ? 'Tipp auf der Seite einer Farm auf den Stern, dann steht sie hier.' : 'Probier einen anderen Begriff oder setz die Filter zurück.'}
          </p>
          <Button
            className="mt-4"
            onClick={() => {
              resetCatalogFilters();
              setCatalogState({ query: '' });
            }}
          >
            Alles zurücksetzen
          </Button>
        </div>
      )}

      <Link to="/import" className="flex min-h-16 items-center gap-4 rounded-xl bg-surface px-4 py-3 hover:bg-surface-2">
        <Icon name="upload" className="size-5 shrink-0 text-muted" />
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-medium">Eigene Datei importieren</span>
          <span className="block text-sm text-muted">.litematic, .schem, .nbt oder .mcstructure – bleibt auf diesem Gerät</span>
        </span>
        <Icon name="next" className="size-5 shrink-0 text-muted" />
      </Link>

      <FilterSheet
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        state={state}
        edition={edition}
        resultCount={results.length}
        versionLabel={version}
      />
    </div>
  );
}

/** Schmale Zeilen; lange Gruppen zeigen erst den Anfang. */
function RowGroup({
  farms,
  expanded,
  onExpand,
  children,
}: {
  farms: FarmSummary[];
  expanded: boolean;
  onExpand: () => void;
  children: (s: FarmSummary) => ReactNode;
}) {
  const list = useRef<HTMLDivElement>(null);
  const short = !expanded && farms.length > PREVIEW_ROWS + 2;
  return (
    <>
      <div ref={list} className="border-t border-line md:grid md:grid-cols-2 md:gap-x-10">
        {(short ? farms.slice(0, PREVIEW_ROWS) : farms).map(children)}
      </div>
      {short && (
        <Button
          className="mt-4 w-full sm:w-auto"
          onClick={() => {
            onExpand();
            // Der Knopf verschwindet – der Fokus geht zur ersten neuen Zeile.
            requestAnimationFrame(() => list.current?.children[PREVIEW_ROWS]?.querySelector('a')?.focus({ preventScroll: true }));
          }}
        >
          Alle {farms.length} anzeigen
        </Button>
      )}
    </>
  );
}
