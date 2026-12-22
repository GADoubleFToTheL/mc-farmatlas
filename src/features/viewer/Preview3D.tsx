/**
 * 3D-Ansicht des Bauplans. Mit geladenem Texturpaket sehen die Blöcke aus wie im
 * Spiel, sonst werden einfache farbige Blöcke gezeigt.
 * Gezeichnet wird nur, wenn sich etwas ändert – das schont den Akku am Handy.
 */
import { useEffect, useRef, useState } from 'react';
import {
  BoxGeometry,
  EdgesGeometry,
  Group,
  LineBasicMaterial,
  LineSegments,
  PerspectiveCamera,
  Raycaster,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { bestCorner, groundPlate } from '../../lib/scenery';
import type { Dimension } from '../../lib/schema';
import type { Structure } from '../../lib/structure';
import type { PackIndex } from '../../lib/textures/pack';
import { cx } from '../../ui/controls';
import { BlockScene, type PickResult, type SceneOptions } from './three/blockScene';
import { START_COLOR } from './LayerCanvas';
import { ModelResolver } from './three/models';
import { buildVisuals, type BlockVisual } from './visuals';

interface Props {
  structure: Structure;
  visuals: Array<BlockVisual | null>;
  /** Bestimmt Himmel und Boden. */
  dimension: Dimension;
  /** Texturpaket; null = einfache farbige Blöcke. */
  pack: PackIndex | null;
  /** Gezeigt werden die Ebenen 0 … maxLayer (nullbasiert). */
  maxLayer: number;
  start: { x: number; y: number; z: number };
  /** Ebenen unter der aktuellen abdunkeln. */
  dimBelow?: boolean;
  /** Ebenen über der aktuellen durchscheinend andeuten. */
  ghostAbove?: boolean;
  highlight?: ReadonlySet<number> | null;
  selected?: PickResult | null;
  /** Antippen eines Blocks (null = daneben getippt). */
  onPick?: (block: PickResult | null) => void;
  className?: string;
}

interface Api {
  update: (options: SceneOptions, selected: PickResult | null) => void;
}

/** Kleinster Abstand, bei dem alle Punkte aus Richtung `dir` im Bild sind. */
function fitDistance(camera: PerspectiveCamera, target: Vector3, dir: Vector3, points: readonly Vector3[]): number {
  const right = new Vector3(0, 1, 0).cross(dir).normalize();
  const up = dir.clone().cross(right);
  const tanV = Math.tan((camera.fov * Math.PI) / 360);
  const tanH = tanV * camera.aspect;
  let distance = 0;
  for (const point of points) {
    const p = point.clone().sub(target);
    distance = Math.max(distance, p.dot(dir) + Math.max(Math.abs(p.dot(right)) / tanH, Math.abs(p.dot(up)) / tanV));
  }
  return distance;
}

export default function Preview3D({
  structure,
  visuals,
  dimension,
  pack,
  maxLayer,
  start,
  dimBelow = false,
  ghostAbove = false,
  highlight = null,
  selected = null,
  onPick,
  className,
}: Props) {
  const host = useRef<HTMLDivElement>(null);
  const needle = useRef<SVGPathElement>(null);
  const api = useRef<Api | null>(null);
  const [state, setState] = useState<'laedt' | 'bereit' | 'fehler'>('laedt');
  const latest = useRef({ maxLayer, dimBelow, ghostAbove, highlight, selected, onPick });
  latest.current = { maxLayer, dimBelow, ghostAbove, highlight, selected, onPick };

  useEffect(() => {
    const container = host.current;
    if (!container) return;
    let disposed = false;
    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setState('fehler');
      return;
    }
    setState('laedt');
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    const canvas = renderer.domElement;
    container.appendChild(canvas);
    canvas.style.cssText = 'width:100%;height:100%;display:block;touch-action:none';
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', '3D-Ansicht des Bauplans; ziehen dreht, zwei Finger zoomen, antippen zeigt den Block');

    const { size } = structure;
    const scene = new Scene();
    const span = Math.max(size.x, size.y, size.z);
    const camera = new PerspectiveCamera(42, 1, 0.1, span * 12 + 50);
    const controls = new OrbitControls(camera, canvas);
    controls.target.set(size.x / 2, size.y / 2, size.z / 2);
    controls.enableDamping = false;
    controls.maxDistance = span * 6 + 20;
    controls.minDistance = 1.5;
    const resolver = new ModelResolver(structure, visuals, pack);
    const { structure: plate, margin, y: plateY } = groundPlate(structure, dimension);
    // Blick schräg von oben aus der Ecke, die am meisten zeigt; der ganze Bauplan passt gerade ins Bild.
    const corner = bestCorner(structure, (p) => resolver.solidPalette(p));
    const direction = new Vector3(corner[0] * 0.62, 0.6, corner[1] * 0.78).normalize();
    // Alle Ecken von Farm und Bodenplatte
    const corners = [0, 1, 2, 3].flatMap((i) => [
      new Vector3(i & 1 ? size.x : 0, 0, i & 2 ? size.z : 0),
      new Vector3(i & 1 ? size.x : 0, size.y, i & 2 ? size.z : 0),
      new Vector3(i & 1 ? size.x + margin : -margin, plateY, i & 2 ? size.z + margin : -margin),
      new Vector3(i & 1 ? size.x + margin : -margin, plateY + 1, i & 2 ? size.z + margin : -margin),
    ]);
    let touched = false;
    controls.addEventListener('start', () => {
      touched = true;
    });
    const frameAll = () => {
      controls.target.set(size.x / 2, (size.y - 1) / 2, size.z / 2);
      camera.position.copy(controls.target).addScaledVector(direction, Math.min(controls.maxDistance, fitDistance(camera, controls.target, direction, corners) * 1.04));
      controls.update();
    };
    frameAll();

    let frame = 0;
    const render = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        renderer.render(scene, camera);
        needle.current?.setAttribute('transform', `rotate(${(controls.getAzimuthalAngle() * 180) / Math.PI} 24 24)`);
      });
    };
    controls.addEventListener('change', render);

    // Startblock (gelb) und Auswahl (weiß) als Rahmen
    const frameGeometry = new EdgesGeometry(new BoxGeometry(1.04, 1.04, 1.04));
    const startFrame = new LineSegments(frameGeometry, new LineBasicMaterial({ color: START_COLOR }));
    startFrame.position.set(start.x + 0.5, start.y + 0.5, start.z + 0.5);
    scene.add(startFrame);
    const selectFrame = new LineSegments(frameGeometry, new LineBasicMaterial({ color: '#ffffff', depthTest: false }));
    selectFrame.visible = false;
    selectFrame.renderOrder = 3;
    scene.add(selectFrame);

    const blocks = new BlockScene(resolver);
    const ground = new BlockScene(new ModelResolver(plate, buildVisuals(plate), pack));
    const base = new Group();
    base.position.set(-margin, plateY, -margin);
    scene.add(base);
    const update = (options: SceneOptions, sel: PickResult | null) => {
      blocks.update(scene, options);
      // Solange noch unter der Oberfläche gebaut wird, würde der Boden die Sicht in die Grube versperren.
      base.visible = plateY < 0 || options.maxLayer >= plateY;
      startFrame.visible = start.y <= options.maxLayer;
      selectFrame.visible = sel !== null && sel.y <= options.maxLayer;
      if (sel) selectFrame.position.set(sel.x + 0.5, sel.y + 0.5, sel.z + 0.5);
      render();
    };

    void Promise.all([blocks.prepare(), ground.prepare()]).then(() => {
      if (disposed) return;
      ground.update(base, { maxLayer: 0, dimBelow: false });
      const l = latest.current;
      api.current = { update };
      update({ maxLayer: l.maxLayer, dimBelow: l.dimBelow, ghostAbove: l.ghostAbove, highlight: l.highlight }, l.selected);
      setState('bereit');
    });

    // Antippen: kurzer Druck ohne Bewegung
    const raycaster = new Raycaster();
    let down: { x: number; y: number; t: number } | null = null;
    const onDown = (e: PointerEvent) => {
      down = e.isPrimary ? { x: e.clientX, y: e.clientY, t: performance.now() } : null;
    };
    const onUp = (e: PointerEvent) => {
      const d = down;
      down = null;
      if (!d || !latest.current.onPick) return;
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6 || performance.now() - d.t > 450) return;
      const rect = canvas.getBoundingClientRect();
      raycaster.setFromCamera(new Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1), camera);
      latest.current.onPick(blocks.pick(raycaster));
    };
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointerup', onUp);

    const resize = new ResizeObserver(() => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w === 0 || h === 0) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      if (!touched) frameAll();
      render();
    });
    resize.observe(container);

    return () => {
      disposed = true;
      api.current = null;
      resize.disconnect();
      cancelAnimationFrame(frame);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointerup', onUp);
      controls.dispose();
      void blocks.dispose(scene);
      void ground.dispose(base);
      frameGeometry.dispose();
      renderer.dispose();
      canvas.remove();
    };
  }, [structure, visuals, dimension, pack, start]);

  useEffect(() => {
    api.current?.update({ maxLayer, dimBelow, ghostAbove, highlight }, selected);
  }, [maxLayer, dimBelow, ghostAbove, highlight, selected]);

  return (
    <div ref={host} data-dimension={dimension} className={cx('sky relative overflow-hidden', className)}>
      <svg
        viewBox="0 0 48 48"
        role="img"
        aria-label="Kompass: Die Spitze zeigt nach Norden"
        className={cx('pointer-events-none absolute top-3 right-3 size-11', state !== 'bereit' && 'hidden')}
      >
        <circle cx="24" cy="24" r="23" fill="rgb(20 21 22 / 0.7)" />
        <path ref={needle} d="m24 3 5 9H19l5-9Z" fill="#ff6b57" />
        <text x="24" y="30" textAnchor="middle" fontSize="17" fontWeight="600" fill="#fff">
          N
        </text>
      </svg>
      {state !== 'bereit' && (
        <p className="absolute inset-0 grid place-items-center p-4 text-center text-sm">
          <span className="rounded-lg bg-black/70 px-4 py-2.5 text-white">
            {state === 'laedt' ? 'Lade 3D-Ansicht' : 'Die 3D-Ansicht braucht WebGL – das stellt dieser Browser gerade nicht bereit.'}
          </span>
        </p>
      )}
    </div>
  );
}
