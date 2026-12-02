import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { ROOT } from '../../sprog/danskTekst';

/*
 * Accepttest 5 i SPEC-spilplan.md, trin 1 (anden halvdel; første halvdel er, at `npm test` er grøn): kun filer i
 * tools/spilplan/ og src/spilplan/, specen og CLAUDE.md er ændret siden `v53-foer-spilplan-data` (main før trin 1).
 * Ikke-committede ændringer og nye filer, git ikke ignorerer, tæller med. Når trin 2 begynder (tagget
 * `v54-foer-spilplan-model` findes), sammenlignes kun de to tags. Mangler tagget (GitHub Actions henter ingen tags),
 * springes testen over med en besked.
 */

const TAG = 'v53-foer-spilplan-data';
const NAESTE = 'v54-foer-spilplan-model';
const MAPPER = ['tools/spilplan/', 'src/spilplan/'];
const FILER = ['CLAUDE.md', 'SPEC-spilplan.md'];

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

describe('Intet andet er ændret (accepttest 5, trin 1)', () => {
  it('kun de tilladte filer og mapper er ændret siden main før trin 1', (ctx) => {
    if (!harTag(TAG)) ctx.skip(`Tagget ${TAG} findes ikke her (fx i GitHub Actions, der henter uden tags), så testen kører kun lokalt.`);
    const naeste = harTag(NAESTE);
    const aendrede = git('diff', '--name-only', '-z', TAG, ...(naeste ? [NAESTE] : []), '--').split('\0').filter(Boolean);
    const nye = naeste ? [] : git('ls-files', '--others', '--exclude-standard', '-z').split('\0').filter(Boolean);
    expect(udenfor([...aendrede, ...nye])).toEqual([]);
  });

  it('testen kan se forskel: en fil uden for de tilladte ville blive fanget', () => {
    expect(
      udenfor(['src/spilplan/content/3NT.json', 'tools/spilplan/generer.py', 'tools/udspil/dds.py', 'CLAUDE.md', 'SPEC-spilplan.md', 'src/app/tracks.ts']),
    ).toEqual(['tools/udspil/dds.py', 'src/app/tracks.ts']);
  });
});
