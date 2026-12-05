import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { ROOT } from '../../sprog/danskTekst';

/*
 * Accepttest 11 i SPEC-spilplan.md, trin 3: `npm test` er grøn, og de andre spor er uændrede. "Grøn" er `npm test`
 * selv; denne vagttest sikrer Afgrænsningen fra `v55-foer-spilplan-skaerme` (main før trin 3) til fletningen `f7b0df2`
 * (trin 3, som det blev udgivet 4. december 2026). Sammenligningen er fastfrosset ved fletningen, så testen stadig
 * tjekker trin 3, men ikke stopper senere ændringer (SPEC-navigation-og-layout.md, del 1, Småting):
 *
 * - Nyt og ændret er tilladt i src/spilplan/ og docs/specs/design/spilplan/ (mock-up'ens kopi).
 * - Uden for dem kun: specen (og dens arkivering i docs/specs/ efter trin 3), CLAUDE.md, `scripts/tjek-bred-layout.mjs`
 *   (flaget --spilplan) og appens fire filer for sporet: `src/app/tracks.ts`, `src/app/App.tsx`, `src/app/status.ts` og
 *   `src/app/screens/GuideScreen.tsx`.
 * - Under forudsætning af Franks ja (spørgsmål under Afklaret, session 3a): `src/app/screens/HomeScreen.tsx`
 *   (velkomsten og "Alle seks spor"), `src/sprog/bydeform.ts` (opgavenavnene Tæl stikkene, Tæl taberne og Find kilden
 *   på undtagelseslisten) og `scripts/ordliste.txt` (ord, hunspell ikke kender). Siger Frank nej, fjernes de her.
 * - Eksisterende testfiler må kun rettes, når de tæller sporene på forsiden (fem → seks): dem i `RETTEDE_TESTE` (forside-bred efter Franks svar på
 *   session 3b).
 *   Ingen eksisterende testfil må slettes eller flyttes.
 * - I src/spilplan/ er datasættet, farver.json, generatoren og trin 1's tests uændrede; modellen må kun ændres for de
 *   fire rettelser, opgave 0-linjen og bogens spil i sessionen (det tjekkes ved gennemsynet, ikke her).
 * - Mangler tagget eller fletningen (GitHub Actions henter ingen tags), springes testen over med en besked.
 */

const TAG = 'v55-foer-spilplan-skaerme';
/** Fletningen af trin 3 på `main` (f7b0df2): trin 3, som det blev udgivet. */
const EFTER = 'f7b0df25d5518b526fc3db3b88a0713c35adcca3';
const MAPPER = ['src/spilplan/', 'docs/specs/design/spilplan/'];
const FILER = [
  'SPEC-spilplan.md',
  'docs/specs/SPEC-spilplan.md',
  'docs/specs/README.md',
  'CLAUDE.md',
  'scripts/tjek-bred-layout.mjs',
  'src/app/tracks.ts',
  'src/app/App.tsx',
  'src/app/status.ts',
  'src/app/screens/GuideScreen.tsx',
  // Under forudsætning af Franks ja (session 3a).
  'src/app/screens/HomeScreen.tsx',
  'src/sprog/bydeform.ts',
  'scripts/ordliste.txt',
];
/** Eksisterende tests, der tæller sporene på forsiden (fem → seks); de må kun ændres. */
const RETTEDE_TESTE = ['src/app/status.test.ts', 'src/app/forside.test.tsx', 'src/app/analyse-modul.test.tsx', 'src/modspil/ui/forside.test.tsx', 'src/app/forside-bred.test.tsx'];
/** Datasættet og trin 1's dele i src/spilplan/, der ikke må ændres. */
const URØRTE = ['src/spilplan/content/', 'src/spilplan/data/'];

const git = (...args: string[]): string => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });

function harTag(): boolean {
  try {
    git('rev-parse', '--verify', '--quiet', `refs/tags/${TAG}^{commit}`);
    git('rev-parse', '--verify', '--quiet', `${EFTER}^{commit}`);
    return true;
  } catch {
    return false;
  }
}

const erTest = (f: string) => /\.test\.tsx?$/.test(f);

/** Ændringerne fra tagget til fletningen: [status, fil]. */
function aendringer(): [string, string][] {
  const felter = git('diff', '--name-status', '-z', '--no-renames', TAG, EFTER, '--').split('\0').filter(Boolean);
  const ud: [string, string][] = [];
  for (let i = 0; i < felter.length; i += 2) ud.push([felter[i], felter[i + 1]]);
  return ud;
}

/** Fejlene i en liste af ændringer: filer uden for Afgrænsningen, rettede tests og ændringer i det urørte. */
export function fejl(liste: [string, string][]): string[] {
  const ud: string[] = [];
  for (const [status, f] of liste) {
    const iMappe = MAPPER.some((m) => f.startsWith(m));
    if (!iMappe && !FILER.includes(f) && !RETTEDE_TESTE.includes(f)) ud.push(`${status} ${f}: uden for Afgrænsningen`);
    if (RETTEDE_TESTE.includes(f) && status !== 'M') ud.push(`${status} ${f}: en eksisterende test må kun rettes`);
    if (!iMappe && erTest(f) && status !== 'A' && !RETTEDE_TESTE.includes(f)) ud.push(`${status} ${f}: eksisterende test ændret`);
    if (URØRTE.some((m) => f.startsWith(m)) && status !== 'A') ud.push(`${status} ${f}: datasættet og trin 1 er urørte`);
  }
  return ud;
}

describe('Intet andet er ændret (accepttest 11, trin 3)', () => {
  it('kun de tilladte filer er ændret fra main før trin 3 til fletningen', (ctx) => {
    if (!harTag()) ctx.skip(`Tagget ${TAG} eller fletningen findes ikke her (fx i GitHub Actions, der henter uden tags), så testen kører kun lokalt.`);
    expect(fejl(aendringer())).toEqual([]);
  });

  it('testen kan se forskel', () => {
    expect(
      fejl([
        ['A', 'src/spilplan/ui/SpilplanScreen.tsx'],
        ['M', 'src/spilplan/model/forklaring.ts'],
        ['M', 'src/app/tracks.ts'],
        ['M', 'src/app/status.test.ts'],
        ['M', 'src/modspil/ui/Opgave.tsx'],
        ['M', 'src/farvebehandling/solver/cfr.ts'],
        ['D', 'src/app/forside.test.tsx'],
        ['M', 'src/app/navigation.test.tsx'],
        ['M', 'src/spilplan/content/farver.json'],
      ]),
    ).toEqual([
      'M src/modspil/ui/Opgave.tsx: uden for Afgrænsningen',
      'M src/farvebehandling/solver/cfr.ts: uden for Afgrænsningen',
      'D src/app/forside.test.tsx: en eksisterende test må kun rettes',
      'M src/app/navigation.test.tsx: uden for Afgrænsningen',
      'M src/app/navigation.test.tsx: eksisterende test ændret',
      'M src/spilplan/content/farver.json: datasættet og trin 1 er urørte',
    ]);
  });
});
