import { describe, expect, it } from 'vitest';
import { newItem } from '../../engine/leitner';
import { hentDatasaet } from '../model/datasaet';
import { haandFacit } from '../model/opgaver';
import { defaultSpSaved } from '../storage';
import { nextSpStep, startSpSession } from './session';

describe('Poster til Find kilden efter en rettet taberregel', () => {
  it('fjernes ved sessionens start, når hånden ikke længere har underskud 1', { timeout: 30_000 }, async () => {
    const data = await hentDatasaet();
    const indeks = data['4M'].opgaver.findIndex((_, i) => haandFacit({ type: '4M', liste: 'opgaver', indeks: i }, data).regnskab.underskud !== 1);
    const gemt = { ...defaultSpSaved(), items: { [`3:4M:${indeks}`]: newItem('2026-01-01') } };
    const efter = nextSpStep(startSpSession(3, Date.now(), 1), gemt, data, Date.now()).saved;
    expect(efter.items).toEqual({});
  });
});
