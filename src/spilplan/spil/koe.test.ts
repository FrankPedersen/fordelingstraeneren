import { describe, expect, it } from 'vitest';
import { lavKoe } from './koe';

const sp = (n: number) => ({ pbn: String(n), trumf: 'NT' as const, udspiller: 'W' as const, stik: [] });

describe('køen til DDS-arbejderen', () => {
  it('modspillets spørgsmål går forud for bedømmelsens', async () => {
    const raekke: string[] = [];
    const k = lavKoe(async (q) => {
      raekke.push(q.pbn);
      await Promise.resolve();
      return [];
    });
    const alle = [k.lav(sp(1)), k.lav(sp(2)), k.lav(sp(3)), k.hoej(sp(9))];
    await Promise.all(alle);
    // 1 er allerede i gang, når 9 stilles; 9 tager så forrest i køen af de lave.
    expect(raekke).toEqual(['1', '9', '2', '3']);
  });

  it('afbryd kaster de ventende lave spørgsmål væk, men ikke de høje', async () => {
    const k = lavKoe(async () => []);
    const lav = [k.lav(sp(1)), k.lav(sp(2))].map((p) => p.then(() => 'ok', (e: Error) => e.message));
    const hoej = k.hoej(sp(3));
    k.afbryd();
    expect(await Promise.all(lav)).toEqual(['ok', 'afbrudt']);
    await expect(hoej).resolves.toEqual([]);
  });
});
