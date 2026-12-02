import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { ROOT } from '../../sprog/danskTekst';

/*
 * Afgrænsningen i SPEC-spilplan.md for trin 2 (som vagttesten i trin 1): siden `v54-foer-spilplan-model` (main før
 * trin 2) er kun src/spilplan/, tools/spilplan/, scripts/spilplan-facit.ts, specen og CLAUDE.md ændret. Farvebehandling,
 * Modspil og tools/udspil/ bruges som bibliotek og ændres ikke. Ikke-committede ændringer og nye filer, git ikke
 * ignorerer, tæller med; når trin 3 begynder (tagget `v55-foer-spilplan-skaerme` findes), sammenlignes kun de to tags.
 * Mangler tagget (GitHub Actions henter ingen tags), springes testen over med en besked.
 */

const TAG = 'v54-foer-spilplan-model';
const NAESTE = 'v55-foer-spilplan-skaerme';
const MAPPER = ['src/spilplan/', 'tools/spilplan/'];
const FILER = ['scripts/spilplan-facit.ts', 'SPEC-spilplan.md', 'CLAUDE.md'];

const git = (...args: string[]): string => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });

function harTag(tag: string): boolean {
  try {
    git('rev-parse', '--verify', '--quiet', `refs/tags/${tag}^{commit}`);
    return true;
  } catch {
    return false;
  }
}

const udenfor = (filer: string[]) => filer.filter((f) => !MAPPER.some((m) => f.startsWith(m)) && !FILER.includes(f));

describe('Intet andet er ændret (trin 2, Afgrænsning)', () => {
  it('kun de tilladte filer og mapper er ændret siden main før trin 2', (ctx) => {
    if (!harTag(TAG)) ctx.skip(`Tagget ${TAG} findes ikke her (fx i GitHub Actions, der henter uden tags), så testen kører kun lokalt.`);
    const naeste = harTag(NAESTE);
    const aendrede = git('diff', '--name-only', '-z', TAG, ...(naeste ? [NAESTE] : []), '--').split('\0').filter(Boolean);
    const nye = naeste ? [] : git('ls-files', '--others', '--exclude-standard', '-z').split('\0').filter(Boolean);
    expect(udenfor([...aendrede, ...nye])).toEqual([]);
  });

  it('testen kan se forskel: en fil uden for de tilladte ville blive fanget', () => {
    expect(
      udenfor(['src/spilplan/content/farver.json', 'scripts/spilplan-facit.ts', 'scripts/solve.ts', 'src/farvebehandling/solver/cfr.ts', 'CLAUDE.md']),
    ).toEqual(['scripts/solve.ts', 'src/farvebehandling/solver/cfr.ts']);
  });
});
