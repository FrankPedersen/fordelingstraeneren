// @vitest-environment jsdom
import { execFileSync } from 'node:child_process';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { STORAGE_KEY } from '../../engine/storage';
import { FB_STORAGE_KEY } from '../../farvebehandling/storage';
import { HE_STORAGE_KEY } from '../../haandevaluering/storage';
import { MS_STORAGE_KEY } from '../../modspil/storage';
import { PR_STORAGE_KEY } from '../../pointregnskab/storage';
import { SP_STORAGE_KEY } from '../../spilplan/storage';
import { ROOT } from '../../sprog/danskTekst';
import { aabnFraForsiden, FORSIDE, klikNaar, klikTekstlink, nulstil, roligHistorik, ryd, SKAERME, skaermAf, snapshot, startApp, tilbagePaa, vises } from './hjaelp';

/*
 * Accepttest 7 for del 1 i ../SPEC-navigation-og-layout.md: `npm test` er grøn (testen selv), og lagringen er uændret,
 * samme nøgler og samme skema:
 * - lagringens filer (nøglerne, skemaerne og migreringerne) er uændrede fra `v56-foer-adresser-tilbage` (main før
 *   del 1) til fletningen `ca50542`; mangler tagget (GitHub Actions henter ingen tags), springes den del over;
 * - en tur gennem alle skærme med topbjælke frem og tilbage med tekstlinket skriver intet i lagringen.
 */

const TAG = 'v56-foer-adresser-tilbage';
/** Fletningen af del 1 på `main`: sammenligningen er fastfrosset her, så senere ændringer ikke stoppes (del 2c). */
const EFTER = 'ca50542';
/** Lagringens filer: appens og hvert spors nøgle, skema, indlæsning, migrering, eksport og import. */
const LAGRING = [
  'src/engine/storage.ts',
  'src/farvebehandling/storage.ts',
  'src/pointregnskab/storage.ts',
  'src/haandevaluering/storage.ts',
  'src/modspil/storage.ts',
  'src/spilplan/storage.ts',
];

const git = (...args: string[]): string => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });

function harTag(): boolean {
  try {
    git('rev-parse', '--verify', '--quiet', `refs/tags/${TAG}^{commit}`);
    return true;
  } catch {
    return false;
  }
}

beforeEach(nulstil);
afterEach(async () => {
  ryd();
  await roligHistorik();
});

describe('Accepttest 7: lagringen er uændret', () => {
  it('nøglerne er de samme', () => {
    expect([STORAGE_KEY, FB_STORAGE_KEY, PR_STORAGE_KEY, HE_STORAGE_KEY, MS_STORAGE_KEY, SP_STORAGE_KEY]).toEqual([
      'fordelingstraener:v1',
      'farvebehandling:v1',
      'pointregnskab:v1',
      'haandevaluering:v1',
      'modspil:v1',
      'spilplan:v1',
    ]);
  });

  it('lagringens filer er uændrede fra main før del 1 til fletningen', (ctx) => {
    if (!harTag()) ctx.skip(`Tagget ${TAG} findes ikke her (fx i GitHub Actions, der henter uden tags), så testen kører kun lokalt.`);
    expect(git('diff', '--name-only', TAG, EFTER, '--', ...LAGRING).trim()).toBe('');
  });

  it('en tur gennem alle skærme med topbjælke og tilbage med tekstlinket skriver intet', async () => {
    const foer = snapshot();
    startApp();
    await vises(FORSIDE);
    for (const s of SKAERME.filter((x) => x.knap && x.foraelder === '')) {
      await aabnFraForsiden(s);
      for (const barn of SKAERME.filter((x) => x.knap && x.foraelder === s.adresse)) {
        await klikNaar(barn.knap!);
        await vises(barn);
        klikTekstlink(barn.navn);
        await tilbagePaa(s, barn);
      }
      klikTekstlink(s.navn);
      await tilbagePaa(skaermAf(''), s);
    }
    expect(snapshot()).toBe(foer);
  }, 300_000);
});
