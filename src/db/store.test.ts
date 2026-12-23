import { expect, it, vi } from 'vitest';
import { REPO_FARMS } from '../data/farms';
import type { LocalFarmRecord } from '../lib/localfarm';
import { DEFAULT_SETTINGS, emptyFarmState } from '../lib/userdata';
import { exportBackup, initStore, updateFarmState } from './store';

/** Steht für die IndexedDB, die sich zwei Fenster teilen. */
const shared = vi.hoisted(() => ({ settings: undefined as unknown, states: [] as unknown[], farms: [] as unknown[], whileReading: () => {} }));
vi.mock('./database', () => ({
  isPersistent: async () => true,
  loadSettings: async () => structuredClone(shared.settings),
  loadAllFarmStates: async () => {
    shared.whileReading();
    return structuredClone(shared.states);
  },
  saveFarmState: async () => undefined,
  loadUserFarms: async () => structuredClone(shared.farms),
}));

const record = (id: string, importedAt: number): LocalFarmRecord => ({
  id,
  attachedTo: null,
  farm: REPO_FARMS.find((f) => f.blueprint)!,
  info: { fileName: 'a.nbt', format: 'nbt', edition: 'java', mcVersion: null, mcVersionExact: false, author: null, blockCount: 1, warnings: [], importedAt },
});

it('übernimmt bei der Rückkehr Einstellungen und Importe aus dem anderen Fenster', async () => {
  const page = Object.assign(new EventTarget(), { visibilityState: 'visible', documentElement: { dataset: {} }, querySelector: () => null });
  vi.stubGlobal('document', page);
  vi.stubGlobal('window', new EventTarget());
  shared.farms = [record('gleich', 1), record('ersetzt', 1), record('geloescht', 1)];
  shared.states = ['gleich', 'geloescht'].map((id) => ({ ...emptyFarmState(id), notes: 'Notiz' }));
  await initStore();
  const before = (await exportBackup()).userFarms;
  expect(before).toHaveLength(3);

  shared.farms = [record('gleich', 1), record('ersetzt', 2)];
  shared.states = shared.states.slice(0, 1);
  shared.settings = { ...DEFAULT_SETTINGS, theme: 'light' };
  window.dispatchEvent(new Event('focus'));
  await vi.waitFor(async () => expect((await exportBackup()).settings.theme).toBe('light'));
  const { userFarms, farmStates } = await exportBackup();
  const after = userFarms as LocalFarmRecord[];
  expect(farmStates.map((s) => s.farmId)).toEqual(['gleich']);
  expect(after.map((r) => [r.id, r.info.importedAt])).toEqual([['gleich', 1], ['ersetzt', 2]]);
  // Unverändertes bleibt dasselbe Objekt, sonst entstünden Bilder und 3D-Ansichten jedes Mal neu.
  expect(after[0]).toBe(before[0]);

  // Drüben kam ein älteres Backup zurück („Alles ersetzen“), während hier gerade eine andere Farm abgehakt wird.
  shared.states = [{ ...emptyFarmState('gleich'), notes: 'aus dem Backup', updatedAt: -1 }];
  shared.whileReading = () => updateFarmState('neu', { notes: 'gerade getippt' });
  window.dispatchEvent(new Event('focus'));
  await vi.waitFor(async () => expect((await exportBackup()).farmStates.map((s) => s.notes).sort()).toEqual(['aus dem Backup', 'gerade getippt']));
});
