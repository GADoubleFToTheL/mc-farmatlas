/**
 * Kleine Vorschaubilder der Blöcke, gerendert mit denselben Modellen wie die
 * 3D-Ansicht: von oben (für die Ebenenansicht, Norden oben) und schräg (für die Legende).
 */
import { Mesh, OrthographicCamera, Scene, WebGLRenderer } from 'three';
import { MaterialCache } from './materials';
import type { ModelResolver } from './models';

const TILE = 48;
const ICON = 64;

export interface TileSet {
  /** Ansicht von oben für die Zelle (x, y, z); null bei Luft und wenn von oben nichts zu sehen wäre. */
  top(x: number, y: number, z: number): HTMLCanvasElement | null;
  /** Schrägansicht eines Paletteneintrags für die Legende. */
  icon(paletteIndex: number): HTMLCanvasElement | null;
}

function snapshot(renderer: WebGLRenderer, size: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  canvas.getContext('2d')!.drawImage(renderer.domElement, 0, 0, size, size);
  return canvas;
}

/** Anteil der Kachel, auf dem überhaupt etwas zu sehen ist. */
function coverage(canvas: HTMLCanvasElement): number {
  const { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);
  let filled = 0;
  for (let i = 3; i < data.length; i += 4) if (data[i]! > 0) filled++;
  return filled / (canvas.width * canvas.height);
}

/** Rendert alle im Bauplan vorkommenden Modelle einmal vor. */
export async function renderTiles(resolver: ModelResolver): Promise<TileSet> {
  const materials = new MaterialCache();
  const tops = new Map<string, HTMLCanvasElement>();
  const icons = new Map<number, HTMLCanvasElement>();
  let renderer: WebGLRenderer | null = null;
  try {
    renderer = new WebGLRenderer({ antialias: false, alpha: true, preserveDrawingBuffer: true });
    renderer.setClearColor(0x000000, 0);
    const scene = new Scene();

    const topCamera = new OrthographicCamera(-0.5, 0.5, 0.5, -0.5, 0.1, 20);
    topCamera.position.set(0.5, 10, 0.5);
    topCamera.up.set(0, 0, -1); // Norden oben
    topCamera.lookAt(0.5, 0, 0.5);

    const isoCamera = new OrthographicCamera(-0.88, 0.88, 0.88, -0.88, 0.1, 20);
    isoCamera.position.set(0.5 + 4, 0.5 + 3.3, 0.5 + 4);
    isoCamera.lookAt(0.5, 0.5, 0.5);

    for (const resolved of resolver.allModels()) {
      const built = await materials.build(resolved.model);
      const mesh = new Mesh(built.geometry, built.materials);
      scene.add(mesh);
      renderer.setSize(TILE, TILE, false);
      renderer.render(scene, topCamera);
      // Pflanzen und Leitern bestehen aus senkrechten Flächen, von oben wäre das Feld leer: Dann zeichnet
      // die Ebenen-Ansicht das Farbfeld mit Kürzel.
      const top = snapshot(renderer, TILE);
      if (coverage(top) > 0.06) tops.set(resolved.key, top);
      scene.remove(mesh);
      built.geometry.dispose();
    }
    renderer.setSize(ICON, ICON, false);
    for (let i = 1; i < resolver.structure.palette.length; i++) {
      const resolved = resolver.forPalette(i);
      if (!resolved) continue;
      const built = await materials.build(resolved.model);
      const mesh = new Mesh(built.geometry, built.materials);
      scene.add(mesh);
      renderer.render(scene, isoCamera);
      icons.set(i, snapshot(renderer, ICON));
      scene.remove(mesh);
      built.geometry.dispose();
    }
  } finally {
    await materials.dispose();
    renderer?.dispose();
    renderer?.forceContextLoss();
  }

  return {
    top: (x, y, z) => {
      const resolved = resolver.at(x, y, z);
      return resolved ? (tops.get(resolved.key) ?? null) : null;
    },
    icon: (paletteIndex) => icons.get(paletteIndex) ?? null,
  };
}
