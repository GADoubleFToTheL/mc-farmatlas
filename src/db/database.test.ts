import { expect, it, vi } from 'vitest';
import { emptyFarmState } from '../lib/userdata';
import { isPersistent, saveFarmState } from './database';

const openDB = vi.hoisted(() => vi.fn());
vi.mock('idb', () => ({ openDB }));

it('schreibt nach gescheitertem Start nichts: Die App ist dann leer und überschriebe sonst, was gespeichert ist', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  const put = vi.fn();
  openDB.mockRejectedValueOnce(new Error('gerade gesperrt')).mockResolvedValue({ put });
  expect(await isPersistent()).toBe(false);
  await expect(saveFarmState(emptyFarmState('a'))).rejects.toThrow();
  expect(put).not.toHaveBeenCalled();
});

it('öffnet neu, wenn das Handy die Verbindung im Hintergrund gekappt hat', async () => {
  vi.resetModules();
  const db = await import('./database');
  const put = vi.fn();
  openDB.mockResolvedValue({ put });
  expect(await db.isPersistent()).toBe(true);
  openDB.mock.lastCall![2].terminated();
  openDB.mockRejectedValueOnce(new Error('noch nicht wieder da'));
  await expect(db.saveFarmState(emptyFarmState('a'))).rejects.toThrow();
  await db.saveFarmState(emptyFarmState('a'));
  expect(put).toHaveBeenCalledOnce();
});
