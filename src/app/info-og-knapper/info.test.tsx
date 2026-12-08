// @vitest-environment jsdom
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { cleanup, fireEvent } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setLang } from '../../i18n';
import { ROOT } from '../../sprog/danskTekst';
import { nulstil, roligHistorik, ryd } from '../adresser-tilbage/hjaelp';
import { hjaelpeemner, infoFejl, type Hjaelpeemne } from './regel';
import { rettet, saetninger, RETTELSER, type Rettelse } from './rettelser';
import { opgaverne, skaermene, type Sted } from './steder';

/*
 * Accepttest 1 og 2 i ../SPEC-navigation-og-layout.md, del 4 (grenen info-og-knapper), i jsdom:
 *
 * 1. ⓘ på skærmene: på alle skærme med adresse og i alle opgavetyper før og efter svaret har hvert `.card` højst én ⓘ,
 *    og den står i kortets overskriftslinje. Ingen ⓘ står ved siden af en knap eller inde i et link, og sidens titel har
 *    højst én (`infoFejl` i regel.ts).
 * 2. Intet tabt: på hvert sted er hjælpeteksterne (alle emner, på dansk og engelsk) de samme som på tagget før del 4
 *    (`v59-foer-info-og-knapper`). Kun overskrifterne pr. emne er nye. Teksterne fra tagget står i hjaelpetekster.json,
 *    skrevet med `SKRIV_HJAELP=1 npx vitest run src/app/info-og-knapper/info.test.tsx` på tagget. Rettelserne efter
 *    rådgiverens svar på del 4 (Franks valg) står i rettelser.ts og lægges oven på teksterne fra tagget; hver rettelse
 *    skal ramme mindst ét sted. Hvert emne i en samlet ⓘ (InfoList) har højst to sætninger.
 *
 * Placeringen på skærmen (overskriftslinjen målt i Chrome), knapperne, sporkortene, versalerne og mellemrummet i
 * InfoList står i scripts/tjek-info-og-knapper.mjs.
 */

const FIL = `${ROOT}src/app/info-og-knapper/hjaelpetekster.json`;
const SKRIV = process.env.SKRIV_HJAELP === '1';
/** Testens tidsgrænse: alle skærme hentes, og sporene indlæses dovent. */
const LANG = 600_000;

type Tekster = Record<string, string[]>;
const foer: Tekster = !SKRIV && existsSync(FIL) ? JSON.parse(readFileSync(FIL, 'utf8')) : {};
const nu: Tekster = {};

beforeEach(nulstil);
afterEach(async () => {
  ryd();
  vi.useRealTimers();
  await roligHistorik();
  setLang('da');
});

/** Teksterne i a, der ikke er i b; en tekst, der står to gange i a, skal også stå to gange i b. */
function minus(a: string[], b: string[]): string[] {
  const rest = [...b];
  return a.filter((t) => {
    const i = rest.indexOf(t);
    if (i < 0) return true;
    rest.splice(i, 1);
    return false;
  });
}

/** Teksterne uden overskrifter, sorteret, så rækkefølgen og sammenlægningen ikke tæller. */
const tekster = (emner: Hjaelpeemne[]) => emner.map((e) => e.tekst).sort();

async function gennem(steder: Sted[], sprog: 'da' | 'en', hvert: (navn: string) => void) {
  for (const s of steder) {
    localStorage.setItem('lang', sprog);
    setLang(sprog);
    await s.vis();
    hvert(s.navn);
    cleanup();
    ryd();
    await roligHistorik();
    nulstil();
  }
}

describe('Accepttest 1: ⓘ-reglen på alle skærme og i alle opgavetyper', () => {
  it('skærmene med adresse', async () => {
    const fejl: string[] = [];
    await gennem(skaermene(), 'da', (navn) => fejl.push(...infoFejl(document.body).map((f) => `${navn}: ${f}`)));
    expect(fejl).toEqual([]);
  }, LANG);

  it('opgavetyperne før og efter svaret', async () => {
    const fejl: string[] = [];
    await gennem(opgaverne(), 'da', (navn) => fejl.push(...infoFejl(document.body).map((f) => `${navn}: ${f}`)));
    expect(fejl).toEqual([]);
  }, LANG);
});

describe('Accepttest 2: intet tabt i hjælpeteksterne', () => {
  for (const sprog of ['da', 'en'] as const) {
    it(`samme emner som på tagget før del 4 (${sprog})`, async () => {
      const optaelling: Record<string, string[]> = {};
      const samlede = new Map<string, Hjaelpeemne & { steder: string[] }>();
      const brugt = new Map<Rettelse, number>();
      await gennem([...skaermene(), ...opgaverne()], sprog, (navn) => {
        const emner = hjaelpeemner(document.body, (b) => void fireEvent.click(b));
        nu[`${sprog} · ${navn}`] = tekster(emner);
        optaelling[navn] = [...new Set(emner.map((e) => e.info))];
        for (const e of emner.filter((e) => e.titel !== null)) {
          const k = `${e.info} · ${e.titel} · ${e.tekst}`;
          if (!samlede.has(k)) samlede.set(k, { ...e, steder: [] });
          samlede.get(k)!.steder.push(navn);
        }
      });
      // Optællingen til specens status (navnene på ⓘ pr. sted), når OPTAELLING er en sti.
      if (process.env.OPTAELLING) writeFileSync(`${process.env.OPTAELLING}-${sprog}.json`, JSON.stringify(optaelling, null, 1));
      // Emnerne i de samlede ⓘ (InfoList) til gennemgangen af "højst to sætninger", når EMNER er en sti.
      if (process.env.EMNER) writeFileSync(`${process.env.EMNER}-${sprog}.json`, JSON.stringify([...samlede.values()], null, 1));
      if (SKRIV) {
        const alle = existsSync(FIL) ? JSON.parse(readFileSync(FIL, 'utf8')) : {};
        writeFileSync(FIL, `${JSON.stringify({ ...alle, ...nu }, null, 1)}\n`);
        return;
      }
      const forskelle = Object.keys(nu)
        .filter((k) => k.startsWith(`${sprog} · `))
        .flatMap((k) => {
          if (!foer[k]) return [`${k}: stedet mangler i hjaelpetekster.json`];
          const ventet = rettet(sprog, k.slice(`${sprog} · `.length), foer[k], brugt);
          const mangler = minus(ventet, nu[k]);
          const nye = minus(nu[k], ventet);
          return [...mangler.map((t) => `${k}: mangler "${t.slice(0, 80)}"`), ...nye.map((t) => `${k}: ny "${t.slice(0, 80)}"`)];
        });
      expect(forskelle).toEqual([]);
      expect(RETTELSER[sprog].filter((r) => !brugt.get(r)).map((r) => r.fra)).toEqual([]);
      const lange = [...samlede.values()].filter((e) => saetninger(e.tekst) > 2).map((e) => `${e.info} · ${e.titel}: ${e.tekst.slice(0, 60)}`);
      expect(lange).toEqual([]);
      for (const k of Object.keys(foer).filter((k) => k.startsWith(`${sprog} · `))) expect(nu[k], `${k} er ikke målt`).toBeDefined();
    }, LANG);
  }
});
