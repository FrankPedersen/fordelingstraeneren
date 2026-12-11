import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { ROOT } from '../../sprog/danskTekst';

/*
 * Accepttest 7 i SPEC-ledige-pladser.md: `npm test` er grøn, og intet uden for Afgrænsningen er ændret af opgave I.
 * Sammenligningen er afgrænset til fletningen `328dd24` (PR 2) og dens forælder `53b0ea2` (main før opgave I), som
 * `src/spilplan/skaerme/intet-andet.test.ts` er det til `f7b0df2`. Mangler en af dem (fx i GitHub Actions med lav historik), springes testen over.
 *
 * Nyt og ændret er tilladt i `src/farvebehandling/` og de få filer nedenfor. Eksisterende testfiler må kun rettes, hvis de
 * tæller opgavetyper. De andre spor og motoren er uændrede.
 */

/** Main før opgave I (tagget `v60-foer-ledige-pladser` er kun lokalt) og fletningen af PR 2. */
const FOER = '53b0ea2';
const EFTER = '328dd24';
const MAPPER = ['src/farvebehandling/', 'docs/specs/design/ledige-pladser/'];
const FILER = [
  'SPEC-ledige-pladser.md',
  'docs/specs/SPEC-ledige-pladser.md',
  'docs/specs/README.md',
  'CLAUDE.md',
  // Under forudsætning af Franks ja (spørgsmål 6): opgavenavnet på undtagelseslisten og ord, hunspell ikke kender.
  'src/sprog/bydeform.ts',
  'scripts/ordliste.txt',
  // Hjælpetekster og info-reglens optælling, hvis de tæller emner.
  'src/app/info-og-knapper/hjaelpetekster.json',
  'src/app/screens/GuideScreen.tsx',
];
/** Eksisterende tests, der tæller ⓘ-emnerne i Selvvalgt (Ledige pladser er et nyt emne); de må kun ændres. */
const RETTEDE_TESTE = ['src/app/info-og-knapper/knapper.test.tsx'];

const git = (...args: string[]): string => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });

function harCommits(): boolean {
  try {
    git('rev-parse', '--verify', '--quiet', `${FOER}^{commit}`);
    git('rev-parse', '--verify', '--quiet', `${EFTER}^{commit}`);
    return true;
  } catch {
    return false;
  }
}

const erTest = (f: string) => /\.test\.tsx?$/.test(f);

function aendringer(): [string, string][] {
  const felter = git('diff', '--name-status', '-z', '--no-renames', FOER, EFTER, '--').split('\0').filter(Boolean);
  const ud: [string, string][] = [];
  for (let i = 0; i < felter.length; i += 2) ud.push([felter[i], felter[i + 1]]);
  return ud;
}

export function fejl(liste: [string, string][]): string[] {
  const ud: string[] = [];
  for (const [status, f] of liste) {
    const iMappe = MAPPER.some((m) => f.startsWith(m));
    if (!iMappe && !FILER.includes(f) && !RETTEDE_TESTE.includes(f)) ud.push(`${status} ${f}: uden for Afgrænsningen`);
    if (iMappe && erTest(f) && status === 'D') ud.push(`${status} ${f}: en eksisterende test må ikke slettes`);
    if (!iMappe && erTest(f) && status !== 'A' && !(RETTEDE_TESTE.includes(f) && status === 'M')) ud.push(`${status} ${f}: eksisterende test ændret`);
  }
  return ud;
}

describe('Intet andet er ændret (accepttest 7)', () => {
  it('kun de tilladte filer er ændret af opgave I', (ctx) => {
    if (!harCommits()) ctx.skip(`Fletningen ${EFTER} findes ikke her (fx i GitHub Actions med lav historik), så testen kører kun lokalt.`);
    expect(fejl(aendringer())).toEqual([]);
  });

  it('testen kan se forskel', () => {
    expect(
      fejl([
        ['A', 'src/farvebehandling/training/ledige.ts'],
        ['M', 'src/farvebehandling/training/tasks.ts'],
        ['M', 'src/spilplan/model/forklaring.ts'],
        ['M', 'src/app/status.test.ts'],
        ['M', 'src/app/info-og-knapper/knapper.test.tsx'],
        ['M', 'src/modspil/ui/Opgave.tsx'],
        ['D', 'src/farvebehandling/ui/Opgave.test.tsx'],
      ]),
    ).toEqual([
      'M src/spilplan/model/forklaring.ts: uden for Afgrænsningen',
      'M src/app/status.test.ts: uden for Afgrænsningen',
      'M src/app/status.test.ts: eksisterende test ændret',
      'M src/modspil/ui/Opgave.tsx: uden for Afgrænsningen',
      'D src/farvebehandling/ui/Opgave.test.tsx: en eksisterende test må ikke slettes',
    ]);
  });
});
