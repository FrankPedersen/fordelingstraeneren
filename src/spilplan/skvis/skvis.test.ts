import { describe, expect, it } from 'vitest';
import { solveBoard, type Kort } from '../dds/dds';
import { ddsNode } from '../dds/node';
import type { Loeser } from '../spil/spil';
import { STILLINGER as TEKNIK } from '../teknikker/teknikker';
import { EGNE_STILLINGER, STILLINGER, nySkvis, spilUd, type StillingId } from './skvis';

const loeser: Loeser = async (sp) => solveBoard(await ddsNode(), sp);
const stik = async (id: StillingId, foerste: Kort[]) => (await spilUd(nySkvis(id), foerste, loeser)).ns;
const kastet = async (id: StillingId) => (await spilUd(nySkvis(id), ['CA'], loeser)).stik[0].kort.map((x) => x.kort);

describe('Skvisskolen: stillingerne passer med DDS', () => {
  it('hver stilling har 52 forskellige pladser uden gengangere', () => {
    for (const id of Object.keys(STILLINGER) as StillingId[]) {
      const h = nySkvis(id).haender;
      const alle = [...h.N, ...h.E, ...h.S, ...h.W];
      expect(new Set(alle).size, id).toBe(alle.length);
      expect(new Set([h.N.length, h.E.length, h.S.length, h.W.length]).size, id).toBe(1);
    }
  });

  it('lektion 1: hvert kast fra Vest giver alle 3 stik', async () => {
    for (const k of ['SK', 'SQ', 'HA']) expect(await stik('grund', ['CA', k]), k).toBe(3);
  }, 30000);

  it('lektion 2: kun grundstillingen giver alle stik efter ♣E', async () => {
    const ids: StillingId[] = ['grund', 'delt', 'taber', 'raekkefoelge', 'indgang'];
    expect(await Promise.all(ids.map((id) => stik(id, ['CA'])))).toEqual([3, 2, 2, 2, 2]);
  }, 30000);

  it('lektion 2: forklaringerne passer med det første stik', async () => {
    expect(await kastet('delt')).toContain('D9'); // Vest kaster ruderen
    expect(await kastet('taber')).toContain('D5'); // Vests frie kort
    expect((await kastet('raekkefoelge'))[2]).toBe('SJ'); // bordet giver en trussel op
  }, 30000);

  it('lektion 3: kun ♦3 giver 3 stik', async () => {
    const ud: Record<string, number> = {};
    for (const k of ['S4', 'H2', 'D3', 'CA']) ud[k] = await stik('taber', [k]);
    expect(ud.D3).toBe(3);
    expect(Object.values(ud).filter((n) => n === 3)).toHaveLength(1);
    expect(ud.CA).toBe(2);
  }, 30000);

  it('lektion 4: ♣E giver alle stik, uanset hvem der holder', async () => {
    expect(await stik('autoVest', ['CA'])).toBe(3);
    expect(await stik('autoOest', ['CA'])).toBe(3);
  }, 30000);

  it('lektion 5: stillingerne findes i Avancerede teknikker og er skvisser', () => {
    for (const id of EGNE_STILLINGER) expect(TEKNIK.find((p) => p.id === id)?.teknik, id).toMatch(/skvis/);
  });
});
