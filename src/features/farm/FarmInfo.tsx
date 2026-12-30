import { useMemo, type ReactNode } from 'react';
import {
  DIFFICULTY_LABELS,
  DIMENSION_LABELS,
  EDITION_LABELS,
  STATUS_LABELS,
  formatVersions,
  yieldsOf,
  type FarmSummary,
} from '../../lib/catalog';
import { displayName } from '../../lib/names';
import { withoutRoof } from '../../lib/scenery';
import { EDITIONS, type Edition, type Farm } from '../../lib/schema';
import { structureFromBlueprint } from '../../lib/structure';
import type { Orientation } from '../../lib/transform';
import { Difficulty, Fold, Section } from '../../ui/controls';
import { Icon } from '../../ui/Icon';
import { formatPerHour, formatSize } from '../catalog/FarmCard';
import { FarmPicture } from '../viewer/FarmPicture';
import { ItemSlot } from '../viewer/ItemSlot';
import { OrientationHint } from '../viewer/LayerSteps';

/** Zeile aus Bezeichnung und Wert. */
function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex gap-4 border-t border-line py-2.5 text-sm leading-5">
      <dt className="w-32 shrink-0 text-muted">{label}</dt>
      <dd className="min-w-0 flex-1">{children}</dd>
    </div>
  );
}

const ACCESS_LABELS = {
  frei: 'frei ladbar',
  login: 'nur mit Anmeldung',
  discord: 'nur über Discord',
  bezahlt: 'kostenpflichtig',
  unklar: 'Zugang unklar',
} as const;

function ExternalLink({ href, title, text }: { href: string; title: ReactNode; text?: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer noopener" className="group flex min-h-12 items-center gap-3 border-t border-line py-2.5">
      <span className="min-w-0 flex-1 text-sm leading-5">
        <span className="block font-medium group-hover:underline group-hover:underline-offset-4">{title}</span>
        {text && <span className="block text-muted">{text}</span>}
      </span>
      <Icon name="external" className="size-4 shrink-0 text-muted" />
    </a>
  );
}

/** Was die Farm liefert – gemessene Zahlen, sonst die Angabe der Quelle. */
function Yields({ farm }: { farm: Farm }) {
  const { measured, items } = yieldsOf(farm);
  if (items.length === 0 && !farm.test) return null;
  const rateSource = farm.rate ? farm.sources[farm.rate.source] : undefined;
  const { test, rate } = farm;
  const conditions = test && (
    <p className="max-w-prose text-sm leading-5 text-muted">
      {test.conditions} Gelaufen ist sie am {new Date(test.date).toLocaleDateString('de-DE')} auf dem offiziellen Server, insgesamt{' '}
      {test.hours < 1 ? `${Math.round(test.hours * 60)} Spielminuten` : test.hours === 1 ? 'eine Spielstunde' : `${test.hours.toLocaleString('de-DE')} Spielstunden`}.
    </p>
  );
  const testedOn = test && `${EDITION_LABELS[test.edition]} ${test.versions.join(' und ')}`;
  const tested = test && <Fold title={`Geprüft auf ${testedOn}`}>{conditions}</Fold>;
  if (items.length === 0) return <div>{tested}</div>;
  return (
    <Section title="Das liefert sie" aside={test?.measured.length ? 'im Spiel gemessen' : test ? 'im Spiel geprüft' : rate ? 'laut Quelle' : undefined}>
      <ul>
        {items.map(({ item, perHour }) => (
          <li key={item} className="flex min-h-14 items-center gap-3 border-t border-line py-2">
            <ItemSlot id={item} className="size-10" />
            <span className="min-w-0 flex-1 text-[15px]">{displayName(item)}</span>
            {perHour !== null && <span className="text-[15px] font-medium">{formatPerHour(perHour)}</span>}
          </li>
        ))}
      </ul>
      {tested}
      {rate && (rate.note || measured) && (
        <p className="pt-2 text-sm leading-5 text-muted">
          {measured && `Laut Quelle${rateSource ? ` (${rateSource.author})` : ''}: ${rate.entries.map((e) => `${displayName(e.item)} ${formatPerHour(e.perHour)}`).join(', ')}. `}
          {rate.note}
        </p>
      )}
      {!measured && !rate && <p className="border-t border-line pt-3 text-sm leading-5 text-muted">Zur Menge macht die Quelle keine Angabe.</p>}
    </Section>
  );
}

export function FarmInfo({
  summary,
  myEdition,
  orientation,
  onOpenLayer,
  onOpenPlan,
  notice,
  notes: ownNotes,
}: {
  summary: FarmSummary;
  myEdition: Edition;
  orientation: Orientation;
  onOpenLayer: (layer: number) => void;
  onOpenPlan: () => void;
  /** Hinweise direkt unter dem Bild (fehlender Bauplan, Import, Version). */
  notice?: ReactNode;
  /** Eigene Notizen. */
  notes?: ReactNode;
}) {
  const { farm, size } = summary;
  const req = farm.requirements;
  const mineFirst = [myEdition, ...EDITIONS.filter((e) => e !== myEdition)];
  const editions = mineFirst.filter((e) => farm.editions[e]);
  // Auch zur anderen Edition: Dort steht oft, warum die Farm da nicht läuft.
  const editionNotes = mineFirst.filter((e) => farm.editionNotes?.[e]);
  const roofHidden = useMemo(() => {
    const structure = farm.blueprint && structureFromBlueprint(farm.blueprint);
    return !!structure && withoutRoof(structure) !== structure;
  }, [farm]);

  return (
    <div className="grid gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:grid-rows-[auto_1fr]">
      <div className="flex flex-col gap-4">
        {summary.hasBlueprint && (
          <button type="button" onClick={onOpenPlan} className="group relative -mx-4 block sm:mx-0">
            <FarmPicture farm={farm} size="gross" alt={`${farm.name}, fertig gebaut`} className="aspect-4/3 sm:rounded-xl" />
            {roofHidden && <span className="absolute bottom-4 left-4 rounded-md bg-black/70 px-2.5 py-1 text-xs text-white">Dach ausgeblendet</span>}
            <span className="absolute right-4 bottom-4 inline-flex min-h-11 items-center gap-2 rounded-lg bg-black/70 px-4 text-sm font-medium text-white group-hover:bg-black/85">
              <Icon name="cube" />
              In 3D ansehen
            </span>
          </button>
        )}
        {notice}
      </div>

      <div className="flex flex-col gap-10 lg:row-span-2">
        <Yields farm={farm} />
        <Section title="Das solltest du vorher wissen">
          <dl>
            <Fact label="Schwierigkeit">
              <span className="inline-flex items-center gap-2.5">
                {DIFFICULTY_LABELS[farm.difficulty]} <Difficulty value={farm.difficulty} />
              </span>
            </Fact>
            <Fact label="Platz">
              {size ? (
                <>
                  {formatSize(size)} <span className="text-muted">Blöcke breit, hoch, tief{!summary.sizeFromBlueprint && ' (laut Quelle)'}</span>
                  {farm.blueprint?.ground !== undefined && (
                    <span className="block text-muted">
                      {farm.blueprint.ground === 0
                        ? 'Schwebt frei, ohne Boden darunter'
                        : `${farm.blueprint.ground === 1 ? 'Die unterste Ebene liegt' : `Die unteren ${farm.blueprint.ground} Ebenen liegen`} im Boden`}
                    </span>
                  )}
                </>
              ) : (
                <span className="text-muted">nicht bekannt</span>
              )}
            </Fact>
            <Fact label="Ort">
              {req.dimension.map((d) => DIMENSION_LABELS[d]).join(', ')}
              {req.biome && <span className="block text-muted">Biom: {req.biome}</span>}
              {req.yLevel && <span className="block text-muted">Höhe: {req.yLevel}</span>}
              {req.specialLocation && <span className="block text-muted">{req.specialLocation}</span>}
              {(req.chunkAligned || req.chunkNote) && (
                <span className="block text-muted">
                  {req.chunkAligned && 'Chunk-Grenzen beachten. '}
                  {req.chunkNote}
                </span>
              )}
            </Fact>
            <Fact label="Danebenstehen">
              {req.afk.required ? 'nötig (AFK)' : 'nicht nötig'}
              {[req.afk.distance, req.afk.note, req.simulationDistance].filter(Boolean).map((note) => (
                <span key={note} className="block text-muted">
                  {note}
                </span>
              ))}
            </Fact>
            {req.mobs.length > 0 && <Fact label="Mobs">{req.mobs.join(', ')}</Fact>}
            <Fact label="Version">
              {editions.map((e) => (
                <span key={e} className="block">
                  {EDITION_LABELS[e]} {formatVersions(farm.editions[e]!)}
                </span>
              ))}
            </Fact>
            <Fact label="Selbst gebaut">{STATUS_LABELS[farm.status]}</Fact>
          </dl>
        </Section>
      </div>

      <div className="flex flex-col gap-10">
        <Section title="So funktioniert sie">
          <p className="max-w-prose text-[15px] leading-6">{farm.principle}</p>
        </Section>

        {farm.steps.length > 0 && (
          <Section title="Bauschritte">
            <OrientationHint orientation={orientation} className="mb-3" />
            <ol>
              {farm.steps.map((step, i) => (
                <li key={i} className="flex gap-4 border-t border-line py-3.5">
                  <span className="w-5 shrink-0 text-[15px] leading-6 text-muted">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="max-w-prose text-[15px] leading-6">{step.text}</p>
                    {summary.hasBlueprint && step.layers && step.layers.length > 0 && (
                      <div className="mt-1 -ml-2 flex flex-wrap">
                        {/* Lange Abschnitte bekommen einen Knopf statt zwanzig: für das letzte Stück ohne Lücke. */}
                        {(step.layers.length > 3 ? [step.layers.findLast((l, i, all) => all[i - 1] !== l - 1)!] : step.layers).map((l) => (
                          <button
                            key={l}
                            type="button"
                            onClick={() => onOpenLayer(l - 1)}
                            className="inline-flex min-h-11 items-center rounded-lg px-2 text-sm font-medium text-accent hover:bg-surface-2"
                          >
                            {step.layers!.length > 3 ? `Ebenen ${l} bis ${step.layers!.at(-1)}` : `Ebene ${l}`}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </Section>
        )}

        {farm.pitfalls.length > 0 && (
          <Section title="Häufige Fehler">
            <ul>
              {farm.pitfalls.map((p) => (
                <li key={p} className="flex gap-4 border-t border-line py-3 text-[15px] leading-6">
                  <Icon name="warn" className="mt-0.5 size-5 shrink-0 text-warn" />
                  <span className="max-w-prose">{p}</span>
                </li>
              ))}
            </ul>
          </Section>
        )}

        {editionNotes.length > 0 && (
          <Section title="Bedrock und Java">
            {editionNotes.map((e) => (
              <p key={e} className="border-t border-line py-2.5 text-sm leading-5">
                <span className="font-medium">{EDITION_LABELS[e]}:</span> {farm.editionNotes![e]}
              </p>
            ))}
          </Section>
        )}
      </div>

      <div className="grid gap-x-12 gap-y-10 lg:col-span-2 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        {ownNotes}

        <Section title="Quellen">
          {farm.sources.map((s) => (
            <ExternalLink key={s.url} href={s.url} title={s.title} text={[s.author, s.license].filter(Boolean).join(' · ')} />
          ))}
          {farm.schematics?.map((s) => (
            <ExternalLink key={s.url} href={s.url} title={`Bauplan-Datei .${s.format}, ${ACCESS_LABELS[s.access]}`} text={s.note} />
          ))}
          {farm.blueprintOrigin && (
            <p className="border-t border-line pt-3 text-sm leading-5 wrap-anywhere text-muted">
              <span className="text-ink">Zum Bauplan:</span> {farm.blueprintOrigin.note}
            </p>
          )}
        </Section>
      </div>
    </div>
  );
}
