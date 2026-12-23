import type { LayerStep } from '../../lib/catalog';
import { isIdentity, type Orientation } from '../../lib/transform';

/** Bauschritte zur gezeigten Ebene, samt Hinweis bei gedrehtem oder gespiegeltem Bauplan. */
export function LayerSteps({ steps, orientation }: { steps: LayerStep[]; orientation: Orientation }) {
  if (steps.length === 0) return null;
  return (
    <div className="flex max-w-prose flex-col gap-2 text-[15px] leading-6">
      {!isIdentity(orientation) && (
        <p className="text-sm leading-5 text-warn">
          {orientation.mirror
            ? 'Dein Bauplan ist gespiegelt: Himmelsrichtungen sowie links und rechts im Text gelten für das Original.'
            : 'Dein Bauplan ist gedreht: Himmelsrichtungen im Text gelten für das Original.'}
        </p>
      )}
      {steps.map((s) => (
        <p key={s.number}>
          <span className="text-muted">Schritt {s.number}</span>
          {s.after && <span className="text-warn"> (erst nach Schritt {s.after.number} auf Ebene {s.after.layer})</span>}
          <span className="text-muted">:</span> {s.text}
        </p>
      ))}
    </div>
  );
}
